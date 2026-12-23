import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';
import { Bell, CheckCheck, AlertTriangle, Calendar, MessageSquare, Trash2, Truck } from 'lucide-react';

const TYPE_ICONS = {
  overflow_alert: { icon: AlertTriangle, color: '#ef4444' },
  fill_alert: { icon: AlertTriangle, color: '#f59e0b' },
  schedule: { icon: Calendar, color: '#0284c7' },
  complaint: { icon: MessageSquare, color: '#8b5cf6' },
  task_complete: { icon: Truck, color: '#059669' },
  missed_task: { icon: Calendar, color: '#ef4444' },
  system: { icon: Bell, color: '#94a3b8' }
};

const NotificationsPage = () => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await api.get('/notifications?limit=50');
      if (res.success) {
        setNotifications(res.notifications || []);
        setUnreadCount(res.unread_count || 0);
      }
    } catch (err) {
      setError('Failed to load notifications: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchNotifications(); }, []);

  const handleMarkRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAll = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
      setSuccess('All notifications marked as read.');
    } catch (err) {
      setError('Failed: ' + err.message);
    }
  };

  const getEntityLink = (notif) => {
    if (notif.related_entity_type === 'bin') return `/bins/${notif.related_entity_id}`;
    if (notif.related_entity_type === 'task') return `/tasks`;
    if (notif.related_entity_type === 'complaint') return `/complaints`;
    return null;
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div style={{ maxWidth: '760px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Notifications</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            {unreadCount > 0 ? `${unreadCount} unread notification(s)` : 'All caught up!'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button className="btn btn-secondary" onClick={handleMarkAll}>
            <CheckCheck size={16} /> Mark All Read
          </button>
        )}
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
      {success && <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />}

      {notifications.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '4rem' }}>
          <Bell size={44} style={{ margin: '0 auto 1rem', opacity: 0.2, display: 'block' }} />
          <h3 style={{ fontWeight: 700 }}>No Notifications</h3>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>You're all caught up! New alerts will appear here.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
          {notifications.map(notif => {
            const typeInfo = TYPE_ICONS[notif.type] || TYPE_ICONS.system;
            const Icon = typeInfo.icon;
            const link = getEntityLink(notif);

            const content = (
              <div
                key={notif.id}
                style={{
                  padding: '1rem 1.25rem',
                  backgroundColor: notif.is_read ? 'var(--bg-card)' : 'rgba(5, 150, 105, 0.04)',
                  border: `1px solid ${notif.is_read ? 'var(--border-color)' : 'rgba(5, 150, 105, 0.2)'}`,
                  borderRadius: '10px',
                  display: 'flex',
                  gap: '1rem',
                  alignItems: 'flex-start',
                  cursor: link ? 'pointer' : 'default',
                  transition: 'background-color 0.15s ease'
                }}
              >
                <div style={{
                  width: '40px', height: '40px', borderRadius: '50%', flexShrink: 0,
                  backgroundColor: `${typeInfo.color}15`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                  <Icon size={20} color={typeInfo.color} />
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                    <p style={{ fontWeight: 700, fontSize: '0.9375rem', color: 'var(--text-primary)' }}>{notif.title}</p>
                    {!notif.is_read && (
                      <span style={{ flexShrink: 0, padding: '0.15rem 0.5rem', backgroundColor: '#059669', color: 'white', borderRadius: '9999px', fontSize: '0.7rem', fontWeight: 700 }}>
                        New
                      </span>
                    )}
                  </div>
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.25rem', lineHeight: 1.4 }}>{notif.message}</p>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem' }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {new Date(notif.created_at).toLocaleString([], { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                    </span>
                    {!notif.is_read && (
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ fontSize: '0.75rem', padding: '0.25rem 0.625rem' }}
                        onClick={(e) => { e.stopPropagation(); handleMarkRead(notif.id); }}
                      >
                        Mark Read
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );

            return link ? (
              <Link key={notif.id} to={link} style={{ textDecoration: 'none' }} onClick={() => !notif.is_read && handleMarkRead(notif.id)}>
                {content}
              </Link>
            ) : <div key={notif.id}>{content}</div>;
          })}
        </div>
      )}
    </div>
  );
};

export default NotificationsPage;
