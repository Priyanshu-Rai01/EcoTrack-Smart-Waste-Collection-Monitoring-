import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Trash2,
  MapPin,
  Truck,
  Users,
  CalendarCheck,
  AlertCircle,
  Bell,
  BarChart3,
  User,
  ShieldCheck,
  Compass
} from 'lucide-react';

const Sidebar = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const role = user?.role || 'user';

  const adminNav = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Cloud IoT Monitor', path: '/monitoring', icon: Activity },
    { name: 'Waste Bins', path: '/bins', icon: Trash2 },
    { name: 'Live Map Monitor', path: '/map', icon: MapPin },
    { name: 'Collection Fleet', path: '/vehicles', icon: Truck },
    { name: 'Drivers', path: '/drivers', icon: Users },
    { name: 'Collection Tasks', path: '/tasks', icon: CalendarCheck },
    { name: 'Citizen Complaints', path: '/complaints', icon: AlertCircle },
    { name: 'Reports & Analytics', path: '/reports', icon: BarChart3 },
    { name: 'Notifications', path: '/notifications', icon: Bell },
    { name: 'System Profile', path: '/profile', icon: User }
  ];

  const driverNav = [
    { name: 'Driver Dashboard', path: '/driver-dashboard', icon: CalendarCheck },
    { name: 'Cloud IoT Monitor', path: '/monitoring', icon: Activity },
    { name: 'Assigned Route Map', path: '/map', icon: MapPin },
    { name: 'All Tasks', path: '/tasks', icon: Compass },
    { name: 'Report Bin Issue', path: '/complaints', icon: AlertCircle },
    { name: 'Notifications', path: '/notifications', icon: Bell },
    { name: 'My Profile', path: '/profile', icon: User }
  ];

  const userNav = [
    { name: 'Citizen Portal', path: '/user-dashboard', icon: LayoutDashboard },
    { name: 'Find Public Bins', path: '/map', icon: MapPin },
    { name: 'Report Waste Issue', path: '/complaints', icon: AlertCircle },
    { name: 'Notifications', path: '/notifications', icon: Bell },
    { name: 'My Profile', path: '/profile', icon: User }
  ];

  const navItems = role === 'admin' ? adminNav : (role === 'driver' ? driverNav : userNav);

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.4)',
            zIndex: 45,
            display: 'block'
          }}
        />
      )}

      <aside
        style={{
          width: '260px',
          backgroundColor: 'var(--bg-card)',
          borderRight: '1px solid var(--border-color)',
          display: 'flex',
          flexDirection: 'column',
          height: '100vh',
          position: 'sticky',
          top: 0,
          zIndex: 50,
          transition: 'transform 0.3s ease',
          flexShrink: 0
        }}
      >
        {/* Brand header */}
        <div
          style={{
            padding: '1.25rem 1.5rem',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem'
          }}
        >
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              backgroundColor: 'var(--primary)',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.25rem'
            }}
          >
            ♻️
          </div>
          <div>
            <h2 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>
              EcoTrack
            </h2>
            <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
              Smart Waste Cloud
            </p>
          </div>
        </div>

        {/* User Role Badge preview */}
        <div style={{ padding: '0.875rem 1.25rem', margin: '0.75rem 1rem 0.25rem', backgroundColor: 'var(--bg-main)', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
          <ShieldCheck size={18} color="var(--primary)" />
          <div>
            <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-primary)' }}>
              {user?.full_name || 'Active User'}
            </p>
            <p style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
              {role} Account
            </p>
          </div>
        </div>

        {/* Navigation list */}
        <nav style={{ flex: 1, padding: '1rem 0.75rem', overflowY: 'auto' }}>
          <p style={{ fontSize: '0.6875rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', padding: '0 0.75rem 0.5rem', letterSpacing: '0.05em' }}>
            Menu
          </p>
          <ul style={{ listStyle: 'none' }}>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.path} style={{ marginBottom: '0.25rem' }}>
                  <NavLink
                    to={item.path}
                    onClick={onClose}
                    style={({ isActive }) => ({
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      padding: '0.625rem 0.875rem',
                      borderRadius: '8px',
                      textDecoration: 'none',
                      fontSize: '0.875rem',
                      fontWeight: isActive ? 600 : 500,
                      backgroundColor: isActive ? 'var(--primary-light)' : 'transparent',
                      color: isActive ? 'var(--primary)' : 'var(--text-secondary)',
                      transition: 'all 0.15s ease'
                    })}
                  >
                    <Icon size={18} />
                    <span>{item.name}</span>
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Municipal Sustainability notice footer */}
        <div style={{ padding: '1rem 1.25rem', borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--bg-main)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.9rem' }}>🌱</span>
            <div>
              <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                Clean City Initiative
              </p>
              <p style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>
                IoT Telemetry Enabled
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
