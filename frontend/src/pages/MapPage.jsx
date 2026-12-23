import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import FillProgressBar from '../components/FillProgressBar';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';
import { MapPin, Truck, Filter, RefreshCw, Info } from 'lucide-react';

// Fix default Leaflet icon issue with bundlers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const STATUS_COLORS = {
  'Normal': '#10b981',
  'Nearly Full': '#f59e0b',
  'Collection Required': '#f97316',
  'Overflowing': '#ef4444'
};

const createColoredIcon = (color, isVehicle = false) => {
  const size = isVehicle ? 28 : 22;
  return L.divIcon({
    className: '',
    html: `<div style="
      width: ${size}px; height: ${size}px;
      background-color: ${color};
      border: 3px solid white;
      border-radius: 50%;
      box-shadow: 0 2px 8px rgba(0,0,0,0.4);
      display: flex; align-items: center; justify-content: center;
      color: white; font-size: ${isVehicle ? '12px' : '10px'}; font-weight: bold;
    ">${isVehicle ? '🚛' : '♻'}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -(size / 2)]
  });
};

const MapPage = () => {
  const [searchParams] = useSearchParams();
  const focusBinId = searchParams.get('bin');

  const [bins, setBins] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [showVehicles, setShowVehicles] = useState(true);
  const [mapCenter, setMapCenter] = useState([12.9716, 77.5946]);
  const mapRef = useRef(null);

  const fetchData = async () => {
    try {
      const params = filterStatus ? `?status=${filterStatus}` : '';
      const [binsRes, vehiclesRes] = await Promise.all([
        api.get(`/bins${params}`),
        api.get('/vehicles?status=active')
      ]);

      if (binsRes.success) setBins(binsRes.bins || []);
      if (vehiclesRes.success) setVehicles(vehiclesRes.vehicles || []);

      // If focusing on specific bin, adjust center
      if (focusBinId && binsRes.bins) {
        const target = binsRes.bins.find(b => String(b.id) === focusBinId);
        if (target) {
          setMapCenter([parseFloat(target.latitude), parseFloat(target.longitude)]);
        }
      }
    } catch (err) {
      setError('Failed to load map data: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 25000);
    return () => clearInterval(interval);
  }, [filterStatus]);

  if (loading) return <LoadingSpinner message="Loading map data..." />;

  const statsText = `${bins.filter(b => b.status_category === 'Overflowing').length} overflowing, ${bins.filter(b => b.status_category === 'Collection Required').length} need collection`;

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Live Waste Bin Map</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>OpenStreetMap · {bins.length} bins · {statsText}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', cursor: 'pointer' }}>
            <input type="checkbox" checked={showVehicles} onChange={e => setShowVehicles(e.target.checked)} />
            <Truck size={16} /> Show Vehicles
          </label>
          <select className="form-select" style={{ width: 'auto' }} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="">All Bin Statuses</option>
            <option value="Normal">Normal</option>
            <option value="Nearly Full">Nearly Full</option>
            <option value="Collection Required">Collection Required</option>
            <option value="Overflowing">Overflowing</option>
          </select>
          <button className="btn btn-secondary btn-sm" onClick={fetchData}><RefreshCw size={15} /> Refresh</button>
        </div>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}

      {/* Simulated data notice */}
      <div style={{ marginBottom: '1rem', padding: '0.625rem 1rem', backgroundColor: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '0.625rem', fontSize: '0.8125rem', color: '#0369a1' }}>
        <Info size={16} />
        Vehicle locations and sensor readings shown are <strong>simulated demo data</strong>. In production, this map would receive live GPS and IoT telemetry.
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
        {Object.entries(STATUS_COLORS).map(([status, color]) => (
          <div key={status} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8125rem' }}>
            <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: color, border: '2px solid white', boxShadow: '0 1px 3px rgba(0,0,0,0.3)' }} />
            {status}
          </div>
        ))}
        {showVehicles && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8125rem' }}>
            <span>🚛</span> Collection Vehicles
          </div>
        )}
      </div>

      {/* Map */}
      <div style={{ height: '580px', borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-md)' }}>
        <MapContainer
          center={mapCenter}
          zoom={13}
          style={{ width: '100%', height: '100%' }}
          ref={mapRef}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* Bin Markers */}
          {bins.map(bin => {
            const lat = parseFloat(bin.latitude);
            const lng = parseFloat(bin.longitude);
            if (isNaN(lat) || isNaN(lng)) return null;

            const color = STATUS_COLORS[bin.status_category] || '#10b981';
            const isOverflowing = bin.status_category === 'Overflowing';

            return (
              <React.Fragment key={bin.id}>
                {isOverflowing && (
                  <Circle center={[lat, lng]} radius={80} color="#ef4444" fillColor="#ef444440" weight={2} />
                )}
                <Marker
                  position={[lat, lng]}
                  icon={createColoredIcon(color)}
                >
                  <Popup maxWidth={280}>
                    <div style={{ fontFamily: 'inherit', fontSize: '0.875rem', minWidth: '220px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <strong style={{ color: 'var(--primary)' }}>{bin.bin_code}</strong>
                        <span style={{ padding: '0.1rem 0.5rem', borderRadius: '9999px', fontSize: '0.7rem', fontWeight: 700, backgroundColor: `${color}20`, color }}>
                          {bin.status_category}
                        </span>
                      </div>
                      <p style={{ fontWeight: 600, marginBottom: '0.35rem' }}>{bin.bin_name}</p>
                      <p style={{ color: '#64748b', fontSize: '0.8rem', marginBottom: '0.5rem' }}>{bin.area_address}</p>

                      {/* Fill Progress */}
                      <div style={{ marginBottom: '0.5rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '3px' }}>
                          <span>Fill Level</span><span style={{ fontWeight: 700, color }}>{bin.current_fill_level}%</span>
                        </div>
                        <div style={{ height: '6px', backgroundColor: '#e2e8f0', borderRadius: '9999px', overflow: 'hidden' }}>
                          <div style={{ width: `${bin.current_fill_level}%`, height: '100%', backgroundColor: color, borderRadius: '9999px' }} />
                        </div>
                      </div>

                      <p style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                        Type: {bin.bin_type} · {bin.capacity_liters}L<br />
                        Updated: {new Date(bin.last_sensor_update).toLocaleTimeString()}
                      </p>
                      <Link to={`/bins/${bin.id}`} style={{ display: 'block', marginTop: '0.5rem', textAlign: 'center', backgroundColor: '#059669', color: 'white', padding: '0.375rem 0.75rem', borderRadius: '6px', textDecoration: 'none', fontWeight: 600, fontSize: '0.8125rem' }}>
                        View Details →
                      </Link>
                    </div>
                  </Popup>
                </Marker>
              </React.Fragment>
            );
          })}

          {/* Vehicle Markers */}
          {showVehicles && vehicles.map(v => {
            const lat = parseFloat(v.current_latitude);
            const lng = parseFloat(v.current_longitude);
            if (isNaN(lat) || isNaN(lng)) return null;

            return (
              <Marker key={`vehicle-${v.id}`} position={[lat, lng]} icon={createColoredIcon('#0284c7', true)}>
                <Popup maxWidth={220}>
                  <div style={{ fontFamily: 'inherit', fontSize: '0.875rem' }}>
                    <strong>{v.registration_number}</strong>
                    <p style={{ color: '#64748b', fontSize: '0.8rem' }}>{v.vehicle_type}</p>
                    <p style={{ fontSize: '0.8rem' }}>Driver: {v.driver_name || 'Unassigned'}</p>
                    <p style={{ fontSize: '0.8rem', color: '#0284c7', fontWeight: 600 }}>Status: {v.current_status}</p>
                    <p style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.25rem' }}>
                      GPS: {lat.toFixed(4)}, {lng.toFixed(4)}<br />
                      <em>⚠️ Simulated GPS location</em>
                    </p>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>

      {/* Bottom stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '1rem', marginTop: '1.25rem' }}>
        {Object.entries(STATUS_COLORS).map(([status, color]) => {
          const count = bins.filter(b => b.status_category === status).length;
          return (
            <div key={status} className="card" style={{ borderLeft: `3px solid ${color}`, padding: '0.875rem 1rem' }}>
              <p style={{ fontSize: '1.5rem', fontWeight: 800, color }}>{count}</p>
              <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>{status}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MapPage;
