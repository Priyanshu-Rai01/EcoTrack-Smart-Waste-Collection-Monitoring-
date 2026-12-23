import React from 'react';

const StatusBadge = ({ status, type = 'bin' }) => {
  if (!status) return null;

  // Waste Bin Status
  if (type === 'bin') {
    switch (status) {
      case 'Normal':
        return <span className="badge badge-normal">● Normal</span>;
      case 'Nearly Full':
        return <span className="badge badge-nearly">● Nearly Full</span>;
      case 'Collection Required':
        return <span className="badge badge-required">▲ Collection Required</span>;
      case 'Overflowing':
        return <span className="badge badge-overflow">⚠️ Overflowing</span>;
      default:
        return <span className="badge" style={{ backgroundColor: '#f1f5f9', color: '#475569' }}>{status}</span>;
    }
  }

  // Task Status
  if (type === 'task') {
    switch (status) {
      case 'Completed':
        return <span className="badge badge-normal">✓ Completed</span>;
      case 'In Progress':
        return <span className="badge" style={{ backgroundColor: '#e0f2fe', color: '#0369a1' }}>⏳ In Progress</span>;
      case 'Pending':
        return <span className="badge badge-nearly">🕒 Pending</span>;
      case 'Missed':
        return <span className="badge badge-overflow">✕ Missed</span>;
      default:
        return <span className="badge">{status}</span>;
    }
  }

  // Complaint Status
  if (type === 'complaint') {
    switch (status) {
      case 'Resolved':
        return <span className="badge badge-normal">✓ Resolved</span>;
      case 'Assigned':
        return <span className="badge" style={{ backgroundColor: '#e0f2fe', color: '#0369a1' }}>🚚 Assigned</span>;
      case 'Under Review':
        return <span className="badge badge-nearly">🔍 Under Review</span>;
      case 'Submitted':
        return <span className="badge" style={{ backgroundColor: '#f1f5f9', color: '#475569' }}>📝 Submitted</span>;
      case 'Rejected':
        return <span className="badge" style={{ backgroundColor: '#f3f4f6', color: '#9ca3af' }}>✕ Rejected</span>;
      default:
        return <span className="badge">{status}</span>;
    }
  }

  // Vehicle Status
  if (type === 'vehicle') {
    switch (status) {
      case 'active':
        return <span className="badge badge-normal">● Active</span>;
      case 'on_route':
        return <span className="badge" style={{ backgroundColor: '#e0f2fe', color: '#0369a1' }}>🚚 On Route</span>;
      case 'maintenance':
        return <span className="badge badge-nearly">🔧 Maintenance</span>;
      case 'inactive':
        return <span className="badge" style={{ backgroundColor: '#fee2e2', color: '#b91c1c' }}>● Inactive</span>;
      default:
        return <span className="badge">{status}</span>;
    }
  }

  // Driver Availability
  if (type === 'driver') {
    switch (status) {
      case 'available':
        return <span className="badge badge-normal">● Available</span>;
      case 'on_duty':
        return <span className="badge" style={{ backgroundColor: '#e0f2fe', color: '#0369a1' }}>🚚 On Duty</span>;
      case 'off_duty':
        return <span className="badge" style={{ backgroundColor: '#f1f5f9', color: '#64748b' }}>○ Off Duty</span>;
      default:
        return <span className="badge">{status}</span>;
    }
  }

  return <span className="badge">{status}</span>;
};

export default StatusBadge;
