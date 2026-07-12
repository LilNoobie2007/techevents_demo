import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import './App.css';
import ThemeToggle from './ThemeToggle';

const API_BASE_URL = 'http://localhost/techevents_demo/backend/api';
const UPLOADS_BASE_URL = 'http://localhost/techevents_demo/backend/uploads/';

export default function ManagementDashboard() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState([]);
  const [message, setMessage] = useState('');
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const [pendingSubAdmins, setPendingSubAdmins] = useState([]);
  const [allSubAdmins, setAllSubAdmins] = useState([]);
  const [showSubAdminModal, setShowSubAdminModal] = useState(false);
  const [showAllSubAdminsModal, setShowAllSubAdminsModal] = useState(false);
  const [loadingSubAdmins, setLoadingSubAdmins] = useState(false);
  const [processingId, setProcessingId] = useState(null);
  const [selectedAttendees, setSelectedAttendees] = useState(null);
  const [attendeesList, setAttendeesList] = useState([]);
  const [loadingAttendees, setLoadingAttendees] = useState(false);
  const [subAdminFilter, setSubAdminFilter] = useState('all');
  const [searchSubAdmin, setSearchSubAdmin] = useState('');
  const navigate = useNavigate();
  const dropdownRef = useRef(null);

  // ============================================
  // CHECK USER AUTHENTICATION
  // ============================================
  useEffect(() => {
    const loggedInUser = localStorage.getItem('user');
    console.log('🔍 Checking logged in user:', loggedInUser);
    
    if (!loggedInUser) {
      console.log('❌ No user found, redirecting to login');
      navigate('/login');
      return;
    }
    
    try {
      const parsedUser = JSON.parse(loggedInUser);
      console.log('📋 Parsed User:', parsedUser);
      
      // Check if user is management OR sub admin
      const isManagementUser = parsedUser.user_type === 'management' || 
                               parsedUser.role === 'management' || 
                               parsedUser.loginType === 'management' ||
                               parsedUser.isManagement === true;
      
      const isSubAdminUser = parsedUser.user_type === 'sub_admin' || 
                             parsedUser.role === 'sub_admin' || 
                             parsedUser.loginType === 'subadmin';
      
      console.log('🔑 Is Management User:', isManagementUser);
      console.log('🔑 Is Sub Admin User:', isSubAdminUser);
      
      // Allow both management and sub admin to access this dashboard
      if (!isManagementUser && !isSubAdminUser) {
        console.log('❌ Not authorized, redirecting to home');
        navigate('/');
        return;
      }
      
      setUser(parsedUser);
      
      // Fetch events with correct user_type
      const userType = isSubAdminUser ? 'sub_admin' : 'management';
      fetchEvents(parsedUser.id, userType);
      
      // Only management can see sub admin approvals
      if (isManagementUser) {
        fetchAllSubAdmins(parsedUser.id);
      }
      
    } catch (error) {
      console.error('❌ Error parsing user:', error);
      navigate('/login');
    }
  }, [navigate]);

  // ============================================
  // FETCH EVENTS
  // ============================================
  const fetchEvents = async (userId, userType) => {
    if (!userId) {
      console.log('❌ No user ID provided');
      return;
    }
    
    setLoading(true);
    try {
      console.log('📤 Fetching events for user:', userId, 'type:', userType);
      
      const response = await axios.post(`${API_BASE_URL}/events/get.php`, {
        user_id: userId,
        user_type: userType || 'management'
      });
      
      console.log('📥 Events Response:', response.data);
      
      if (response.data.status === 'success') {
        setEvents(response.data.events || []);
        console.log('✅ Events loaded:', response.data.events?.length || 0);
      } else {
        console.error('❌ Error fetching events:', response.data.message);
        setMessage(response.data.message || 'Failed to fetch events');
      }
    } catch (error) {
      console.error('❌ Error fetching events:', error);
      setMessage('Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // FETCH ALL SUB ADMINS (Management only)
  // ============================================
  const fetchAllSubAdmins = async (managementId) => {
    if (!managementId) return;
    
    setLoadingSubAdmins(true);
    try {
      const response = await axios.post(
        `${API_BASE_URL}/management/get_all_subadmins.php`,
        { management_id: managementId },
        { headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' } }
      );
      
      console.log('📥 All SubAdmins Response:', response.data);
      
      if (response.data.status === 'success') {
        setAllSubAdmins(response.data.subadmins || []);
        setPendingSubAdmins(response.data.subadmins.filter(s => s.status === 'pending') || []);
        setNotificationCount(response.data.pending || 0);
      }
    } catch (error) {
      console.error('❌ Error fetching sub admins:', error);
    } finally {
      setLoadingSubAdmins(false);
    }
  };

  // ============================================
  // APPROVE/DENY SUB ADMIN (Management only)
  // ============================================
  const handleSubAdminAction = async (subadminId, action) => {
    if (!user || !user.id) {
      setMessage('❌ User not authenticated');
      return;
    }

    setProcessingId(subadminId);
    setMessage('');

    try {
      const response = await axios.post(
        `${API_BASE_URL}/management/approve_subadmin.php`,
        { subadmin_id: subadminId, management_id: user.id, action: action },
        { headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' } }
      );
      
      if (response.data.status === 'success') {
        setMessage(`✅ Sub admin ${action === 'approve' ? 'approved' : 'denied'} successfully!`);
        await fetchAllSubAdmins(user.id);
        
        const remaining = pendingSubAdmins.filter(s => s.id !== subadminId);
        if (remaining.length === 0) {
          setShowSubAdminModal(false);
        }
      } else {
        setMessage('❌ ' + response.data.message);
      }
    } catch (error) {
      console.error('❌ Error:', error);
      setMessage('❌ Failed to process request');
    } finally {
      setProcessingId(null);
    }
  };

  // ============================================
  // UPDATE SUB ADMIN STATUS (Management only)
  // ============================================
  const handleUpdateSubAdmin = async (subadminId, action) => {
    if (!user || !user.id) {
      setMessage('❌ User not authenticated');
      return;
    }

    const confirmMessage = {
      'activate': 'Are you sure you want to activate this sub admin?',
      'inactivate': 'Are you sure you want to deactivate this sub admin?',
      'remove': 'Are you sure you want to permanently remove this sub admin? This action cannot be undone!'
    };

    if (!window.confirm(confirmMessage[action])) return;

    setProcessingId(subadminId);
    setMessage('');

    try {
      const response = await axios.post(
        `${API_BASE_URL}/management/update_subadmin_status.php`,
        { subadmin_id: subadminId, management_id: user.id, action: action },
        { headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' } }
      );
      
      if (response.data.status === 'success') {
        const actionMessages = {
          'activate': 'activated',
          'inactivate': 'deactivated',
          'remove': 'removed'
        };
        setMessage(`✅ Sub admin ${actionMessages[action]} successfully!`);
        await fetchAllSubAdmins(user.id);
      } else {
        setMessage('❌ ' + response.data.message);
      }
    } catch (error) {
      console.error('❌ Error:', error);
      setMessage('❌ Failed to process request');
    } finally {
      setProcessingId(null);
    }
  };

  // ============================================
  // FETCH ATTENDEES
  // ============================================
  const fetchAttendees = async (eventId, eventTitle) => {
    setLoadingAttendees(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/tickets/attendees.php?event_id=${eventId}`);
      
      if (response.data.status === 'success') {
        setAttendeesList(response.data.attendees || []);
        setSelectedAttendees(eventTitle);
      } else {
        alert(response.data.message || 'Failed to fetch attendees');
      }
    } catch (error) {
      console.error('Error fetching attendees:', error);
      alert('Failed to connect to server');
    } finally {
      setLoadingAttendees(false);
    }
  };

  // ============================================
  // DELETE EVENT
  // ============================================
  const handleDelete = async (eventId) => {
    if (!window.confirm('Are you sure you want to delete this event?')) return;
    
    try {
      const response = await axios.post(`${API_BASE_URL}/events/delete.php`, {
        event_id: eventId,
        user_id: user.id,
        user_type: user.user_type || 'management'
      });
      
      if (response.data.status === 'success') {
        setMessage('✅ Event deleted successfully');
        const userType = user.user_type || 'management';
        fetchEvents(user.id, userType);
      } else {
        alert(response.data.message || 'Failed to delete event');
      }
    } catch (error) {
      console.error('Error deleting event:', error);
      alert('Failed to connect to server');
    }
  };

  // ============================================
  // LOGOUT
  // ============================================
  const handleLogout = () => {
    localStorage.removeItem('user');
    navigate('/login');
  };

  // ============================================
  // NAVIGATE TO MANAGEMENT PAGES
  // ============================================
  const handleNavigate = (path) => {
    setShowProfileDropdown(false);
    navigate(path);
  };

  // ============================================
  // GET PROFILE PHOTO
  // ============================================
  const getProfilePhoto = () => {
    if (user?.profile_photo) {
      if (user.profile_photo.startsWith('http')) {
        return user.profile_photo;
      }
      return `${UPLOADS_BASE_URL}${user.profile_photo}`;
    }
    return null;
  };

  // ============================================
  // GET USER INITIALS
  // ============================================
  const getUserInitials = () => {
    if (!user || !user.name) return '?';
    return user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  // ============================================
  // GET USER ROLE DISPLAY
  // ============================================
  const getUserRoleDisplay = () => {
    if (!user) return 'User';
    if (user.user_type === 'sub_admin' || user.role === 'sub_admin' || user.loginType === 'subadmin') {
      return '🛡️ Sub Admin';
    }
    if (user.user_type === 'management' || user.role === 'management') {
      return '🏛️ Management';
    }
    return '👤 User';
  };

  // ============================================
  // GET DASHBOARD TITLE
  // ============================================
  const getDashboardTitle = () => {
    if (user?.user_type === 'sub_admin' || user?.role === 'sub_admin' || user?.loginType === 'subadmin') {
      return '🛡️ Sub Admin Dashboard';
    }
    if (user?.user_type === 'management' || user?.role === 'management') {
      return '🏛️ Management Dashboard';
    }
    return '📋 Admin Dashboard';
  };

  // ============================================
  // GET ORGANIZATION NAME
  // ============================================
  const getOrganizationName = () => {
    return user?.organization_name || user?.college || 'Your Organization';
  };

  // ============================================
  // GET STATUS BADGE
  // ============================================
  const getStatusBadge = (status) => {
    const statusConfig = {
      'active': { bg: 'rgba(0,184,148,0.1)', color: '#00B894', icon: '✅', label: 'Active' },
      'inactive': { bg: 'rgba(255,107,107,0.1)', color: '#FF6B6B', icon: '⛔', label: 'Inactive' },
      'pending': { bg: 'rgba(253,203,110,0.1)', color: '#FDCB6E', icon: '⏳', label: 'Pending' },
      'denied': { bg: 'rgba(255,107,107,0.05)', color: '#8A8AA8', icon: '❌', label: 'Denied' }
    };
    return statusConfig[status] || statusConfig['pending'];
  };

  // ============================================
  // FILTER SUB ADMINS
  // ============================================
  const getFilteredSubAdmins = () => {
    let filtered = allSubAdmins;
    if (subAdminFilter !== 'all') {
      filtered = filtered.filter(s => s.status === subAdminFilter);
    }
    if (searchSubAdmin.trim()) {
      const search = searchSubAdmin.toLowerCase().trim();
      filtered = filtered.filter(s => 
        s.name.toLowerCase().includes(search) ||
        s.email.toLowerCase().includes(search) ||
        s.sub_admin_role?.toLowerCase().includes(search) ||
        s.org_code?.toLowerCase().includes(search)
      );
    }
    return filtered;
  };

  // ============================================
  // RENDER
  // ============================================
  if (!user) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        background: 'var(--bg-body)'
      }}>
        <div style={{
          display: 'inline-block',
          width: '40px',
          height: '40px',
          border: '4px solid var(--border-color)',
          borderTop: '4px solid var(--primary)',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite'
        }} />
      </div>
    );
  }

  const isManagementUser = user.user_type === 'management' || user.role === 'management';
  const isSubAdminUser = user.user_type === 'sub_admin' || user.role === 'sub_admin' || user.loginType === 'subadmin';
  const totalEvents = events.length;
  const totalRegistrations = events.reduce((sum, e) => sum + (parseInt(e.booked_seats) || 0), 0);
  const filteredSubAdmins = getFilteredSubAdmins();
  const stats = {
    total: allSubAdmins.length,
    pending: allSubAdmins.filter(s => s.status === 'pending').length,
    active: allSubAdmins.filter(s => s.status === 'active').length,
    inactive: allSubAdmins.filter(s => s.status === 'inactive').length
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--bg-body)',
      fontFamily: 'var(--font-family)',
      transition: 'all 0.3s ease'
    }}>
      {/* TOP NAVIGATION */}
      <nav style={{
        background: 'var(--bg-nav)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '1px solid var(--border-color)',
        padding: '12px 32px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        transition: 'all 0.3s ease'
      }}>
        <Link to="/management-dashboard" style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          textDecoration: 'none'
        }}>
          <div style={{
            width: '40px',
            height: '40px',
            background: 'var(--primary-gradient)',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '20px',
            color: 'white',
            fontWeight: 800,
            boxShadow: '0 4px 20px rgba(108,92,231,0.4)'
          }}>🎓</div>
          <div>
            <div style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}>Campus Vibe</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 500, letterSpacing: '0.5px' }}>
              {getDashboardTitle()}
            </div>
          </div>
        </Link>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <ThemeToggle />
          
          {/* NOTIFICATION BELL - Only for Management */}
          {isManagementUser && (
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => {
                  if (notificationCount > 0) {
                    setShowSubAdminModal(true);
                  } else {
                    setMessage('✅ No pending approval requests');
                    setTimeout(() => setMessage(''), 3000);
                  }
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '22px',
                  cursor: 'pointer',
                  padding: '4px',
                  color: 'var(--text-primary)',
                  transition: 'all 0.2s ease',
                  position: 'relative'
                }}
                onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
                onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
              >
                🔔
                {notificationCount > 0 && (
                  <span style={{
                    position: 'absolute',
                    top: '-4px',
                    right: '-4px',
                    background: '#FF6B6B',
                    color: 'white',
                    fontSize: '10px',
                    fontWeight: 700,
                    minWidth: '20px',
                    height: '20px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 2px 8px rgba(255,107,107,0.5)',
                    animation: 'pulse 1.5s ease-in-out infinite'
                  }}>
                    {notificationCount}
                  </span>
                )}
              </button>
            </div>
          )}

          {/* Profile Dropdown */}
          <div ref={dropdownRef} style={{ position: 'relative' }}>
            <button
              onClick={() => setShowProfileDropdown(!showProfileDropdown)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '4px 12px 4px 4px',
                borderRadius: '50px',
                border: '2px solid var(--border-color)',
                background: 'var(--bg-card)',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                fontSize: '13px',
                fontWeight: 600,
                color: 'var(--text-primary)'
              }}
            >
              {getProfilePhoto() ? (
                <img
                  src={getProfilePhoto()}
                  alt="Profile"
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    objectFit: 'cover'
                  }}
                />
              ) : (
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: 'var(--primary-gradient)',
                  color: 'white',
                  fontSize: '14px',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {getUserInitials()}
                </div>
              )}
              <span>{user.name?.split(' ')[0] || 'Admin'}</span>
              <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>▼</span>
            </button>

            {showProfileDropdown && (
              <div style={{
                position: 'absolute',
                top: '44px',
                right: '0',
                background: 'var(--bg-card)',
                borderRadius: '16px',
                padding: '8px 0',
                width: '280px',
                boxShadow: 'var(--shadow-xl)',
                border: '1px solid var(--border-color)',
                zIndex: 9999,
                maxHeight: '80vh',
                overflowY: 'auto',
                animation: 'slideDown 0.2s ease'
              }}>
                {/* User Info */}
                <div style={{
                  padding: '14px 18px',
                  borderBottom: '1px solid var(--border-color)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                  marginBottom: '4px'
                }}>
                  {getProfilePhoto() ? (
                    <img
                      src={getProfilePhoto()}
                      alt="Profile"
                      style={{
                        width: '48px',
                        height: '48px',
                        borderRadius: '50%',
                        objectFit: 'cover',
                        border: '2px solid var(--primary)'
                      }}
                    />
                  ) : (
                    <div style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '50%',
                      background: 'var(--primary-gradient)',
                      color: 'white',
                      fontSize: '20px',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '2px solid var(--primary)'
                    }}>
                      {getUserInitials()}
                    </div>
                  )}
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '14px' }}>
                      {user.name}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {user.email}
                    </div>
                    <div style={{
                      display: 'inline-block',
                      marginTop: '3px',
                      padding: '1px 12px',
                      borderRadius: '50px',
                      background: 'var(--bg-active)',
                      color: 'var(--primary)',
                      fontSize: '10px',
                      fontWeight: 600
                    }}>
                      {getUserRoleDisplay()}
                    </div>
                  </div>
                  <Link 
                    to="/management-profile" 
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      background: 'var(--bg-hover)',
                      color: 'var(--primary)',
                      fontSize: '12px',
                      fontWeight: 600,
                      textDecoration: 'none',
                      transition: 'all 0.2s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'var(--bg-active)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'var(--bg-hover)';
                    }}
                    onClick={() => setShowProfileDropdown(false)}
                  >
                    👤 Profile
                  </Link>
                </div>

                {/* Dashboard Menu */}
                <button 
                  className="dropdown-item active" 
                  onClick={() => handleNavigate('/management-dashboard')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '8px 18px',
                    borderRadius: '8px',
                    border: 'none',
                    background: 'var(--bg-active)',
                    color: 'var(--primary)',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    width: '100%',
                    transition: 'all 0.2s ease',
                    textAlign: 'left'
                  }}
                >
                  <span style={{ fontSize: '16px', width: '24px', textAlign: 'center' }}>📊</span>
                  {getDashboardTitle()}
                  <span style={{ marginLeft: 'auto', fontSize: '8px', color: 'var(--primary)' }}>●</span>
                </button>
                
                <button 
                  className="dropdown-item" 
                  onClick={() => handleNavigate('/create-event')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '8px 18px',
                    borderRadius: '8px',
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--text-secondary)',
                    fontSize: '13px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    width: '100%',
                    transition: 'all 0.2s ease',
                    textAlign: 'left'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'var(--bg-hover)';
                    e.currentTarget.style.color = 'var(--text-primary)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent';
                    e.currentTarget.style.color = 'var(--text-secondary)';
                  }}
                >
                  <span style={{ fontSize: '16px', width: '24px', textAlign: 'center' }}>➕</span>
                  Create Event
                </button>

                {/* Sub Admin Management - Only for Management */}
                {isManagementUser && (
                  <>
                    <div style={{ borderTop: '1px solid var(--border-color)', margin: '4px 0' }} />
                    <div style={{
                      fontSize: '10px',
                      textTransform: 'uppercase',
                      letterSpacing: '1.2px',
                      color: 'var(--text-muted)',
                      fontWeight: 700,
                      padding: '6px 18px 4px',
                      opacity: 0.6
                    }}>🛡️ Sub Admin Management</div>
                    
                    <button 
                      className="dropdown-item" 
                      onClick={() => {
                        setShowAllSubAdminsModal(true);
                        setShowProfileDropdown(false);
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '8px 18px',
                        borderRadius: '8px',
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--text-secondary)',
                        fontSize: '13px',
                        fontWeight: 500,
                        cursor: 'pointer',
                        width: '100%',
                        transition: 'all 0.2s ease',
                        textAlign: 'left'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'var(--bg-hover)';
                        e.currentTarget.style.color = 'var(--text-primary)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'transparent';
                        e.currentTarget.style.color = 'var(--text-secondary)';
                      }}
                    >
                      <span style={{ fontSize: '16px', width: '24px', textAlign: 'center' }}>👥</span>
                      All Sub Admins
                      <span style={{
                        marginLeft: 'auto',
                        background: 'var(--bg-active)',
                        color: 'var(--primary)',
                        fontSize: '10px',
                        fontWeight: 700,
                        padding: '1px 10px',
                        borderRadius: '50px'
                      }}>
                        {stats.total}
                      </span>
                    </button>
                    
                    <button 
                      className="dropdown-item" 
                      onClick={() => {
                        setShowSubAdminModal(true);
                        setShowProfileDropdown(false);
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '8px 18px',
                        borderRadius: '8px',
                        border: 'none',
                        background: pendingSubAdmins.length > 0 ? 'rgba(108,92,231,0.08)' : 'transparent',
                        color: pendingSubAdmins.length > 0 ? 'var(--primary)' : 'var(--text-secondary)',
                        fontSize: '13px',
                        fontWeight: 500,
                        cursor: 'pointer',
                        width: '100%',
                        transition: 'all 0.2s ease',
                        textAlign: 'left'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'var(--bg-hover)';
                        e.currentTarget.style.color = 'var(--text-primary)';
                      }}
                      onMouseLeave={(e) => {
                        if (pendingSubAdmins.length === 0) {
                          e.currentTarget.style.background = 'transparent';
                          e.currentTarget.style.color = 'var(--text-secondary)';
                        }
                      }}
                    >
                      <span style={{ fontSize: '16px', width: '24px', textAlign: 'center' }}>🛡️</span>
                      Pending Approvals
                      {pendingSubAdmins.length > 0 && (
                        <span style={{
                          marginLeft: 'auto',
                          background: '#FF6B6B',
                          color: 'white',
                          fontSize: '10px',
                          fontWeight: 700,
                          padding: '1px 10px',
                          borderRadius: '50px'
                        }}>
                          {pendingSubAdmins.length}
                        </span>
                      )}
                    </button>
                  </>
                )}

                <div style={{ borderTop: '1px solid var(--border-color)', margin: '4px 0' }} />

                <button
                  onClick={handleLogout}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '10px 18px',
                    borderRadius: '8px',
                    border: 'none',
                    background: 'rgba(255,107,107,0.05)',
                    color: '#FF6B6B',
                    fontWeight: 600,
                    fontSize: '14px',
                    cursor: 'pointer',
                    width: '100%',
                    transition: 'all 0.2s ease',
                    textAlign: 'left'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(255,107,107,0.15)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(255,107,107,0.05)';
                  }}
                >
                  <span style={{ fontSize: '18px', width: '24px', textAlign: 'center' }}>🚪</span>
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Message */}
      {message && (
        <div style={{
          maxWidth: '1200px',
          margin: '20px auto 0',
          padding: '14px 20px',
          background: message.includes('✅') ? 'rgba(0,184,148,0.08)' : 'rgba(255,107,107,0.08)',
          borderRadius: '12px',
          color: message.includes('✅') ? '#00B894' : '#FF6B6B',
          textAlign: 'center',
          fontSize: '14px',
          fontWeight: 500,
          border: `1px solid ${message.includes('✅') ? 'rgba(0,184,148,0.1)' : 'rgba(255,107,107,0.1)'}`
        }}>
          {message}
        </div>
      )}

      {/* ============================================ */}
      {/* DASHBOARD CONTENT */}
      {/* ============================================ */}
      <div style={{ padding: '28px 32px', maxWidth: '1280px', margin: '0 auto' }}>
        
        {/* Welcome Section */}
        <div style={{
          background: 'var(--bg-card)',
          borderRadius: '20px',
          padding: '24px 28px',
          marginBottom: '24px',
          border: '1px solid var(--border-color)',
          boxShadow: 'var(--shadow-sm)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <div style={{ position: 'relative', zIndex: 1 }}>
            <h1 style={{
              fontSize: '22px',
              fontWeight: 700,
              color: 'var(--text-primary)',
              margin: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '10px'
            }}>
              Welcome back, {user.name?.split(' ')[0] || 'Admin'}! 
              <span style={{ fontSize: '28px' }}>👋</span>
            </h1>
            <p style={{
              color: 'var(--text-muted)',
              marginTop: '4px',
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              flexWrap: 'wrap'
            }}>
              <span style={{
                padding: '2px 14px',
                borderRadius: '50px',
                background: 'var(--bg-active)',
                color: 'var(--primary)',
                fontSize: '12px',
                fontWeight: 600
              }}>
                {getDashboardTitle()}
              </span>
              <span style={{ color: 'var(--border-color)' }}>•</span>
              <span>{getOrganizationName()}</span>
              {isManagementUser && notificationCount > 0 && (
                <span style={{
                  padding: '2px 14px',
                  borderRadius: '50px',
                  background: 'rgba(253,203,110,0.15)',
                  color: '#FDCB6E',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
                onClick={() => setShowSubAdminModal(true)}
                >
                  🛡️ {notificationCount} pending approval{notificationCount > 1 ? 's' : ''}
                </span>
              )}
            </p>
          </div>
          <Link 
            to="/create-event" 
            style={{
              padding: '12px 28px',
              borderRadius: '12px',
              border: 'none',
              background: 'var(--primary-gradient)',
              color: 'white',
              fontWeight: 600,
              fontSize: '14px',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              boxShadow: '0 4px 20px rgba(108,92,231,0.35)',
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              position: 'relative',
              zIndex: 1
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-3px)';
              e.currentTarget.style.boxShadow = '0 8px 35px rgba(108,92,231,0.45)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 20px rgba(108,92,231,0.35)';
            }}
          >
            <span style={{ fontSize: '20px' }}>➕</span>
            Create Event
          </Link>
        </div>

        {/* Stats Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '18px',
          marginBottom: '28px'
        }}>
          <div style={{
            background: 'var(--bg-card)',
            borderRadius: '16px',
            padding: '22px 24px',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-sm)'
          }}>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Total Events</div>
            <div style={{ fontSize: '28px', fontWeight: 700, color: 'var(--primary)' }}>{totalEvents}</div>
          </div>
          <div style={{
            background: 'var(--bg-card)',
            borderRadius: '16px',
            padding: '22px 24px',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-sm)'
          }}>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Total Registrations</div>
            <div style={{ fontSize: '28px', fontWeight: 700, color: '#00B894' }}>{totalRegistrations}</div>
          </div>
          <div style={{
            background: 'var(--bg-card)',
            borderRadius: '16px',
            padding: '22px 24px',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-sm)'
          }}>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Sub Admins</div>
            <div style={{ fontSize: '28px', fontWeight: 700, color: '#6C5CE7' }}>{stats.total}</div>
          </div>
          <div style={{
            background: 'var(--bg-card)',
            borderRadius: '16px',
            padding: '22px 24px',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-sm)'
          }}>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Pending Approvals</div>
            <div style={{ 
              fontSize: '28px', 
              fontWeight: 700, 
              color: notificationCount > 0 ? '#FDCB6E' : '#8A8AA8',
              cursor: notificationCount > 0 ? 'pointer' : 'default'
            }}
            onClick={() => notificationCount > 0 && setShowSubAdminModal(true)}
            >
              {notificationCount}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '16px',
          marginBottom: '28px'
        }}>
          {[
            { icon: '➕', label: 'Create Event', desc: 'Add new event', link: '/create-event', color: '#6C5CE7', bg: 'rgba(108,92,231,0.08)' },
            ...(isManagementUser ? [
              { icon: '👥', label: 'Sub Admins', desc: 'Manage sub admins', link: '#', color: '#A29BFE', bg: 'rgba(162,155,254,0.08)', action: () => setShowAllSubAdminsModal(true) },
              { icon: '🛡️', label: 'Pending Approvals', desc: 'Review requests', link: '#', color: '#FDCB6E', bg: 'rgba(253,203,110,0.08)', action: () => setShowSubAdminModal(true) }
            ] : []),
            { icon: '📊', label: 'Analytics', desc: 'View insights', link: '/analytics', color: '#00B894', bg: 'rgba(0,184,148,0.08)' }
          ].map((item, index) => (
            <div
              key={index}
              onClick={item.action || (() => handleNavigate(item.link))}
              style={{
                background: 'var(--bg-card)',
                borderRadius: '16px',
                padding: '22px 20px',
                border: '2px solid var(--border-color)',
                boxShadow: 'var(--shadow-sm)',
                transition: 'all 0.4s ease',
                textDecoration: 'none',
                textAlign: 'center',
                cursor: 'pointer',
                position: 'relative',
                overflow: 'hidden'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-6px) scale(1.02)';
                e.currentTarget.style.boxShadow = `0 12px 40px rgba(0,0,0,0.08)`;
                e.currentTarget.style.borderColor = item.color;
                e.currentTarget.style.background = item.bg;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0) scale(1)';
                e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                e.currentTarget.style.borderColor = 'var(--border-color)';
                e.currentTarget.style.background = 'var(--bg-card)';
              }}
            >
              <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '14px',
                background: item.bg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '28px',
                margin: '0 auto 10px',
                transition: 'all 0.3s ease'
              }}>{item.icon}</div>
              <div style={{
                fontWeight: 600,
                color: 'var(--text-primary)',
                fontSize: '15px'
              }}>{item.label}</div>
              <div style={{
                fontSize: '12px',
                color: 'var(--text-muted)',
                marginTop: '2px'
              }}>{item.desc}</div>
            </div>
          ))}
        </div>

        {/* Events List */}
        <div>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px'
          }}>
            <h2 style={{
              fontSize: '18px',
              fontWeight: 700,
              color: 'var(--text-primary)',
              margin: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              📋 Your Events
              <span style={{
                fontSize: '12px',
                fontWeight: 600,
                color: 'var(--text-muted)',
                background: 'var(--bg-input)',
                padding: '2px 12px',
                borderRadius: '50px'
              }}>
                {totalEvents}
              </span>
            </h2>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '60px 20px' }}>
              <div style={{
                display: 'inline-block',
                width: '32px',
                height: '32px',
                border: '3px solid var(--border-color)',
                borderTop: '3px solid var(--primary)',
                borderRadius: '50%',
                animation: 'spin 0.8s linear infinite'
              }} />
              <p style={{ marginTop: '12px', color: 'var(--text-muted)' }}>Loading events...</p>
            </div>
          ) : events.length === 0 ? (
            <div style={{
              background: 'var(--bg-card)',
              borderRadius: '16px',
              padding: '60px 20px',
              textAlign: 'center',
              border: '2px dashed var(--border-color)'
            }}>
              <div style={{ fontSize: '56px', marginBottom: '12px' }}>📅</div>
              <h3 style={{ color: 'var(--text-secondary)', marginBottom: '8px' }}>No events yet</h3>
              <p style={{ color: 'var(--text-muted)', marginBottom: '16px', fontSize: '14px' }}>
                Create your first event to get started!
              </p>
              <Link 
                to="/create-event" 
                style={{
                  padding: '10px 28px',
                  borderRadius: '10px',
                  border: 'none',
                  background: 'var(--primary-gradient)',
                  color: 'white',
                  fontWeight: 600,
                  fontSize: '14px',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  boxShadow: '0 4px 16px rgba(108,92,231,0.25)',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 8px 24px rgba(108,92,231,0.35)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 4px 16px rgba(108,92,231,0.25)';
                }}
              >
                ➕ Create Event
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {events.map((event) => {
                const booked = parseInt(event.booked_seats) || 0;
                const capacity = parseInt(event.capacity) || 0;
                const fillPercentage = capacity > 0 ? (booked / capacity) * 100 : 0;
                const isOwner = event.is_owner || (event.created_by == user.id && event.created_by_type === user.user_type);

                return (
                  <div
                    key={event.id}
                    style={{
                      background: 'var(--bg-card)',
                      borderRadius: '12px',
                      padding: '16px 20px',
                      border: '1px solid var(--border-color)',
                      boxShadow: 'var(--shadow-sm)',
                      transition: 'all 0.3s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.boxShadow = 'var(--shadow-md)';
                      e.currentTarget.style.borderColor = 'var(--primary)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                      e.currentTarget.style.borderColor = 'var(--border-color)';
                    }}
                  >
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '12px'
                    }}>
                      <div style={{ flex: 1, minWidth: '180px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                          <h3 style={{
                            fontSize: '15px',
                            fontWeight: 600,
                            color: 'var(--text-primary)',
                            margin: 0
                          }}>
                            {event.title}
                          </h3>
                          <span style={{
                            padding: '2px 12px',
                            borderRadius: '50px',
                            fontSize: '10px',
                            fontWeight: 600,
                            background: event.created_by_type === 'management' 
                              ? 'rgba(108,92,231,0.1)' 
                              : 'rgba(0,184,148,0.1)',
                            color: event.created_by_type === 'management' 
                              ? '#6C5CE7' 
                              : '#00B894'
                          }}>
                            {event.created_by_display || 
                              (event.created_by_type === 'management' ? '🏛️' : '🛡️')} 
                            {event.created_by_name || event.created_by_type}
                          </span>
                          {isOwner && (
                            <span style={{
                              padding: '2px 10px',
                              borderRadius: '50px',
                              fontSize: '9px',
                              fontWeight: 600,
                              background: 'rgba(253,203,110,0.2)',
                              color: '#FDCB6E'
                            }}>
                              ✏️ You
                            </span>
                          )}
                        </div>
                        <div style={{
                          display: 'flex',
                          gap: '14px',
                          flexWrap: 'wrap',
                          marginTop: '4px'
                        }}>
                          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                            📅 {event.event_date}
                          </span>
                          {event.event_time && (
                            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                              ⏰ {event.event_time}
                            </span>
                          )}
                          {event.venue && (
                            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                              📍 {event.venue}
                            </span>
                          )}
                        </div>
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          marginTop: '6px'
                        }}>
                          <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                            🎟️ {booked}/{capacity}
                          </span>
                          <div style={{
                            width: '100px',
                            height: '4px',
                            background: 'var(--bg-input)',
                            borderRadius: '10px',
                            overflow: 'hidden'
                          }}>
                            <div style={{
                              width: `${fillPercentage}%`,
                              height: '100%',
                              background: fillPercentage > 80 ? 'var(--danger)' : 'var(--primary)',
                              borderRadius: '10px',
                              transition: 'width 0.6s ease'
                            }} />
                          </div>
                        </div>
                      </div>
                      <div style={{
                        display: 'flex',
                        gap: '8px',
                        flexWrap: 'wrap',
                        alignItems: 'center'
                      }}>
                        <button
                          onClick={() => fetchAttendees(event.id, event.title)}
                          style={{
                            padding: '6px 14px',
                            borderRadius: '8px',
                            border: '2px solid var(--border-color)',
                            background: 'transparent',
                            color: 'var(--text-secondary)',
                            fontSize: '12px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            transition: 'all 0.2s ease',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.borderColor = 'var(--primary)';
                            e.currentTarget.style.color = 'var(--primary)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.borderColor = 'var(--border-color)';
                            e.currentTarget.style.color = 'var(--text-secondary)';
                          }}
                        >
                          👥 {parseInt(event.booked_seats) || 0}
                        </button>
                        {isOwner && (
                          <>
                            <button
                              onClick={() => handleNavigate(`/edit-event/${event.id}`)}
                              style={{
                                padding: '6px 14px',
                                borderRadius: '8px',
                                border: '2px solid var(--border-color)',
                                background: 'transparent',
                                color: 'var(--text-secondary)',
                                fontSize: '12px',
                                fontWeight: 600,
                                cursor: 'pointer',
                                transition: 'all 0.2s ease',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.borderColor = 'var(--primary)';
                                e.currentTarget.style.color = 'var(--primary)';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.borderColor = 'var(--border-color)';
                                e.currentTarget.style.color = 'var(--text-secondary)';
                              }}
                            >
                              ✏️ Edit
                            </button>
                            <button
                              onClick={() => handleDelete(event.id)}
                              style={{
                                padding: '6px 14px',
                                borderRadius: '8px',
                                border: '2px solid rgba(255,107,107,0.2)',
                                background: 'transparent',
                                color: 'var(--danger)',
                                fontSize: '12px',
                                fontWeight: 600,
                                cursor: 'pointer',
                                transition: 'all 0.2s ease',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.background = 'var(--danger-bg)';
                                e.currentTarget.style.borderColor = 'var(--danger)';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.background = 'transparent';
                                e.currentTarget.style.borderColor = 'rgba(255,107,107,0.2)';
                              }}
                            >
                              🗑️ Delete
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Attendees Modal */}
      {selectedAttendees && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          backdropFilter: 'blur(12px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '20px',
          zIndex: 2000,
          animation: 'fadeIn 0.3s ease'
        }}>
          <div style={{
            background: 'var(--bg-card)',
            borderRadius: '16px',
            padding: '24px',
            maxWidth: '480px',
            width: '100%',
            maxHeight: '80vh',
            overflowY: 'auto',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-xl)'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '16px'
            }}>
              <h3 style={{
                fontSize: '18px',
                fontWeight: 700,
                color: 'var(--text-primary)',
                margin: 0
              }}>
                👥 Attendees
              </h3>
              <button
                onClick={() => setSelectedAttendees(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '20px',
                  cursor: 'pointer',
                  color: 'var(--text-muted)',
                  padding: '4px'
                }}
              >
                ✕
              </button>
            </div>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
              {selectedAttendees}
            </p>

            {loadingAttendees ? (
              <div style={{ textAlign: 'center', padding: '20px' }}>
                <div style={{
                  display: 'inline-block',
                  width: '28px',
                  height: '28px',
                  border: '3px solid var(--border-color)',
                  borderTop: '3px solid var(--primary)',
                  borderRadius: '50%',
                  animation: 'spin 0.8s linear infinite'
                }} />
              </div>
            ) : attendeesList.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '30px 20px', color: 'var(--text-muted)' }}>
                <div style={{ fontSize: '32px', marginBottom: '8px' }}>👤</div>
                <p>No attendees yet</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {attendeesList.map((attendee, index) => (
                  <div key={index} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '12px 16px',
                    background: 'var(--bg-hover)',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)'
                  }}>
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {attendee.name}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        {attendee.email}
                      </div>
                    </div>
                    <span style={{
                      fontSize: '10px',
                      fontWeight: 600,
                      padding: '2px 12px',
                      borderRadius: '50px',
                      background: attendee.is_scanned == 1 ? 'var(--success-bg)' : 'var(--warning-bg)',
                      color: attendee.is_scanned == 1 ? 'var(--success)' : 'var(--warning)'
                    }}>
                      {attendee.is_scanned == 1 ? '✅ Scanned' : '⏳ Pending'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================ */}
      {/* PENDING SUB ADMIN APPROVAL MODAL */}
      {/* ============================================ */}
      {showSubAdminModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.6)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '20px',
          zIndex: 3000,
          animation: 'fadeIn 0.3s ease'
        }}>
          <div style={{
            background: 'var(--bg-card)',
            borderRadius: '24px',
            padding: '32px',
            maxWidth: '550px',
            width: '100%',
            maxHeight: '80vh',
            overflowY: 'auto',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-xl)',
            animation: 'scaleIn 0.3s ease'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '20px'
            }}>
              <h2 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                🛡️ Pending Approvals
                {notificationCount > 0 && (
                  <span style={{
                    fontSize: '12px',
                    background: '#FF6B6B',
                    color: 'white',
                    padding: '2px 12px',
                    borderRadius: '50px',
                    fontWeight: 600
                  }}>
                    {notificationCount} pending
                  </span>
                )}
              </h2>
              <button
                onClick={() => {
                  setShowSubAdminModal(false);
                  fetchAllSubAdmins(user.id);
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '24px',
                  cursor: 'pointer',
                  color: 'var(--text-muted)',
                  padding: '4px 8px',
                  transition: 'color 0.3s ease'
                }}
                onMouseEnter={(e) => e.currentTarget.style.color = 'var(--text-primary)'}
                onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
              >
                ✕
              </button>
            </div>

            {loadingSubAdmins ? (
              <div style={{ textAlign: 'center', padding: '40px' }}>
                <div style={{
                  display: 'inline-block',
                  width: '32px',
                  height: '32px',
                  border: '3px solid var(--border-color)',
                  borderTop: '3px solid var(--primary)',
                  borderRadius: '50%',
                  animation: 'spin 0.8s linear infinite'
                }} />
                <p style={{ marginTop: '12px', color: 'var(--text-muted)' }}>Loading requests...</p>
              </div>
            ) : pendingSubAdmins.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                <div style={{ fontSize: '48px', marginBottom: '12px' }}>✅</div>
                <p>No pending approval requests</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {pendingSubAdmins.map((subadmin) => (
                  <div key={subadmin.id} style={{
                    background: 'var(--bg-hover)',
                    borderRadius: '14px',
                    padding: '18px',
                    border: '1px solid var(--border-color)',
                    transition: 'all 0.3s ease'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '16px' }}>
                          {subadmin.name}
                        </div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
                          📧 {subadmin.email}
                        </div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
                          🎯 {subadmin.sub_admin_role || 'Sub Admin'}
                        </div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '4px' }}>
                          🔑 Code: {subadmin.org_code}
                        </div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
                          📅 Requested: {new Date(subadmin.created_at).toLocaleDateString()}
                        </div>
                        {subadmin.id_card_path && (
                          <div style={{ marginTop: '4px' }}>
                            <a 
                              href={`${UPLOADS_BASE_URL}${subadmin.id_card_path}`} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              style={{
                                fontSize: '12px',
                                color: 'var(--primary)',
                                textDecoration: 'none',
                                fontWeight: 500
                              }}
                              onMouseEnter={(e) => e.currentTarget.style.textDecoration = 'underline'}
                              onMouseLeave={(e) => e.currentTarget.style.textDecoration = 'none'}
                            >
                              🪪 View ID Card
                            </a>
                          </div>
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: '8px', flexShrink: 0, marginLeft: '12px' }}>
                        <button
                          onClick={() => handleSubAdminAction(subadmin.id, 'approve')}
                          disabled={processingId === subadmin.id}
                          style={{
                            padding: '8px 16px',
                            borderRadius: '8px',
                            border: 'none',
                            background: '#00B894',
                            color: 'white',
                            fontWeight: 600,
                            fontSize: '12px',
                            cursor: processingId === subadmin.id ? 'not-allowed' : 'pointer',
                            transition: 'all 0.3s ease',
                            opacity: processingId === subadmin.id ? 0.6 : 1
                          }}
                          onMouseEnter={(e) => {
                            if (processingId !== subadmin.id) {
                              e.currentTarget.style.transform = 'scale(1.05)';
                              e.currentTarget.style.boxShadow = '0 4px 15px rgba(0,184,148,0.3)';
                            }
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.transform = 'scale(1)';
                            e.currentTarget.style.boxShadow = 'none';
                          }}
                        >
                          {processingId === subadmin.id ? '⏳' : '✅ Approve'}
                        </button>
                        <button
                          onClick={() => handleSubAdminAction(subadmin.id, 'deny')}
                          disabled={processingId === subadmin.id}
                          style={{
                            padding: '8px 16px',
                            borderRadius: '8px',
                            border: 'none',
                            background: '#FF6B6B',
                            color: 'white',
                            fontWeight: 600,
                            fontSize: '12px',
                            cursor: processingId === subadmin.id ? 'not-allowed' : 'pointer',
                            transition: 'all 0.3s ease',
                            opacity: processingId === subadmin.id ? 0.6 : 1
                          }}
                          onMouseEnter={(e) => {
                            if (processingId !== subadmin.id) {
                              e.currentTarget.style.transform = 'scale(1.05)';
                              e.currentTarget.style.boxShadow = '0 4px 15px rgba(255,107,107,0.3)';
                            }
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.transform = 'scale(1)';
                            e.currentTarget.style.boxShadow = 'none';
                          }}
                        >
                          {processingId === subadmin.id ? '⏳' : '❌ Deny'}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================ */}
      {/* ALL SUB ADMINS MODAL */}
      {/* ============================================ */}
      {showAllSubAdminsModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.6)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '20px',
          zIndex: 3000,
          animation: 'fadeIn 0.3s ease'
        }}>
          <div style={{
            background: 'var(--bg-card)',
            borderRadius: '24px',
            padding: '32px',
            maxWidth: '700px',
            width: '100%',
            maxHeight: '85vh',
            overflowY: 'auto',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-xl)',
            animation: 'scaleIn 0.3s ease'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '20px',
              flexWrap: 'wrap',
              gap: '12px'
            }}>
              <div>
                <h2 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                  👥 All Sub Admins
                  <span style={{
                    fontSize: '12px',
                    background: 'var(--bg-active)',
                    color: 'var(--primary)',
                    padding: '2px 12px',
                    borderRadius: '50px',
                    fontWeight: 600
                  }}>
                    {stats.total}
                  </span>
                </h2>
                <div style={{ display: 'flex', gap: '12px', marginTop: '6px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '12px', color: '#00B894' }}>✅ Active: {stats.active}</span>
                  <span style={{ fontSize: '12px', color: '#FDCB6E' }}>⏳ Pending: {stats.pending}</span>
                  <span style={{ fontSize: '12px', color: '#FF6B6B' }}>⛔ Inactive: {stats.inactive}</span>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowAllSubAdminsModal(false);
                  fetchAllSubAdmins(user.id);
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '24px',
                  cursor: 'pointer',
                  color: 'var(--text-muted)',
                  padding: '4px 8px',
                  transition: 'color 0.3s ease'
                }}
                onMouseEnter={(e) => e.currentTarget.style.color = 'var(--text-primary)'}
                onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
              >
                ✕
              </button>
            </div>

            {/* Search and Filter */}
            <div style={{
              display: 'flex',
              gap: '12px',
              marginBottom: '16px',
              flexWrap: 'wrap'
            }}>
              <input
                type="text"
                placeholder="🔍 Search by name, email, role..."
                value={searchSubAdmin}
                onChange={(e) => setSearchSubAdmin(e.target.value)}
                style={{
                  flex: 1,
                  padding: '10px 16px',
                  borderRadius: '10px',
                  border: '2px solid var(--border-color)',
                  background: 'var(--bg-input)',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                  outline: 'none',
                  transition: 'all 0.3s ease',
                  minWidth: '150px'
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = 'var(--primary)';
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border-color)';
                }}
              />
              <select
                value={subAdminFilter}
                onChange={(e) => setSubAdminFilter(e.target.value)}
                style={{
                  padding: '10px 16px',
                  borderRadius: '10px',
                  border: '2px solid var(--border-color)',
                  background: 'var(--bg-input)',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                  outline: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease'
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = 'var(--primary)';
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border-color)';
                }}
              >
                <option value="all">All Status</option>
                <option value="active">✅ Active</option>
                <option value="pending">⏳ Pending</option>
                <option value="inactive">⛔ Inactive</option>
              </select>
            </div>

            {loadingSubAdmins ? (
              <div style={{ textAlign: 'center', padding: '40px' }}>
                <div style={{
                  display: 'inline-block',
                  width: '32px',
                  height: '32px',
                  border: '3px solid var(--border-color)',
                  borderTop: '3px solid var(--primary)',
                  borderRadius: '50%',
                  animation: 'spin 0.8s linear infinite'
                }} />
                <p style={{ marginTop: '12px', color: 'var(--text-muted)' }}>Loading sub admins...</p>
              </div>
            ) : filteredSubAdmins.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                <div style={{ fontSize: '48px', marginBottom: '12px' }}>👤</div>
                <p>No sub admins found</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {filteredSubAdmins.map((subadmin) => {
                  const statusBadge = getStatusBadge(subadmin.status);
                  
                  return (
                    <div key={subadmin.id} style={{
                      background: 'var(--bg-hover)',
                      borderRadius: '12px',
                      padding: '16px',
                      border: '1px solid var(--border-color)',
                      transition: 'all 0.3s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = 'var(--primary)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'var(--border-color)';
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                        <div style={{ flex: 1, minWidth: '150px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                            <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '15px' }}>
                              {subadmin.name}
                            </div>
                            <span style={{
                              padding: '2px 12px',
                              borderRadius: '50px',
                              fontSize: '10px',
                              fontWeight: 600,
                              background: statusBadge.bg,
                              color: statusBadge.color
                            }}>
                              {statusBadge.icon} {statusBadge.label}
                            </span>
                          </div>
                          <div style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
                            📧 {subadmin.email}
                          </div>
                          <div style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
                            🎯 {subadmin.sub_admin_role || 'Sub Admin'}
                          </div>
                          <div style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '4px' }}>
                            🔑 Code: {subadmin.org_code} • 📅 {new Date(subadmin.created_at).toLocaleDateString()}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                          {subadmin.status === 'pending' && (
                            <>
                              <button
                                onClick={() => handleSubAdminAction(subadmin.id, 'approve')}
                                disabled={processingId === subadmin.id}
                                style={{
                                  padding: '6px 14px',
                                  borderRadius: '8px',
                                  border: 'none',
                                  background: '#00B894',
                                  color: 'white',
                                  fontWeight: 600,
                                  fontSize: '11px',
                                  cursor: processingId === subadmin.id ? 'not-allowed' : 'pointer',
                                  transition: 'all 0.3s ease',
                                  opacity: processingId === subadmin.id ? 0.6 : 1
                                }}
                              >
                                ✅ Approve
                              </button>
                              <button
                                onClick={() => handleSubAdminAction(subadmin.id, 'deny')}
                                disabled={processingId === subadmin.id}
                                style={{
                                  padding: '6px 14px',
                                  borderRadius: '8px',
                                  border: 'none',
                                  background: '#FF6B6B',
                                  color: 'white',
                                  fontWeight: 600,
                                  fontSize: '11px',
                                  cursor: processingId === subadmin.id ? 'not-allowed' : 'pointer',
                                  transition: 'all 0.3s ease',
                                  opacity: processingId === subadmin.id ? 0.6 : 1
                                }}
                              >
                                ❌ Deny
                              </button>
                            </>
                          )}
                          {subadmin.status === 'active' && (
                            <button
                              onClick={() => handleUpdateSubAdmin(subadmin.id, 'inactivate')}
                              disabled={processingId === subadmin.id}
                              style={{
                                padding: '6px 14px',
                                borderRadius: '8px',
                                border: 'none',
                                background: '#FDCB6E',
                                color: '#333',
                                fontWeight: 600,
                                fontSize: '11px',
                                cursor: processingId === subadmin.id ? 'not-allowed' : 'pointer',
                                transition: 'all 0.3s ease',
                                opacity: processingId === subadmin.id ? 0.6 : 1
                              }}
                            >
                              ⛔ Deactivate
                            </button>
                          )}
                          {subadmin.status === 'inactive' && (
                            <button
                              onClick={() => handleUpdateSubAdmin(subadmin.id, 'activate')}
                              disabled={processingId === subadmin.id}
                              style={{
                                padding: '6px 14px',
                                borderRadius: '8px',
                                border: 'none',
                                background: '#00B894',
                                color: 'white',
                                fontWeight: 600,
                                fontSize: '11px',
                                cursor: processingId === subadmin.id ? 'not-allowed' : 'pointer',
                                transition: 'all 0.3s ease',
                                opacity: processingId === subadmin.id ? 0.6 : 1
                              }}
                            >
                              ✅ Activate
                            </button>
                          )}
                          {subadmin.status !== 'pending' && (
                            <button
                              onClick={() => handleUpdateSubAdmin(subadmin.id, 'remove')}
                              disabled={processingId === subadmin.id}
                              style={{
                                padding: '6px 14px',
                                borderRadius: '8px',
                                border: 'none',
                                background: '#FF6B6B',
                                color: 'white',
                                fontWeight: 600,
                                fontSize: '11px',
                                cursor: processingId === subadmin.id ? 'not-allowed' : 'pointer',
                                transition: 'all 0.3s ease',
                                opacity: processingId === subadmin.id ? 0.6 : 1
                              }}
                            >
                              🗑️ Remove
                            </button>
                          )}
                        </div>
                      </div>
                      {subadmin.id_card_path && (
                        <div style={{ marginTop: '8px' }}>
                          <a 
                            href={`${UPLOADS_BASE_URL}${subadmin.id_card_path}`} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            style={{
                              fontSize: '12px',
                              color: 'var(--primary)',
                              textDecoration: 'none',
                              fontWeight: 500
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.textDecoration = 'underline'}
                            onMouseLeave={(e) => e.currentTarget.style.textDecoration = 'none'}
                          >
                            🪪 View ID Card
                          </a>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes scaleIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.2); }
        }
        .dropdown-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 8px 18px;
          borderRadius: 8px;
          border: none;
          background: transparent;
          color: var(--text-secondary);
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          width: 100%;
          transition: all 0.2s ease;
          text-align: left;
        }
        .dropdown-item:hover {
          background: var(--bg-hover);
          color: var(--text-primary);
        }
        .dropdown-item.active {
          background: var(--bg-active);
          color: var(--primary);
          font-weight: 600;
        }
      `}</style>
    </div>
  );
}