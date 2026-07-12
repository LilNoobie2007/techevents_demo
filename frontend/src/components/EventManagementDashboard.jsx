// src/components/EventManagementDashboard.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import './App.css';
import ThemeToggle from './ThemeToggle';

const API_BASE_URL = 'http://localhost/techevents_demo/backend/api';

export default function EventManagementDashboard() {
  const [user, setUser] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [expandedEventId, setExpandedEventId] = useState(null);
  const [subEvents, setSubEvents] = useState({});
  const [loadingSubEvents, setLoadingSubEvents] = useState({});
  const [selectedAttendees, setSelectedAttendees] = useState(null);
  const [attendeesList, setAttendeesList] = useState([]);
  const [loadingAttendees, setLoadingAttendees] = useState(false);
  const [showSubEventForm, setShowSubEventForm] = useState(null);
  const [subEventFormData, setSubEventFormData] = useState({
    title: '',
    description: '',
    capacity: '',
    duration: '',
    start_time: '',
    end_time: '',
    venue: '',
    speaker: '',
    max_participants: '',
    is_limited: false
  });
  const [editingSubEvent, setEditingSubEvent] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(null);
  const [activeTab, setActiveTab] = useState('details');
  const [apiTest, setApiTest] = useState(null);
  const navigate = useNavigate();

  // ============================================
  // TEST API CONNECTION FIRST
  // ============================================
  const testApiConnection = async () => {
    try {
      console.log('🔍 Testing API connection...');
      const response = await axios.get(`${API_BASE_URL}/test_cors.php`);
      console.log('✅ API Test Response:', response.data);
      setApiTest(response.data);
      return true;
    } catch (error) {
      console.error('❌ API Test Failed:', error);
      setApiTest({ error: error.message });
      return false;
    }
  };

  // ============================================
  // LOAD USER & EVENTS
  // ============================================
  useEffect(() => {
    const init = async () => {
      // First test API connection
      const isConnected = await testApiConnection();
      
      if (!isConnected) {
        setMessage('❌ Cannot connect to server. Make sure XAMPP is running.');
        setMessageType('error');
        setLoading(false);
        return;
      }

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
        
        // Map user data
        const userData = {
          id: parsedUser.id || parsedUser.user_id,
          name: parsedUser.name || parsedUser.username || 'User',
          email: parsedUser.email,
          mobile: parsedUser.mobile || '',
          user_type: parsedUser.user_type || parsedUser.role || parsedUser.login_type || 'management',
          role: parsedUser.role || parsedUser.user_type || parsedUser.login_type || 'management',
          loginType: parsedUser.login_type || parsedUser.user_type || parsedUser.role || 'management',
          org_code: parsedUser.org_code || parsedUser.organization_code || '',
          organization_name: parsedUser.organization_name || parsedUser.college || '',
          isManagement: parsedUser.isManagement || parsedUser.role === 'management' || parsedUser.user_type === 'management',
          profile_photo: parsedUser.profile_photo || ''
        };
        
        console.log('📋 Mapped User Data:', userData);
        
        if (!userData.id) {
          console.error('❌ User ID is missing!');
          setMessage('❌ Invalid user data. Please login again.');
          setMessageType('error');
          setTimeout(() => {
            localStorage.removeItem('user');
            navigate('/login');
          }, 2000);
          return;
        }
        
        setUser(userData);
        await fetchEvents(userData);
      } catch (error) {
        console.error('❌ Error parsing user:', error);
        navigate('/login');
      }
    };

    init();
  }, []);

  const fetchEvents = async (userData) => {
    setLoading(true);
    setMessage('');
    setMessageType('');
    
    try {
      let userType = userData?.user_type || userData?.role || 'management';
      
      if (userType === 'subadmin') {
        userType = 'sub_admin';
      }
      
      if (!userData.id) {
        throw new Error('User ID is missing');
      }
      
      console.log('📤 Fetching events for user:', userData.id, 'type:', userType);
      console.log('📤 API URL:', `${API_BASE_URL}/events/get.php`);
      
      const requestData = {
        user_id: userData.id,
        user_type: userType
      };
      
      console.log('📤 Request Data:', requestData);
      
      const response = await axios.post(`${API_BASE_URL}/events/get.php`, requestData, {
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });

      console.log('📥 Events Response:', response.data);

      if (response.data.status === 'success') {
        setEvents(response.data.events || []);
        console.log('✅ Events loaded:', response.data.events?.length || 0);
        setMessage(`✅ ${response.data.events?.length || 0} events loaded successfully!`);
        setMessageType('success');
        setTimeout(() => setMessage(''), 3000);
      } else {
        console.error('❌ API Error:', response.data.message);
        setMessage(response.data.message || 'Failed to fetch events');
        setMessageType('error');
        setEvents([]);
      }
    } catch (error) {
      console.error('❌ Error fetching events:', error);
      
      if (error.response) {
        console.error('Response data:', error.response.data);
        console.error('Response status:', error.response.status);
        setMessage(`Server error: ${error.response.status} - ${error.response.data?.message || 'Unknown error'}`);
      } else if (error.request) {
        console.error('No response from server');
        setMessage('❌ Cannot connect to server. Make sure XAMPP is running.');
      } else {
        console.error('Request error:', error.message);
        setMessage(`❌ ${error.message}`);
      }
      setMessageType('error');
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // FETCH SUB-EVENTS FOR A MAIN EVENT
  // ============================================
  const fetchSubEvents = async (eventId) => {
    if (subEvents[eventId]) return;

    setLoadingSubEvents(prev => ({ ...prev, [eventId]: true }));
    try {
      console.log('📤 Fetching sub-events for event:', eventId);
      const response = await axios.post(`${API_BASE_URL}/events/get_sub_events.php`, {
        parent_event_id: eventId
      });

      console.log('📥 Sub-Events Response:', response.data);

      if (response.data.status === 'success') {
        setSubEvents(prev => ({
          ...prev,
          [eventId]: response.data.sub_events || []
        }));
      } else {
        console.error('Error fetching sub-events:', response.data.message);
        setSubEvents(prev => ({
          ...prev,
          [eventId]: []
        }));
      }
    } catch (error) {
      console.error('Error fetching sub-events:', error);
      setSubEvents(prev => ({
        ...prev,
        [eventId]: []
      }));
    } finally {
      setLoadingSubEvents(prev => ({ ...prev, [eventId]: false }));
    }
  };

  // ============================================
  // TOGGLE EXPAND / COLLAPSE
  // ============================================
  const toggleExpand = (eventId) => {
    if (expandedEventId === eventId) {
      setExpandedEventId(null);
      setActiveTab('details');
    } else {
      setExpandedEventId(eventId);
      setActiveTab('details');
      if (!subEvents[eventId]) {
        fetchSubEvents(eventId);
      }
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
        setMessage(response.data.message || 'Failed to fetch attendees');
        setMessageType('error');
      }
    } catch (error) {
      console.error('Error fetching attendees:', error);
      setMessage('Failed to connect to server');
      setMessageType('error');
    } finally {
      setLoadingAttendees(false);
    }
  };

  // ============================================
  // DELETE MAIN EVENT
  // ============================================
  const handleDeleteEvent = async (eventId) => {
    if (!window.confirm('Are you sure you want to delete this event and all its sub-events?')) return;

    try {
      const response = await axios.post(`${API_BASE_URL}/events/delete.php`, {
        event_id: eventId,
        user_id: user.id,
        user_type: user.user_type || 'management'
      });

      if (response.data.status === 'success') {
        setMessage('✅ Event deleted successfully');
        setMessageType('success');
        setEvents(events.filter(e => e.id !== eventId));
        setExpandedEventId(null);
        const newSubEvents = { ...subEvents };
        delete newSubEvents[eventId];
        setSubEvents(newSubEvents);
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('❌ ' + response.data.message);
        setMessageType('error');
      }
    } catch (error) {
      console.error('Error deleting event:', error);
      setMessage('❌ Failed to delete event');
      setMessageType('error');
    }
  };

  // ============================================
  // DELETE SUB-EVENT
  // ============================================
  const handleDeleteSubEvent = async (eventId, subEventId) => {
    if (!window.confirm('Are you sure you want to delete this sub-event?')) return;

    try {
      const response = await axios.post(`${API_BASE_URL}/events/delete_sub_event.php`, {
        sub_event_id: subEventId
      });

      if (response.data.status === 'success') {
        setMessage('✅ Sub-event deleted successfully');
        setMessageType('success');
        setSubEvents(prev => ({
          ...prev,
          [eventId]: prev[eventId]?.filter(se => se.id !== subEventId) || []
        }));
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('❌ ' + response.data.message);
        setMessageType('error');
      }
    } catch (error) {
      console.error('Error deleting sub-event:', error);
      setMessage('❌ Failed to delete sub-event');
      setMessageType('error');
    }
  };

  // ============================================
  // CREATE / UPDATE SUB-EVENT
  // ============================================
  const handleSubEventSubmit = async (e, eventId) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setMessageType('');

    if (!subEventFormData.title || !subEventFormData.capacity) {
      setMessage('❌ Title and capacity are required');
      setMessageType('error');
      setLoading(false);
      return;
    }

    try {
      const formData = new FormData();
      formData.append('parent_event_id', eventId);
      formData.append('title', subEventFormData.title);
      formData.append('description', subEventFormData.description || '');
      formData.append('capacity', subEventFormData.capacity);
      formData.append('duration', subEventFormData.duration || '');
      formData.append('start_time', subEventFormData.start_time || '');
      formData.append('end_time', subEventFormData.end_time || '');
      formData.append('venue', subEventFormData.venue || '');
      formData.append('speaker', subEventFormData.speaker || '');
      formData.append('max_participants', subEventFormData.max_participants || '');
      formData.append('is_limited', subEventFormData.is_limited ? '1' : '0');
      formData.append('user_id', user.id);
      formData.append('user_type', user.user_type || 'management');

      const url = editingSubEvent 
        ? `${API_BASE_URL}/events/update_sub_event.php`
        : `${API_BASE_URL}/events/create_sub_event.php`;

      if (editingSubEvent) {
        formData.append('sub_event_id', editingSubEvent);
      }

      const response = await axios.post(url, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (response.data.status === 'success') {
        setMessage(editingSubEvent ? '✅ Sub-event updated!' : '✅ Sub-event created!');
        setMessageType('success');
        setShowSubEventForm(null);
        setEditingSubEvent(null);
        setSubEventFormData({
          title: '',
          description: '',
          capacity: '',
          duration: '',
          start_time: '',
          end_time: '',
          venue: '',
          speaker: '',
          max_participants: '',
          is_limited: false
        });
        fetchSubEvents(eventId);
        setEvents(prev => prev.map(e => 
          e.id === eventId 
            ? { ...e, sub_events_count: (e.sub_events_count || 0) + 1, has_sub_events: true }
            : e
        ));
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('❌ ' + response.data.message);
        setMessageType('error');
      }
    } catch (error) {
      console.error('Sub-event error:', error);
      setMessage('❌ Failed to save sub-event');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // EDIT SUB-EVENT
  // ============================================
  const handleEditSubEvent = (eventId, subEvent) => {
    setEditingSubEvent(subEvent.id);
    setSubEventFormData({
      title: subEvent.title || '',
      description: subEvent.description || '',
      capacity: subEvent.capacity || '',
      duration: subEvent.duration || '',
      start_time: subEvent.start_time || '',
      end_time: subEvent.end_time || '',
      venue: subEvent.venue || '',
      speaker: subEvent.speaker || '',
      max_participants: subEvent.max_participants || '',
      is_limited: subEvent.is_limited == 1
    });
    setShowSubEventForm(eventId);
    setActiveTab('subevents');
  };

  // ============================================
  // CANCEL SUB-EVENT FORM
  // ============================================
  const cancelSubEventForm = () => {
    setShowSubEventForm(null);
    setEditingSubEvent(null);
    setSubEventFormData({
      title: '',
      description: '',
      capacity: '',
      duration: '',
      start_time: '',
      end_time: '',
      venue: '',
      speaker: '',
      max_participants: '',
      is_limited: false
    });
  };

  // ============================================
  // NAVIGATE TO EDIT MAIN EVENT
  // ============================================
  const handleEditMainEvent = (eventId) => {
    navigate(`/edit-event/${eventId}`);
  };

  // ============================================
  // GO TO CREATE EVENT
  // ============================================
  const goToCreateEvent = () => {
    navigate('/create-event');
  };

  // ============================================
  // GET USER NAME
  // ============================================
  const getUserName = () => {
    if (!user) return 'Admin';
    return user.name || 'Admin';
  };

  // ============================================
  // GET USER ROLE DISPLAY
  // ============================================
  const getUserRoleDisplay = () => {
    if (!user) return 'User';
    if (user.user_type === 'sub_admin' || user.role === 'sub_admin') {
      return '🛡️ Sub Admin';
    }
    return '🏛️ Management';
  };

  // ============================================
  // GET DASHBOARD TITLE
  // ============================================
  const getDashboardTitle = () => {
    if (user?.user_type === 'sub_admin' || user?.role === 'sub_admin') {
      return 'Sub Admin Dashboard';
    }
    return 'Management Dashboard';
  };

  // ============================================
  // GET ORGANIZATION NAME
  // ============================================
  const getOrganizationName = () => {
    return user?.organization_name || user?.college || 'Your Organization';
  };

  // ============================================
  // LOGOUT
  // ============================================
  const handleLogout = () => {
    localStorage.removeItem('user');
    navigate('/login');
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
        background: 'var(--bg-body)',
        flexDirection: 'column',
        gap: '16px'
      }}>
        <div style={{ fontSize: '48px' }}>🔒</div>
        <h2 style={{ color: 'var(--text-primary)' }}>Please Login</h2>
        <p style={{ color: 'var(--text-muted)' }}>You need to be logged in to access the dashboard</p>
        <Link to="/login" style={{
          padding: '12px 32px',
          borderRadius: '12px',
          background: 'var(--primary-gradient)',
          color: 'white',
          textDecoration: 'none',
          fontWeight: 600
        }}>
          Go to Login
        </Link>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--bg-body)',
      fontFamily: 'var(--font-family)',
      transition: 'all 0.3s ease'
    }}>
      {/* Navigation */}
      <nav style={{
        background: 'var(--nav-bg)',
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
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
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 500 }}>
              {getDashboardTitle()}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <ThemeToggle />
          <button
            onClick={goToCreateEvent}
            style={{
              padding: '8px 20px',
              borderRadius: '10px',
              border: 'none',
              background: 'var(--primary-gradient)',
              color: 'white',
              fontWeight: 600,
              fontSize: '13px',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              boxShadow: '0 4px 20px rgba(108,92,231,0.3)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 8px 30px rgba(108,92,231,0.4)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 20px rgba(108,92,231,0.3)';
            }}
          >
            ➕ Create Event
          </button>
          <button
            onClick={handleLogout}
            style={{
              padding: '8px 16px',
              borderRadius: '10px',
              border: '2px solid rgba(255,107,107,0.15)',
              background: 'transparent',
              color: '#FF6B6B',
              fontWeight: 600,
              fontSize: '13px',
              cursor: 'pointer',
              transition: 'all 0.3s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(255,107,107,0.1)';
              e.currentTarget.style.borderColor = '#FF6B6B';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.borderColor = 'rgba(255,107,107,0.15)';
            }}
          >
            🚪 Logout
          </button>
        </div>
      </nav>

      {/* API Test Status */}
      {apiTest && (
        <div style={{
          maxWidth: '1200px',
          margin: '16px auto 0',
          padding: '12px 20px',
          borderRadius: '12px',
          background: apiTest.error ? 'rgba(255,107,107,0.08)' : 'rgba(0,184,148,0.08)',
          color: apiTest.error ? '#FF6B6B' : '#00B894',
          textAlign: 'center',
          fontSize: '14px',
          fontWeight: 500,
          border: `1px solid ${apiTest.error ? 'rgba(255,107,107,0.1)' : 'rgba(0,184,148,0.1)'}`
        }}>
          {apiTest.error ? `❌ API Connection Failed: ${apiTest.error}` : `✅ API Connected: ${apiTest.message}`}
        </div>
      )}

      {/* Message */}
      {message && (
        <div style={{
          maxWidth: '1200px',
          margin: '16px auto 0',
          padding: '12px 20px',
          borderRadius: '12px',
          background: messageType === 'success' ? 'rgba(0,184,148,0.08)' : 
                     messageType === 'warning' ? 'rgba(253,203,110,0.08)' :
                     'rgba(255,107,107,0.08)',
          color: messageType === 'success' ? '#00B894' : 
                 messageType === 'warning' ? '#FDCB6E' :
                 '#FF6B6B',
          textAlign: 'center',
          fontSize: '14px',
          fontWeight: 500,
          border: `1px solid ${messageType === 'success' ? 'rgba(0,184,148,0.1)' : 
                               messageType === 'warning' ? 'rgba(253,203,110,0.1)' :
                               'rgba(255,107,107,0.1)'}`
        }}>
          {message}
        </div>
      )}

      {/* Main Content */}
      <div style={{ padding: '24px 32px', maxWidth: '1200px', margin: '0 auto' }}>
        {/* Welcome Section */}
        <div style={{
          background: 'var(--card-bg)',
          borderRadius: '16px',
          padding: '24px',
          marginBottom: '24px',
          border: '1px solid var(--border-color)',
          boxShadow: 'var(--shadow-sm)'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px'
          }}>
            <div>
              <h1 style={{
                fontSize: '24px',
                fontWeight: 700,
                color: 'var(--text-primary)',
                margin: 0
              }}>
                Welcome back, {getUserName().split(' ')[0]}! 👋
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
                <span>{getOrganizationName()}</span>
                <span style={{
                  fontSize: '11px',
                  color: 'var(--text-muted)',
                  background: 'var(--bg-input)',
                  padding: '2px 10px',
                  borderRadius: '50px'
                }}>
                  ID: {user?.id}
                </span>
                <span style={{
                  fontSize: '11px',
                  color: 'var(--text-muted)',
                  background: 'var(--bg-input)',
                  padding: '2px 10px',
                  borderRadius: '50px'
                }}>
                  Code: {user?.org_code}
                </span>
              </p>
            </div>
            <button
              onClick={goToCreateEvent}
              style={{
                padding: '10px 24px',
                borderRadius: '10px',
                border: 'none',
                background: 'var(--primary-gradient)',
                color: 'white',
                fontWeight: 600,
                fontSize: '14px',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                boxShadow: '0 4px 20px rgba(108,92,231,0.3)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 8px 30px rgba(108,92,231,0.4)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 20px rgba(108,92,231,0.3)';
              }}
            >
              ➕ Create Event
            </button>
          </div>
        </div>

        {/* Stats */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '16px',
          marginBottom: '24px'
        }}>
          <div style={{
            background: 'var(--card-bg)',
            borderRadius: '14px',
            padding: '18px 20px',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-sm)'
          }}>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Total Events</div>
            <div style={{ fontSize: '26px', fontWeight: 700, color: 'var(--primary)' }}>{events.length}</div>
          </div>
          <div style={{
            background: 'var(--card-bg)',
            borderRadius: '14px',
            padding: '18px 20px',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-sm)'
          }}>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Total Registrations</div>
            <div style={{ fontSize: '26px', fontWeight: 700, color: '#00B894' }}>
              {events.reduce((sum, e) => sum + (parseInt(e.booked_seats) || 0), 0)}
            </div>
          </div>
          <div style={{
            background: 'var(--card-bg)',
            borderRadius: '14px',
            padding: '18px 20px',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-sm)'
          }}>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Sub Admins</div>
            <div style={{ fontSize: '26px', fontWeight: 700, color: '#6C5CE7' }}>3</div>
          </div>
          <div style={{
            background: 'var(--card-bg)',
            borderRadius: '14px',
            padding: '18px 20px',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-sm)'
          }}>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Pending Approvals</div>
            <div style={{ fontSize: '26px', fontWeight: 700, color: '#FDCB6E' }}>0</div>
          </div>
        </div>

        {/* Quick Actions */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '16px',
          marginBottom: '24px'
        }}>
          {[
            { icon: '➕', label: 'Create Event', desc: 'Add new event', action: goToCreateEvent },
            { icon: '👥', label: 'Sub Admins', desc: 'Manage sub admins' },
            { icon: '🛡️', label: 'Pending Approvals', desc: 'Review requests' },
            { icon: '📊', label: 'Analytics', desc: 'View insights' }
          ].map((item, index) => (
            <div
              key={index}
              onClick={item.action}
              style={{
                background: 'var(--card-bg)',
                borderRadius: '14px',
                padding: '18px 20px',
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-sm)',
                cursor: item.action ? 'pointer' : 'default',
                transition: 'all 0.3s ease',
                textAlign: 'center'
              }}
              onMouseEnter={(e) => {
                if (item.action) {
                  e.currentTarget.style.transform = 'translateY(-4px)';
                  e.currentTarget.style.boxShadow = 'var(--shadow-md)';
                  e.currentTarget.style.borderColor = 'var(--primary)';
                }
              }}
              onMouseLeave={(e) => {
                if (item.action) {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                  e.currentTarget.style.borderColor = 'var(--border-color)';
                }
              }}
            >
              <div style={{ fontSize: '32px', marginBottom: '8px' }}>{item.icon}</div>
              <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{item.label}</div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{item.desc}</div>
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
                {events.length}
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
              background: 'var(--card-bg)',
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
              <button
                onClick={goToCreateEvent}
                style={{
                  padding: '10px 28px',
                  borderRadius: '10px',
                  border: 'none',
                  background: 'var(--primary-gradient)',
                  color: 'white',
                  fontWeight: 600,
                  fontSize: '14px',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 4px 16px rgba(108,92,231,0.25)'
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
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {events.map((event) => {
                const booked = parseInt(event.booked_seats) || 0;
                const capacity = parseInt(event.capacity) || 0;
                const fillPercentage = capacity > 0 ? (booked / capacity) * 100 : 0;
                const isExpanded = expandedEventId === event.id;
                const subEventsList = subEvents[event.id] || [];
                const hasSubEvents = event.has_sub_events || false;
                const subEventCount = event.sub_events_count || 0;

                return (
                  <div
                    key={event.id}
                    style={{
                      background: 'var(--card-bg)',
                      borderRadius: '14px',
                      border: isExpanded ? '2px solid var(--primary)' : '1px solid var(--border-color)',
                      boxShadow: isExpanded ? 'var(--shadow-md)' : 'var(--shadow-sm)',
                      transition: 'all 0.3s ease',
                      overflow: 'hidden'
                    }}
                  >
                    {/* Main Event Header */}
                    <div
                      style={{
                        padding: '16px 20px',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        background: isExpanded ? 'var(--bg-hover)' : 'transparent'
                      }}
                      onClick={() => toggleExpand(event.id)}
                      onMouseEnter={(e) => {
                        if (!isExpanded) {
                          e.currentTarget.style.background = 'var(--bg-hover)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isExpanded) {
                          e.currentTarget.style.background = 'transparent';
                        }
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
                              fontSize: '16px',
                              fontWeight: 600,
                              color: 'var(--text-primary)',
                              margin: 0
                            }}>
                              {event.title}
                            </h3>
                            {/* Sub-Event Count Badge */}
                            <span style={{
                              padding: '2px 10px',
                              borderRadius: '50px',
                              fontSize: '9px',
                              fontWeight: 600,
                              background: hasSubEvents ? 'rgba(108,92,231,0.15)' : 'rgba(255,255,255,0.05)',
                              color: hasSubEvents ? 'var(--primary)' : 'var(--text-muted)',
                              border: hasSubEvents ? '1px solid rgba(108,92,231,0.15)' : '1px solid var(--border-color)'
                            }}>
                              {hasSubEvents ? `📌 ${subEventCount} sub-event${subEventCount !== 1 ? 's' : ''}` : '📌 No sub-events'}
                            </span>
                            {/* Status Badge */}
                            <span style={{
                              padding: '2px 10px',
                              borderRadius: '50px',
                              fontSize: '9px',
                              fontWeight: 600,
                              background: new Date(event.event_date) < new Date()
                                ? 'rgba(0,184,148,0.1)'
                                : 'rgba(253,203,110,0.1)',
                              color: new Date(event.event_date) < new Date()
                                ? '#00B894'
                                : '#FDCB6E'
                            }}>
                              {new Date(event.event_date) < new Date() ? '✅ Ongoing' : '📅 Upcoming'}
                            </span>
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
                            {event.org_code && (
                              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                                🔑 {event.org_code}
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
                            onClick={(e) => {
                              e.stopPropagation();
                              fetchAttendees(event.id, event.title);
                            }}
                            style={{
                              padding: '6px 14px',
                              borderRadius: '8px',
                              border: '2px solid var(--border-color)',
                              background: 'transparent',
                              color: 'var(--text-secondary)',
                              fontSize: '12px',
                              fontWeight: 600,
                              cursor: 'pointer',
                              transition: 'all 0.2s ease'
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
                            👥 {booked}
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEditMainEvent(event.id);
                            }}
                            style={{
                              padding: '6px 14px',
                              borderRadius: '8px',
                              border: '2px solid var(--border-color)',
                              background: 'transparent',
                              color: 'var(--text-secondary)',
                              fontSize: '12px',
                              fontWeight: 600,
                              cursor: 'pointer',
                              transition: 'all 0.2s ease'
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
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowDeleteModal(event.id);
                            }}
                            style={{
                              padding: '6px 14px',
                              borderRadius: '8px',
                              border: '2px solid rgba(255,107,107,0.2)',
                              background: 'transparent',
                              color: 'var(--danger)',
                              fontSize: '12px',
                              fontWeight: 600,
                              cursor: 'pointer',
                              transition: 'all 0.2s ease'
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
                          <span style={{
                            fontSize: '18px',
                            color: 'var(--text-muted)',
                            transition: 'transform 0.3s ease',
                            transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                            marginLeft: '4px'
                          }}>
                            ▼
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Expanded Content */}
                    {isExpanded && (
                      <div style={{
                        padding: '0 20px 20px 20px',
                        borderTop: '1px solid var(--border-color)',
                        animation: 'fadeIn 0.3s ease'
                      }}>
                        {/* Tabs */}
                        <div style={{
                          display: 'flex',
                          borderBottom: '2px solid var(--border-color)',
                          marginBottom: '16px',
                          paddingTop: '12px'
                        }}>
                          <button
                            onClick={() => setActiveTab('details')}
                            style={{
                              padding: '8px 20px',
                              border: 'none',
                              background: 'none',
                              fontSize: '13px',
                              fontWeight: activeTab === 'details' ? 700 : 500,
                              color: activeTab === 'details' ? 'var(--primary)' : 'var(--text-muted)',
                              cursor: 'pointer',
                              borderBottom: activeTab === 'details' ? '3px solid var(--primary)' : '3px solid transparent',
                              transition: 'all 0.3s ease'
                            }}
                          >
                            📋 Event Details
                          </button>
                          <button
                            onClick={() => {
                              setActiveTab('subevents');
                              if (!subEvents[event.id]) {
                                fetchSubEvents(event.id);
                              }
                            }}
                            style={{
                              padding: '8px 20px',
                              border: 'none',
                              background: 'none',
                              fontSize: '13px',
                              fontWeight: activeTab === 'subevents' ? 700 : 500,
                              color: activeTab === 'subevents' ? 'var(--primary)' : 'var(--text-muted)',
                              cursor: 'pointer',
                              borderBottom: activeTab === 'subevents' ? '3px solid var(--primary)' : '3px solid transparent',
                              transition: 'all 0.3s ease',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px'
                            }}
                          >
                            🎯 Sub-Events
                            {subEventsList.length > 0 && (
                              <span style={{
                                background: 'var(--bg-active)',
                                color: 'var(--primary)',
                                fontSize: '10px',
                                fontWeight: 700,
                                padding: '1px 8px',
                                borderRadius: '50px'
                              }}>
                                {subEventsList.length}
                              </span>
                            )}
                          </button>
                        </div>

                        {/* Event Details Tab */}
                        {activeTab === 'details' && (
                          <div style={{ padding: '4px 0' }}>
                            <div style={{
                              display: 'grid',
                              gridTemplateColumns: '1fr 1fr',
                              gap: '12px'
                            }}>
                              <div>
                                <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                                  Event Title
                                </div>
                                <div style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)' }}>
                                  {event.title}
                                </div>
                              </div>
                              <div>
                                <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                                  Category
                                </div>
                                <div style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)', textTransform: 'capitalize' }}>
                                  {event.category || 'General'}
                                </div>
                              </div>
                              <div>
                                <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                                  Date & Time
                                </div>
                                <div style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)' }}>
                                  {event.event_date} {event.event_time ? `at ${event.event_time}` : ''}
                                </div>
                              </div>
                              <div>
                                <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                                  Venue
                                </div>
                                <div style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)' }}>
                                  {event.venue || 'TBD'}
                                </div>
                              </div>
                              <div>
                                <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                                  Capacity
                                </div>
                                <div style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)' }}>
                                  {event.capacity} seats
                                </div>
                              </div>
                              <div>
                                <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                                  Registered
                                </div>
                                <div style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)' }}>
                                  {booked} / {capacity}
                                </div>
                              </div>
                              {event.organizer_name && (
                                <div style={{ gridColumn: 'span 2' }}>
                                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                                    Organizer
                                  </div>
                                  <div style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)' }}>
                                    {event.organizer_name} {event.organizer_email ? `(${event.organizer_email})` : ''}
                                  </div>
                                </div>
                              )}
                              {event.description && (
                                <div style={{ gridColumn: 'span 2' }}>
                                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                                    Description
                                  </div>
                                  <div style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                                    {event.description}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Sub-Events Tab */}
                        {activeTab === 'subevents' && (
                          <div>
                            <div style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              marginBottom: '12px'
                            }}>
                              <span style={{
                                fontSize: '13px',
                                color: 'var(--text-muted)'
                              }}>
                                {subEventsList.length} sub-event{subEventsList.length !== 1 ? 's' : ''} available
                              </span>
                              <button
                                onClick={() => {
                                  setShowSubEventForm(event.id);
                                  if (editingSubEvent) {
                                    setEditingSubEvent(null);
                                    setSubEventFormData({
                                      title: '',
                                      description: '',
                                      capacity: '',
                                      duration: '',
                                      start_time: '',
                                      end_time: '',
                                      venue: '',
                                      speaker: '',
                                      max_participants: '',
                                      is_limited: false
                                    });
                                  }
                                }}
                                style={{
                                  padding: '6px 16px',
                                  borderRadius: '6px',
                                  border: 'none',
                                  background: 'var(--primary-gradient)',
                                  color: 'white',
                                  fontSize: '12px',
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  transition: 'all 0.2s ease'
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.transform = 'scale(1.05)';
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.transform = 'scale(1)';
                                }}
                              >
                                ➕ Add Sub-Event
                              </button>
                            </div>

                            {/* Sub-Event Form */}
                            {showSubEventForm === event.id && (
                              <form
                                onSubmit={(e) => handleSubEventSubmit(e, event.id)}
                                style={{
                                  background: 'var(--bg-hover)',
                                  borderRadius: '12px',
                                  padding: '16px',
                                  marginBottom: '16px',
                                  border: '1px solid var(--border-color)'
                                }}
                              >
                                <div style={{
                                  display: 'grid',
                                  gridTemplateColumns: '1fr 1fr',
                                  gap: '12px'
                                }}>
                                  <div style={{ gridColumn: 'span 2' }}>
                                    <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                                      Sub-Event Title *
                                    </label>
                                    <input
                                      type="text"
                                      value={subEventFormData.title}
                                      onChange={(e) => setSubEventFormData({ ...subEventFormData, title: e.target.value })}
                                      placeholder="Enter sub-event title"
                                      style={{
                                        width: '100%',
                                        padding: '8px 12px',
                                        borderRadius: '8px',
                                        border: '1px solid var(--border-color)',
                                        background: 'var(--bg-input)',
                                        color: 'var(--text-primary)',
                                        fontSize: '14px',
                                        outline: 'none'
                                      }}
                                      required
                                    />
                                  </div>
                                  <div>
                                    <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                                      Capacity *
                                    </label>
                                    <input
                                      type="number"
                                      value={subEventFormData.capacity}
                                      onChange={(e) => setSubEventFormData({ ...subEventFormData, capacity: e.target.value })}
                                      placeholder="Max participants"
                                      style={{
                                        width: '100%',
                                        padding: '8px 12px',
                                        borderRadius: '8px',
                                        border: '1px solid var(--border-color)',
                                        background: 'var(--bg-input)',
                                        color: 'var(--text-primary)',
                                        fontSize: '14px',
                                        outline: 'none'
                                      }}
                                      required
                                    />
                                  </div>
                                  <div>
                                    <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                                      Duration
                                    </label>
                                    <input
                                      type="text"
                                      value={subEventFormData.duration}
                                      onChange={(e) => setSubEventFormData({ ...subEventFormData, duration: e.target.value })}
                                      placeholder="e.g., 45 min"
                                      style={{
                                        width: '100%',
                                        padding: '8px 12px',
                                        borderRadius: '8px',
                                        border: '1px solid var(--border-color)',
                                        background: 'var(--bg-input)',
                                        color: 'var(--text-primary)',
                                        fontSize: '14px',
                                        outline: 'none'
                                      }}
                                    />
                                  </div>
                                  <div>
                                    <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                                      Start Time
                                    </label>
                                    <input
                                      type="time"
                                      value={subEventFormData.start_time}
                                      onChange={(e) => setSubEventFormData({ ...subEventFormData, start_time: e.target.value })}
                                      style={{
                                        width: '100%',
                                        padding: '8px 12px',
                                        borderRadius: '8px',
                                        border: '1px solid var(--border-color)',
                                        background: 'var(--bg-input)',
                                        color: 'var(--text-primary)',
                                        fontSize: '14px',
                                        outline: 'none'
                                      }}
                                    />
                                  </div>
                                  <div>
                                    <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                                      End Time
                                    </label>
                                    <input
                                      type="time"
                                      value={subEventFormData.end_time}
                                      onChange={(e) => setSubEventFormData({ ...subEventFormData, end_time: e.target.value })}
                                      style={{
                                        width: '100%',
                                        padding: '8px 12px',
                                        borderRadius: '8px',
                                        border: '1px solid var(--border-color)',
                                        background: 'var(--bg-input)',
                                        color: 'var(--text-primary)',
                                        fontSize: '14px',
                                        outline: 'none'
                                      }}
                                    />
                                  </div>
                                  <div>
                                    <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                                      Venue
                                    </label>
                                    <input
                                      type="text"
                                      value={subEventFormData.venue}
                                      onChange={(e) => setSubEventFormData({ ...subEventFormData, venue: e.target.value })}
                                      placeholder="Room/Hall"
                                      style={{
                                        width: '100%',
                                        padding: '8px 12px',
                                        borderRadius: '8px',
                                        border: '1px solid var(--border-color)',
                                        background: 'var(--bg-input)',
                                        color: 'var(--text-primary)',
                                        fontSize: '14px',
                                        outline: 'none'
                                      }}
                                    />
                                  </div>
                                  <div>
                                    <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                                      Speaker/Host
                                    </label>
                                    <input
                                      type="text"
                                      value={subEventFormData.speaker}
                                      onChange={(e) => setSubEventFormData({ ...subEventFormData, speaker: e.target.value })}
                                      placeholder="Speaker name"
                                      style={{
                                        width: '100%',
                                        padding: '8px 12px',
                                        borderRadius: '8px',
                                        border: '1px solid var(--border-color)',
                                        background: 'var(--bg-input)',
                                        color: 'var(--text-primary)',
                                        fontSize: '14px',
                                        outline: 'none'
                                      }}
                                    />
                                  </div>
                                  <div style={{ gridColumn: 'span 2', display: 'flex', alignItems: 'center', gap: '12px' }}>
                                    <label style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '8px',
                                      fontSize: '13px',
                                      color: 'var(--text-primary)',
                                      cursor: 'pointer'
                                    }}>
                                      <input
                                        type="checkbox"
                                        checked={subEventFormData.is_limited}
                                        onChange={(e) => setSubEventFormData({ ...subEventFormData, is_limited: e.target.checked })}
                                        style={{
                                          width: '18px',
                                          height: '18px',
                                          accentColor: 'var(--primary)',
                                          cursor: 'pointer'
                                        }}
                                      />
                                      Limited Seats
                                    </label>
                                    {subEventFormData.is_limited && (
                                      <input
                                        type="number"
                                        value={subEventFormData.max_participants}
                                        onChange={(e) => setSubEventFormData({ ...subEventFormData, max_participants: e.target.value })}
                                        placeholder="Max participants"
                                        style={{
                                          width: '180px',
                                          padding: '8px 12px',
                                          borderRadius: '8px',
                                          border: '1px solid var(--border-color)',
                                          background: 'var(--bg-input)',
                                          color: 'var(--text-primary)',
                                          fontSize: '14px',
                                          outline: 'none'
                                        }}
                                      />
                                    )}
                                  </div>
                                  <div style={{ gridColumn: 'span 2' }}>
                                    <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                                      Description
                                    </label>
                                    <textarea
                                      value={subEventFormData.description}
                                      onChange={(e) => setSubEventFormData({ ...subEventFormData, description: e.target.value })}
                                      rows="2"
                                      placeholder="Describe this sub-event"
                                      style={{
                                        width: '100%',
                                        padding: '8px 12px',
                                        borderRadius: '8px',
                                        border: '1px solid var(--border-color)',
                                        background: 'var(--bg-input)',
                                        color: 'var(--text-primary)',
                                        fontSize: '14px',
                                        outline: 'none',
                                        resize: 'vertical',
                                        fontFamily: 'inherit'
                                      }}
                                    />
                                  </div>
                                </div>
                                <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                                  <button
                                    type="submit"
                                    style={{
                                      padding: '8px 24px',
                                      borderRadius: '8px',
                                      border: 'none',
                                      background: 'var(--primary-gradient)',
                                      color: 'white',
                                      fontWeight: 600,
                                      fontSize: '13px',
                                      cursor: 'pointer',
                                      transition: 'all 0.2s ease'
                                    }}
                                  >
                                    {editingSubEvent ? '✏️ Update' : '➕ Create'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={cancelSubEventForm}
                                    style={{
                                      padding: '8px 20px',
                                      borderRadius: '8px',
                                      border: '1px solid var(--border-color)',
                                      background: 'transparent',
                                      color: 'var(--text-muted)',
                                      fontSize: '13px',
                                      cursor: 'pointer',
                                      transition: 'all 0.2s ease'
                                    }}
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </form>
                            )}

                            {/* Sub-Events List */}
                            {loadingSubEvents[event.id] ? (
                              <div style={{ textAlign: 'center', padding: '20px' }}>
                                <div style={{
                                  display: 'inline-block',
                                  width: '24px',
                                  height: '24px',
                                  border: '3px solid var(--border-color)',
                                  borderTop: '3px solid var(--primary)',
                                  borderRadius: '50%',
                                  animation: 'spin 0.8s linear infinite'
                                }} />
                              </div>
                            ) : subEventsList.length === 0 ? (
                              <div style={{
                                textAlign: 'center',
                                padding: '30px 20px',
                                color: 'var(--text-muted)',
                                fontSize: '14px',
                                border: '1px dashed var(--border-color)',
                                borderRadius: '8px',
                                background: 'var(--bg-hover)'
                              }}>
                                <div style={{ fontSize: '32px', marginBottom: '8px' }}>📌</div>
                                <p>No sub-events created yet</p>
                                <p style={{ fontSize: '12px' }}>Click "Add Sub-Event" to create one</p>
                              </div>
                            ) : (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                {subEventsList.map((subEvent) => (
                                  <div
                                    key={subEvent.id}
                                    style={{
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      alignItems: 'center',
                                      padding: '12px 16px',
                                      background: 'var(--bg-hover)',
                                      borderRadius: '10px',
                                      border: '1px solid var(--border-color)',
                                      transition: 'all 0.2s ease'
                                    }}
                                    onMouseEnter={(e) => {
                                      e.currentTarget.style.borderColor = 'var(--primary)';
                                    }}
                                    onMouseLeave={(e) => {
                                      e.currentTarget.style.borderColor = 'var(--border-color)';
                                    }}
                                  >
                                    <div style={{ flex: 1 }}>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                                        <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '14px' }}>
                                          {subEvent.title}
                                        </span>
                                        <span style={{
                                          padding: '1px 10px',
                                          borderRadius: '50px',
                                          fontSize: '10px',
                                          fontWeight: 600,
                                          background: subEvent.is_limited ? 'rgba(253,203,110,0.15)' : 'rgba(0,184,148,0.1)',
                                          color: subEvent.is_limited ? '#FDCB6E' : '#00B894'
                                        }}>
                                          {subEvent.is_limited ? '🔒 Limited' : '✅ Open'}
                                        </span>
                                      </div>
                                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '2px' }}>
                                        <span>🎟️ {subEvent.booked_seats || 0}/{subEvent.capacity}</span>
                                        {subEvent.start_time && <span>⏰ {subEvent.start_time}</span>}
                                        {subEvent.venue && <span>📍 {subEvent.venue}</span>}
                                        {subEvent.speaker && <span>🎤 {subEvent.speaker}</span>}
                                      </div>
                                    </div>
                                    <div style={{ display: 'flex', gap: '6px' }}>
                                      <button
                                        onClick={() => handleEditSubEvent(event.id, subEvent)}
                                        style={{
                                          padding: '4px 12px',
                                          borderRadius: '6px',
                                          border: '1px solid var(--border-color)',
                                          background: 'transparent',
                                          color: 'var(--text-secondary)',
                                          fontSize: '11px',
                                          cursor: 'pointer',
                                          transition: 'all 0.2s ease'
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
                                        ✏️
                                      </button>
                                      <button
                                        onClick={() => handleDeleteSubEvent(event.id, subEvent.id)}
                                        style={{
                                          padding: '4px 12px',
                                          borderRadius: '6px',
                                          border: '1px solid rgba(255,107,107,0.2)',
                                          background: 'transparent',
                                          color: 'var(--danger)',
                                          fontSize: '11px',
                                          cursor: 'pointer',
                                          transition: 'all 0.2s ease'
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
                                        🗑️
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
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
          zIndex: 2000,
          animation: 'fadeIn 0.3s ease'
        }}>
          <div style={{
            background: 'var(--card-bg)',
            borderRadius: '20px',
            padding: '32px',
            maxWidth: '420px',
            width: '100%',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-xl)',
            animation: 'scaleIn 0.3s ease',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '48px', marginBottom: '8px' }}>⚠️</div>
            <h2 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
              Delete Event?
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '20px' }}>
              This will permanently delete this event and all its sub-events. This action cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button
                onClick={() => handleDeleteEvent(showDeleteModal)}
                style={{
                  padding: '10px 32px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#FF6B6B',
                  color: 'white',
                  fontWeight: 600,
                  fontSize: '14px',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'scale(1.05)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'scale(1)';
                }}
              >
                🗑️ Delete
              </button>
              <button
                onClick={() => setShowDeleteModal(null)}
                style={{
                  padding: '10px 32px',
                  borderRadius: '10px',
                  border: '2px solid var(--border-color)',
                  background: 'transparent',
                  color: 'var(--text-secondary)',
                  fontWeight: 600,
                  fontSize: '14px',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'var(--bg-hover)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent';
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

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
          WebkitBackdropFilter: 'blur(12px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '20px',
          zIndex: 2000,
          animation: 'fadeIn 0.3s ease'
        }}>
          <div style={{
            background: 'var(--card-bg)',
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
                margin: 0,
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                👥 Attendees
                <span style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: 'var(--text-muted)',
                  background: 'var(--bg-input)',
                  padding: '1px 10px',
                  borderRadius: '50px'
                }}>
                  {attendeesList.length}
                </span>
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
      `}</style>
    </div>
  );
}