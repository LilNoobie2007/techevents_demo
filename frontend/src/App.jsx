// App.js
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

// Public Components
import Home from './components/Home';
import Login from './components/Login';
import Signup from './components/Signup';
import ForgotPassword from './components/ForgotPassword';
import Help from './components/Help';

// User Components
import Dashboard from './components/Dashboard';
import Profile from './components/Profile';
import Settings from './components/Settings';
import MyTickets from './components/MyTickets';

// Management Components
import ManagementDashboard from './components/ManagementDashboard';
import AdminDashboard from './components/AdminDashboard';
import CreateEvent from './components/CreateEvent';
import EditEvent from './components/EditEvent';
import ManagementProfile from './components/ManagementProfile';

// ✅ NEW: Event Management Dashboard (with Sub-Event support)
import EventManagementDashboard from './components/EventManagementDashboard';

// ✅ NEW: Event Detail Page
import EventDetail from './components/EventDetail';

// ✅ Management Placeholder Pages
import ManagementAnalytics from './components/management/ManagementAnalytics';
import ManagementReports from './components/management/ManagementReports';
import ManagementTemplates from './components/management/ManagementTemplates';
import ManagementSettings from './components/management/ManagementSettings';
import ManagementTools from './components/management/ManagementTools';

import './App.css';

// ============================================
// ✅ PROTECTED ROUTE FOR MANAGEMENT
// ============================================
const ManagementRoute = ({ children }) => {
  const userData = localStorage.getItem('user');
  if (!userData) {
    return <Navigate to="/login" replace />;
  }
  
  const user = JSON.parse(userData);
  const isManagement = user.user_type === 'management' || 
                       user.role === 'management' || 
                       user.loginType === 'management' ||
                       user.isManagement === true;
  
  // Also allow sub_admin to access management routes
  const isSubAdmin = user.user_type === 'sub_admin' || 
                     user.role === 'sub_admin' || 
                     user.loginType === 'subadmin';
  
  if (!isManagement && !isSubAdmin) {
    return <Navigate to="/" replace />;
  }
  
  return children;
};

// ============================================
// ✅ PROTECTED ROUTE FOR USERS
// ============================================
const UserRoute = ({ children }) => {
  const userData = localStorage.getItem('user');
  if (!userData) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

// ============================================
// ✅ PROTECTED ROUTE FOR SUB ADMIN
// ============================================
const SubAdminRoute = ({ children }) => {
  const userData = localStorage.getItem('user');
  if (!userData) {
    return <Navigate to="/login" replace />;
  }
  
  const user = JSON.parse(userData);
  const isSubAdmin = user.user_type === 'sub_admin' || 
                     user.role === 'sub_admin' || 
                     user.loginType === 'subadmin';
  
  if (!isSubAdmin) {
    return <Navigate to="/" replace />;
  }
  
  return children;
};

function App() {
  return (
    <Router>
      <Routes>
        {/* ============================================ */}
        {/* PUBLIC ROUTES - Anyone can access */}
        {/* ============================================ */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/help" element={<Help />} />

        {/* ============================================ */}
        {/* USER ROUTES - For logged-in users */}
        {/* ============================================ */}
        <Route path="/dashboard" element={
          <UserRoute>
            <Dashboard />
          </UserRoute>
        } />
        <Route path="/profile" element={
          <UserRoute>
            <Profile />
          </UserRoute>
        } />
        <Route path="/settings" element={
          <UserRoute>
            <Settings />
          </UserRoute>
        } />
        <Route path="/my-tickets" element={
          <UserRoute>
            <MyTickets />
          </UserRoute>
        } />

        {/* ============================================ */}
        {/* MANAGEMENT ROUTES - Protected */}
        {/* ============================================ */}
        <Route path="/management-dashboard" element={
          <ManagementRoute>
            <ManagementDashboard />
          </ManagementRoute>
        } />
        <Route path="/admin-dashboard" element={
          <ManagementRoute>
            <AdminDashboard />
          </ManagementRoute>
        } />
        <Route path="/management-profile" element={
          <ManagementRoute>
            <ManagementProfile />
          </ManagementRoute>
        } />
        
        {/* ✅ NEW: Event Management Dashboard (with Sub-Events) */}
        <Route path="/event-dashboard" element={
          <ManagementRoute>
            <EventManagementDashboard />
          </ManagementRoute>
        } />
        
        {/* ✅ Create Event Route - Both Management and Sub Admin can access */}
        <Route path="/create-event" element={
          <ManagementRoute>
            <CreateEvent />
          </ManagementRoute>
        } />
        
        {/* ✅ Edit Event Route - Both Management and Sub Admin can access */}
        <Route path="/edit-event/:id" element={
          <ManagementRoute>
            <EditEvent />
          </ManagementRoute>
        } />

        {/* ✅ NEW: Event Detail Route - Public access */}
        <Route path="/event/:id" element={<EventDetail />} />
        
        {/* Management Feature Routes */}
        <Route path="/my-events" element={
          <ManagementRoute>
            <ManagementDashboard />
          </ManagementRoute>
        } />
        <Route path="/event-templates" element={
          <ManagementRoute>
            <ManagementTemplates />
          </ManagementRoute>
        } />
        <Route path="/analytics" element={
          <ManagementRoute>
            <ManagementAnalytics />
          </ManagementRoute>
        } />
        <Route path="/revenue-reports" element={
          <ManagementRoute>
            <ManagementReports />
          </ManagementRoute>
        } />
        <Route path="/attendee-reports" element={
          <ManagementRoute>
            <ManagementReports />
          </ManagementRoute>
        } />
        <Route path="/export-data" element={
          <ManagementRoute>
            <ManagementReports />
          </ManagementRoute>
        } />
        <Route path="/notification-settings" element={
          <ManagementRoute>
            <ManagementSettings />
          </ManagementRoute>
        } />
        <Route path="/payment-settings" element={
          <ManagementRoute>
            <ManagementSettings />
          </ManagementRoute>
        } />
        <Route path="/email-templates" element={
          <ManagementRoute>
            <ManagementSettings />
          </ManagementRoute>
        } />
        <Route path="/certificates" element={
          <ManagementRoute>
            <ManagementTools />
          </ManagementRoute>
        } />
        <Route path="/bulk-email" element={
          <ManagementRoute>
            <ManagementTools />
          </ManagementRoute>
        } />

        {/* ============================================ */}
        {/* SUB ADMIN SPECIFIC ROUTES */}
        {/* ============================================ */}
        <Route path="/subadmin-dashboard" element={
          <SubAdminRoute>
            <ManagementDashboard />
          </SubAdminRoute>
        } />

        {/* ============================================ */}
        {/* FALLBACK - Redirect to Home */}
        {/* ============================================ */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;