import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import FillProgressBar from '../components/FillProgressBar';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';
import Modal from '../components/Modal';
import { Plus, Search, Filter, Zap, Eye, Edit, Trash2, RefreshCw, MapPin } from 'lucide-react';

const BIN_TYPES = ['General Waste', 'Recyclable', 'Organic', 'Hazardous', 'Electronic'];
const BIN_STATUSES = ['Normal', 'Nearly Full', 'Collection Required', 'Overflowing'];
const SCHEDULES = ['Daily', 'Twice a Week', 'Weekly', 'On Demand'];

const emptyForm = {
  bin_code: '', bin_name: '', bin_type: 'General Waste', capacity_liters: 1000,
  current_fill_level: 0, latitude: '', longitude: '', area_address: '',
  installation_date: new Date().toISOString().split('T')[0],
  operational_status: 'active', collection_schedule: 'Daily'
};

const BinsPage = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const isAdmin = user?.role === 'admin';

  const [bins, setBins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState(searchParams.get('status') || '');
  const [filterType, setFilterType] = useState('');

  // Modals
  const [showForm, setShowForm] = useState(false);
  const [editingBin, setEditingBin] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [formLoading, setFormLoading] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [simulating, setSimulating] = useState(null);

  const fetchBins = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filterStatus) params.append('status', filterStatus);
      if (filterType) params.append('type', filterType);
      if (search) params.append('search', search);
      params.append('sort_by', 'current_fill_level');
      params.append('order', 'DESC');

      const res = await api.get(`/bins?${params.toString()}`);
      if (res.success) setBins(res.bins || []);
    } catch (err) {
      setError('Failed to load bins: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, [filterStatus, filterType, search]);

  useEffect(() => { fetchBins(); }, [fetchBins]);

  const handleOpenAdd = () => {
    setEditingBin(null);
    setFormData(emptyForm);
    setShowForm(true);
  };

  const handleOpenEdit = (bin) => {
    setEditingBin(bin);
    setFormData({
      bin_code: bin.bin_code,
      bin_name: bin.bin_name,
      bin_type: bin.bin_type,
      capacity_liters: bin.capacity_liters,
      current_fill_level: bin.current_fill_level,
      latitude: bin.latitude,
      longitude: bin.longitude,
      area_address: bin.area_address,
      installation_date: bin.installation_date?.split('T')[0] || '',
      operational_status: bin.operational_status,
      collection_schedule: bin.collection_schedule
    });
    setShowForm(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    try {
      setFormLoading(true);
      setError('');
      if (editingBin) {
        await api.put(`/bins/${editingBin.id}`, formData);
        setSuccess('Bin updated successfully.');
      } else {
        await api.post('/bins', formData);
        setSuccess('New waste bin registered successfully.');
      }
      setShowForm(false);
      fetchBins();
    } catch (err) {
      setError(err.message || 'Operation failed.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    try {
      await api.delete(`/bins/${deleteConfirm.id}`);
      setSuccess(`Bin ${deleteConfirm.bin_code} deleted.`);
      setDeleteConfirm(null);
      fetchBins();
    } catch (err) {
      setError('Delete failed: ' + err.message);
      setDeleteConfirm(null);
    }
  };

  const handleSimulate = async (binId) => {
    try {
      setSimulating(binId);
      await api.post(`/bins/${binId}/simulate`, {});
      setSuccess('Sensor telemetry simulated successfully.');
      fetchBins();
    } catch (err) {
      setError('Simulation failed: ' + err.message);
    } finally {
      setSimulating(null);
    }
  };

  const handleSimulateAll = async () => {
    try {
      setSimulating('all');
      await api.post('/bins/simulate-all', {});
      setSuccess('All bins telemetry updated.');
      fetchBins();
    } catch (err) {
      setError('Simulation failed: ' + err.message);
    } finally {
      setSimulating(null);
    }
  };

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Waste Bin Management</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Monitor and manage all IoT-enabled waste bins</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          {isAdmin && (
            <button className="btn btn-secondary" onClick={handleSimulateAll} disabled={simulating === 'all'} title="Simulate telemetry for all bins">
              <Zap size={16} color="#f59e0b" />
              {simulating === 'all' ? 'Simulating...' : 'Simulate All Sensors'}
            </button>
          )}
          {isAdmin && (
            <button className="btn btn-primary" onClick={handleOpenAdd}>
              <Plus size={16} /> Add Bin
            </button>
          )}
        </div>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
      {success && <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />}

      {/* Filters */}
      <div className="card" style={{ padding: '1rem 1.25rem', marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ flex: 1, minWidth: '200px', position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input type="text" className="form-input" style={{ paddingLeft: '2.25rem' }} placeholder="Search bins by code, name, or location..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="form-select" style={{ width: 'auto', minWidth: '160px' }} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="">All Statuses</option>
            {BIN_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="form-select" style={{ width: 'auto', minWidth: '150px' }} value={filterType} onChange={e => setFilterType(e.target.value)}>
            <option value="">All Types</option>
            {BIN_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <button className="btn btn-secondary btn-sm" onClick={fetchBins} disabled={loading}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      {/* Summary Row */}
      {!loading && bins.length > 0 && (
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
          {BIN_STATUSES.map(status => {
            const count = bins.filter(b => b.status_category === status).length;
            const colors = { Normal: '#10b981', 'Nearly Full': '#f59e0b', 'Collection Required': '#f97316', Overflowing: '#ef4444' };
            return (
              <div key={status} style={{ padding: '0.5rem 1rem', backgroundColor: 'var(--bg-card)', border: `2px solid ${colors[status]}20`, borderRadius: '8px', minWidth: '100px', textAlign: 'center', cursor: 'pointer' }} onClick={() => setFilterStatus(filterStatus === status ? '' : status)}>
                <p style={{ fontSize: '1.5rem', fontWeight: 800, color: colors[status] }}>{count}</p>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{status}</p>
              </div>
            );
          })}
        </div>
      )}

      {/* Bins Table */}
      {loading ? <LoadingSpinner /> : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Bin Code</th>
                <th>Name / Type</th>
                <th>Fill Level</th>
                <th>Status</th>
                <th>Location</th>
                <th>Last Update</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {bins.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                    <Trash2 size={36} style={{ margin: '0 auto 1rem', display: 'block', opacity: 0.3 }} />
                    No bins found matching your filters.
                  </td>
                </tr>
              ) : bins.map(bin => (
                <tr key={bin.id}>
                  <td>
                    <span style={{ fontWeight: 700, color: 'var(--primary)', fontSize: '0.875rem' }}>{bin.bin_code}</span>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{bin.bin_type}</p>
                  </td>
                  <td>
                    <p style={{ fontWeight: 600, fontSize: '0.875rem' }}>{bin.bin_name}</p>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{bin.capacity_liters}L capacity</p>
                  </td>
                  <td style={{ minWidth: '140px' }}>
                    <FillProgressBar level={bin.current_fill_level} height={6} />
                  </td>
                  <td><StatusBadge status={bin.status_category} type="bin" /></td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8125rem' }}>
                      <MapPin size={14} color="var(--text-muted)" />
                      <span style={{ maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{bin.area_address}</span>
                    </div>
                  </td>
                  <td style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                    {bin.last_sensor_update ? new Date(bin.last_sensor_update).toLocaleString([], { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'Never'}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <Link to={`/bins/${bin.id}`} className="btn btn-secondary btn-sm" title="View Details">
                        <Eye size={14} />
                      </Link>
                      {isAdmin && (
                        <>
                          <button className="btn btn-secondary btn-sm" title="Simulate Sensor" onClick={() => handleSimulate(bin.id)} disabled={simulating === bin.id}>
                            <Zap size={14} color="#f59e0b" />
                          </button>
                          <button className="btn btn-secondary btn-sm" title="Edit Bin" onClick={() => handleOpenEdit(bin)}>
                            <Edit size={14} />
                          </button>
                          <button className="btn btn-danger btn-sm" title="Delete Bin" onClick={() => setDeleteConfirm(bin)}>
                            <Trash2 size={14} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={editingBin ? `Edit Bin: ${editingBin.bin_code}` : 'Register New Waste Bin'} maxWidth="600px"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleFormSubmit} disabled={formLoading}>
              {formLoading ? 'Saving...' : (editingBin ? 'Update Bin' : 'Register Bin')}
            </button>
          </>
        }>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label">Bin Code *</label>
            <input className="form-input" value={formData.bin_code} onChange={e => setFormData(p => ({ ...p, bin_code: e.target.value }))} placeholder="e.g. BIN-BLR-011" disabled={!!editingBin} />
          </div>
          <div className="form-group">
            <label className="form-label">Bin Name *</label>
            <input className="form-input" value={formData.bin_name} onChange={e => setFormData(p => ({ ...p, bin_name: e.target.value }))} placeholder="Descriptive location name" />
          </div>
          <div className="form-group">
            <label className="form-label">Bin Type</label>
            <select className="form-select" value={formData.bin_type} onChange={e => setFormData(p => ({ ...p, bin_type: e.target.value }))}>
              {BIN_TYPES.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Capacity (Liters)</label>
            <input type="number" className="form-input" value={formData.capacity_liters} onChange={e => setFormData(p => ({ ...p, capacity_liters: parseInt(e.target.value) || 1000 }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Latitude *</label>
            <input type="number" step="any" className="form-input" value={formData.latitude} onChange={e => setFormData(p => ({ ...p, latitude: e.target.value }))} placeholder="12.9716" />
          </div>
          <div className="form-group">
            <label className="form-label">Longitude *</label>
            <input type="number" step="any" className="form-input" value={formData.longitude} onChange={e => setFormData(p => ({ ...p, longitude: e.target.value }))} placeholder="77.5946" />
          </div>
          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="form-label">Area / Address *</label>
            <input className="form-input" value={formData.area_address} onChange={e => setFormData(p => ({ ...p, area_address: e.target.value }))} placeholder="Full location description" />
          </div>
          <div className="form-group">
            <label className="form-label">Current Fill Level (%)</label>
            <input type="number" min="0" max="100" className="form-input" value={formData.current_fill_level} onChange={e => setFormData(p => ({ ...p, current_fill_level: parseInt(e.target.value) || 0 }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Installation Date</label>
            <input type="date" className="form-input" value={formData.installation_date} onChange={e => setFormData(p => ({ ...p, installation_date: e.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Collection Schedule</label>
            <select className="form-select" value={formData.collection_schedule} onChange={e => setFormData(p => ({ ...p, collection_schedule: e.target.value }))}>
              {SCHEDULES.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Operational Status</label>
            <select className="form-select" value={formData.operational_status} onChange={e => setFormData(p => ({ ...p, operational_status: e.target.value }))}>
              <option value="active">Active</option>
              <option value="maintenance">Maintenance</option>
              <option value="damaged">Damaged</option>
              <option value="decommissioned">Decommissioned</option>
            </select>
          </div>
        </div>
        {error && <AlertBanner type="error" message={error} />}
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal isOpen={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Confirm Delete"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setDeleteConfirm(null)}>Cancel</button>
            <button className="btn btn-danger" onClick={handleDelete}>Delete Bin</button>
          </>
        }>
        <p>Are you sure you want to permanently delete bin <strong>{deleteConfirm?.bin_code}</strong> ({deleteConfirm?.bin_name})?</p>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.5rem' }}>This will also delete all sensor readings and collection history for this bin. This action cannot be undone.</p>
      </Modal>
    </div>
  );
};

export default BinsPage;
