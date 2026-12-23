import React from 'react';

const StatCard = ({ title, value, subtitle, icon: Icon, color = 'var(--primary)', trend, onClick }) => {
  return (
    <div
      className="card"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        cursor: onClick ? 'pointer' : 'default',
        padding: '1.25rem 1.5rem',
        borderLeft: `4px solid ${color}`
      }}
      onClick={onClick}
    >
      <div>
        <p style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.025em' }}>
          {title}
        </p>
        <h3 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0.25rem 0' }}>
          {value !== undefined ? value : '—'}
        </h3>
        {subtitle && (
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {subtitle}
          </p>
        )}
        {trend && (
          <p style={{ fontSize: '0.75rem', color: trend.isPositive ? '#16a34a' : '#dc2626', marginTop: '0.25rem', fontWeight: 500 }}>
            {trend.text}
          </p>
        )}
      </div>
      {Icon && (
        <div
          style={{
            width: '48px',
            height: '48px',
            borderRadius: '12px',
            backgroundColor: `${color}18`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: color
          }}
        >
          <Icon size={24} />
        </div>
      )}
    </div>
  );
};

export default StatCard;
