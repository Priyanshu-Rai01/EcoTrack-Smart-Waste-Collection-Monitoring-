import React from 'react';

const FillProgressBar = ({ level = 0, showLabel = true, height = 8 }) => {
  const percentage = Math.max(0, Math.min(100, parseInt(level, 10) || 0));

  let color = 'var(--status-normal)';
  if (percentage >= 100) {
    color = 'var(--status-overflow)';
  } else if (percentage >= 80) {
    color = 'var(--status-required)';
  } else if (percentage >= 60) {
    color = 'var(--status-nearly)';
  }

  return (
    <div style={{ width: '100%' }}>
      {showLabel && (
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.25rem', color: 'var(--text-secondary)' }}>
          <span>Fill Level</span>
          <span style={{ color }}>{percentage}%</span>
        </div>
      )}
      <div className="progress-bar-container" style={{ height: `${height}px` }}>
        <div
          className="progress-bar-fill"
          style={{
            width: `${percentage}%`,
            backgroundColor: color
          }}
        />
      </div>
    </div>
  );
};

export default FillProgressBar;
