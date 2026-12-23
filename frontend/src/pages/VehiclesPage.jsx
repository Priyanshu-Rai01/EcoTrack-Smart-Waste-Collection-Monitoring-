import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';
import Modal from '../components/Modal';
import { Plus, Edit, Trash2, Truck, MapPin, RefreshCw } from 'lucide-react';

const emptyForm = {
  registration_number: '', vehicle_type: 'Compactor Truck', capacity_kg: 5000,
  current_status: 'active', assigned_driver_id: '', current_latitude: 12.9716, current_longitude: 77.5946
};

const VehiclesPage = () => {
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [formLoading, setFormLoading] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [vehiclesRes, driversRes] = await Promise.all([
        api.get('/vehicles'),
        api.get('/drivers')
      ]);
      if (vehiclesRes.success) setVehicles(vehiclesRes.vehicles || []);
      if (driversRes.success) setDrivers(driversRes.drivers || []);
    } catch (err) {
      setError('Failed to load vehicles: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleOpenAdd = () => {
    setEditingVehicle(null);
    setFormData(emptyForm);
    setShowForm(true);
  };

  const handleOpenEdit = (v) => {
    setEditingVehicle(v);
    setFormData({
      registration_number: v.registration_number,
      vehicle_type: v.vehicle_type,
      capacity_kg: v.capacity_kg,
      current_status: v.current_status,
      assigned_driver_id: v.assigned_driver_id || '',
      current_latitude: v.current_latitude || 12.9716,
      current_longitude: v.current_longitude || 77.5946
    });
    setShowForm(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    try {
      setFormLoading(true);
      setError('');
      const body = { ...formData, assigned_driver_id: formData.assigned_driver_id || null };
      if (editingVehicle) {
        await api.put(`/vehicles/${editingVehicle.id}`, body);
        setSuccess('Vehicle updated successfully.');
      } else {
        await api.post('/vehicles', body);
        setSuccess('Vehicle registered successfully.');
      }
      setShowForm(false);
      fetchData();
    } catch (err) {
      setError(err.message || 'Failed to save vehicle.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/vehicles/${deleteConfirm.id}`);
      setSuccess(`Vehicle ${deleteConfirm.registration_number} removed.`);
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
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Collection Fleet</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{vehicles.length} vehicles registered</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={fetchData}><RefreshCw size={16} /> Refresh</button>
          <button className="btn btn-primary" onClick={handleOpenAdd}><Plus size={16} /> Add Vehicle</button>
        </div>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
      {success && <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.25rem' }}>
        {vehicles.length === 0 ? (
          <div className="card" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            <Truck size={40} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
            <p>No collection vehicles registered yet.</p>
          </div>
        ) : vehicles.map(v => (
          <div key={v.id} className="card" style={{ borderTop: `3px solid ${v.current_status === 'active' || v.current_status === 'on_route' ? '#059669' : v.current_status === 'maintenance' ? '#f59e0b' : '#ef4444'}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.875rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '0.25rem' }}>
                  <Truck size={18} color="var(--primary)" />
                  <h3 style={{ fontWeight: 800, fontSize: '1rem' }}>{v.registration_number}</h3>
                </div>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{v.vehicle_type}</p>
              </div>
              <StatusBadge status={v.current_status} type="vehicle" />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.625rem', fontSize: '0.875rem', marginBottom: '1rem' }}>
              <div>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Capacity</p>
                <p style={{ fontWeight: 600 }}>{v.capacity_kg.toLocaleString()} kg</p>
              </div>
              <div>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Pending Tasks</p>
                <p style={{ fontWeight: 600 }}>{v.pending_task_count || 0}</p>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Assigned Driver</p>
                <p style={{ fontWeight: 600 }}>{v.driver_name || 'Unassigned'}</p>
              </div>
              {v.current_latitude && (
                <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  <MapPin size={13} /> GPS: {parseFloat(v.current_latitude).toFixed(4)}, {parseFloat(v.current_longitude).toFixed(4)}
                  <span style={{ fontSize: '0.7rem', color: '#059669', fontWeight: 600, marginLeft: '0.25rem' }}>[Simulated]</span>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => handleOpenEdit(v)}><Edit size={14} /> Edit</button>
              <button className="btn btn-danger btn-sm" onClick={() => setDeleteConfirm(v)}><Trash2 size={14} /></button>
            </div>
          </div>
        ))}
      </div>

      {/* Form Modal */}
      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={editingVehicle ? `Edit: ${editingVehicle.registration_number}` : 'Register New Vehicle'} maxWidth="500px"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleFormSubmit} disabled={formLoading}>
              {formLoading ? 'Saving...' : 'Save Vehicle'}
            </button>
          </>
        }>
        <div style={{ display: 'grid', gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label">Registration Number *</label>
            <input className="form-input" value={formData.registration_number} onChange={e => setFormData(p => ({ ...p, registration_number: e.target.value }))} placeholder="e.g. KA-01-WM-1005" disabled={!!editingVehicle} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Vehicle Type</label>
              <select className="form-select" value={formData.vehicle_type} onChange={e => setFormData(p => ({ ...p, vehicle_type: e.target.value }))}>
                {['Compactor Truck', 'Tipper Truck', 'Electric Waste Van', 'Heavy Compactor', 'Mini Truck'].map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Capacity (kg)</label>
              <input type="number" className="form-input" value={formData.capacity_kg} onChange={e => setFormData(p => ({ ...p, capacity_kg: parseFloat(e.target.value) || 5000 }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Current Status</label>
              <select className="form-select" value={formData.current_status} onChange={e => setFormData(p => ({ ...p, current_status: e.target.value }))}>
                <option value="active">Active</option>
                <option value="on_route">On Route</option>
                <option value="maintenance">Maintenance</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Assign Driver</label>
              <select className="form-select" value={formData.assigned_driver_id} onChange={e => setFormData(p => ({ ...p, assigned_driver_id: e.target.value }))}>
                <option value="">Unassigned</option>
                {drivers.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
          </div>
        </div>
        {error && <AlertBanner type="error" message={error} />}
      </Modal>

      {/* Delete Confirm */}
      <Modal isOpen={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Confirm Delete"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setDeleteConfirm(null)}>Cancel</button>
            <button className="btn btn-danger" onClick={handleDelete}>Delete Vehicle</button>
          </>
        }>
        <p>Remove vehicle <strong>{deleteConfirm?.registration_number}</strong> ({deleteConfirm?.vehicle_type}) from the fleet?</p>
      </Modal>
    </div>
  );
};

export default VehiclesPage;
