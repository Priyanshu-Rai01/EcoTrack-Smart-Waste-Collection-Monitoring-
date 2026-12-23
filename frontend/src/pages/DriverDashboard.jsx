import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import FillProgressBar from '../components/FillProgressBar';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';
import Modal from '../components/Modal';
import {
  Truck,
  CheckCircle,
  Clock,
  MapPin,
  CalendarCheck,
  AlertTriangle,
  Play,
  CheckSquare,
  Navigation,
  RefreshCw
} from 'lucide-react';

const DriverDashboard = () => {
  const { user, refreshUser } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [statusLoading, setStatusLoading] = useState(false);
  const [completeModal, setCompleteModal] = useState(null);
  const [completionNotes, setCompletionNotes] = useState('');
  const [availability, setAvailability] = useState(user?.driver_availability || 'available');

  const fetchDriverData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/tasks');
      if (res.success) {
        setTasks(res.tasks || []);
      }
    } catch (err) {
      setError('Failed to fetch assigned tasks: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDriverData();
  }, [fetchDriverData]);

  const handleUpdateStatus = async (taskId, newStatus, notes = '') => {
    try {
      setStatusLoading(true);
      setError('');
      const res = await api.patch(`/tasks/${taskId}/status`, {
        status: newStatus,
        notes: notes || undefined
      });
      if (res.success) {
        setSuccess(`Task marked as ${newStatus}. All metrics synchronized.`);
        setCompleteModal(null);
        setCompletionNotes('');
        fetchDriverData();
      }
    } catch (err) {
      setError('Failed to update task status: ' + err.message);
    } finally {
      setStatusLoading(false);
    }
  };

  const handleToggleAvailability = async (newStatus) => {
    try {
      if (user?.driver_id) {
        await api.put(`/drivers/${user.driver_id}`, { availability_status: newStatus });
        setAvailability(newStatus);
        setSuccess(`Availability status updated to ${newStatus}.`);
        refreshUser();
      }
    } catch (err) {
      setError('Failed to update availability: ' + err.message);
    }
  };

  if (loading) return <LoadingSpinner message="Loading Driver Operations Portal..." />;

  const pendingTasks = tasks.filter(t => t.status === 'Pending');
  const inProgressTasks = tasks.filter(t => t.status === 'In Progress');
  const completedTasks = tasks.filter(t => t.status === 'Completed');

  return (
    <div>
      {/* Header Banner */}
      <div
        className="card"
        style={{
          background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
          color: 'white',
          padding: '2rem',
          borderRadius: '16px',
          marginBottom: '2rem',
          boxShadow: 'var(--shadow-md)'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <span style={{ fontSize: '0.8125rem', textTransform: 'uppercase', letterSpacing: '0.05em', opacity: 0.9, fontWeight: 600 }}>
              Collection Field Operations
            </span>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, marginTop: '0.25rem' }}>
              Driver Portal: {user?.full_name}
            </h1>
            <p style={{ opacity: 0.9, fontSize: '0.9375rem', maxWidth: '600px', marginTop: '0.5rem' }}>
              Execute assigned collection routes, record fill levels, and report bin conditions in real time.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            {/* Availability selector */}
            <div style={{ backgroundColor: 'rgba(255,255,255,0.15)', padding: '0.4rem 0.75rem', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>Status:</span>
              <select
                value={availability}
                onChange={(e) => handleToggleAvailability(e.target.value)}
                style={{
                  backgroundColor: 'white',
                  color: '#0f172a',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '0.3rem 0.6rem',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <option value="available">Available</option>
                <option value="on_duty">On Duty</option>
                <option value="off_duty">Off Duty</option>
              </select>
            </div>

            <Link to="/map" className="btn" style={{ backgroundColor: 'white', color: '#0369a1', fontWeight: 600 }}>
              <Navigation size={16} /> Open Route Map
            </Link>
          </div>
        </div>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
      {success && <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />}

      {/* KPI Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
        <div className="card" style={{ borderLeft: '4px solid #f97316' }}>
          <p style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-muted)' }}>Assigned Pending</p>
          <h3 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#f97316', margin: '0.25rem 0' }}>
            {pendingTasks.length}
          </h3>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Awaiting pickup</p>
        </div>

        <div className="card" style={{ borderLeft: '4px solid #0284c7' }}>
          <p style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-muted)' }}>In Progress</p>
          <h3 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0284c7', margin: '0.25rem 0' }}>
            {inProgressTasks.length}
          </h3>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Currently on route</p>
        </div>

        <div className="card" style={{ borderLeft: '4px solid #10b981' }}>
          <p style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-muted)' }}>Completed Today</p>
          <h3 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#10b981', margin: '0.25rem 0' }}>
            {completedTasks.length}
          </h3>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Cleared & verified</p>
        </div>

        <div className="card" style={{ borderLeft: '4px solid #8b5cf6' }}>
          <p style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-muted)' }}>Assigned Vehicle</p>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0.4rem 0' }}>
            {tasks[0]?.registration_number || 'KA-01-WM-1001'}
          </h3>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{tasks[0]?.vehicle_type || 'Compactor Truck'}</p>
        </div>
      </div>

      {/* Active Tasks Feed */}
      <div className="card" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <div>
            <h3 style={{ fontWeight: 800, fontSize: '1.125rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CalendarCheck size={20} color="var(--primary)" /> Today's Assigned Collection Stops
            </h3>
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>Stops prioritized by fill level and municipal urgency</p>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={fetchDriverData}>
            <RefreshCw size={14} /> Refresh Tasks
          </button>
        </div>

        {tasks.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
            <CheckCircle size={44} color="#10b981" style={{ margin: '0 auto 0.75rem', opacity: 0.8 }} />
            <p style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-primary)' }}>No pending tasks assigned!</p>
            <p style={{ fontSize: '0.875rem' }}>All waste bins on your route are currently cleared.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {tasks.map(task => (
              <div
                key={task.id}
                style={{
                  padding: '1.25rem',
                  backgroundColor: 'var(--bg-main)',
                  borderRadius: '12px',
                  border: `1px solid ${task.status === 'In Progress' ? '#0284c7' : 'var(--border-color)'}`,
                  boxShadow: task.status === 'In Progress' ? '0 0 0 2px rgba(2, 132, 199, 0.2)' : 'none'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontWeight: 800, color: 'var(--primary)' }}>{task.task_code}</span>
                      <StatusBadge status={task.status} type="task" />
                      <span style={{
                        padding: '0.15rem 0.5rem',
                        borderRadius: '9999px',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        backgroundColor: task.priority === 'Urgent' ? '#fee2e2' : '#f1f5f9',
                        color: task.priority === 'Urgent' ? '#b91c1c' : '#475569'
                      }}>
                        {task.priority} Priority
                      </span>
                    </div>
                    <h4 style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: '0.35rem' }}>
                      {task.bin_name} ({task.bin_code})
                    </h4>
                    <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.2rem' }}>
                      <MapPin size={14} color="var(--text-muted)" /> {task.area_address}
                    </p>
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    {task.status === 'Pending' && (
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => handleUpdateStatus(task.id, 'In Progress')}
                        disabled={statusLoading}
                      >
                        <Play size={14} /> Start Route
                      </button>
                    )}

                    {task.status === 'In Progress' && (
                      <button
                        className="btn btn-sm"
                        style={{ backgroundColor: '#10b981', color: 'white' }}
                        onClick={() => setCompleteModal(task)}
                        disabled={statusLoading}
                      >
                        <CheckSquare size={14} /> Mark Completed
                      </button>
                    )}

                    <Link to={`/bins/${task.bin_id}`} className="btn btn-secondary btn-sm">
                      Bin Telemetry
                    </Link>
                  </div>
                </div>

                {/* Fill level progress & notes */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-color)' }}>
                  <div>
                    <FillProgressBar level={task.current_fill_level} height={6} />
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                    <span>Scheduled for: </span>
                    <strong style={{ color: 'var(--text-primary)' }}>
                      {new Date(task.scheduled_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </strong>
                    {task.notes && <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>Note: {task.notes}</p>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Completion Confirmation Modal */}
      <Modal
        isOpen={!!completeModal}
        onClose={() => setCompleteModal(null)}
        title={`Complete Collection: ${completeModal?.task_code}`}
        maxWidth="500px"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setCompleteModal(null)}>Cancel</button>
            <button
              className="btn btn-primary"
              style={{ backgroundColor: '#10b981' }}
              onClick={() => handleUpdateStatus(completeModal.id, 'Completed', completionNotes)}
              disabled={statusLoading}
            >
              {statusLoading ? 'Processing Transaction...' : 'Confirm & Reset Bin'}
            </button>
          </>
        }
      >
        {completeModal && (
          <div>
            <div style={{ padding: '0.875rem', backgroundColor: '#ecfdf5', borderRadius: '8px', border: '1px solid #a7f3d0', marginBottom: '1rem' }}>
              <p style={{ fontWeight: 700, color: '#065f46', fontSize: '0.875rem' }}>
                ✓ Atomic Database Synchronization
              </p>
              <p style={{ fontSize: '0.8125rem', color: '#047857', marginTop: '0.25rem' }}>
                Confirming completion will immediately reset <strong>{completeModal.bin_code}</strong> fill level to <strong>0%</strong>, log the collected waste volume in <code>collection_history</code>, and resolve linked citizen complaints.
              </p>
            </div>

            <div className="form-group">
              <label className="form-label">Driver Collection Notes (Optional)</label>
              <textarea
                className="form-textarea"
                rows={3}
                placeholder="e.g. Bin cleared without incident, area washed, lid checked."
                value={completionNotes}
                onChange={(e) => setCompletionNotes(e.target.value)}
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default DriverDashboard;
