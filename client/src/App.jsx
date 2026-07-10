import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';

// Public pages
import Landing from './pages/Landing';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

// Customer pages
import CustomerDashboard from './pages/customer/Dashboard';
import CreateBooking from './pages/customer/CreateBooking';
import MyBookings from './pages/customer/MyBookings';
import SearchProfessionals from './pages/customer/SearchProfessionals';
import Checkout from './pages/customer/Checkout';

// Professional pages
import ProfessionalDashboard from './pages/professional/Dashboard';
import ProfessionalOnboard from './pages/professional/Onboard';
import MyJobs from './pages/professional/MyJobs';

// Admin pages
import AdminMetrics from './pages/admin/Metrics';

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <ToastProvider>
          <Router>
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              {/* Customer routes */}
              <Route path="/customer/dashboard" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><CustomerDashboard /></ProtectedRoute>} />
              <Route path="/customer/search" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><SearchProfessionals /></ProtectedRoute>} />
              <Route path="/customer/bookings/new" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><CreateBooking /></ProtectedRoute>} />
              <Route path="/customer/bookings" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><MyBookings /></ProtectedRoute>} />
              <Route path="/customer/checkout/:bookingId" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><Checkout /></ProtectedRoute>} />

              {/* Professional routes */}
              <Route path="/professional/dashboard" element={<ProtectedRoute allowedRoles={['PROFESSIONAL']}><ProfessionalDashboard /></ProtectedRoute>} />
              <Route path="/professional/onboard" element={<ProtectedRoute allowedRoles={['PROFESSIONAL']}><ProfessionalOnboard /></ProtectedRoute>} />
              <Route path="/professional/jobs" element={<ProtectedRoute allowedRoles={['PROFESSIONAL']}><MyJobs /></ProtectedRoute>} />

              {/* Admin routes */}
              <Route path="/admin/metrics" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminMetrics /></ProtectedRoute>} />

              {/* Fallback route */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Router>
        </ToastProvider>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;
