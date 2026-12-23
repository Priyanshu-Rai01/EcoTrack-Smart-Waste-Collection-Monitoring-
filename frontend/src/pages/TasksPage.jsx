import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import FillProgressBar from '../components/FillProgressBar';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';
import Modal from '../components/Modal';
import { Plus, Edit, MapPin, CalendarCheck, RefreshCw, CheckCircle, Clock, AlertTriangle, Filter } from 'lucide-react';

const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];
const STATUSES = ['Pending', 'In Progress', 'Completed', 'Missed'];
const PRIORITY_COLORS = { Low: '#94a3b8', Medium: '#0284c7', High: '#f59e0b', Urgent: '#ef4444' };

const emptyForm = {
  bin_id: '', assigned_driver_id: '', assigned_vehicle_id: '',
  scheduled_date: new Date().toISOString().slice(0, 16),
  priority: 'Medium', notes: ''
};

const TasksPage = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [tasks, setTasks] = useState([]);
  const [bins, setBins] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [filterStatus, setFilterStatus] = useState('');
  const [filterPriority, setFilterPriority] = useState('');

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState(emptyForm);
  const [formLoading, setFormLoading] = useState(false);

  const [statusModal, setStatusModal] = useState(null);
  const [newStatus, setNewStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [statusLoading, setStatusLoading] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filterStatus) params.append('status', filterStatus);
      if (filterPriority) params.append('priority', filterPriority);

      const [tasksRes, binsRes, driversRes, vehiclesRes] = await Promise.all([
        api.get(`/tasks?${params.toString()}`),
        isAdmin ? api.get('/bins') : Promise.resolve({ success: true, bins: [] }),
        isAdmin ? api.get('/drivers') : Promise.resolve({ success: true, drivers: [] }),
        isAdmin ? api.get('/vehicles') : Promise.resolve({ success: true, vehicles: [] })
      ]);

      if (tasksRes.success) setTasks(tasksRes.tasks || []);
      if (binsRes.success) setBins(binsRes.bins || []);
      if (driversRes.success) setDrivers(driversRes.drivers || []);
      if (vehiclesRes.success) setVehicles(vehiclesRes.vehicles || []);
    } catch (err) {
      setError('Failed to load tasks: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, [filterStatus, filterPriority, isAdmin]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!formData.bin_id) {
      setError('Please select a waste bin for the task.');
      return;
    }
    try {
      setFormLoading(true);
      setError('');
      const body = {
        ...formData,
        assigned_driver_id: formData.assigned_driver_id || null,
        assigned_vehicle_id: formData.assigned_vehicle_id || null
      };
      await api.post('/tasks', body);
      setSuccess('Collection task created successfully.');
      setShowCreateForm(false);
      setFormData(emptyForm);
      fetchData();
    } catch (err) {
      setError(err.message || 'Failed to create task.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleStatusUpdate = async () => {
    if (!newStatus || !statusModal) return;
    try {
      setStatusLoading(true);
      await api.patch(`/tasks/${statusModal.id}/status`, { status: newStatus, notes: statusNote });
      setSuccess(`Task ${statusModal.task_code} status updated to ${newStatus}.`);
      setStatusModal(null);
      setNewStatus('');
      setStatusNote('');
      fetchData();
    } catch (err) {
      setError('Status update failed: ' + err.message);
    } finally {
      setStatusLoading(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  const pendingCount = tasks.filter(t => t.status === 'Pending').length;
  const inProgressCount = tasks.filter(t => t.status === 'In Progress').length;
  const urgentCount = tasks.filter(t => t.priority === 'Urgent').length;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Collection Tasks</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            {tasks.length} tasks · {pendingCount} pending · {inProgressCount} in progress · {urgentCount} urgent
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={fetchData}><RefreshCw size={16} /></button>
          {isAdmin && <button className="btn btn-primary" onClick={() => setShowCreateForm(true)}><Plus size={16} /> Create Task</button>}
        </div>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
      {success && <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />}

      {/* Filters */}
      <div className="card" style={{ padding: '1rem 1.25rem', marginBottom: '1.25rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <Filter size={16} color="var(--text-muted)" />
        <select className="form-select" style={{ width: 'auto' }} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="">All Statuses</option>
          {STATUSES.map(s => <option key={s}>{s}</option>)}
        </select>
        <select className="form-select" style={{ width: 'auto' }} value={filterPriority} onChange={e => setFilterPriority(e.target.value)}>
          <option value="">All Priorities</option>
          {PRIORITIES.map(p => <option key={p}>{p}</option>)}
        </select>
      </div>

      {/* Tasks Table */}
      <div className="table-container">
        <table className="table">
          <thead>
            <tr>
              <th>Task</th>
              <th>Bin / Location</th>
              <th>Fill Level</th>
              <th>Driver / Vehicle</th>
              <th>Scheduled</th>
              <th>Priority</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {tasks.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                  <CalendarCheck size={36} style={{ display: 'block', margin: '0 auto 0.75rem', opacity: 0.3 }} />
                  No collection tasks found.
                </td>
              </tr>
            ) : tasks.map(task => (
              <tr key={task.id}>
                <td>
                  <p style={{ fontWeight: 700, fontSize: '0.875rem' }}>{task.task_code}</p>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>ID #{task.id}</p>
                </td>
                <td>
                  <p style={{ fontWeight: 600, fontSize: '0.875rem' }}>{task.bin_name}</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    <MapPin size={12} /> {task.area_address?.slice(0, 35)}{task.area_address?.length > 35 ? '...' : ''}
                  </div>
                </td>
                <td style={{ minWidth: '120px' }}>
                  <FillProgressBar level={task.current_fill_level} height={5} showLabel={false} />
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{task.current_fill_level}%</span>
                </td>
                <td>
                  <p style={{ fontSize: '0.875rem', fontWeight: 600 }}>{task.driver_name || '—'}</p>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{task.registration_number || 'Unassigned'}</p>
                </td>
                <td style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                  {new Date(task.scheduled_date).toLocaleDateString()}<br />
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{new Date(task.scheduled_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </td>
                <td>
                  <span style={{
                    padding: '0.2rem 0.625rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: 700,
                    backgroundColor: `${PRIORITY_COLORS[task.priority]}20`, color: PRIORITY_COLORS[task.priority]
                  }}>
                    {task.priority}
                  </span>
                </td>
                <td><StatusBadge status={task.status} type="task" /></td>
                <td>
                  {(isAdmin || user?.role === 'driver') && task.status !== 'Completed' && task.status !== 'Missed' && (
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => { setStatusModal(task); setNewStatus(task.status); }}
                    >
                      <Edit size={14} /> Status
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create Task Modal */}
      {isAdmin && (
        <Modal isOpen={showCreateForm} onClose={() => setShowCreateForm(false)} title="Create Collection Task" maxWidth="560px"
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setShowCreateForm(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateTask} disabled={formLoading}>
                {formLoading ? 'Creating...' : 'Create Task'}
              </button>
            </>
          }>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Waste Bin *</label>
              <select className="form-select" value={formData.bin_id} onChange={e => setFormData(p => ({ ...p, bin_id: e.target.value }))}>
                <option value="">Select a bin...</option>
                {bins.filter(b => b.operational_status === 'active').map(b => (
                  <option key={b.id} value={b.id}>{b.bin_code} — {b.bin_name} ({b.current_fill_level}% full)</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Assign Driver</label>
              <select className="form-select" value={formData.assigned_driver_id} onChange={e => setFormData(p => ({ ...p, assigned_driver_id: e.target.value }))}>
                <option value="">Unassigned</option>
                {drivers.map(d => <option key={d.id} value={d.id}>{d.name} ({d.availability_status})</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Assign Vehicle</label>
              <select className="form-select" value={formData.assigned_vehicle_id} onChange={e => setFormData(p => ({ ...p, assigned_vehicle_id: e.target.value }))}>
                <option value="">Unassigned</option>
                {vehicles.map(v => <option key={v.id} value={v.id}>{v.registration_number} ({v.vehicle_type})</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Scheduled Date & Time *</label>
              <input type="datetime-local" className="form-input" value={formData.scheduled_date} onChange={e => setFormData(p => ({ ...p, scheduled_date: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select className="form-select" value={formData.priority} onChange={e => setFormData(p => ({ ...p, priority: e.target.value }))}>
                {PRIORITIES.map(p => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" rows={3} value={formData.notes} onChange={e => setFormData(p => ({ ...p, notes: e.target.value }))} placeholder="Task instructions or observations..." />
            </div>
          </div>
          {error && <AlertBanner type="error" message={error} />}
        </Modal>
      )}

      {/* Status Update Modal */}
      <Modal isOpen={!!statusModal} onClose={() => setStatusModal(null)} title={`Update Status: ${statusModal?.task_code}`} maxWidth="420px"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setStatusModal(null)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleStatusUpdate} disabled={statusLoading}>
              {statusLoading ? 'Updating...' : 'Update Status'}
            </button>
          </>
        }>
        {statusModal && (
          <div>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
              Bin: <strong>{statusModal.bin_name}</strong> · {statusModal.area_address}
            </p>
            <div className="form-group">
              <label className="form-label">New Status</label>
              <select className="form-select" value={newStatus} onChange={e => setNewStatus(e.target.value)}>
                {STATUSES.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            {newStatus === 'Completed' && (
              <AlertBanner type="info" message="Completing this task will reset the bin fill level to 0% and create a collection history record." />
            )}
            <div className="form-group">
              <label className="form-label">Notes (optional)</label>
              <textarea className="form-textarea" rows={3} value={statusNote} onChange={e => setStatusNote(e.target.value)} placeholder="Field notes..." />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default TasksPage;
