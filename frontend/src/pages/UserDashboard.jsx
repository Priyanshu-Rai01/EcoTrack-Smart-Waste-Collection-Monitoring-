import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';
import {
  AlertCircle,
  MapPin,
  Plus,
  CheckCircle,
  Clock,
  Trash2,
  Calendar,
  Info,
  ArrowRight
} from 'lucide-react';

const UserDashboard = () => {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [bins, setBins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [complaintsRes, binsRes] = await Promise.all([
          api.get('/complaints'),
          api.get('/bins')
        ]);
        if (complaintsRes.success) setComplaints(complaintsRes.complaints || []);
        if (binsRes.success) setBins(binsRes.bins || []);
      } catch (err) {
        setError('Failed to load citizen portal data: ' + err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <LoadingSpinner message="Loading Citizen Portal..." />;

  const myComplaints = complaints;
  const resolvedCount = myComplaints.filter(c => c.status === 'Resolved').length;
  const pendingCount = myComplaints.filter(c => c.status !== 'Resolved' && c.status !== 'Rejected').length;

  return (
    <div>
      {/* Welcome Banner */}
      <div
        className="card"
        style={{
          background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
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
              Citizen Civic Services
            </span>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, marginTop: '0.25rem' }}>
              Welcome back, {user?.full_name || 'Citizen'}!
            </h1>
            <p style={{ opacity: 0.9, fontSize: '0.9375rem', maxWidth: '600px', marginTop: '0.5rem' }}>
              Help keep our community clean. Track local waste collection schedules, monitor public bin capacity, or submit an overflow report.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <Link to="/complaints" className="btn" style={{ backgroundColor: 'white', color: '#047857', fontWeight: 600 }}>
              <Plus size={16} /> Report Waste Issue
            </Link>
            <Link to="/map" className="btn" style={{ backgroundColor: 'rgba(255,255,255,0.2)', color: 'white', border: '1px solid rgba(255,255,255,0.4)' }}>
              <MapPin size={16} /> Find Public Bins
            </Link>
          </div>
        </div>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
        <div className="card" style={{ borderLeft: '4px solid #059669' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-muted)' }}>My Reports</p>
              <h3 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0.25rem 0' }}>
                {myComplaints.length}
              </h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Total grievances filed</p>
            </div>
            <div style={{ width: '44px', height: '44px', borderRadius: '12px', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <AlertCircle size={22} />
            </div>
          </div>
        </div>

        <div className="card" style={{ borderLeft: '4px solid #f59e0b' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-muted)' }}>Under Action</p>
              <h3 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#f59e0b', margin: '0.25rem 0' }}>
                {pendingCount}
              </h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Assigned / in review</p>
            </div>
            <div style={{ width: '44px', height: '44px', borderRadius: '12px', backgroundColor: '#fef3c7', color: '#b45309', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Clock size={22} />
            </div>
          </div>
        </div>

        <div className="card" style={{ borderLeft: '4px solid #10b981' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-muted)' }}>Resolved</p>
              <h3 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#10b981', margin: '0.25rem 0' }}>
                {resolvedCount}
              </h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Successfully cleared</p>
            </div>
            <div style={{ width: '44px', height: '44px', borderRadius: '12px', backgroundColor: '#dcfce7', color: '#15803d', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle size={22} />
            </div>
          </div>
        </div>

        <div className="card" style={{ borderLeft: '4px solid #0284c7' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-muted)' }}>Public Bins Active</p>
              <h3 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0284c7', margin: '0.25rem 0' }}>
                {bins.length}
              </h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Monitored in municipal grid</p>
            </div>
            <div style={{ width: '44px', height: '44px', borderRadius: '12px', backgroundColor: '#e0f2fe', color: '#0369a1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Trash2 size={22} />
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        {/* My Recent Reports */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <h3 style={{ fontWeight: 700, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertCircle size={18} color="var(--primary)" /> My Waste Reports
            </h3>
            <Link to="/complaints" style={{ fontSize: '0.8125rem', color: 'var(--primary)', fontWeight: 600, textDecoration: 'none' }}>
              View All →
            </Link>
          </div>

          {myComplaints.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-muted)' }}>
              <CheckCircle size={36} color="#10b981" style={{ margin: '0 auto 0.75rem', opacity: 0.7 }} />
              <p style={{ fontWeight: 600, color: 'var(--text-primary)' }}>No active grievances</p>
              <p style={{ fontSize: '0.8125rem', marginTop: '0.25rem' }}>Notice an overflowing or broken bin? Submit a report anytime.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {myComplaints.slice(0, 4).map(c => (
                <div
                  key={c.id}
                  style={{
                    padding: '0.875rem 1rem',
                    backgroundColor: 'var(--bg-main)',
                    borderRadius: '10px',
                    border: '1px solid var(--border-color)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.75rem'
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                      <span style={{ fontWeight: 700, fontSize: '0.8125rem', color: 'var(--primary)' }}>{c.complaint_code}</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>• {c.category}</span>
                    </div>
                    <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {c.location}
                    </p>
                    <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                      Submitted on {new Date(c.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <StatusBadge status={c.status} type="complaint" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Public Waste Collection Guidelines */}
        <div className="card">
          <h3 style={{ fontWeight: 700, fontSize: '1.05rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Calendar size={18} color="var(--primary)" /> Collection Schedule & Segregation
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
            <div style={{ padding: '0.75rem 1rem', backgroundColor: '#ecfdf5', borderRadius: '8px', borderLeft: '3px solid #10b981' }}>
              <p style={{ fontWeight: 700, fontSize: '0.875rem', color: '#065f46' }}>🟢 Wet / Organic Waste</p>
              <p style={{ fontSize: '0.75rem', color: '#047857', marginTop: '0.25rem' }}>Collected Daily (6:30 AM – 9:00 AM). Kitchen scraps, vegetable peelings, food leftovers.</p>
            </div>
            <div style={{ padding: '0.75rem 1rem', backgroundColor: '#e0f2fe', borderRadius: '8px', borderLeft: '3px solid #0284c7' }}>
              <p style={{ fontWeight: 700, fontSize: '0.875rem', color: '#075985' }}>🔵 Dry / Recyclable Waste</p>
              <p style={{ fontSize: '0.75rem', color: '#0369a1', marginTop: '0.25rem' }}>Collected Twice a Week (Wed & Sat). Cardboard, paper, clean plastic bottles, tin cans.</p>
            </div>
            <div style={{ padding: '0.75rem 1rem', backgroundColor: '#fef3c7', borderRadius: '8px', borderLeft: '3px solid #f59e0b' }}>
              <p style={{ fontWeight: 700, fontSize: '0.875rem', color: '#92400e' }}>🟡 Hazardous & E-Waste</p>
              <p style={{ fontSize: '0.75rem', color: '#b45309', marginTop: '0.25rem' }}>Special pickup on 1st Sunday of every month or drop off at municipal designated kiosks.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Nearby Bins Map Preview Card */}
      <div className="card" style={{ padding: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <h3 style={{ fontWeight: 700, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <MapPin size={18} color="var(--primary)" /> Public Bins in Your Zone
            </h3>
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>Find the nearest disposal point with real-time fill capacity</p>
          </div>
          <Link to="/map" className="btn btn-outline btn-sm">
            Open Interactive Map <ArrowRight size={14} />
          </Link>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
          {bins.slice(0, 4).map(b => (
            <div key={b.id} style={{ padding: '1rem', backgroundColor: 'var(--bg-main)', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--primary)' }}>{b.bin_code}</span>
                <StatusBadge status={b.status_category} type="bin" />
              </div>
              <p style={{ fontWeight: 600, fontSize: '0.875rem' }}>{b.bin_name}</p>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>{b.area_address}</p>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                <span>Fill Level</span>
                <span style={{ fontWeight: 700 }}>{b.current_fill_level}%</span>
              </div>
              <div style={{ height: '6px', backgroundColor: '#e2e8f0', borderRadius: '9999px', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${b.current_fill_level}%`,
                    height: '100%',
                    backgroundColor: b.current_fill_level >= 100 ? '#ef4444' : (b.current_fill_level >= 80 ? '#f97316' : (b.current_fill_level >= 60 ? '#f59e0b' : '#10b981'))
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default UserDashboard;
