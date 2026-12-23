import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';
import FillProgressBar from '../components/FillProgressBar';
import {
  Trash2, Truck, Users, CheckSquare, AlertCircle, Activity,
  BarChart3, TrendingUp, RefreshCw, AlertTriangle, Clock
} from 'lucide-react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';

const PIE_COLORS = ['#10b981', '#f59e0b', '#f97316', '#ef4444'];

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [recentActivity, setRecentActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');

      const [statsRes, analyticsRes, activityRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/dashboard/analytics'),
        api.get('/dashboard/recent-activity')
      ]);

      if (statsRes.success) setStats(statsRes.stats);
      if (analyticsRes.success) setAnalytics(analyticsRes.analytics);
      if (activityRes.success) setRecentActivity(activityRes);
    } catch (err) {
      setError('Failed to load dashboard data. Please check your connection.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    // Auto-refresh every 30 seconds
    const interval = setInterval(() => fetchData(true), 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  if (loading) return <LoadingSpinner message="Loading dashboard data..." size={32} />;

  return (
    <div>
      {/* Page Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.75rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)' }}>System Overview</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
            Real-time monitoring · Last updated {new Date().toLocaleTimeString()}
          </p>
        </div>
        <button className="btn btn-secondary" onClick={() => fetchData(true)} disabled={refreshing}>
          <RefreshCw size={16} style={{ animation: refreshing ? 'spin 1s linear infinite' : 'none' }} />
          {refreshing ? 'Refreshing...' : 'Refresh Data'}
        </button>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}

      {/* Critical Alerts Row */}
      {stats && (stats.bins.overflowing > 0 || stats.tasks.missed > 0) && (
        <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          {stats.bins.overflowing > 0 && (
            <div style={{ flex: 1, minWidth: '280px', padding: '0.875rem 1.25rem', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <AlertTriangle size={22} color="#b91c1c" />
              <div>
                <p style={{ fontWeight: 700, color: '#b91c1c', fontSize: '0.9375rem' }}>
                  ⚠️ {stats.bins.overflowing} Bin(s) OVERFLOWING — Immediate Dispatch Required
                </p>
                <Link to="/bins?status=Overflowing" style={{ fontSize: '0.8125rem', color: '#dc2626', textDecoration: 'none', fontWeight: 600 }}>
                  View Overflowing Bins →
                </Link>
              </div>
            </div>
          )}
          {stats.tasks.missed > 0 && (
            <div style={{ flex: 1, minWidth: '260px', padding: '0.875rem 1.25rem', backgroundColor: '#fffbeb', border: '1px solid #fde68a', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Clock size={22} color="#b45309" />
              <div>
                <p style={{ fontWeight: 700, color: '#b45309', fontSize: '0.9375rem' }}>
                  {stats.tasks.missed} Missed Collection Task(s)
                </p>
                <Link to="/tasks?status=Missed" style={{ fontSize: '0.8125rem', color: '#d97706', textDecoration: 'none', fontWeight: 600 }}>
                  Review Missed Tasks →
                </Link>
              </div>
            </div>
          )}
        </div>
      )}

      {/* KPI Stats Grid */}
      {stats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
          <StatCard title="Total Waste Bins" value={stats.bins.total} subtitle={`${stats.bins.avg_fill}% avg fill level`} icon={Trash2} color="#059669" />
          <StatCard title="Normal Bins" value={stats.bins.normal} subtitle="0–59% fill level" icon={CheckSquare} color="#10b981" />
          <StatCard title="Nearly Full" value={stats.bins.nearly_full} subtitle="60–79% fill level" icon={Activity} color="#f59e0b" />
          <StatCard title="Overflowing" value={stats.bins.overflowing} subtitle="100% capacity reached" icon={AlertTriangle} color="#ef4444" />
          <StatCard title="Active Vehicles" value={`${stats.vehicles.active}/${stats.vehicles.total}`} subtitle={`${stats.vehicles.maintenance} in maintenance`} icon={Truck} color="#0284c7" />
          <StatCard title="Pending Tasks" value={stats.tasks.pending} subtitle={`${stats.tasks.in_progress} in progress`} icon={Clock} color="#f97316" />
          <StatCard title="Completed Tasks" value={stats.tasks.completed} subtitle="All time" icon={CheckSquare} color="#059669" />
          <StatCard title="Open Complaints" value={stats.complaints.open} subtitle={`${stats.complaints.resolved} resolved`} icon={AlertCircle} color="#8b5cf6" />
        </div>
      )}

      {/* Charts Row */}
      {analytics && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
          {/* Daily Collections Bar Chart */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
              <BarChart3 size={20} color="var(--primary)" />
              <h3 style={{ fontWeight: 700, fontSize: '1rem' }}>Collections — Past 7 Days</h3>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={analytics.past_7_days}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
                <YAxis tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid var(--border-color)', fontSize: '0.875rem' }} />
                <Legend />
                <Bar dataKey="completed" name="Collections" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Bin Status Pie Chart */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
              <Activity size={20} color="var(--primary)" />
              <h3 style={{ fontWeight: 700, fontSize: '1rem' }}>Bin Status Distribution</h3>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={analytics.bin_status_distribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {analytics.bin_status_distribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Waste Volume Trend */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
              <TrendingUp size={20} color="var(--primary)" />
              <h3 style={{ fontWeight: 700, fontSize: '1rem' }}>Waste Volume Trend (Liters)</h3>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={analytics.past_7_days}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
                <YAxis tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid var(--border-color)', fontSize: '0.875rem' }} />
                <Line type="monotone" dataKey="volume_liters" name="Volume (L)" stroke="#0284c7" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Collection Efficiency */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
            <h3 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '1rem' }}>Collection Efficiency Rate</h3>
            <div style={{
              width: '130px', height: '130px', borderRadius: '50%',
              background: `conic-gradient(#059669 ${analytics.efficiency_percentage * 3.6}deg, #e2e8f0 0deg)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem'
            }}>
              <div style={{ width: '100px', height: '100px', borderRadius: '50%', backgroundColor: 'var(--bg-card)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: '1.75rem', fontWeight: 800, color: '#059669' }}>{analytics.efficiency_percentage}%</span>
              </div>
            </div>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Completed vs Total Scheduled</p>
            {analytics.driver_performance && analytics.driver_performance.length > 0 && (
              <div style={{ width: '100%', marginTop: '1.25rem' }}>
                <p style={{ fontWeight: 700, fontSize: '0.875rem', marginBottom: '0.75rem', textAlign: 'left' }}>Driver Performance</p>
                {analytics.driver_performance.map(d => (
                  <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8125rem', marginBottom: '0.5rem' }}>
                    <span>{d.name}</span>
                    <span style={{ color: 'var(--primary)', fontWeight: 600 }}>{d.completed_tasks}/{d.total_assigned_tasks} tasks</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Recent Activity */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Activity size={20} color="var(--primary)" />
            <h3 style={{ fontWeight: 700, fontSize: '1rem' }}>Recent System Activity</h3>
          </div>
          <Link to="/notifications" style={{ fontSize: '0.8125rem', color: 'var(--primary)', fontWeight: 600, textDecoration: 'none' }}>View All →</Link>
        </div>

        {recentActivity && (
          <div>
            {/* Recent Alerts */}
            {recentActivity.recent_alerts && recentActivity.recent_alerts.length > 0 && (
              <div style={{ marginBottom: '1.25rem' }}>
                <p style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
                  Active Alerts
                </p>
                {recentActivity.recent_alerts.slice(0, 3).map(alert => (
                  <div key={alert.id} style={{
                    display: 'flex', alignItems: 'center', gap: '0.75rem',
                    padding: '0.625rem 0.75rem', borderRadius: '8px',
                    backgroundColor: alert.type === 'overflow_alert' ? '#fef2f2' : '#fffbeb',
                    marginBottom: '0.5rem'
                  }}>
                    <AlertTriangle size={16} color={alert.type === 'overflow_alert' ? '#dc2626' : '#d97706'} />
                    <div style={{ flex: 1 }}>
                      <p style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>{alert.title}</p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{new Date(alert.created_at).toLocaleString()}</p>
                    </div>
                    {!alert.is_read && <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#ef4444' }} />}
                  </div>
                ))}
              </div>
            )}

            {/* Activity Logs */}
            <p style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
              Activity Log
            </p>
            {recentActivity.recent_logs && recentActivity.recent_logs.slice(0, 6).map(log => (
              <div key={log.id} style={{
                display: 'flex', gap: '0.75rem', padding: '0.625rem 0',
                borderBottom: '1px solid var(--border-color)'
              }}>
                <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--primary)', flexShrink: 0, marginTop: '6px' }} />
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                    <span style={{ fontWeight: 600 }}>{log.user_name || 'System'}</span>{' '}
                    <span style={{ color: 'var(--text-muted)' }}>{log.action?.replace(/_/g, ' ').toLowerCase()}</span>
                  </p>
                  {log.details && <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{log.details}</p>}
                </div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                  {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};

export default AdminDashboard;
