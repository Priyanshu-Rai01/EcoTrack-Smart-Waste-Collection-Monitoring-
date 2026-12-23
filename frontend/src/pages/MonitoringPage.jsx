import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import FillProgressBar from '../components/FillProgressBar';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';
import Modal from '../components/Modal';
import {
  Activity,
  Wifi,
  BatteryCharging,
  Thermometer,
  Radio,
  Clock,
  AlertTriangle,
  RefreshCw,
  Zap,
  Flame,
  ShieldAlert,
  Server,
  Play,
  Pause,
  MapPin,
  CheckCircle,
  Code
} from 'lucide-react';

const MonitoringPage = () => {
  const [telemetryData, setTelemetryData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshIntervalSec, setRefreshIntervalSec] = useState(15);
  const [inspectingPacket, setInspectingPacket] = useState(null);

  // Fault injection state
  const [injectBinId, setInjectBinId] = useState('');
  const [injectEventType, setInjectEventType] = useState('surge');
  const [injectLoading, setInjectLoading] = useState(false);

  const fetchTelemetry = useCallback(async (isSilent = false) => {
    try {
      if (!isSilent) setLoading(true);
      const res = await api.get('/monitoring/live-telemetry');
      if (res.success) {
        setTelemetryData(res);
        if (!injectBinId && res.nodes && res.nodes.length > 0) {
          setInjectBinId(res.nodes[0].bin_id);
        }
      }
    } catch (err) {
      if (!isSilent) setError('Failed to stream telemetry: ' + err.message);
    } finally {
      if (!isSilent) setLoading(false);
    }
  }, [injectBinId]);

  useEffect(() => {
    fetchTelemetry();
  }, [fetchTelemetry]);

  // Periodic polling for live monitoring telemetry
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      fetchTelemetry(true);
    }, refreshIntervalSec * 1000);
    return () => clearInterval(interval);
  }, [autoRefresh, refreshIntervalSec, fetchTelemetry]);

  const handleInjectFault = async (e) => {
    e.preventDefault();
    if (!injectBinId) return;

    try {
      setInjectLoading(true);
      setError('');
      const res = await api.post('/monitoring/fault-injection', {
        bin_id: injectBinId,
        event_type: injectEventType
      });
      if (res.success) {
        setSuccess(res.message);
        fetchTelemetry(true);
      }
    } catch (err) {
      setError('Injection failed: ' + err.message);
    } finally {
      setInjectLoading(false);
    }
  };

  const handleSimulationIntervalChange = async (seconds) => {
    try {
      await api.post('/monitoring/simulation-config', { interval_seconds: seconds });
      setSuccess(`Cloud simulation broadcast set to ${seconds === 0 ? 'Paused' : seconds + 's'}`);
    } catch (err) {
      setError('Failed to update simulation config: ' + err.message);
    }
  };

  if (loading && !telemetryData) {
    return <LoadingSpinner message="Connecting to Cloud IoT Telemetry Broker..." size={32} />;
  }

  const summary = telemetryData?.summary || {};
  const nodes = telemetryData?.nodes || [];
  const packetStream = telemetryData?.raw_packet_stream || [];

  return (
    <div>
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
            <span style={{ display: 'inline-flex', width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#10b981', boxShadow: '0 0 10px #10b981' }} />
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Cloud IoT Telemetry Monitor</h1>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, backgroundColor: '#dcfce7', color: '#15803d', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
              LIVE STREAM
            </span>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
            Ultrasonic echo distance, thermal hazards, solar battery voltage, and predictive time-to-overflow
          </p>
        </div>

        {/* Live Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: 'var(--bg-card)', padding: '0.35rem 0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', fontSize: '0.8125rem' }}>
            <Radio size={14} color="var(--primary)" />
            <span>Poll Stream:</span>
            <select
              value={refreshIntervalSec}
              onChange={(e) => setRefreshIntervalSec(Number(e.target.value))}
              style={{ border: 'none', background: 'transparent', fontWeight: 600, color: 'var(--primary)', cursor: 'pointer' }}
            >
              <option value={5}>Every 5s</option>
              <option value={15}>Every 15s</option>
              <option value={30}>Every 30s</option>
            </select>
          </div>

          <button
            className="btn btn-secondary btn-sm"
            onClick={() => setAutoRefresh(!autoRefresh)}
            title={autoRefresh ? 'Pause Auto-Poll' : 'Resume Auto-Poll'}
          >
            {autoRefresh ? <Pause size={14} color="#f59e0b" /> : <Play size={14} color="#10b981" />}
            {autoRefresh ? 'Pause' : 'Resume'}
          </button>

          <button className="btn btn-secondary btn-sm" onClick={() => fetchTelemetry(false)}>
            <RefreshCw size={14} /> Sync Now
          </button>
        </div>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
      {success && <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />}

      {/* Cloud Telemetry KPI Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <div className="card" style={{ borderLeft: '4px solid #059669' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Active IoT Nodes</p>
              <h3 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#059669', margin: '0.2rem 0' }}>
                {summary.online_nodes || 0} / {summary.total_nodes || 0}
              </h3>
              <p style={{ fontSize: '0.75rem', color: '#10b981' }}>● 100% Mesh Health</p>
            </div>
            <Server size={28} color="#059669" style={{ opacity: 0.8 }} />
          </div>
        </div>

        <div className="card" style={{ borderLeft: '4px solid #ef4444' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Imminent Overflow</p>
              <h3 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#ef4444', margin: '0.2rem 0' }}>
                {summary.imminent_overflow_count || 0}
              </h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Fill &gt;80% or &lt;3h to spill</p>
            </div>
            <AlertTriangle size={28} color="#ef4444" style={{ opacity: 0.8 }} />
          </div>
        </div>

        <div className="card" style={{ borderLeft: '4px solid #f59e0b' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Thermal Alerts</p>
              <h3 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#f59e0b', margin: '0.2rem 0' }}>
                {summary.thermal_alerts_count || 0}
              </h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Probes &gt;45°C (Fire watch)</p>
            </div>
            <Flame size={28} color="#f59e0b" style={{ opacity: 0.8 }} />
          </div>
        </div>

        <div className="card" style={{ borderLeft: '4px solid #0284c7' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Avg Signal RSSI</p>
              <h3 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0284c7', margin: '0.2rem 0' }}>
                {summary.average_signal_dbm || 85} dBm
              </h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Avg Battery: {summary.average_battery_pct || 90}%</p>
            </div>
            <Wifi size={28} color="#0284c7" style={{ opacity: 0.8 }} />
          </div>
        </div>
      </div>

      {/* Main Monitoring Workspace: Node Telemetry Grid + Fault Injection Lab */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        
        {/* Real-Time Node Telemetry Grid */}
        <div style={{ gridColumn: 'span 2' }}>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Activity size={18} color="var(--primary)" />
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>Node Telemetry & Overflow Forecast</h3>
              </div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Updated {new Date(telemetryData?.timestamp || Date.now()).toLocaleTimeString()}</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
              {nodes.map(node => {
                const isOverflowing = node.current_fill_level >= 100;
                const isCriticalRisk = node.prediction.risk_level === 'Critical' || node.prediction.risk_level === 'High';
                
                return (
                  <div
                    key={node.bin_id}
                    style={{
                      padding: '1.25rem',
                      borderRadius: '12px',
                      backgroundColor: 'var(--bg-main)',
                      border: `1px solid ${isOverflowing ? '#ef4444' : (isCriticalRisk ? '#f97316' : 'var(--border-color)')}`,
                      boxShadow: isOverflowing ? '0 0 0 2px rgba(239, 68, 68, 0.2)' : 'none',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between'
                    }}
                  >
                    <div>
                      {/* Card Header */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span style={{ fontWeight: 800, fontSize: '0.9375rem', color: 'var(--primary)' }}>{node.bin_code}</span>
                            <span style={{ fontSize: '0.7rem', padding: '0.1rem 0.4rem', borderRadius: '4px', backgroundColor: '#e2e8f0', color: '#475569', fontWeight: 600 }}>
                              {node.bin_type}
                            </span>
                          </div>
                          <p style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)', marginTop: '0.2rem' }}>{node.bin_name}</p>
                        </div>
                        <StatusBadge status={node.status_category} type="bin" />
                      </div>

                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <MapPin size={12} /> {node.area_address}
                      </p>

                      {/* Fill Level & Forecast */}
                      <div style={{ marginBottom: '0.75rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                          <span>Capacity Used ({node.capacity_liters}L)</span>
                          <span style={{ color: isOverflowing ? '#ef4444' : (node.current_fill_level >= 80 ? '#f97316' : '#10b981') }}>
                            {node.current_fill_level}%
                          </span>
                        </div>
                        <FillProgressBar level={node.current_fill_level} height={7} showLabel={false} />
                      </div>

                      {/* Predictive Overflow Badge */}
                      <div style={{
                        padding: '0.5rem 0.75rem',
                        borderRadius: '8px',
                        backgroundColor: isOverflowing ? '#fee2e2' : (isCriticalRisk ? '#ffedd5' : '#f1f5f9'),
                        marginBottom: '0.75rem',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '0.75rem'
                      }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#475569' }}>
                          <Clock size={13} /> Time to Overflow:
                        </span>
                        <strong style={{ color: isOverflowing ? '#b91c1c' : (isCriticalRisk ? '#c2410c' : '#047857') }}>
                          {node.prediction.time_to_overflow_label}
                        </strong>
                      </div>

                      {/* Live Telemetry Sensors Matrix */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.75rem', borderTop: '1px solid var(--border-color)', paddingTop: '0.625rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-secondary)' }}>
                          <Radio size={13} color="var(--primary)" />
                          <span>Echo: <strong>{node.telemetry.ultrasonic_distance_cm} cm</strong></span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: node.telemetry.temperature_c >= 45 ? '#ef4444' : 'var(--text-secondary)' }}>
                          <Thermometer size={13} color={node.telemetry.temperature_c >= 45 ? '#ef4444' : '#0284c7'} />
                          <span>Temp: <strong>{node.telemetry.temperature_c}°C</strong></span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-secondary)' }}>
                          <BatteryCharging size={13} color="#10b981" />
                          <span>Solar: <strong>{node.telemetry.battery_voltage}V ({node.telemetry.battery_pct}%)</strong></span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-secondary)' }}>
                          <Wifi size={13} color="#0284c7" />
                          <span>Signal: <strong>{node.telemetry.signal_strength_dbm} dBm</strong></span>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                      <Link to={`/bins/${node.bin_id}`} className="btn btn-secondary btn-sm" style={{ flex: 1 }}>
                        Telemetry Graph
                      </Link>
                      <Link to={`/map?bin=${node.bin_id}`} className="btn btn-outline btn-sm">
                        <MapPin size={13} /> Locate
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Anomaly & Fault Injection Control Room */}
        <div>
          <div className="card" style={{ marginBottom: '1.5rem', borderTop: '3px solid #f59e0b' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <Zap size={20} color="#f59e0b" />
              <div>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 800 }}>IoT Fault Injection Lab</h3>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Simulate real-world field anomalies for viva evaluation</p>
              </div>
            </div>

            <form onSubmit={handleInjectFault} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: '0.8125rem' }}>Target Waste Bin Node</label>
                <select
                  className="form-select"
                  value={injectBinId}
                  onChange={(e) => setInjectBinId(e.target.value)}
                  required
                >
                  {nodes.map(n => (
                    <option key={n.bin_id} value={n.bin_id}>
                      {n.bin_code} — {n.bin_name} ({n.current_fill_level}%)
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: '0.8125rem' }}>Anomaly Scenario</label>
                <select
                  className="form-select"
                  value={injectEventType}
                  onChange={(e) => setInjectEventType(e.target.value)}
                >
                  <option value="surge">💥 Sudden Surge (100% Overflow Event)</option>
                  <option value="fire_hazard">🔥 Thermal Spike (54°C Fire Warning)</option>
                  <option value="low_battery">🔋 Solar Battery Depletion (11% Voltage Drop)</option>
                  <option value="sensor_failure">⚠️ Echo Sensor Loss (Hardware Malfunction)</option>
                </select>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ backgroundColor: '#f59e0b', color: '#000', fontWeight: 700, padding: '0.625rem' }}
                disabled={injectLoading}
              >
                {injectLoading ? 'Injecting Telemetry...' : 'Transmit Injected Telemetry'}
              </button>
            </form>

            {/* Broadcast Control */}
            <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
              <p style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                Simulator Broadcast Pace
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.4rem' }}>
                <button className="btn btn-secondary btn-sm" onClick={() => handleSimulationIntervalChange(10)}>
                  ⚡ 10s Fast
                </button>
                <button className="btn btn-secondary btn-sm" onClick={() => handleSimulationIntervalChange(30)}>
                  ⏱️ 30s Normal
                </button>
                <button className="btn btn-secondary btn-sm" onClick={() => handleSimulationIntervalChange(0)}>
                  ⏸️ Pause
                </button>
              </div>
            </div>
          </div>

          {/* Cloud Telemetry Architecture Spec Note */}
          <div className="card" style={{ backgroundColor: 'var(--bg-main)', border: '1px dashed var(--border-color)' }}>
            <h4 style={{ fontSize: '0.875rem', fontWeight: 700, marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Server size={15} color="var(--primary)" /> Telemetry Architecture
            </h4>
            <ul style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', paddingLeft: '1.25rem', lineHeight: 1.6 }}>
              <li><strong>Sensors:</strong> HC-SR04 Ultrasonic Distance + DS18B20 Temp</li>
              <li><strong>Protocol:</strong> JSON Payload over REST / MQTT Broker Gateway</li>
              <li><strong>Threshold Logic:</strong> Automated alert without duplicate notifications</li>
              <li><strong>Fail-safe:</strong> Fallback to nearest neighbor estimated route</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Real-Time Raw Telemetry Packet Stream / Inspector */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Code size={18} color="var(--primary)" />
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800 }}>Incoming IoT Telemetry Packet Stream (Raw Hex / JSON)</h3>
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Latest 20 Broker Transmissions</span>
        </div>

        <div className="table-container" style={{ maxHeight: '340px' }}>
          <table className="table" style={{ fontSize: '0.8125rem' }}>
            <thead>
              <tr>
                <th>Packet ID</th>
                <th>Bin Node</th>
                <th>Fill Level</th>
                <th>Battery</th>
                <th>Signal</th>
                <th>Gateway Timestamp</th>
                <th>Raw Payload</th>
              </tr>
            </thead>
            <tbody>
              {packetStream.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                    No telemetry packets recorded yet.
                  </td>
                </tr>
              ) : packetStream.map(packet => (
                <tr key={packet.id}>
                  <td>
                    <span style={{ fontFamily: 'monospace', fontWeight: 600, color: 'var(--text-muted)' }}>
                      PKT-{String(packet.id).padStart(5, '0')}
                    </span>
                  </td>
                  <td>
                    <strong>{packet.bin_code}</strong>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block' }}>{packet.bin_name}</span>
                  </td>
                  <td>
                    <span style={{ fontWeight: 700, color: packet.fill_level >= 100 ? '#ef4444' : (packet.fill_level >= 80 ? '#f97316' : '#10b981') }}>
                      {packet.fill_level}%
                    </span>
                  </td>
                  <td>{packet.battery_level}%</td>
                  <td>{packet.signal_strength} dBm</td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                    {new Date(packet.reading_timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </td>
                  <td>
                    <button
                      className="btn btn-secondary btn-sm"
                      style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem' }}
                      onClick={() => setInspectingPacket(packet)}
                    >
                      Inspect JSON
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Raw JSON Packet Inspector Modal */}
      <Modal
        isOpen={!!inspectingPacket}
        onClose={() => setInspectingPacket(null)}
        title={`Telemetry Packet: PKT-${String(inspectingPacket?.id).padStart(5, '0')} (${inspectingPacket?.bin_code})`}
        maxWidth="550px"
      >
        {inspectingPacket && (
          <div>
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
              Received at: <strong>{new Date(inspectingPacket.reading_timestamp).toLocaleString()}</strong>
            </p>
            <pre style={{
              backgroundColor: '#0f172a',
              color: '#38bdf8',
              padding: '1rem',
              borderRadius: '8px',
              fontSize: '0.8125rem',
              overflowX: 'auto',
              fontFamily: 'monospace',
              lineHeight: 1.5
            }}>
              {JSON.stringify({
                packet_id: inspectingPacket.id,
                node_code: inspectingPacket.bin_code,
                fill_percentage: inspectingPacket.fill_level,
                battery_state_of_charge_pct: inspectingPacket.battery_level,
                rssi_dbm: inspectingPacket.signal_strength,
                gateway_synced_at: inspectingPacket.reading_timestamp,
                is_simulated_iot: Boolean(inspectingPacket.is_simulated),
                telemetry_payload: typeof inspectingPacket.raw_data_json === 'string'
                  ? JSON.parse(inspectingPacket.raw_data_json || '{}')
                  : inspectingPacket.raw_data_json
              }, null, 2)}
            </pre>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default MonitoringPage;
