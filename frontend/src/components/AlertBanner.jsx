import React from 'react';
import { AlertCircle, CheckCircle, Info, AlertTriangle, X } from 'lucide-react';

const AlertBanner = ({ type = 'info', message, onClose }) => {
  if (!message) return null;

  const styles = {
    info: { bg: '#f0f9ff', border: '#bae6fd', color: '#0369a1', icon: Info },
    success: { bg: '#f0fdf4', border: '#bbf7d0', color: '#15803d', icon: CheckCircle },
    warning: { bg: '#fffbeb', border: '#fde68a', color: '#b45309', icon: AlertTriangle },
    error: { bg: '#fef2f2', border: '#fecaca', color: '#b91c1c', icon: AlertCircle }
  };

  const style = styles[type] || styles.info;
  const Icon = style.icon;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0.75rem 1rem',
        backgroundColor: style.bg,
        border: `1px solid ${style.border}`,
        borderRadius: '8px',
        color: style.color,
        fontSize: '0.875rem',
        marginBottom: '1rem'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <Icon size={18} />
        <span>{message}</span>
      </div>
      {onClose && (
        <button
          onClick={onClose}
          style={{ background: 'none', border: 'none', color: style.color, cursor: 'pointer', display: 'flex' }}
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
};

export default AlertBanner;
