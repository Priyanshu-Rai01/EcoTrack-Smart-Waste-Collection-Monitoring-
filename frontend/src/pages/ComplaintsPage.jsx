import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';
import Modal from '../components/Modal';
import { Plus, MessageSquare, Eye, Search, Filter, CheckCircle, Clock } from 'lucide-react';

const CATEGORIES = ['Overflowing Bins', 'Missed Waste Collection', 'Damaged Bins', 'Uncollected Waste', 'Illegal Dumping', 'Other'];
const COMPLAINT_STATUSES = ['Submitted', 'Under Review', 'Assigned', 'Resolved', 'Rejected'];

const emptyForm = {
  category: 'Overflowing Bins', description: '', location: '',
  bin_id: '', priority: 'Medium'
};

const ComplaintsPage = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [complaints, setComplaints] = useState([]);
  const [bins, setBins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [filterStatus, setFilterStatus] = useState('');
  const [search, setSearch] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState(emptyForm);
  const [formLoading, setFormLoading] = useState(false);

  const [viewModal, setViewModal] = useState(null);
  const [resolveModal, setResolveModal] = useState(null);
  const [resolveStatus, setResolveStatus] = useState('');
  const [resolveNotes, setResolveNotes] = useState('');
  const [resolveLoading, setResolveLoading] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filterStatus) params.append('status', filterStatus);

      const [complaintsRes, binsRes] = await Promise.all([
        api.get(`/complaints?${params.toString()}`),
        api.get('/bins')
      ]);
      if (complaintsRes.success) setComplaints(complaintsRes.complaints || []);
      if (binsRes.success) setBins(binsRes.bins || []);
    } catch (err) {
      setError('Failed to load complaints: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, [filterStatus]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSubmitComplaint = async (e) => {
    e.preventDefault();
    if (!formData.description || !formData.location) {
      setError('Description and location are required.');
      return;
    }
    try {
      setFormLoading(true);
      await api.post('/complaints', { ...formData, bin_id: formData.bin_id || null });
      setSuccess('Complaint submitted successfully! You will receive updates via notifications.');
      setShowForm(false);
      setFormData(emptyForm);
      fetchData();
    } catch (err) {
      setError(err.message || 'Submission failed.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleResolve = async () => {
    if (!resolveStatus) return;
    try {
      setResolveLoading(true);
      await api.patch(`/complaints/${resolveModal.id}/status`, { status: resolveStatus, resolution_notes: resolveNotes });
      setSuccess('Complaint status updated.');
      setResolveModal(null);
      setResolveStatus('');
      setResolveNotes('');
      fetchData();
    } catch (err) {
      setError('Update failed: ' + err.message);
    } finally {
      setResolveLoading(false);
    }
  };

  const filtered = complaints.filter(c => {
    if (!search) return true;
    return (
      c.complaint_code?.toLowerCase().includes(search.toLowerCase()) ||
      c.category?.toLowerCase().includes(search.toLowerCase()) ||
      c.location?.toLowerCase().includes(search.toLowerCase()) ||
      c.submitter_name?.toLowerCase().includes(search.toLowerCase())
    );
  });

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Complaints & Service Requests</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{complaints.length} total · {complaints.filter(c => c.status === 'Submitted' || c.status === 'Under Review').length} open</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}><Plus size={16} /> Report an Issue</button>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
      {success && <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />}

      {/* Filters */}
      <div className="card" style={{ padding: '1rem 1.25rem', marginBottom: '1.25rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ flex: 1, minWidth: '200px', position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input type="text" className="form-input" style={{ paddingLeft: '2.25rem' }} placeholder="Search complaints..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="form-select" style={{ width: 'auto' }} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="">All Statuses</option>
          {COMPLAINT_STATUSES.map(s => <option key={s}>{s}</option>)}
        </select>
      </div>

      {/* Complaints Table */}
      <div className="table-container">
        <table className="table">
          <thead>
            <tr>
              <th>Complaint Code</th>
              {isAdmin && <th>Submitted By</th>}
              <th>Category</th>
              <th>Location</th>
              <th>Priority</th>
              <th>Status</th>
              <th>Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                  <MessageSquare size={36} style={{ display: 'block', margin: '0 auto 0.75rem', opacity: 0.3 }} />
                  No complaints found.
                </td>
              </tr>
            ) : filtered.map(c => (
              <tr key={c.id}>
                <td>
                  <p style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--primary)' }}>{c.complaint_code}</p>
                </td>
                {isAdmin && <td style={{ fontSize: '0.875rem' }}>{c.submitter_name}</td>}
                <td>
                  <p style={{ fontSize: '0.875rem', fontWeight: 600 }}>{c.category}</p>
                </td>
                <td style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', maxWidth: '200px' }}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', display: 'block', whiteSpace: 'nowrap' }}>{c.location}</span>
                </td>
                <td>
                  <span style={{
                    padding: '0.2rem 0.625rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: 700,
                    backgroundColor: c.priority === 'High' ? '#fee2e2' : c.priority === 'Medium' ? '#fef3c7' : '#f1f5f9',
                    color: c.priority === 'High' ? '#b91c1c' : c.priority === 'Medium' ? '#b45309' : '#64748b'
                  }}>
                    {c.priority}
                  </span>
                </td>
                <td><StatusBadge status={c.status} type="complaint" /></td>
                <td style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                  {new Date(c.created_at).toLocaleDateString()}
                </td>
                <td>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <button className="btn btn-secondary btn-sm" onClick={() => setViewModal(c)}><Eye size={14} /></button>
                    {isAdmin && c.status !== 'Resolved' && c.status !== 'Rejected' && (
                      <button className="btn btn-primary btn-sm" onClick={() => { setResolveModal(c); setResolveStatus(c.status); }}>Update</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Submit Complaint Modal */}
      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="Report a Waste Issue" maxWidth="560px"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSubmitComplaint} disabled={formLoading}>
              {formLoading ? 'Submitting...' : 'Submit Complaint'}
            </button>
          </>
        }>
        <div style={{ display: 'grid', gap: '1rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Issue Category *</label>
              <select className="form-select" value={formData.category} onChange={e => setFormData(p => ({ ...p, category: e.target.value }))}>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select className="form-select" value={formData.priority} onChange={e => setFormData(p => ({ ...p, priority: e.target.value }))}>
                <option>Low</option><option>Medium</option><option>High</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Location *</label>
            <input className="form-input" value={formData.location} onChange={e => setFormData(p => ({ ...p, location: e.target.value }))} placeholder="Street address or landmark" />
          </div>
          <div className="form-group">
            <label className="form-label">Related Waste Bin (optional)</label>
            <select className="form-select" value={formData.bin_id} onChange={e => setFormData(p => ({ ...p, bin_id: e.target.value }))}>
              <option value="">Not specified</option>
              {bins.map(b => <option key={b.id} value={b.id}>{b.bin_code} — {b.bin_name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Description *</label>
            <textarea className="form-textarea" rows={4} value={formData.description} onChange={e => setFormData(p => ({ ...p, description: e.target.value }))} placeholder="Describe the issue in detail..." />
          </div>
        </div>
        {error && <AlertBanner type="error" message={error} />}
      </Modal>

      {/* View Complaint Modal */}
      <Modal isOpen={!!viewModal} onClose={() => setViewModal(null)} title={`Complaint: ${viewModal?.complaint_code}`} maxWidth="540px">
        {viewModal && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem', fontSize: '0.875rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div><p style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Category</p><p style={{ fontWeight: 600 }}>{viewModal.category}</p></div>
              <div><p style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Status</p><StatusBadge status={viewModal.status} type="complaint" /></div>
              <div><p style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Priority</p><p style={{ fontWeight: 600 }}>{viewModal.priority}</p></div>
              <div><p style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Submitted</p><p style={{ fontWeight: 600 }}>{new Date(viewModal.created_at).toLocaleString()}</p></div>
            </div>
            <div><p style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Location</p><p style={{ fontWeight: 600 }}>{viewModal.location}</p></div>
            <div><p style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Description</p><p>{viewModal.description}</p></div>
            {viewModal.resolution_notes && (
              <div style={{ padding: '0.75rem', backgroundColor: 'var(--primary-light)', borderRadius: '8px' }}>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Resolution Notes</p>
                <p style={{ fontWeight: 600 }}>{viewModal.resolution_notes}</p>
                {viewModal.resolved_at && <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Resolved: {new Date(viewModal.resolved_at).toLocaleString()}</p>}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Resolve Modal */}
      {isAdmin && (
        <Modal isOpen={!!resolveModal} onClose={() => setResolveModal(null)} title={`Update Complaint Status`} maxWidth="420px"
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setResolveModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleResolve} disabled={resolveLoading}>
                {resolveLoading ? 'Updating...' : 'Update Status'}
              </button>
            </>
          }>
          <div className="form-group">
            <label className="form-label">New Status</label>
            <select className="form-select" value={resolveStatus} onChange={e => setResolveStatus(e.target.value)}>
              {COMPLAINT_STATUSES.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Resolution Notes</label>
            <textarea className="form-textarea" rows={3} value={resolveNotes} onChange={e => setResolveNotes(e.target.value)} placeholder="Provide resolution details or notes..." />
          </div>
        </Modal>
      )}
    </div>
  );
};

export default ComplaintsPage;
