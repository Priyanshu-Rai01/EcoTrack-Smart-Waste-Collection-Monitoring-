import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';
import Modal from '../components/Modal';
import { Plus, Edit, Trash2, Users, Phone, Mail, Truck, RefreshCw } from 'lucide-react';

const emptyForm = {
  name: '', phone: '', email: '', license_number: '',
  availability_status: 'available', assigned_vehicle_id: ''
};

const DriversPage = () => {
  const [drivers, setDrivers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingDriver, setEditingDriver] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [formLoading, setFormLoading] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [driversRes, vehiclesRes] = await Promise.all([
        api.get('/drivers'),
        api.get('/vehicles')
      ]);
      if (driversRes.success) setDrivers(driversRes.drivers || []);
      if (vehiclesRes.success) setVehicles(vehiclesRes.vehicles || []);
    } catch (err) {
      setError('Failed to load drivers: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleOpenAdd = () => {
    setEditingDriver(null);
    setFormData(emptyForm);
    setShowForm(true);
  };

  const handleOpenEdit = (d) => {
    setEditingDriver(d);
    setFormData({
      name: d.name, phone: d.phone, email: d.email,
      license_number: d.license_number, availability_status: d.availability_status,
      assigned_vehicle_id: d.assigned_vehicle_id || ''
    });
    setShowForm(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    try {
      setFormLoading(true);
      setError('');
      const body = { ...formData, assigned_vehicle_id: formData.assigned_vehicle_id || null };
      if (editingDriver) {
        await api.put(`/drivers/${editingDriver.id}`, body);
        setSuccess('Driver profile updated.');
      } else {
        await api.post('/drivers', body);
        setSuccess('Driver registered successfully.');
      }
      setShowForm(false);
      fetchData();
    } catch (err) {
      setError(err.message || 'Failed to save driver.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/drivers/${deleteConfirm.id}`);
      setSuccess(`Driver ${deleteConfirm.name} removed.`);
      setDeleteConfirm(null);
      fetchData();
    } catch (err) {
      setError('Delete failed: ' + err.message);
      setDeleteConfirm(null);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Driver Management</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{drivers.length} drivers registered</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={fetchData}><RefreshCw size={16} /></button>
          <button className="btn btn-primary" onClick={handleOpenAdd}><Plus size={16} /> Add Driver</button>
        </div>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
      {success && <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />}

      {/* Summary badges */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        {[
          { label: 'Available', status: 'available', color: '#10b981' },
          { label: 'On Duty', status: 'on_duty', color: '#0284c7' },
          { label: 'Off Duty', status: 'off_duty', color: '#94a3b8' }
        ].map(({ label, status, color }) => (
          <div key={status} className="card" style={{ padding: '0.625rem 1.25rem', borderLeft: `3px solid ${color}`, minWidth: '140px' }}>
            <p style={{ fontSize: '1.25rem', fontWeight: 800, color }}>{drivers.filter(d => d.availability_status === status).length}</p>
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>{label}</p>
          </div>
        ))}
      </div>

      {/* Drivers grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.25rem' }}>
        {drivers.length === 0 ? (
          <div className="card" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            <Users size={40} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
            <p>No drivers registered yet.</p>
          </div>
        ) : drivers.map(d => (
          <div key={d.id} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{
                  width: '44px', height: '44px', borderRadius: '50%',
                  backgroundColor: 'var(--primary-light)', color: 'var(--primary)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontWeight: 800, fontSize: '1.125rem'
                }}>
                  {d.name.charAt(0)}
                </div>
                <div>
                  <h3 style={{ fontWeight: 700, fontSize: '1rem' }}>{d.name}</h3>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>DL: {d.license_number}</p>
                </div>
              </div>
              <StatusBadge status={d.availability_status} type="driver" />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.875rem', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)' }}>
                <Phone size={14} color="var(--text-muted)" /> {d.phone}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)' }}>
                <Mail size={14} color="var(--text-muted)" /> {d.email}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)' }}>
                <Truck size={14} color="var(--text-muted)" />
                {d.vehicle_reg ? `${d.vehicle_reg} (${d.vehicle_type})` : 'No vehicle assigned'}
              </div>
              <div style={{ display: 'flex', gap: '1.5rem' }}>
                <div>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Active Tasks</p>
                  <p style={{ fontWeight: 700, color: 'var(--primary)' }}>{d.active_tasks_count || 0}</p>
                </div>
                <div>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Completed</p>
                  <p style={{ fontWeight: 700, color: '#10b981' }}>{d.completed_tasks_count || 0}</p>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => handleOpenEdit(d)}><Edit size={14} /> Edit</button>
              <button className="btn btn-danger btn-sm" onClick={() => setDeleteConfirm(d)}><Trash2 size={14} /></button>
            </div>
          </div>
        ))}
      </div>

      {/* Form Modal */}
      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={editingDriver ? 'Edit Driver Profile' : 'Register New Driver'} maxWidth="500px"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleFormSubmit} disabled={formLoading}>
              {formLoading ? 'Saving...' : 'Save Driver'}
            </button>
          </>
        }>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="form-label">Full Name *</label>
            <input className="form-input" value={formData.name} onChange={e => setFormData(p => ({ ...p, name: e.target.value }))} placeholder="Driver Full Name" />
          </div>
          <div className="form-group">
            <label className="form-label">Phone *</label>
            <input className="form-input" value={formData.phone} onChange={e => setFormData(p => ({ ...p, phone: e.target.value }))} placeholder="+91 ..." />
          </div>
          <div className="form-group">
            <label className="form-label">Email *</label>
            <input type="email" className="form-input" value={formData.email} onChange={e => setFormData(p => ({ ...p, email: e.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">License Number *</label>
            <input className="form-input" value={formData.license_number} onChange={e => setFormData(p => ({ ...p, license_number: e.target.value }))} placeholder="DL-KA01-..." />
          </div>
          <div className="form-group">
            <label className="form-label">Availability</label>
            <select className="form-select" value={formData.availability_status} onChange={e => setFormData(p => ({ ...p, availability_status: e.target.value }))}>
              <option value="available">Available</option>
              <option value="on_duty">On Duty</option>
              <option value="off_duty">Off Duty</option>
            </select>
          </div>
          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="form-label">Assign Vehicle</label>
            <select className="form-select" value={formData.assigned_vehicle_id} onChange={e => setFormData(p => ({ ...p, assigned_vehicle_id: e.target.value }))}>
              <option value="">No Vehicle</option>
              {vehicles.map(v => <option key={v.id} value={v.id}>{v.registration_number} ({v.vehicle_type})</option>)}
            </select>
          </div>
        </div>
        {error && <AlertBanner type="error" message={error} />}
      </Modal>

      {/* Delete Confirm */}
      <Modal isOpen={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Confirm Delete"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setDeleteConfirm(null)}>Cancel</button>
            <button className="btn btn-danger" onClick={handleDelete}>Remove Driver</button>
          </>
        }>
        <p>Remove driver <strong>{deleteConfirm?.name}</strong> from the system?</p>
      </Modal>
    </div>
  );
};

export default DriversPage;
