import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';

// Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import AdminDashboard from './pages/AdminDashboard';
import UserDashboard from './pages/UserDashboard';
import DriverDashboard from './pages/DriverDashboard';
import BinsPage from './pages/BinsPage';
import BinDetailsPage from './pages/BinDetailsPage';
import MapPage from './pages/MapPage';
import VehiclesPage from './pages/VehiclesPage';
import DriversPage from './pages/DriversPage';
import TasksPage from './pages/TasksPage';
import ComplaintsPage from './pages/ComplaintsPage';
import NotificationsPage from './pages/NotificationsPage';
import ReportsPage from './pages/ReportsPage';
import MonitoringPage from './pages/MonitoringPage';
import ProfilePage from './pages/ProfilePage';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Protected Routes inside DashboardLayout */}
          <Route
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            {/* Admin Overview */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            {/* Citizen Portal */}
            <Route
              path="/user-dashboard"
              element={
                <ProtectedRoute allowedRoles={['user', 'admin']}>
                  <UserDashboard />
                </ProtectedRoute>
              }
            />

            {/* Driver Portal */}
            <Route
              path="/driver-dashboard"
              element={
                <ProtectedRoute allowedRoles={['driver', 'admin']}>
                  <DriverDashboard />
                </ProtectedRoute>
              }
            />

            {/* Waste Bins Management & Details */}
            <Route path="/bins" element={<BinsPage />} />
            <Route path="/bins/:id" element={<BinDetailsPage />} />

            {/* Interactive Leaflet Map */}
            <Route path="/map" element={<MapPage />} />

            {/* Fleet & Driver Management (Admin only) */}
            <Route
              path="/vehicles"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <VehiclesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/drivers"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <DriversPage />
                </ProtectedRoute>
              }
            />

            {/* Collection Tasks & Route Management (Admin and Driver) */}
            <Route
              path="/tasks"
              element={
                <ProtectedRoute allowedRoles={['admin', 'driver']}>
                  <TasksPage />
                </ProtectedRoute>
              }
            />

            {/* Complaints & Grievance Redressal */}
            <Route path="/complaints" element={<ComplaintsPage />} />

            {/* In-App Notifications */}
            <Route path="/notifications" element={<NotificationsPage />} />

            {/* Reports & Analytics (Admin only) */}
            <Route
              path="/reports"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <ReportsPage />
                </ProtectedRoute>
              }
            />

            {/* Cloud IoT Telemetry Monitor */}
            <Route
              path="/monitoring"
              element={
                <ProtectedRoute allowedRoles={['admin', 'driver']}>
                  <MonitoringPage />
                </ProtectedRoute>
              }
            />

            {/* User Profile */}
            <Route path="/profile" element={<ProfilePage />} />
          </Route>

          {/* Catch-all redirect to Home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
