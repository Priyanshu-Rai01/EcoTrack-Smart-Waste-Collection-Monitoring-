const { pool } = require('../config/db');
const { getStatusCategory, checkAndTriggerBinAlert } = require('../services/alertService');
const { startSimulationCron, stopSimulationCron } = require('../services/simulationService');

/**
 * Get comprehensive live IoT cloud telemetry & predictive monitoring stats
 * GET /api/monitoring/live-telemetry
 */
const getLiveTelemetry = async (req, res, next) => {
  try {
    // 1. Get all bins with their latest sensor reading
    const [bins] = await pool.query(`
      SELECT b.*,
             sr.id as reading_id,
             sr.battery_level,
             sr.signal_strength,
             sr.reading_timestamp,
             sr.raw_data_json
      FROM waste_bins b
      LEFT JOIN (
        SELECT sr1.*
        FROM sensor_readings sr1
        INNER JOIN (
          SELECT bin_id, MAX(id) as max_id
          FROM sensor_readings
          GROUP BY bin_id
        ) sr2 ON sr1.id = sr2.max_id
      ) sr ON sr.bin_id = b.id
      ORDER BY b.current_fill_level DESC
    `);

    // 2. Compute predictive fill rate and time-to-overflow for each bin
    const telemetryNodes = [];
    let imminentOverflowCount = 0;
    let highTempWarningCount = 0;
    let lowBatteryCount = 0;
    let onlineNodesCount = 0;

    const now = new Date();

    for (const bin of bins) {
      // Parse raw JSON telemetry if present
      let rawTelemetry = {};
      try {
        if (bin.raw_data_json) {
          rawTelemetry = typeof bin.raw_data_json === 'string'
            ? JSON.parse(bin.raw_data_json)
            : bin.raw_data_json;
        }
      } catch (e) {
        rawTelemetry = {};
      }

      const tempC = rawTelemetry.temperature_c !== undefined 
        ? rawTelemetry.temperature_c 
        : (25 + (bin.current_fill_level * 0.08) + (Math.sin(bin.id) * 3)).toFixed(1);
      
      const ultrasonicDistanceCm = rawTelemetry.ultrasonic_cm !== undefined
        ? rawTelemetry.ultrasonic_cm
        : Math.max(2, Math.round(100 - (bin.current_fill_level * 0.95)));

      const batteryPct = bin.battery_level !== null && bin.battery_level !== undefined ? bin.battery_level : 92;
      const batteryVoltage = (3.3 + (batteryPct / 100) * 0.9).toFixed(2); // 3.3V to 4.2V
      const signalDbm = bin.signal_strength !== null && bin.signal_strength !== undefined ? bin.signal_strength : 88;

      // Online status based on last sensor update
      const lastUpdate = bin.last_sensor_update ? new Date(bin.last_sensor_update) : null;
      const secondsSinceUpdate = lastUpdate ? Math.round((now - lastUpdate) / 1000) : 9999;
      
      let connectionStatus = 'Online';
      if (secondsSinceUpdate > 300) connectionStatus = 'Offline';
      else if (secondsSinceUpdate > 90) connectionStatus = 'Lagging';

      if (connectionStatus === 'Online') onlineNodesCount++;

      // Check battery health
      let batteryHealth = 'Good';
      if (batteryPct <= 20) {
        batteryHealth = 'Critical';
        lowBatteryCount++;
      } else if (batteryPct <= 45) {
        batteryHealth = 'Low';
      }

      // Check temperature & fire hazard
      const tempNum = parseFloat(tempC);
      let thermalStatus = 'Normal';
      if (tempNum >= 45) {
        thermalStatus = 'Fire Hazard Warning';
        highTempWarningCount++;
      } else if (tempNum >= 36) {
        thermalStatus = 'Elevated';
      }

      // Estimate Fill Rate & Time to Overflow
      // Calculate rate based on current fill vs 100%
      let fillRatePctPerHour = 3.5; // Baseline urban fill rate ~ 3.5% / hour
      if (bin.status_category === 'Nearly Full' || bin.status_category === 'Collection Required') {
        fillRatePctPerHour = 5.8;
      }

      let timeToOverflowHours = null;
      let timeToOverflowLabel = 'Stable';

      if (bin.current_fill_level >= 100) {
        timeToOverflowLabel = 'OVERFLOWING NOW';
        imminentOverflowCount++;
      } else {
        const remainingCapacity = 100 - bin.current_fill_level;
        timeToOverflowHours = (remainingCapacity / fillRatePctPerHour).toFixed(1);
        
        if (parseFloat(timeToOverflowHours) <= 3) {
          imminentOverflowCount++;
          timeToOverflowLabel = `Critical (~${timeToOverflowHours} hrs)`;
        } else if (parseFloat(timeToOverflowHours) <= 6) {
          timeToOverflowLabel = `Warning (~${timeToOverflowHours} hrs)`;
        } else {
          timeToOverflowLabel = `~${timeToOverflowHours} hrs`;
        }
      }

      telemetryNodes.push({
        bin_id: bin.id,
        bin_code: bin.bin_code,
        bin_name: bin.bin_name,
        bin_type: bin.bin_type,
        capacity_liters: bin.capacity_liters,
        current_fill_level: bin.current_fill_level,
        status_category: bin.status_category,
        area_address: bin.area_address,
        latitude: bin.latitude,
        longitude: bin.longitude,
        telemetry: {
          ultrasonic_distance_cm: ultrasonicDistanceCm,
          temperature_c: parseFloat(tempC),
          thermal_status: thermalStatus,
          battery_pct: batteryPct,
          battery_voltage: batteryVoltage,
          battery_health: batteryHealth,
          signal_strength_dbm: signalDbm,
          signal_quality: signalDbm >= 85 ? 'Excellent' : (signalDbm >= 70 ? 'Good' : 'Weak'),
          connection_status: connectionStatus,
          seconds_since_update: secondsSinceUpdate,
          last_update: bin.last_sensor_update
        },
        prediction: {
          fill_rate_pct_hr: fillRatePctPerHour,
          time_to_overflow_hours: timeToOverflowHours,
          time_to_overflow_label: timeToOverflowLabel,
          risk_level: bin.current_fill_level >= 100 ? 'Critical' : (bin.current_fill_level >= 80 ? 'High' : (bin.current_fill_level >= 60 ? 'Medium' : 'Low'))
        }
      });
    }

    // 3. Fetch recent 20 raw telemetry packets for the Cloud Log Stream
    const [rawPackets] = await pool.query(`
      SELECT sr.id, sr.bin_id, b.bin_code, b.bin_name,
             sr.fill_level, sr.battery_level, sr.signal_strength,
             sr.reading_timestamp, sr.is_simulated, sr.raw_data_json
      FROM sensor_readings sr
      JOIN waste_bins b ON b.id = sr.bin_id
      ORDER BY sr.reading_timestamp DESC
      LIMIT 20
    `);

    return res.status(200).json({
      success: true,
      timestamp: new Date().toISOString(),
      summary: {
        total_nodes: bins.length,
        online_nodes: onlineNodesCount,
        offline_nodes: bins.length - onlineNodesCount,
        imminent_overflow_count: imminentOverflowCount,
        thermal_alerts_count: highTempWarningCount,
        low_battery_count: lowBatteryCount,
        average_battery_pct: Math.round(bins.reduce((acc, b) => acc + (b.battery_level || 90), 0) / (bins.length || 1)),
        average_signal_dbm: Math.round(bins.reduce((acc, b) => acc + (b.signal_strength || 85), 0) / (bins.length || 1))
      },
      nodes: telemetryNodes,
      raw_packet_stream: rawPackets
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Fault / Anomaly Injection for viva demonstrations and resilience testing
 * POST /api/monitoring/fault-injection
 */
const injectFaultOrEvent = async (req, res, next) => {
  try {
    const { bin_id, event_type } = req.body;

    if (!bin_id || !event_type) {
      return res.status(400).json({
        success: false,
        message: 'Bin ID and event type (surge, fire_hazard, low_battery, sensor_failure) are required.'
      });
    }

    const [bins] = await pool.query('SELECT * FROM waste_bins WHERE id = ?', [bin_id]);
    if (bins.length === 0) {
      return res.status(404).json({ success: false, message: 'Bin not found' });
    }
    const bin = bins[0];

    let newFill = bin.current_fill_level;
    let newBattery = 95;
    let newTemp = 27.5;
    let alertTitle = '';
    let alertMessage = '';
    let alertType = 'system';

    if (event_type === 'surge') {
      newFill = 100;
      alertTitle = `CRITICAL: Sudden Overflow Surge (${bin.bin_code})`;
      alertMessage = `Ultrasonic telemetry detected instantaneous 100% capacity surge at ${bin.bin_name} (${bin.area_address}).`;
      alertType = 'overflow_alert';
    } else if (event_type === 'fire_hazard') {
      newTemp = 54.2;
      alertTitle = `EMERGENCY: High Thermal Spike Detected (${bin.bin_code})`;
      alertMessage = `Internal bin probe reached ${newTemp}°C. Possible smoldering waste or fire hazard detected!`;
      alertType = 'overflow_alert';
    } else if (event_type === 'low_battery') {
      newBattery = 11;
      alertTitle = `IoT Node Battery Low (${bin.bin_code})`;
      alertMessage = `Solar telemetry node battery dropped to ${newBattery}% (3.4V). Maintenance inspection recommended.`;
      alertType = 'system';
    } else if (event_type === 'sensor_failure') {
      await pool.query('UPDATE waste_bins SET operational_status = "damaged" WHERE id = ?', [bin.id]);
      alertTitle = `Sensor Failure / Tamper Alert (${bin.bin_code})`;
      alertMessage = `Ultrasonic distance echo loss. Node tagged as Damaged/Offline.`;
      alertType = 'system';
    }

    const newStatusCategory = getStatusCategory(newFill);

    await pool.query(
      `UPDATE waste_bins 
       SET current_fill_level = ?, status_category = ?, last_sensor_update = NOW() 
       WHERE id = ?`,
      [newFill, newStatusCategory, bin.id]
    );

    const rawJson = JSON.stringify({
      sensor_type: 'HC-SR04_Industrial_Probe',
      event: event_type,
      ultrasonic_cm: Math.round(100 - (newFill * 0.9)),
      temperature_c: newTemp,
      battery_v: (3.3 * (newBattery / 100)).toFixed(2),
      injected_test: true,
      timestamp: new Date().toISOString()
    });

    await pool.query(
      `INSERT INTO sensor_readings 
       (bin_id, fill_level, battery_level, signal_strength, reading_timestamp, is_simulated, raw_data_json)
       VALUES (?, ?, ?, 88, NOW(), TRUE, ?)`,
      [bin.id, newFill, newBattery, rawJson]
    );

    // Notify Admins
    const [admins] = await pool.query('SELECT id FROM users WHERE role = "admin"');
    for (const a of admins) {
      await pool.query(
        `INSERT INTO notifications (user_id, title, message, type, related_entity_type, related_entity_id)
         VALUES (?, ?, ?, ?, 'bin', ?)`,
        [a.id, alertTitle, alertMessage, alertType, bin.id]
      );
    }

    // Log Activity
    await pool.query(
      `INSERT INTO activity_logs (user_id, user_name, action, details, ip_address)
       VALUES (?, ?, 'FAULT_SIMULATION_INJECTED', ?, '127.0.0.1')`,
      [req.user.id, req.user.full_name, `Injected ${event_type} on ${bin.bin_code}`]
    );

    return res.status(200).json({
      success: true,
      message: `Simulated anomaly '${event_type}' injected into ${bin.bin_code}. Alert dispatched to monitoring feed.`,
      bin_id,
      event_type
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Configure simulation cycle interval dynamically
 * POST /api/monitoring/simulation-config
 */
const updateSimulationConfig = (req, res) => {
  const { interval_seconds } = req.body;
  const interval = parseInt(interval_seconds, 10);

  if (isNaN(interval) || interval < 0) {
    return res.status(400).json({ success: false, message: 'Valid interval seconds required.' });
  }

  if (interval === 0) {
    stopSimulationCron();
    return res.status(200).json({ success: true, message: 'Telemetry simulation paused.' });
  }

  startSimulationCron(interval);
  return res.status(200).json({
    success: true,
    message: `Telemetry simulation interval set to ${interval} seconds.`
  });
};

module.exports = {
  getLiveTelemetry,
  injectFaultOrEvent,
  updateSimulationConfig
};
