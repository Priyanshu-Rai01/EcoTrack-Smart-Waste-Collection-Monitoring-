import React from 'react';
import { Link } from 'react-router-dom';
import {
  Trash2,
  MapPin,
  Truck,
  Activity,
  Shield,
  ArrowRight,
  BarChart3,
  CheckCircle,
  Globe,
  Bell
} from 'lucide-react';

const LandingPage = () => {
  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', color: '#0f172a' }}>
      {/* Top Navbar */}
      <header
        style={{
          borderBottom: '1px solid #e2e8f0',
          backgroundColor: '#ffffff',
          position: 'sticky',
          top: 0,
          zIndex: 50
        }}
      >
        <div
          style={{
            maxWidth: '1200px',
            margin: '0 auto',
            padding: '1rem 1.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
            <span style={{ fontSize: '1.75rem' }}>♻️</span>
            <div>
              <span style={{ fontWeight: 800, fontSize: '1.25rem', color: '#059669', letterSpacing: '-0.02em' }}>
                EcoTrack
              </span>
              <span style={{ display: 'block', fontSize: '0.6875rem', color: '#64748b', fontWeight: 600 }}>
                SMART WASTE CLOUD
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <Link to="/login" className="btn btn-secondary">
              Sign In
            </Link>
            <Link to="/register" className="btn btn-primary">
              Citizen Register
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section
        style={{
          padding: '5rem 1.5rem 4rem',
          maxWidth: '1200px',
          margin: '0 auto',
          textAlign: 'center'
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.35rem 1rem',
            backgroundColor: '#ecfdf5',
            color: '#059669',
            borderRadius: '9999px',
            fontSize: '0.875rem',
            fontWeight: 600,
            marginBottom: '1.5rem'
          }}
        >
          <Activity size={16} /> Intelligent Municipal Waste Monitoring Platform
        </div>

        <h1
          style={{
            fontSize: 'clamp(2.25rem, 5vw, 3.75rem)',
            fontWeight: 800,
            letterSpacing: '-0.03em',
            lineHeight: 1.15,
            color: '#0f172a',
            marginBottom: '1.5rem'
          }}
        >
          Cloud-Based Smart Waste <br />
          <span style={{ color: '#059669' }}>Collection & Fleet Monitoring</span>
        </h1>

        <p
          style={{
            fontSize: '1.125rem',
            color: '#475569',
            maxWidth: '750px',
            margin: '0 auto 2.5rem',
            lineHeight: 1.6
          }}
        >
          Empowering municipalities, collection staff, and citizens with real-time IoT bin telemetry,
          smart route scheduling, GPS fleet tracking, and instant grievance redressal.
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <Link to="/login" className="btn btn-primary" style={{ padding: '0.75rem 1.75rem', fontSize: '1rem' }}>
            Access Operations Portal <ArrowRight size={18} />
          </Link>
          <Link to="/map" className="btn btn-secondary" style={{ padding: '0.75rem 1.75rem', fontSize: '1rem' }}>
            <MapPin size={18} /> View Public Bins Map
          </Link>
        </div>

        {/* Live Metric Badges Preview */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '1.25rem',
            marginTop: '4rem',
            textAlign: 'left'
          }}
        >
          <div className="card" style={{ borderTop: '3px solid #10b981' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
              <Trash2 color="#10b981" size={20} />
              <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#64748b' }}>IoT Sensor Telemetry</span>
            </div>
            <h4 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Ultrasonic Sensors</h4>
            <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>Continuous fill level & overflow prevention</p>
          </div>

          <div className="card" style={{ borderTop: '3px solid #0284c7' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
              <Truck color="#0284c7" size={20} />
              <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#64748b' }}>Fleet Management</span>
            </div>
            <h4 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Live GPS Routes</h4>
            <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>Optimized municipal dispatch & vehicle tracking</p>
          </div>

          <div className="card" style={{ borderTop: '3px solid #f59e0b' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
              <Bell color="#f59e0b" size={20} />
              <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#64748b' }}>Automated Alerts</span>
            </div>
            <h4 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Zero Duplicates</h4>
            <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>Threshold notifications at 80% and 100% fill</p>
          </div>

          <div className="card" style={{ borderTop: '3px solid #8b5cf6' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
              <BarChart3 color="#8b5cf6" size={20} />
              <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#64748b' }}>Analytical Insights</span>
            </div>
            <h4 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Data-Driven</h4>
            <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>Efficiency rates, trends, and CSV reports</p>
          </div>
        </div>
      </section>

      {/* Key Features Section */}
      <section style={{ backgroundColor: '#ffffff', padding: '5rem 1.5rem', borderTop: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
            <h2 style={{ fontSize: '2rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.75rem' }}>
              Engineered for Sustainable Urban Living
            </h2>
            <p style={{ color: '#64748b', maxWidth: '600px', margin: '0 auto' }}>
              Transforming traditional waste collection into a smart, responsive municipal infrastructure.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>
            <div style={{ padding: '1.5rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <div style={{ width: '44px', height: '44px', borderRadius: '8px', backgroundColor: '#ecfdf5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
                <Trash2 size={24} />
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.5rem' }}>Smart Waste Bin Monitoring</h3>
              <p style={{ color: '#64748b', fontSize: '0.875rem', lineHeight: 1.6 }}>
                Categorizes bins from Normal (0-59%), Nearly Full (60-79%), Collection Required (80-99%), to Overflowing (100%).
                Simulated sensor telemetry records ultrasonic distance and battery status.
              </p>
            </div>

            <div style={{ padding: '1.5rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <div style={{ width: '44px', height: '44px', borderRadius: '8px', backgroundColor: '#e0f2fe', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
                <MapPin size={24} />
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.5rem' }}>Interactive OpenStreetMap</h3>
              <p style={{ color: '#64748b', fontSize: '0.875rem', lineHeight: 1.6 }}>
                Leaflet-powered map displaying color-coded bin markers, active collection vehicles, and status filters.
                Provides comprehensive spatial awareness without expensive mapping licenses.
              </p>
            </div>

            <div style={{ padding: '1.5rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <div style={{ width: '44px', height: '44px', borderRadius: '8px', backgroundColor: '#fef3c7', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
                <Shield size={24} />
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.5rem' }}>Role-Based Access Control</h3>
              <p style={{ color: '#64748b', fontSize: '0.875rem', lineHeight: 1.6 }}>
                Distinct, secure portals for Municipal Admins, Collection Drivers, and Public Citizens with JWT authentication,
                bcrypt password hashing, and server-side authorization enforcement.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section style={{ padding: '5rem 1.5rem', maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h2 style={{ fontSize: '2rem', fontWeight: 800 }}>Benefits of Smart Waste Management</h2>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
          {[
            { title: '30% Fuel & Emission Reduction', desc: 'Eliminate unnecessary rounds by only dispatching trucks to bins that need collection.' },
            { title: 'Zero Overflowing Public Bins', desc: 'Real-time telemetry and automated alerts prevent unsightly and unhygienic waste spills.' },
            { title: 'Transparent Citizen Redressal', desc: 'Public complaint ticketing with live tracking from submission to resolution.' },
            { title: 'Complete Auditability', desc: 'Atomic transactions record timestamps, waste volume, and operator history for every collection.' }
          ].map((b, idx) => (
            <div key={idx} className="card" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
              <CheckCircle size={22} color="#059669" style={{ flexShrink: 0, marginTop: '0.2rem' }} />
              <div>
                <h4 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '0.25rem' }}>{b.title}</h4>
                <p style={{ fontSize: '0.875rem', color: '#64748b', lineHeight: 1.5 }}>{b.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer style={{ backgroundColor: '#0f172a', color: '#94a3b8', padding: '3rem 1.5rem 2rem' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '2rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#ffffff', marginBottom: '0.5rem' }}>
              <span style={{ fontSize: '1.5rem' }}>♻️</span>
              <span style={{ fontWeight: 800, fontSize: '1.125rem' }}>EcoTrack</span>
            </div>
            <p style={{ fontSize: '0.875rem', maxWidth: '320px', lineHeight: 1.5 }}>
              Cloud-Based Smart Waste Collection Monitoring System. Developed for sustainable smart cities.
            </p>
          </div>

          <div>
            <h5 style={{ color: '#ffffff', fontWeight: 600, marginBottom: '0.75rem', fontSize: '0.875rem' }}>Tech Stack</h5>
            <p style={{ fontSize: '0.8125rem', lineHeight: 1.8 }}>
              • React.js & Vite<br />
              • Node.js & Express<br />
              • MySQL 8.0 & Workbench<br />
              • Leaflet & OpenStreetMap<br />
              • JWT & Bcrypt
            </p>
          </div>

          <div>
            <h5 style={{ color: '#ffffff', fontWeight: 600, marginBottom: '0.75rem', fontSize: '0.875rem' }}>Demo Credentials</h5>
            <p style={{ fontSize: '0.8125rem', lineHeight: 1.8 }}>
              Admin: admin@smartwaste.com / Admin@123<br />
              Driver: driver@smartwaste.com / Driver@123<br />
              Citizen: citizen@smartwaste.com / User@123
            </p>
          </div>
        </div>

        <div style={{ maxWidth: '1200px', margin: '2.5rem auto 0', paddingTop: '1.5rem', borderTop: '1px solid #1e293b', textAlign: 'center', fontSize: '0.75rem' }}>
          © 2026 EcoTrack Smart Waste Management System. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
