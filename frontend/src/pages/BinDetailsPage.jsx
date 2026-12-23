import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import FillProgressBar from '../components/FillProgressBar';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ArrowLeft, MapPin, Zap, Calendar, Activity, Trash2 } from 'lucide-react';

const BinDetailsPage = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [simulating, setSimulating] = useState(false);

  const fetchBin = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/bins/${id}`);
      if (res.success) setData(res);
    } catch (err) {
      setError('Failed to load bin details: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchBin(); }, [id]);

  const handleSimulate = async () => {
    try {
      setSimulating(true);
      await api.post(`/bins/${id}/simulate`, {});
      setSuccess('Sensor telemetry updated.');
      fetchBin();
    } catch (err) {
      setError('Simulation failed.');
    } finally {
      setSimulating(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (error && !data) return (
    <div>
      <button className="btn btn-secondary" onClick={() => navigate(-1)} style={{ marginBottom: '1rem' }}>
        <ArrowLeft size={16} /> Back
      </button>
      <AlertBanner type="error" message={error} />
    </div>
  );
  if (!data) return null;

  const { bin, readings, task_history } = data;

  const chartData = readings?.map(r => ({
    time: new Date(r.reading_timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    fill: r.fill_level,
    battery: r.battery_level
  })) || [];

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)}><ArrowLeft size={16} /> Back</button>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>{bin.bin_name}</h1>
            <span style={{ fontWeight: 700, color: 'var(--primary)', fontSize: '0.875rem', padding: '0.25rem 0.625rem', backgroundColor: 'var(--primary-light)', borderRadius: '6px' }}>{bin.bin_code}</span>
            <StatusBadge status={bin.status_category} type="bin" />
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <MapPin size={14} /> {bin.area_address}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <Link to={`/map?bin=${id}`} className="btn btn-secondary btn-sm"><MapPin size={15} /> View on Map</Link>
          {user?.role !== 'user' && (
            <button className="btn btn-secondary btn-sm" onClick={handleSimulate} disabled={simulating}>
              <Zap size={15} color="#f59e0b" /> {simulating ? 'Simulating...' : 'Trigger Sensor'}
            </button>
          )}
        </div>
      </div>

      {success && <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />}
      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}

      {/* Info Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
        {/* Sensor Panel */}
        <div className="card" style={{ borderLeft: `4px solid ${bin.status_category === 'Overflowing' ? '#ef4444' : bin.status_category === 'Collection Required' ? '#f97316' : '#059669'}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <Activity size={18} color="var(--primary)" />
            <h3 style={{ fontWeight: 700, fontSize: '1rem' }}>Live Sensor Status</h3>
            <span style={{ fontSize: '0.7rem', backgroundColor: '#ecfdf5', color: '#059669', padding: '0.125rem 0.5rem', borderRadius: '4px', fontWeight: 600 }}>SIMULATED</span>
          </div>
          <div style={{ marginBottom: '1rem' }}>
            <FillProgressBar level={bin.current_fill_level} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.875rem' }}>
            <div>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Fill Level</p>
              <p style={{ fontWeight: 700, fontSize: '1.25rem' }}>{bin.current_fill_level}%</p>
            </div>
            <div>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Capacity</p>
              <p style={{ fontWeight: 700 }}>{bin.capacity_liters} L</p>
            </div>
            <div>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Bin Type</p>
              <p style={{ fontWeight: 600 }}>{bin.bin_type}</p>
            </div>
            <div>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Status</p>
              <p style={{ fontWeight: 600 }}>{bin.operational_status}</p>
            </div>
          </div>
        </div>

        {/* Details Panel */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <Trash2 size={18} color="var(--primary)" />
            <h3 style={{ fontWeight: 700, fontSize: '1rem' }}>Bin Details</h3>
          </div>
          <div style={{ display: 'grid', gap: '0.75rem', fontSize: '0.875rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Schedule</span>
              <span style={{ fontWeight: 600 }}>{bin.collection_schedule}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Installed</span>
              <span style={{ fontWeight: 600 }}>{bin.installation_date ? new Date(bin.installation_date).toLocaleDateString() : 'N/A'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Coordinates</span>
              <span style={{ fontWeight: 600, fontSize: '0.75rem' }}>{parseFloat(bin.latitude).toFixed(4)}, {parseFloat(bin.longitude).toFixed(4)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Last Update</span>
              <span style={{ fontWeight: 600, fontSize: '0.8125rem' }}>{new Date(bin.last_sensor_update).toLocaleString()}</span>
            </div>
            {bin.active_task_code && (
              <div style={{ padding: '0.625rem', backgroundColor: '#f0f9ff', borderRadius: '8px', border: '1px solid #bae6fd' }}>
                <p style={{ fontSize: '0.75rem', fontWeight: 600, color: '#0369a1' }}>Active Task: {bin.active_task_code}</p>
                <p style={{ fontSize: '0.75rem', color: '#0369a1' }}>Driver: {bin.assigned_driver_name || 'Unassigned'}</p>
              </div>
            )}
          </div>
        </div>

        {/* Map embed mini */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <MapPin size={18} color="var(--primary)" />
            <h3 style={{ fontWeight: 700, fontSize: '1rem' }}>Location Preview</h3>
          </div>
          <div style={{ height: '180px', backgroundColor: '#f1f5f9', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '0.5rem' }}>
            <MapPin size={32} color="var(--primary)" />
            <p style={{ fontWeight: 600, fontSize: '0.875rem' }}>{parseFloat(bin.latitude).toFixed(6)}, {parseFloat(bin.longitude).toFixed(6)}</p>
            <Link to={`/map?bin=${id}`} className="btn btn-primary btn-sm">Open Full Map</Link>
          </div>
        </div>
      </div>

      {/* Sensor Reading History Chart */}
      {chartData.length > 1 && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '1.25rem' }}>Fill Level History (Latest {chartData.length} Readings)</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
              <XAxis dataKey="time" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} unit="%" />
              <Tooltip contentStyle={{ borderRadius: '8px', fontSize: '0.875rem' }} />
              <Line type="monotone" dataKey="fill" name="Fill Level %" stroke="#059669" strokeWidth={2} dot={false} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Task History */}
      {task_history && task_history.length > 0 && (
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <Calendar size={18} color="var(--primary)" />
            <h3 style={{ fontWeight: 700, fontSize: '1rem' }}>Collection Task History</h3>
          </div>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Task Code</th>
                  <th>Driver</th>
                  <th>Vehicle</th>
                  <th>Scheduled</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {task_history.map(t => (
                  <tr key={t.id}>
                    <td style={{ fontWeight: 600 }}>{t.task_code}</td>
                    <td>{t.driver_name || 'Unassigned'}</td>
                    <td>{t.registration_number || 'N/A'}</td>
                    <td style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>{new Date(t.scheduled_date).toLocaleDateString()}</td>
                    <td><StatusBadge status={t.status} type="task" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default BinDetailsPage;
