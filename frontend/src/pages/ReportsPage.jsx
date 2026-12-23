import React, { useState, useEffect } from 'react';
import api from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';
import StatusBadge from '../components/StatusBadge';
import FillProgressBar from '../components/FillProgressBar';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { BarChart3, Download, RefreshCw, FileText, Truck, Trash2, Target } from 'lucide-react';

const PIE_COLORS = ['#10b981', '#f59e0b', '#f97316', '#ef4444'];

const ReportsPage = () => {
  const [activeTab, setActiveTab] = useState('summary');
  const [summary, setSummary] = useState(null);
  const [binsReport, setBinsReport] = useState([]);
  const [fleetReport, setFleetReport] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [exporting, setExporting] = useState('');

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const dateParams = startDate || endDate ? `?start_date=${startDate}&end_date=${endDate}` : '';
      const [summaryRes, binsRes, fleetRes] = await Promise.all([
        api.get(`/reports/summary${dateParams}`),
        api.get('/reports/bins'),
        api.get('/reports/fleet')
      ]);
      if (summaryRes.success) setSummary(summaryRes.report);
      if (binsRes.success) setBinsReport(binsRes.bins || []);
      if (fleetRes.success) setFleetReport(fleetRes.drivers || []);
    } catch (err) {
      setError('Failed to load report data: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleExport = async (type) => {
    try {
      setExporting(type);
      await api.downloadFile(`/reports/export?type=${type}`, `ecotrack-${type}-${new Date().toISOString().split('T')[0]}.csv`);
    } catch (err) {
      setError('Export failed: ' + err.message);
    } finally {
      setExporting('');
    }
  };

  const tabs = [
    { id: 'summary', label: 'Summary Report', icon: FileText },
    { id: 'bins', label: 'Bin Status Report', icon: Trash2 },
    { id: 'fleet', label: 'Fleet & Driver Report', icon: Truck }
  ];

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Reports & Analytics</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Comprehensive waste management performance analysis</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button className="btn btn-secondary btn-sm" onClick={fetchData}><RefreshCw size={15} /> Refresh</button>
          <button className="btn btn-secondary btn-sm" onClick={() => handleExport('collections')} disabled={exporting === 'collections'}>
            <Download size={15} color="#059669" /> {exporting === 'collections' ? 'Exporting...' : 'Collections CSV'}
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => handleExport('bins')} disabled={exporting === 'bins'}>
            <Download size={15} color="#0284c7" /> {exporting === 'bins' ? 'Exporting...' : 'Bins CSV'}
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => handleExport('complaints')} disabled={exporting === 'complaints'}>
            <Download size={15} color="#8b5cf6" /> {exporting === 'complaints' ? 'Exporting...' : 'Complaints CSV'}
          </button>
        </div>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}

      {/* Date Range Filter */}
      <div className="card" style={{ padding: '1rem 1.25rem', marginBottom: '1.5rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div>
          <label className="form-label">From Date</label>
          <input type="date" className="form-input" value={startDate} onChange={e => setStartDate(e.target.value)} />
        </div>
        <div>
          <label className="form-label">To Date</label>
          <input type="date" className="form-input" value={endDate} onChange={e => setEndDate(e.target.value)} />
        </div>
        <button className="btn btn-primary" onClick={fetchData} style={{ marginBottom: '0' }}>Apply Filter</button>
        {(startDate || endDate) && (
          <button className="btn btn-secondary" onClick={() => { setStartDate(''); setEndDate(''); }} style={{ marginBottom: '0' }}>Clear</button>
        )}
        {(startDate || endDate) && (
          <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', alignSelf: 'center' }}>
            Filtered: {startDate || 'All time'} → {endDate || 'Present'}
          </p>
        )}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.25rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0' }}>
        {tabs.map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '0.625rem 1.25rem',
                border: 'none',
                borderBottom: `2px solid ${activeTab === tab.id ? 'var(--primary)' : 'transparent'}`,
                backgroundColor: 'transparent',
                color: activeTab === tab.id ? 'var(--primary)' : 'var(--text-muted)',
                fontWeight: activeTab === tab.id ? 700 : 500,
                fontSize: '0.9rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                transition: 'all 0.15s ease'
              }}
            >
              <Icon size={16} /> {tab.label}
            </button>
          );
        })}
      </div>

      {/* Summary Tab */}
      {activeTab === 'summary' && summary && (
        <div>
          {/* KPI Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
            <div className="card" style={{ borderLeft: '3px solid #059669', textAlign: 'center' }}>
              <p style={{ fontSize: '2rem', fontWeight: 800, color: '#059669' }}>{summary.collections.total_collections}</p>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Total Collections</p>
            </div>
            <div className="card" style={{ borderLeft: '3px solid #0284c7', textAlign: 'center' }}>
              <p style={{ fontSize: '2rem', fontWeight: 800, color: '#0284c7' }}>{summary.collections.total_volume_liters.toLocaleString()}</p>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Liters Collected</p>
            </div>
            <div className="card" style={{ borderLeft: '3px solid #f59e0b', textAlign: 'center' }}>
              <p style={{ fontSize: '2rem', fontWeight: 800, color: '#f59e0b' }}>{summary.tasks.efficiency_rate_pct}%</p>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Collection Efficiency</p>
            </div>
            <div className="card" style={{ borderLeft: '3px solid #8b5cf6', textAlign: 'center' }}>
              <p style={{ fontSize: '2rem', fontWeight: 800, color: '#8b5cf6' }}>{summary.complaints.resolution_rate_pct}%</p>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Complaint Resolution Rate</p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
            {/* Tasks Breakdown */}
            <div className="card">
              <h3 style={{ fontWeight: 700, marginBottom: '1rem' }}>Task Performance</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                {[
                  { label: 'Completed', count: summary.tasks.completed, color: '#10b981' },
                  { label: 'Missed', count: summary.tasks.missed, color: '#ef4444' },
                  { label: 'Pending', count: summary.tasks.pending, color: '#f59e0b' },
                  { label: 'In Progress', count: summary.tasks.in_progress, color: '#0284c7' }
                ].map(item => (
                  <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.875rem' }}>{item.label}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{ width: '80px', height: '6px', backgroundColor: '#e2e8f0', borderRadius: '9999px', overflow: 'hidden' }}>
                        <div style={{ width: `${summary.tasks.total > 0 ? (item.count / summary.tasks.total) * 100 : 0}%`, height: '100%', backgroundColor: item.color, borderRadius: '9999px' }} />
                      </div>
                      <span style={{ fontWeight: 700, color: item.color, minWidth: '24px', textAlign: 'right' }}>{item.count}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Complaints Breakdown */}
            <div className="card">
              <h3 style={{ fontWeight: 700, marginBottom: '1rem' }}>Complaint Summary</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                {[
                  { label: 'Open', count: summary.complaints.open, color: '#f59e0b' },
                  { label: 'Resolved', count: summary.complaints.resolved, color: '#10b981' },
                  { label: 'Rejected', count: summary.complaints.rejected, color: '#94a3b8' }
                ].map(item => (
                  <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.875rem' }}>{item.label}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{ width: '80px', height: '6px', backgroundColor: '#e2e8f0', borderRadius: '9999px', overflow: 'hidden' }}>
                        <div style={{ width: `${summary.complaints.total > 0 ? (item.count / summary.complaints.total) * 100 : 0}%`, height: '100%', backgroundColor: item.color, borderRadius: '9999px' }} />
                      </div>
                      <span style={{ fontWeight: 700, color: item.color, minWidth: '24px', textAlign: 'right' }}>{item.count}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: '1rem', padding: '0.75rem', backgroundColor: 'var(--bg-main)', borderRadius: '8px', textAlign: 'center' }}>
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>Avg. Collection Duration</p>
                <p style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)' }}>{summary.collections.avg_duration_minutes} min</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bins Report Tab */}
      {activeTab === 'bins' && (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Bin Code</th>
                <th>Name</th>
                <th>Type</th>
                <th>Fill Level</th>
                <th>Status</th>
                <th>Collections</th>
                <th>Waste Hauled</th>
                <th>Schedule</th>
              </tr>
            </thead>
            <tbody>
              {binsReport.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>No bin data available.</td></tr>
              ) : binsReport.map(bin => (
                <tr key={bin.id}>
                  <td style={{ fontWeight: 700, color: 'var(--primary)', fontSize: '0.875rem' }}>{bin.bin_code}</td>
                  <td style={{ fontSize: '0.875rem' }}>{bin.bin_name}</td>
                  <td style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{bin.bin_type}</td>
                  <td style={{ minWidth: '130px' }}>
                    <FillProgressBar level={bin.current_fill_level} height={5} />
                  </td>
                  <td><StatusBadge status={bin.status_category} type="bin" /></td>
                  <td style={{ fontWeight: 700 }}>{bin.lifetime_collections_count}</td>
                  <td style={{ fontSize: '0.875rem' }}>{(bin.lifetime_waste_volume_liters / 1000).toFixed(1)} kL</td>
                  <td style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{bin.collection_schedule}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Fleet Report Tab */}
      {activeTab === 'fleet' && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.25rem' }}>
            {fleetReport.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>No driver data.</div>
            ) : fleetReport.map(driver => {
              const efficiency = driver.assigned_tasks > 0
                ? Math.round((driver.completed_tasks / driver.assigned_tasks) * 100)
                : 100;
              return (
                <div key={driver.id} className="card">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                    <div style={{ width: '44px', height: '44px', borderRadius: '50%', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1.25rem' }}>
                      {driver.name.charAt(0)}
                    </div>
                    <div>
                      <h3 style={{ fontWeight: 700 }}>{driver.name}</h3>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{driver.vehicle_reg || 'No vehicle'}</p>
                    </div>
                    <StatusBadge status={driver.availability_status} type="driver" />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
                    <div style={{ textAlign: 'center', padding: '0.625rem', backgroundColor: 'var(--bg-main)', borderRadius: '8px' }}>
                      <p style={{ fontWeight: 800, fontSize: '1.375rem', color: '#059669' }}>{driver.completed_tasks || 0}</p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Completed</p>
                    </div>
                    <div style={{ textAlign: 'center', padding: '0.625rem', backgroundColor: 'var(--bg-main)', borderRadius: '8px' }}>
                      <p style={{ fontWeight: 800, fontSize: '1.375rem', color: '#ef4444' }}>{driver.missed_tasks || 0}</p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Missed</p>
                    </div>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', marginBottom: '0.35rem' }}>
                      <span>Efficiency</span>
                      <span style={{ fontWeight: 700, color: efficiency >= 80 ? '#059669' : '#ef4444' }}>{efficiency}%</span>
                    </div>
                    <div style={{ height: '6px', backgroundColor: '#e2e8f0', borderRadius: '9999px', overflow: 'hidden' }}>
                      <div style={{ width: `${efficiency}%`, height: '100%', backgroundColor: efficiency >= 80 ? '#059669' : '#ef4444', borderRadius: '9999px' }} />
                    </div>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                      Waste hauled: {((driver.total_volume_hauled_liters || 0) / 1000).toFixed(1)} kL total
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportsPage;
