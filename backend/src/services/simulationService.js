const { pool } = require('../config/db');
const { getStatusCategory, checkAndTriggerBinAlert } = require('./alertService');

let intervalId = null;

/**
 * Simulate sensor reading for a single bin
 */
const simulateBin = async (binId, specificFillLevel = null) => {
  const [bins] = await pool.query('SELECT * FROM waste_bins WHERE id = ?', [binId]);
  if (bins.length === 0) {
    throw new Error(`Bin with ID ${binId} not found`);
  }

  const bin = bins[0];
  let newFill;

  if (specificFillLevel !== null && specificFillLevel !== undefined) {
    newFill = Math.max(0, Math.min(100, parseInt(specificFillLevel, 10)));
  } else {
    // Random increment between 5% and 20%, maxing out at 100%
    const delta = Math.floor(Math.random() * 16) + 5;
    newFill = Math.min(100, bin.current_fill_level + delta);
  }

  const newStatusCategory = getStatusCategory(newFill);
  const batteryLevel = Math.floor(Math.random() * 15) + 85; // 85-100%
  const signalStrength = Math.floor(Math.random() * 20) + 75; // 75-95 dBm
  const ultrasonicDistanceCm = Math.round(100 - (newFill * 0.9)); // Inverse distance calculation
  const temperatureC = (24 + Math.random() * 8).toFixed(1);

  const rawJson = JSON.stringify({
    sensor_type: 'HC-SR04_Ultrasonic',
    ultrasonic_cm: ultrasonicDistanceCm,
    temperature_c: parseFloat(temperatureC),
    battery_v: (3.3 * (batteryLevel / 100)).toFixed(2),
    timestamp: new Date().toISOString()
  });

  // Update bin
  await pool.query(
    `UPDATE waste_bins 
     SET current_fill_level = ?, 
         status_category = ?, 
         last_sensor_update = NOW() 
     WHERE id = ?`,
    [newFill, newStatusCategory, bin.id]
  );

  // Insert sensor reading
  await pool.query(
    `INSERT INTO sensor_readings 
     (bin_id, fill_level, battery_level, signal_strength, reading_timestamp, is_simulated, raw_data_json)
     VALUES (?, ?, ?, ?, NOW(), TRUE, ?)`,
    [bin.id, newFill, batteryLevel, signalStrength, rawJson]
  );

  const updatedBin = {
    ...bin,
    current_fill_level: newFill,
    status_category: newStatusCategory,
    last_sensor_update: new Date()
  };

  // Check alert condition
  await checkAndTriggerBinAlert(updatedBin);

  return updatedBin;
};

/**
 * Simulate drift for active collection vehicles (GPS simulation)
 */
const simulateVehicleLocations = async () => {
  try {
    const [vehicles] = await pool.query(
      `SELECT id, current_latitude, current_longitude, current_status 
       FROM vehicles 
       WHERE current_status IN ('active', 'on_route') AND current_latitude IS NOT NULL`
    );

    for (const v of vehicles) {
      // Small simulated GPS jitter/movement ~ 50 to 150 meters
      const latOffset = (Math.random() - 0.5) * 0.003;
      const lngOffset = (Math.random() - 0.5) * 0.003;
      const newLat = parseFloat(v.current_latitude) + latOffset;
      const newLng = parseFloat(v.current_longitude) + lngOffset;

      await pool.query(
        `UPDATE vehicles 
         SET current_latitude = ?, 
             current_longitude = ?, 
             last_location_update = NOW() 
         WHERE id = ?`,
        [newLat, newLng, v.id]
      );
    }
  } catch (err) {
    console.error('[Simulation] Vehicle location update error:', err.message);
  }
};

/**
 * Run one simulation cycle across all active bins
 */
const simulateAllBins = async () => {
  try {
    const [bins] = await pool.query(
      `SELECT * FROM waste_bins WHERE operational_status = 'active'`
    );

    for (const bin of bins) {
      // Only advance fill level on some bins to create natural variance
      if (Math.random() > 0.4) {
        let delta;
        if (bin.current_fill_level >= 100) {
          delta = 0; // Already overflowing
        } else if (bin.current_fill_level >= 80) {
          delta = Math.random() > 0.6 ? Math.floor(Math.random() * 8) + 1 : 0;
        } else {
          delta = Math.floor(Math.random() * 12) + 2;
        }

        const newFill = Math.min(100, bin.current_fill_level + delta);
        if (newFill !== bin.current_fill_level) {
          const newStatusCategory = getStatusCategory(newFill);
          const batteryLevel = Math.floor(Math.random() * 15) + 85;
          const signalStrength = Math.floor(Math.random() * 20) + 75;
          const ultrasonicCm = Math.round(100 - (newFill * 0.9));

          const rawJson = JSON.stringify({
            sensor_type: 'HC-SR04_Ultrasonic',
            ultrasonic_cm: ultrasonicCm,
            temperature_c: +(25 + Math.random() * 6).toFixed(1),
            battery_v: (3.3 * (batteryLevel / 100)).toFixed(2),
            timestamp: new Date().toISOString()
          });

          await pool.query(
            `UPDATE waste_bins 
             SET current_fill_level = ?, status_category = ?, last_sensor_update = NOW() 
             WHERE id = ?`,
            [newFill, newStatusCategory, bin.id]
          );

          await pool.query(
            `INSERT INTO sensor_readings 
             (bin_id, fill_level, battery_level, signal_strength, reading_timestamp, is_simulated, raw_data_json)
             VALUES (?, ?, ?, ?, NOW(), TRUE, ?)`,
            [bin.id, newFill, batteryLevel, signalStrength, rawJson]
          );

          await checkAndTriggerBinAlert({
            ...bin,
            current_fill_level: newFill,
            status_category: newStatusCategory
          });
        }
      }
    }

    // Also update vehicle GPS drift
    await simulateVehicleLocations();

    return { success: true, message: `Simulated update for ${bins.length} bins completed` };
  } catch (error) {
    console.error('[Simulation Error]:', error.message);
    throw error;
  }
};

/**
 * Start periodic automated simulation background runner
 */
const startSimulationCron = (intervalSeconds = 30) => {
  if (intervalId) {
    clearInterval(intervalId);
  }

  if (intervalSeconds <= 0) {
    console.log('[Simulation] Automated simulation disabled by configuration');
    return;
  }

  console.log(`[Simulation] Automated sensor & vehicle simulation started (every ${intervalSeconds}s)`);
  intervalId = setInterval(async () => {
    try {
      await simulateAllBins();
    } catch (err) {
      console.error('[Simulation] Periodic runner failure:', err.message);
    }
  }, intervalSeconds * 1000);
};

const stopSimulationCron = () => {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
    console.log('[Simulation] Automated simulation stopped');
  }
};

module.exports = {
  simulateBin,
  simulateAllBins,
  simulateVehicleLocations,
  startSimulationCron,
  stopSimulationCron
};
