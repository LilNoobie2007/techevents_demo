// src/components/Home.jsx
import { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { QRCodeSVG } from 'qrcode.react';
import './App.css';
import ThemeToggle from './ThemeToggle';

const API_BASE_URL = 'http://localhost/techevents_demo/backend/api';
const UPLOADS_BASE_URL = 'http://localhost/techevents_demo/backend/uploads/';

export default function Home() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('upcoming');
  const [user, setUser] = useState(null);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationCount, setNotificationCount] = useState(3);
  const [upcomingEvents, setUpcomingEvents] = useState(0);
  const navigate = useNavigate();
  const dropdownRef = useRef(null);
  
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [attendeeData, setAttendeeData] = useState({ name: '', email: '' });
  const [modalMessage, setModalMessage] = useState('');
  const [ticketData, setTicketData] = useState(null);
  const [isRegistering, setIsRegistering] = useState(false);
  
  // Sub-Event States
  const [showSubEventModal, setShowSubEventModal] = useState(null);
  const [subEventsList, setSubEventsList] = useState([]);
  const [loadingSubEvents, setLoadingSubEvents] = useState(false);
  const [selectedSubEvent, setSelectedSubEvent] = useState(null);
  const [subEventMessage, setSubEventMessage] = useState('');
  const [registeringSubEvent, setRegisteringSubEvent] = useState(false);
  const [subEventDetailModal, setSubEventDetailModal] = useState(null);
  const [subEventRegistrations, setSubEventRegistrations] = useState([]);
  const [loadingRegistrations, setLoadingRegistrations] = useState(false);

  // ============================================
  // CHECK LOGIN STATUS
  // ============================================
  useEffect(() => {
    const loggedInUser = localStorage.getItem('user');
    if (loggedInUser) {
      const parsedUser = JSON.parse(loggedInUser);
      setUser(parsedUser);
      fetchUpcomingEventsCount(parsedUser.id);
    }
  }, []);

  // ============================================
  // CLOSE DROPDOWN ON CLICK OUTSIDE
  // ============================================
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowProfileDropdown(false);
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // ============================================
  // FETCH PUBLIC EVENTS
  // ============================================
  useEffect(() => {
    const fetchPublicEvents = async () => {
      setLoading(true);
      try {
        const response = await axios.get(`${API_BASE_URL}/events/get_all.php`);
        
        if (response.data.status === 'success') {
          setEvents(response.data.events || []);
        } else {
          console.error('Error fetching events:', response.data.message);
          setEvents([]);
        }
      } catch (error) {
        console.error('Failed to fetch public events:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchPublicEvents();
  }, []);

  // ============================================
  // FETCH UPCOMING EVENTS COUNT
  // ============================================
  const fetchUpcomingEventsCount = async (userId) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/user/upcoming_events.php?user_id=${userId}`);
      if (response.data.status === 'success') {
        setUpcomingEvents(response.data.events?.length || 0);
      }
    } catch (error) {
      console.error('Error fetching upcoming events:', error);
    }
  };

  // ============================================
  // FETCH SUB-EVENTS FOR A MAIN EVENT
  // ============================================
  const fetchSubEvents = async (eventId) => {
    setLoadingSubEvents(true);
    setSubEventsList([]);
    try {
      const response = await axios.post(`${API_BASE_URL}/events/get_sub_events.php`, {
        parent_event_id: eventId
      });

      if (response.data.status === 'success') {
        setSubEventsList(response.data.sub_events || []);
        setShowSubEventModal(eventId);
      } else {
        setSubEventMessage('No sub-events found for this event');
      }
    } catch (error) {
      console.error('Error fetching sub-events:', error);
      setSubEventMessage('Failed to load sub-events');
    } finally {
      setLoadingSubEvents(false);
    }
  };

  // ============================================
  // CHECK IF USER IS REGISTERED FOR MAIN EVENT
  // ============================================
  const checkUserRegistered = async (eventId) => {
    if (!user) {
      setSubEventMessage('Please login to register');
      return false;
    }

    try {
      const response = await axios.post(`${API_BASE_URL}/tickets/check_registration.php`, {
        event_id: eventId,
        email: user.email
      });
      
      return response.data.status === 'success' && response.data.registered;
    } catch (error) {
      console.error('Error checking registration:', error);
      return false;
    }
  };

  // ============================================
  // OPEN SUB-EVENT DETAIL MODAL
  // ============================================
  const openSubEventDetail = (subEvent) => {
    setSubEventDetailModal(subEvent);
    if (user) {
      checkUserRegisteredForSubEvent(subEvent.id);
    }
  };

  // ============================================
  // CHECK USER REGISTRATION FOR SUB-EVENT
  // ============================================
  const checkUserRegisteredForSubEvent = async (subEventId) => {
    setLoadingRegistrations(true);
    try {
      const response = await axios.post(`${API_BASE_URL}/tickets/check_sub_event_registration.php`, {
        sub_event_id: subEventId,
        email: user?.email
      });
      
      if (response.data.status === 'success') {
        setSubEventRegistrations(response.data.registrations || []);
      }
    } catch (error) {
      console.error('Error checking sub-event registration:', error);
    } finally {
      setLoadingRegistrations(false);
    }
  };

  // ============================================
  // CLOSE SUB-EVENT MODAL
  // ============================================
  const closeSubEventModal = () => {
    setShowSubEventModal(null);
    setSubEventsList([]);
    setSubEventMessage('');
    setSelectedSubEvent(null);
    setRegisteringSubEvent(false);
  };

  // ============================================
  // CLOSE SUB-EVENT DETAIL MODAL
  // ============================================
  const closeSubEventDetailModal = () => {
    setSubEventDetailModal(null);
    setSubEventRegistrations([]);
  };

  // ============================================
  // REGISTER FOR SUB-EVENT
  // ============================================
  const handleSubEventRegistration = async (e) => {
    e.preventDefault();
    setRegisteringSubEvent(true);
    setSubEventMessage('');

    try {
      const mainEventId = subEventsList.length > 0 ? subEventsList[0]?.parent_event_id : null;
      if (mainEventId) {
        const isRegistered = await checkUserRegistered(mainEventId);
        if (!isRegistered) {
          setSubEventMessage('❌ Please register for the main event first before registering for sub-events');
          setRegisteringSubEvent(false);
          return;
        }
      }

      const response = await axios.post(`${API_BASE_URL}/tickets/register_sub_event.php`, {
        sub_event_id: selectedSubEvent,
        name: user?.name || '',
        email: user?.email || ''
      });

      if (response.data.status === 'success') {
        setSubEventMessage('✅ Successfully registered for sub-event!');
        setTimeout(() => {
          closeSubEventDetailModal();
          setSubEventMessage('');
        }, 2000);
      } else {
        setSubEventMessage('❌ ' + response.data.message);
      }
    } catch (error) {
      console.error('Sub-event registration error:', error);
      setSubEventMessage('❌ Failed to register. Please try again.');
    } finally {
      setRegisteringSubEvent(false);
    }
  };

  // ============================================
  // LOGOUT
  // ============================================
  const handleLogout = () => {
    localStorage.removeItem('user');
    setUser(null);
    setShowProfileDropdown(false);
    navigate('/');
  };

  const getProcessedEvents = () => {
    let processed = events.filter(event => 
      event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (event.venue && event.venue.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    if (sortBy === 'upcoming') {
      processed.sort((a, b) => new Date(a.event_date) - new Date(b.event_date));
    } else if (sortBy === 'latest') {
      processed.sort((a, b) => b.id - a.id);
    } else if (sortBy === 'popular') {
      processed.sort((a, b) => (parseInt(b.booked_seats) || 0) - (parseInt(a.booked_seats) || 0));
    }
    return processed;
  };

  const filteredEvents = getProcessedEvents();
  const upcomingCount = events.filter(e => new Date(e.event_date) >= new Date()).length;

  const handleAttendeeChange = (e) => {
    setAttendeeData({ ...attendeeData, [e.target.name]: e.target.value });
  };

  const showModal = (event) => {
    if (user) {
      setAttendeeData({
        name: user.name || '',
        email: user.email || ''
      });
    } else {
      setAttendeeData({ name: '', email: '' });
    }
    setSelectedEvent(event);
    setModalMessage('');
    setTicketData(null);
    setIsRegistering(false);
  };

  const submitRegistration = async (e) => {
    e.preventDefault();
    setIsRegistering(true);
    try {
      const payload = {
        event_id: selectedEvent.id,
        name: attendeeData.name,
        email: attendeeData.email
      };
      const response = await axios.post(`${API_BASE_URL}/tickets/book.php`, payload);
      
      if (response.data.status === 'success') {
        setTicketData({ 
          id: response.data.ticket_id, 
          name: attendeeData.name, 
          eventTitle: selectedEvent.title 
        });
        setEvents(events.map(ev => 
          ev.id === selectedEvent.id 
            ? { ...ev, booked_seats: (parseInt(ev.booked_seats) || 0) + 1 } 
            : ev
        ));
        setNotificationCount(prev => prev + 1);
      } else {
        setModalMessage(response.data.message);
      }
    } catch (error) {
      setModalMessage("Failed to connect to the server.");
    } finally {
      setIsRegistering(false);
    }
  };

  const closeModal = () => {
    setSelectedEvent(null);
    setAttendeeData({ name: '', email: '' });
    setModalMessage('');
    setTicketData(null);
    setIsRegistering(false);
  };

  const categories = [
    { icon: '💻', name: 'Tech Conferences', color: '#6C5CE7' },
    { icon: '🔬', name: 'Workshops', color: '#00B894' },
    { icon: '🌐', name: 'Networking', color: '#FF6B6B' },
    { icon: '🚀', name: 'Startups', color: '#FDCB6E' },
  ];

  const getProfilePhoto = () => {
    if (user?.profile_photo) {
      if (user.profile_photo.startsWith('http')) {
        return user.profile_photo;
      }
      return `${UPLOADS_BASE_URL}${user.profile_photo}`;
    }
    return null;
  };

  const getUserInitials = () => {
    if (!user || !user.name) return '?';
    return user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const isManagementUser = () => {
    if (!user) return false;
    return user.user_type === 'management' || 
           user.role === 'management' || 
           user.loginType === 'management' ||
           user.isManagement === true;
  };

  // If user is management, show management content
  if (user && isManagementUser()) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'var(--bg-body)',
        fontFamily: 'var(--font-family)',
        transition: 'all 0.3s ease'
      }}>
        <nav style={{
          background: 'var(--bg-nav)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderBottom: '1px solid var(--border-color)',
          padding: '12px 40px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          position: 'sticky',
          top: 0,
          zIndex: 1000,
          flexWrap: 'wrap',
          gap: '12px',
          transition: 'all 0.3s ease'
        }}>
          <Link to="/" style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            textDecoration: 'none'
          }}>
            <div style={{
              width: '38px',
              height: '38px',
              background: 'var(--primary-gradient)',
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '18px',
              color: 'white',
              fontWeight: 800,
              boxShadow: '0 4px 15px rgba(108, 92, 231, 0.3)'
            }}>🎓</div>
            <div>
              <div style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-primary)' }}>Campus Vibe</div>
              <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>by Kevin Makwana</div>
            </div>
          </Link>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
            <ThemeToggle />
            <Link to="/management-dashboard" style={{
              padding: '8px 20px',
              borderRadius: '10px',
              fontWeight: 600,
              fontSize: '13px',
              textDecoration: 'none',
              color: 'white',
              background: 'linear-gradient(135deg, #6C5CE7, #A29BFE)',
              boxShadow: '0 4px 20px rgba(108,92,231,0.3)',
              transition: 'all 0.3s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 8px 30px rgba(108,92,231,0.4)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 20px rgba(108,92,231,0.3)';
            }}>
              📊 Dashboard
            </Link>
            <button
              onClick={handleLogout}
              style={{
                padding: '8px 18px',
                borderRadius: '10px',
                border: '2px solid rgba(255,107,107,0.2)',
                background: 'transparent',
                color: '#FF6B6B',
                fontWeight: 600,
                fontSize: '13px',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255,107,107,0.05)';
                e.currentTarget.style.borderColor = '#FF6B6B';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.borderColor = 'rgba(255,107,107,0.2)';
              }}
            >
              🚪 Logout
            </button>
          </div>
        </nav>

        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '500px',
          flexDirection: 'column',
          padding: '40px',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '64px', marginBottom: '16px' }}>🏛️</div>
          <h2 style={{ color: 'var(--text-primary)', marginBottom: '8px', fontSize: '28px' }}>Management Portal</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '24px', fontSize: '16px' }}>
            You are logged in as a management user. Please go to your dashboard.
          </p>
          <Link 
            to="/management-dashboard" 
            style={{
              padding: '14px 40px',
              borderRadius: '12px',
              border: 'none',
              background: 'var(--primary-gradient)',
              color: 'white',
              fontWeight: 600,
              fontSize: '16px',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              boxShadow: '0 4px 20px rgba(108,92,231,0.3)',
              textDecoration: 'none'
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
            📊 Go to Management Dashboard
          </Link>
        </div>
      </div>
    );
  }

  // ============================================
  // RENDER NAVIGATION
  // ============================================
  const renderNavigation = () => {
    if (user) {
      return (
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <ThemeToggle />
          
          <div style={{ position: 'relative', cursor: 'pointer' }}>
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              style={{
                background: 'none',
                border: 'none',
                fontSize: '20px',
                position: 'relative',
                padding: '4px',
                cursor: 'pointer',
                color: 'var(--text-primary)',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'scale(1.1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'scale(1)';
              }}
            >
              🔔
              {notificationCount > 0 && (
                <span style={{
                  position: 'absolute',
                  top: '-2px',
                  right: '-2px',
                  background: '#FF6B6B',
                  color: 'white',
                  fontSize: '10px',
                  fontWeight: 700,
                  width: '18px',
                  height: '18px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 2px 8px rgba(255,107,107,0.4)'
                }}>
                  {notificationCount}
                </span>
              )}
            </button>
            
            {showNotifications && (
              <div style={{
                position: 'absolute',
                top: '40px',
                right: '0',
                background: 'var(--bg-card)',
                borderRadius: '16px',
                padding: '16px',
                width: '320px',
                boxShadow: 'var(--shadow-lg)',
                border: '1px solid var(--border-color)',
                zIndex: 1000,
                maxHeight: '400px',
                overflowY: 'auto'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <h4 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>🔔 Notifications</h4>
                  <button
                    onClick={() => setNotificationCount(0)}
                    style={{
                      background: 'none',
                      border: 'none',
                      fontSize: '12px',
                      color: 'var(--primary)',
                      cursor: 'pointer',
                      fontWeight: 600,
                      padding: '4px 8px',
                      borderRadius: '6px',
                      transition: 'all 0.2s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'var(--bg-hover)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'transparent';
                    }}
                  >
                    Mark all read
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ padding: '12px', background: 'var(--bg-hover)', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>🎟️ Ticket Confirmed</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Your ticket for Tech Conference has been confirmed</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>2 hours ago</div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <Link to="/my-tickets" style={{
            padding: '8px 18px',
            borderRadius: '10px',
            fontWeight: 600,
            fontSize: '13px',
            textDecoration: 'none',
            color: 'var(--text-primary)',
            background: 'transparent',
            border: '2px solid var(--border-color)',
            transition: 'all 0.3s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'var(--bg-hover)';
            e.currentTarget.style.borderColor = 'var(--primary)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.borderColor = 'var(--border-color)';
          }}>
            🎫 My Tickets
          </Link>

          <Link to="/profile" style={{
            padding: '8px 18px',
            borderRadius: '10px',
            fontWeight: 600,
            fontSize: '13px',
            textDecoration: 'none',
            color: 'var(--text-primary)',
            background: 'transparent',
            border: '2px solid var(--border-color)',
            transition: 'all 0.3s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'var(--bg-hover)';
            e.currentTarget.style.borderColor = 'var(--primary)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.borderColor = 'var(--border-color)';
          }}>
            👤 Profile
          </Link>

          <div ref={dropdownRef} style={{ position: 'relative' }}>
            <button
              onClick={() => setShowProfileDropdown(!showProfileDropdown)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 8px 4px 4px',
                borderRadius: '50px',
                border: '2px solid var(--border-color)',
                background: 'transparent',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                fontSize: '13px',
                fontWeight: 600,
                color: 'var(--text-primary)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--primary)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--border-color)';
              }}
            >
              {getProfilePhoto() ? (
                <img
                  src={getProfilePhoto()}
                  alt="Profile"
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    objectFit: 'cover'
                  }}
                />
              ) : (
                <div style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #6C5CE7, #A29BFE)',
                  color: 'white',
                  fontSize: '12px',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {getUserInitials()}
                </div>
              )}
              <span>{user.name?.split(' ')[0] || 'User'}</span>
              <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>▼</span>
            </button>

            {showProfileDropdown && (
              <div style={{
                position: 'absolute',
                top: '40px',
                right: '0',
                background: 'var(--bg-card)',
                borderRadius: '14px',
                padding: '6px',
                width: '180px',
                boxShadow: 'var(--shadow-lg)',
                border: '1px solid var(--border-color)',
                zIndex: 1000
              }}>
                <Link to="/profile" style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  textDecoration: 'none',
                  color: 'var(--text-primary)',
                  fontSize: '13px',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'var(--bg-hover)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent';
                }}
                onClick={() => setShowProfileDropdown(false)}>
                  <span style={{ fontSize: '16px' }}>👤</span>
                  Profile
                </Link>

                <Link to="/settings" style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  textDecoration: 'none',
                  color: 'var(--text-primary)',
                  fontSize: '13px',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'var(--bg-hover)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent';
                }}
                onClick={() => setShowProfileDropdown(false)}>
                  <span style={{ fontSize: '16px' }}>⚙️</span>
                  Settings
                </Link>

                <Link to="/help" style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  textDecoration: 'none',
                  color: 'var(--text-primary)',
                  fontSize: '13px',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'var(--bg-hover)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent';
                }}
                onClick={() => setShowProfileDropdown(false)}>
                  <span style={{ fontSize: '16px' }}>❓</span>
                  Help
                </Link>

                <div style={{ borderTop: '1px solid var(--border-color)', margin: '4px 0' }} />

                <button
                  onClick={handleLogout}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: 'none',
                    background: 'transparent',
                    color: '#FF6B6B',
                    fontWeight: 500,
                    fontSize: '13px',
                    cursor: 'pointer',
                    width: '100%',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(255,107,107,0.05)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <span style={{ fontSize: '16px' }}>🚪</span>
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      );
    } else {
      return (
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <ThemeToggle />
          <Link to="/my-tickets" style={{
            padding: '8px 18px',
            borderRadius: '10px',
            fontWeight: 600,
            fontSize: '13px',
            textDecoration: 'none',
            color: 'var(--text-primary)',
            background: 'transparent',
            border: '2px solid var(--border-color)',
            transition: 'all 0.3s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'var(--bg-hover)';
            e.currentTarget.style.borderColor = 'var(--primary)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.borderColor = 'var(--border-color)';
          }}>
            🎫 My Tickets
          </Link>
          <Link to="/login" style={{
            padding: '8px 24px',
            borderRadius: '10px',
            fontWeight: 600,
            fontSize: '13px',
            textDecoration: 'none',
            color: 'white',
            background: 'linear-gradient(135deg, #6C5CE7, #A29BFE)',
            boxShadow: '0 4px 20px rgba(108,92,231,0.3)',
            transition: 'all 0.3s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 8px 30px rgba(108,92,231,0.4)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 4px 20px rgba(108,92,231,0.3)';
          }}>
            Login
          </Link>
        </div>
      );
    }
  };

  // ============================================
  // MAIN RENDER - PUBLIC HOME PAGE
  // ============================================
  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--bg-body)',
      fontFamily: 'var(--font-family)',
      transition: 'all 0.3s ease'
    }}>
      {/* Navigation */}
      <nav style={{
        background: 'var(--bg-nav)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '1px solid var(--border-color)',
        padding: '12px 40px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        position: 'sticky',
        top: 0,
        zIndex: 1000,
        flexWrap: 'wrap',
        gap: '12px',
        transition: 'all 0.3s ease'
      }}>
        <Link to="/" style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          textDecoration: 'none'
        }}>
          <div style={{
            width: '38px',
            height: '38px',
            background: 'var(--primary-gradient)',
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '18px',
            color: 'white',
            fontWeight: 800,
            boxShadow: '0 4px 15px rgba(108, 92, 231, 0.3)'
          }}>🎓</div>
          <div>
            <div style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-primary)' }}>Campus Vibe</div>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>by Kevin Makwana</div>
          </div>
        </Link>
        {renderNavigation()}
      </nav>

      {/* Welcome Banner */}
      {user && (
        <div style={{
          margin: '16px 40px 0',
          padding: '12px 20px',
          background: 'var(--bg-hover)',
          borderRadius: '12px',
          border: '1px solid var(--border-color)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '8px',
          transition: 'all 0.3s ease'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '18px' }}>👋</span>
            <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '14px' }}>
              Welcome back, {user.name?.split(' ')[0] || 'User'}!
            </span>
            <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
              {user.email}
            </span>
          </div>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <span style={{
              padding: '3px 12px',
              borderRadius: '50px',
              background: 'rgba(108,92,231,0.08)',
              fontSize: '11px',
              color: 'var(--primary)',
              fontWeight: 600
            }}>
              📅 {upcomingEvents} Upcoming
            </span>
          </div>
        </div>
      )}

      {/* ============================================ */}
      {/* MAIN CONTENT */}
      {/* ============================================ */}
      <div style={{ padding: '40px 48px', maxWidth: '1280px', margin: '0 auto' }}>
        {/* Hero Section */}
        <div style={{
          background: 'var(--primary-gradient)',
          borderRadius: '32px',
          padding: '80px 64px',
          position: 'relative',
          overflow: 'hidden',
          marginBottom: '60px',
          minHeight: '380px',
          display: 'flex',
          alignItems: 'center'
        }}>
          <div style={{
            position: 'absolute',
            top: '-100px',
            right: '-50px',
            width: '400px',
            height: '400px',
            borderRadius: '50%',
            background: 'rgba(255, 255, 255, 0.05)',
            animation: 'float 8s ease-in-out infinite'
          }}></div>
          <div style={{
            position: 'absolute',
            bottom: '-80px',
            left: '-30px',
            width: '300px',
            height: '300px',
            borderRadius: '50%',
            background: 'rgba(255, 255, 255, 0.03)',
            animation: 'float 6s ease-in-out infinite reverse'
          }}></div>

          <div style={{ position: 'relative', zIndex: 1, maxWidth: '650px' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              background: 'rgba(255, 255, 255, 0.15)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              padding: '8px 20px',
              borderRadius: '50px',
              fontSize: '14px',
              fontWeight: 600,
              color: 'white',
              marginBottom: '24px'
            }}>
              <span style={{ animation: 'pulse 2s ease-in-out infinite' }}>🔥</span>
              {upcomingCount} Upcoming Events This Month
            </div>
            <h1 style={{
              fontSize: '4rem',
              fontWeight: 900,
              color: 'white',
              lineHeight: 1.1,
              marginBottom: '16px',
              letterSpacing: '-1px'
            }}>
              Discover Amazing<br/>
              <span style={{ 
                background: 'linear-gradient(135deg, #FDCB6E, #FF6B6B)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}>Campus Events</span>
            </h1>
            <p style={{
              fontSize: '1.2rem',
              color: 'rgba(255, 255, 255, 0.9)',
              marginBottom: '32px',
              lineHeight: 1.6,
              maxWidth: '500px'
            }}>
              Book your tickets for the best campus conferences, workshops, and networking events.
            </p>
            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
              <button
                onClick={() => document.getElementById('events-section')?.scrollIntoView({ behavior: 'smooth' })}
                style={{
                  padding: '16px 40px',
                  borderRadius: '16px',
                  border: 'none',
                  background: 'white',
                  color: '#6C5CE7',
                  fontWeight: 700,
                  fontSize: '16px',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  boxShadow: '0 8px 30px rgba(0,0,0,0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-3px)';
                  e.currentTarget.style.boxShadow = '0 12px 40px rgba(0,0,0,0.25)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 8px 30px rgba(0,0,0,0.15)';
                }}
              >
                Explore Events →
              </button>
            </div>
          </div>
        </div>

        {/* Categories */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '20px',
          marginBottom: '60px'
        }}>
          {categories.map((cat, i) => (
            <div key={i} style={{
              background: 'var(--bg-card)',
              padding: '24px',
              borderRadius: '20px',
              textAlign: 'center',
              border: '1px solid var(--border-color)',
              transition: 'all 0.4s ease',
              cursor: 'pointer',
              boxShadow: 'var(--shadow-sm)',
              color: 'var(--text-primary)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-6px)';
              e.currentTarget.style.boxShadow = 'var(--shadow-md)';
              e.currentTarget.style.borderColor = cat.color;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
              e.currentTarget.style.borderColor = 'var(--border-color)';
            }}>
              <div style={{ fontSize: '40px', marginBottom: '8px' }}>{cat.icon}</div>
              <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '15px' }}>{cat.name}</div>
            </div>
          ))}
        </div>

        {/* Search */}
        <div style={{ marginBottom: '48px' }}>
          <div style={{
            display: 'flex',
            gap: '12px',
            background: 'var(--bg-card)',
            padding: '8px',
            borderRadius: '20px',
            border: '2px solid var(--border-color)',
            transition: 'all 0.3s ease',
            maxWidth: '800px',
            margin: '0 auto',
            boxShadow: 'var(--shadow-sm)'
          }}>
            <input
              type="text"
              placeholder="🔍 Search events by title, location, or category..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                flex: 1,
                padding: '16px 24px',
                border: 'none',
                background: 'transparent',
                fontSize: '15px',
                color: 'var(--text-primary)',
                outline: 'none',
                fontWeight: 500
              }}
            />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              style={{
                padding: '16px 24px',
                border: 'none',
                background: 'var(--bg-secondary)',
                borderRadius: '14px',
                fontSize: '14px',
                color: 'var(--text-primary)',
                fontWeight: 600,
                cursor: 'pointer',
                outline: 'none',
                minWidth: '160px'
              }}
            >
              <option value="upcoming">📅 Upcoming</option>
              <option value="latest">🆕 Latest</option>
              <option value="popular">🔥 Popular</option>
            </select>
          </div>
        </div>

        {/* Events Grid */}
        <div id="events-section">
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '32px'
          }}>
            <div>
              <h2 style={{
                fontSize: '2rem',
                fontWeight: 800,
                color: 'var(--text-primary)',
                margin: 0
              }}>
                {searchTerm ? `Results for "${searchTerm}"` : 'Featured Events'}
              </h2>
              <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>
                {filteredEvents.length} event{filteredEvents.length !== 1 ? 's' : ''} available
              </p>
            </div>
            <span style={{
              color: 'var(--text-muted)',
              fontSize: '14px',
              background: 'var(--bg-card)',
              padding: '6px 18px',
              borderRadius: '50px',
              border: '1px solid var(--border-color)',
              fontWeight: 600
            }}>
              {filteredEvents.length} events
            </span>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))',
            gap: '32px',
            padding: '8px 0'
          }}>
            {loading ? (
              [...Array(6)].map((_, i) => (
                <div key={i} style={{
                  background: 'var(--bg-card)',
                  borderRadius: '24px',
                  padding: '24px',
                  border: '1px solid var(--border-color)',
                  boxShadow: 'var(--shadow-sm)'
                }}>
                  <div style={{
                    height: '200px',
                    background: 'var(--bg-hover)',
                    borderRadius: '16px',
                    marginBottom: '16px',
                    animation: 'shimmer 1.5s infinite',
                    backgroundSize: '200% 100%'
                  }}></div>
                  <div style={{
                    height: '24px',
                    background: 'var(--bg-hover)',
                    borderRadius: '8px',
                    marginBottom: '8px',
                    width: '70%'
                  }}></div>
                  <div style={{
                    height: '16px',
                    background: 'var(--bg-hover)',
                    borderRadius: '8px',
                    width: '50%'
                  }}></div>
                </div>
              ))
            ) : filteredEvents.length > 0 ? (
              filteredEvents.map((event, index) => {
                const booked = parseInt(event.booked_seats) || 0;
                const capacity = parseInt(event.capacity) || 0;
                const isSoldOut = booked >= capacity;
                const hasSubEvents = event.has_sub_events || false;
                const subEventsCount = event.sub_events_count || 0;

                let imgUrl = event.image_url;
                if (imgUrl && imgUrl.startsWith('http')) {
                  imgUrl = imgUrl.split('/').pop();
                }
                const finalImageSrc = imgUrl ? `${UPLOADS_BASE_URL}${imgUrl}` : null;

                const getBadge = () => {
                  if (isSoldOut) return { bg: '#FFE8E8', color: '#FF6B6B', text: 'Sold Out' };
                  if (new Date(event.event_date) < new Date()) return { bg: '#E0F7F0', color: '#00B894', text: 'Live Now' };
                  return { bg: '#E8E8FF', color: '#6C5CE7', text: 'Upcoming' };
                };

                const badge = getBadge();

                return (
                  <div
                    key={event.id}
                    style={{
                      background: 'var(--bg-card)',
                      borderRadius: '24px',
                      border: '1px solid var(--border-color)',
                      overflow: 'hidden',
                      transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                      boxShadow: 'var(--shadow-sm)',
                      animation: `fadeInUp 0.6s ease ${index * 0.08}s both`
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-8px)';
                      e.currentTarget.style.boxShadow = 'var(--shadow-lg)';
                      e.currentTarget.style.borderColor = 'var(--primary)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                      e.currentTarget.style.borderColor = 'var(--border-color)';
                    }}
                  >
                    {/* Clickable Event Image */}
                    <Link to={`/event/${event.id}`} style={{ textDecoration: 'none', display: 'block' }}>
                      <div style={{ position: 'relative' }}>
                        {finalImageSrc ? (
                          <img src={finalImageSrc} alt={event.title} style={{
                            width: '100%',
                            height: '240px',
                            objectFit: 'cover',
                            background: 'var(--bg-hover)',
                            cursor: 'pointer'
                          }} />
                        ) : (
                          <div style={{
                            height: '240px',
                            background: 'var(--bg-hover)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '64px',
                            cursor: 'pointer'
                          }}>🎯</div>
                        )}
                        <span style={{
                          position: 'absolute',
                          top: '16px',
                          left: '16px',
                          padding: '6px 16px',
                          borderRadius: '50px',
                          fontSize: '11px',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px',
                          background: badge.bg,
                          color: badge.color
                        }}>
                          {badge.text}
                        </span>
                        {hasSubEvents && (
                          <span style={{
                            position: 'absolute',
                            top: '16px',
                            right: '16px',
                            padding: '4px 12px',
                            borderRadius: '50px',
                            fontSize: '10px',
                            fontWeight: 600,
                            background: 'rgba(108,92,231,0.85)',
                            color: 'white',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}>
                            📌 {subEventsCount} Sub-Events
                          </span>
                        )}
                        {isSoldOut && (
                          <div style={{
                            position: 'absolute',
                            top: '50%',
                            left: '50%',
                            transform: 'translate(-50%, -50%)',
                            background: 'rgba(0,0,0,0.6)',
                            backdropFilter: 'blur(4px)',
                            WebkitBackdropFilter: 'blur(4px)',
                            padding: '8px 24px',
                            borderRadius: '12px',
                            color: 'white',
                            fontWeight: 800,
                            fontSize: '18px',
                            textTransform: 'uppercase',
                            letterSpacing: '2px'
                          }}>
                            Sold Out
                          </div>
                        )}
                      </div>
                    </Link>

                    <div style={{ padding: '24px' }}>
                      {/* Clickable Event Title */}
                      <Link to={`/event/${event.id}`} style={{ textDecoration: 'none' }}>
                        <h3 style={{
                          fontSize: '1.3rem',
                          fontWeight: 700,
                          marginBottom: '8px',
                          color: 'var(--text-primary)',
                          cursor: 'pointer',
                          transition: 'color 0.3s ease'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.color = 'var(--primary)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.color = 'var(--text-primary)';
                        }}>
                          {event.title}
                        </h3>
                      </Link>
                      
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        marginBottom: '8px'
                      }}>
                        <span style={{
                          fontSize: '11px',
                          color: 'var(--text-muted)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}>
                          {event.created_by_display || 
                            (event.created_by_type === 'management' ? '🏛️' : '🛡️')}
                          {event.created_by_name || event.created_by_type}
                        </span>
                        {event.organization_name && (
                          <span style={{
                            fontSize: '10px',
                            color: 'var(--text-muted)',
                            padding: '2px 8px',
                            borderRadius: '50px',
                            background: 'var(--bg-hover)'
                          }}>
                            {event.organization_name}
                          </span>
                        )}
                      </div>
                      
                      <div style={{
                        display: 'flex',
                        gap: '16px',
                        flexWrap: 'wrap',
                        marginBottom: '12px'
                      }}>
                        <span style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '13px',
                          color: 'var(--text-muted)'
                        }}>📅 {event.event_date}</span>
                        {event.event_time && (
                          <span style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '13px',
                            color: 'var(--text-muted)'
                          }}>⏰ {event.event_time}</span>
                        )}
                        {event.venue && (
                          <span style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '13px',
                            color: 'var(--text-muted)'
                          }}>📍 {event.venue}</span>
                        )}
                      </div>

                      {/* "View Sub-Events" Button */}
                      {hasSubEvents && (
                        <button
                          onClick={() => fetchSubEvents(event.id)}
                          style={{
                            padding: '8px 20px',
                            borderRadius: '10px',
                            border: '2px solid var(--border-color)',
                            background: 'transparent',
                            fontSize: '13px',
                            fontWeight: 600,
                            color: 'var(--text-muted)',
                            cursor: 'pointer',
                            transition: 'all 0.3s ease',
                            marginBottom: '12px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}
                          onMouseEnter={(e) => {
                            e.target.style.borderColor = 'var(--primary)';
                            e.target.style.color = 'var(--primary)';
                            e.target.style.background = 'var(--bg-hover)';
                          }}
                          onMouseLeave={(e) => {
                            e.target.style.borderColor = 'var(--border-color)';
                            e.target.style.color = 'var(--text-muted)';
                            e.target.style.background = 'transparent';
                          }}
                        >
                          📖 View Sub-Events ({subEventsCount})
                        </button>
                      )}

                      {/* Footer */}
                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        paddingTop: '16px',
                        borderTop: '1px solid var(--border-color)',
                        marginTop: '4px'
                      }}>
                        <div>
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            fontSize: '14px',
                            fontWeight: 600,
                            color: 'var(--text-primary)'
                          }}>
                            🎟️ {booked}/{capacity}
                          </div>
                          <div style={{
                            width: '120px',
                            height: '4px',
                            background: 'var(--bg-hover)',
                            borderRadius: '10px',
                            overflow: 'hidden',
                            marginTop: '6px'
                          }}>
                            <div style={{
                              width: `${capacity > 0 ? (booked / capacity) * 100 : 0}%`,
                              height: '100%',
                              background: isSoldOut ? '#FF6B6B' : 'linear-gradient(90deg, #6C5CE7, #A29BFE)',
                              borderRadius: '10px',
                              transition: 'width 0.6s ease'
                            }}></div>
                          </div>
                        </div>
                        <button
                          onClick={() => !isSoldOut && showModal(event)}
                          style={{
                            padding: '8px 24px',
                            borderRadius: '12px',
                            border: 'none',
                            background: isSoldOut ? 'var(--border-color)' : 'var(--primary-gradient)',
                            color: isSoldOut ? 'var(--text-muted)' : 'white',
                            fontWeight: 700,
                            fontSize: '13px',
                            cursor: isSoldOut ? 'not-allowed' : 'pointer',
                            transition: 'all 0.3s ease',
                            boxShadow: isSoldOut ? 'none' : '0 4px 20px rgba(108, 92, 231, 0.3)'
                          }}
                          disabled={isSoldOut}
                          onMouseEnter={(e) => {
                            if (!isSoldOut) {
                              e.target.style.transform = 'translateY(-2px)';
                              e.target.style.boxShadow = '0 8px 30px rgba(108, 92, 231, 0.4)';
                            }
                          }}
                          onMouseLeave={(e) => {
                            if (!isSoldOut) {
                              e.target.style.transform = 'translateY(0)';
                              e.target.style.boxShadow = '0 4px 20px rgba(108, 92, 231, 0.3)';
                            }
                          }}
                        >
                          {isSoldOut ? 'Sold Out' : 'Register'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div style={{
                gridColumn: '1 / -1',
                textAlign: 'center',
                padding: '80px 20px',
                color: 'var(--text-muted)'
              }}>
                <div style={{ fontSize: '64px', marginBottom: '16px' }}>🔍</div>
                <h3 style={{ color: 'var(--text-secondary)', marginBottom: '8px' }}>No events found</h3>
                <p>Try adjusting your search or filters to find what you're looking for</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ============================================ */}
      {/* SUB-EVENT LIST MODAL */}
      {/* ============================================ */}
      {showSubEventModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.7)',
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
            borderRadius: '28px',
            padding: '40px',
            maxWidth: '600px',
            width: '100%',
            maxHeight: '90vh',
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
              <h2 style={{
                fontSize: '24px',
                fontWeight: 700,
                color: 'var(--text-primary)',
                margin: 0
              }}>
                🎯 Sub-Events
              </h2>
              <button
                onClick={closeSubEventModal}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '28px',
                  cursor: 'pointer',
                  color: 'var(--text-muted)',
                  padding: '4px 8px',
                  transition: 'transform 0.3s ease'
                }}
                onMouseEnter={(e) => e.currentTarget.style.transform = 'rotate(90deg)'}
                onMouseLeave={(e) => e.currentTarget.style.transform = 'rotate(0)'}
              >
                ✕
              </button>
            </div>

            {loadingSubEvents ? (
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
                <p style={{ marginTop: '12px', color: 'var(--text-muted)' }}>Loading sub-events...</p>
              </div>
            ) : subEventsList.length === 0 ? (
              <div style={{
                textAlign: 'center',
                padding: '40px',
                color: 'var(--text-muted)'
              }}>
                <div style={{ fontSize: '48px', marginBottom: '12px' }}>📌</div>
                <p>No sub-events available for this event</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {subEventsList.map((subEvent) => (
                  <div
                    key={subEvent.id}
                    style={{
                      background: 'var(--bg-hover)',
                      borderRadius: '14px',
                      padding: '16px 20px',
                      border: '1px solid var(--border-color)',
                      transition: 'all 0.3s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = 'var(--primary)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'var(--border-color)';
                    }}
                  >
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '8px'
                    }}>
                      <div style={{ flex: 1 }}>
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          flexWrap: 'wrap'
                        }}>
                          <span style={{
                            fontWeight: 600,
                            color: 'var(--text-primary)',
                            fontSize: '16px'
                          }}>
                            {subEvent.title}
                          </span>
                          <span style={{
                            padding: '2px 10px',
                            borderRadius: '50px',
                            fontSize: '10px',
                            fontWeight: 600,
                            background: subEvent.is_limited ? 'rgba(253,203,110,0.15)' : 'rgba(0,184,148,0.1)',
                            color: subEvent.is_limited ? '#FDCB6E' : '#00B894'
                          }}>
                            {subEvent.is_limited ? '🔒 Limited' : '✅ Open'}
                          </span>
                        </div>
                        <div style={{
                          display: 'flex',
                          gap: '12px',
                          flexWrap: 'wrap',
                          marginTop: '4px',
                          fontSize: '12px',
                          color: 'var(--text-muted)'
                        }}>
                          <span>🎟️ {subEvent.registered_count || 0}/{subEvent.capacity}</span>
                          {subEvent.start_time && <span>⏰ {subEvent.start_time}</span>}
                          {subEvent.venue && <span>📍 {subEvent.venue}</span>}
                          {subEvent.speaker && <span>🎤 {subEvent.speaker}</span>}
                        </div>
                      </div>
                      <button
                        onClick={() => openSubEventDetail(subEvent)}
                        style={{
                          padding: '6px 18px',
                          borderRadius: '8px',
                          border: '2px solid var(--primary)',
                          background: 'transparent',
                          color: 'var(--primary)',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          transition: 'all 0.2s ease'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'var(--bg-active)';
                          e.currentTarget.style.transform = 'scale(1.05)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'transparent';
                          e.currentTarget.style.transform = 'scale(1)';
                        }}
                      >
                        📖 Details
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================ */}
      {/* SUB-EVENT DETAIL MODAL */}
      {/* ============================================ */}
      {subEventDetailModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.7)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '20px',
          zIndex: 4000,
          animation: 'fadeIn 0.3s ease'
        }}>
          <div style={{
            background: 'var(--bg-card)',
            borderRadius: '28px',
            padding: '40px',
            maxWidth: '500px',
            width: '100%',
            maxHeight: '90vh',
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
              <h2 style={{
                fontSize: '24px',
                fontWeight: 700,
                color: 'var(--text-primary)',
                margin: 0
              }}>
                📋 Sub-Event Details
              </h2>
              <button
                onClick={closeSubEventDetailModal}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '28px',
                  cursor: 'pointer',
                  color: 'var(--text-muted)',
                  padding: '4px 8px',
                  transition: 'transform 0.3s ease'
                }}
                onMouseEnter={(e) => e.currentTarget.style.transform = 'rotate(90deg)'}
                onMouseLeave={(e) => e.currentTarget.style.transform = 'rotate(0)'}
              >
                ✕
              </button>
            </div>

            <div style={{
              background: 'var(--bg-hover)',
              borderRadius: '16px',
              padding: '24px',
              marginBottom: '20px'
            }}>
              <h3 style={{
                fontSize: '20px',
                fontWeight: 700,
                color: 'var(--text-primary)',
                marginBottom: '12px'
              }}>
                {subEventDetailModal.title}
              </h3>
              
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '12px',
                marginBottom: '16px'
              }}>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                    Capacity
                  </div>
                  <div style={{ fontSize: '15px', fontWeight: 500, color: 'var(--text-primary)' }}>
                    🎟️ {subEventDetailModal.registered_count || 0}/{subEventDetailModal.capacity}
                  </div>
                </div>
                {subEventDetailModal.start_time && (
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                      Time
                    </div>
                    <div style={{ fontSize: '15px', fontWeight: 500, color: 'var(--text-primary)' }}>
                      ⏰ {subEventDetailModal.start_time} {subEventDetailModal.end_time ? `- ${subEventDetailModal.end_time}` : ''}
                    </div>
                  </div>
                )}
                {subEventDetailModal.venue && (
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                      Venue
                    </div>
                    <div style={{ fontSize: '15px', fontWeight: 500, color: 'var(--text-primary)' }}>
                      📍 {subEventDetailModal.venue}
                    </div>
                  </div>
                )}
                {subEventDetailModal.speaker && (
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                      Speaker
                    </div>
                    <div style={{ fontSize: '15px', fontWeight: 500, color: 'var(--text-primary)' }}>
                      🎤 {subEventDetailModal.speaker}
                    </div>
                  </div>
                )}
                {subEventDetailModal.duration && (
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                      Duration
                    </div>
                    <div style={{ fontSize: '15px', fontWeight: 500, color: 'var(--text-primary)' }}>
                      ⏱️ {subEventDetailModal.duration}
                    </div>
                  </div>
                )}
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                    Status
                  </div>
                  <div style={{ fontSize: '15px', fontWeight: 500 }}>
                    <span style={{
                      padding: '2px 12px',
                      borderRadius: '50px',
                      fontSize: '12px',
                      fontWeight: 600,
                      background: subEventDetailModal.is_limited ? 'rgba(253,203,110,0.15)' : 'rgba(0,184,148,0.1)',
                      color: subEventDetailModal.is_limited ? '#FDCB6E' : '#00B894'
                    }}>
                      {subEventDetailModal.is_limited ? '🔒 Limited Seats' : '✅ Open'}
                    </span>
                  </div>
                </div>
              </div>

              {subEventDetailModal.description && (
                <div style={{
                  paddingTop: '12px',
                  borderTop: '1px solid var(--border-color)'
                }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                    Description
                  </div>
                  <div style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '1.6', marginTop: '4px' }}>
                    {subEventDetailModal.description}
                  </div>
                </div>
              )}
            </div>

            {/* Registration Section */}
            {!user ? (
              <div style={{
                textAlign: 'center',
                padding: '20px',
                background: 'var(--bg-hover)',
                borderRadius: '12px'
              }}>
                <p style={{ color: 'var(--text-muted)' }}>Please <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>login</Link> to register for this sub-event</p>
              </div>
            ) : (
              <>
                {subEventMessage && (
                  <div style={{
                    padding: '12px',
                    borderRadius: '8px',
                    marginBottom: '16px',
                    background: subEventMessage.includes('✅') ? 'rgba(0,184,148,0.08)' : 'rgba(255,107,107,0.08)',
                    color: subEventMessage.includes('✅') ? '#00B894' : '#FF6B6B',
                    textAlign: 'center',
                    fontSize: '14px',
                    fontWeight: 500
                  }}>
                    {subEventMessage}
                  </div>
                )}

                <div style={{
                  display: 'flex',
                  gap: '12px',
                  justifyContent: 'center'
                }}>
                  <button
                    onClick={async () => {
                      const mainEventId = subEventsList.length > 0 ? subEventsList[0]?.parent_event_id : null;
                      if (mainEventId) {
                        const isRegistered = await checkUserRegistered(mainEventId);
                        if (!isRegistered) {
                          setSubEventMessage('❌ Please register for the main event first');
                          setTimeout(() => setSubEventMessage(''), 3000);
                          return;
                        }
                      }
                      setSelectedSubEvent(subEventDetailModal.id);
                      handleSubEventRegistration(new Event('submit'));
                    }}
                    disabled={registeringSubEvent}
                    style={{
                      padding: '12px 32px',
                      borderRadius: '10px',
                      border: 'none',
                      background: registeringSubEvent ? 'var(--border-color)' : 'var(--primary-gradient)',
                      color: registeringSubEvent ? 'var(--text-muted)' : 'white',
                      fontWeight: 700,
                      fontSize: '15px',
                      cursor: registeringSubEvent ? 'not-allowed' : 'pointer',
                      transition: 'all 0.3s ease',
                      boxShadow: registeringSubEvent ? 'none' : '0 4px 20px rgba(108,92,231,0.3)',
                      opacity: registeringSubEvent ? 0.6 : 1
                    }}
                  >
                    {registeringSubEvent ? 'Registering...' : '✅ Register for Sub-Event'}
                  </button>
                  <button
                    onClick={closeSubEventDetailModal}
                    style={{
                      padding: '12px 32px',
                      borderRadius: '10px',
                      border: '2px solid var(--border-color)',
                      background: 'transparent',
                      color: 'var(--text-secondary)',
                      fontWeight: 600,
                      fontSize: '15px',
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
                    Close
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ============================================ */}
      {/* MAIN EVENT REGISTRATION MODAL */}
      {/* ============================================ */}
      {selectedEvent && (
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
            background: 'var(--bg-card)',
            borderRadius: '28px',
            padding: '48px',
            maxWidth: '480px',
            width: '100%',
            boxShadow: 'var(--shadow-xl)',
            animation: 'scaleIn 0.3s ease',
            border: '1px solid var(--border-color)'
          }}>
            <button
              onClick={closeModal}
              style={{
                float: 'right',
                background: 'none',
                border: 'none',
                fontSize: '28px',
                cursor: 'pointer',
                color: 'var(--text-muted)',
                transition: 'transform 0.3s ease',
                padding: '4px 8px'
              }}
              onMouseEnter={(e) => e.currentTarget.style.transform = 'rotate(90deg)'}
              onMouseLeave={(e) => e.currentTarget.style.transform = 'rotate(0)'}
            >
              ✕
            </button>
            {!ticketData ? (
              <>
                <div style={{ textAlign: 'center', marginBottom: '32px' }}>
                  <div style={{ fontSize: '56px', marginBottom: '8px' }}>🎟️</div>
                  <h2 style={{ margin: '8px 0 4px', color: 'var(--text-primary)' }}>Register for</h2>
                  <p style={{ color: 'var(--primary)', fontSize: '18px', fontWeight: 700 }}>
                    {selectedEvent.title}
                  </p>
                </div>
                {modalMessage && (
                  <div style={{
                    padding: '14px',
                    background: 'rgba(255,107,107,0.08)',
                    borderRadius: '12px',
                    color: '#FF6B6B',
                    textAlign: 'center',
                    marginBottom: '20px',
                    fontSize: '14px',
                    fontWeight: 500
                  }}>
                    {modalMessage}
                  </div>
                )}
                <form onSubmit={submitRegistration} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  <div>
                    <label style={{
                      fontSize: '12px',
                      textTransform: 'uppercase',
                      letterSpacing: '1.5px',
                      color: 'var(--text-muted)',
                      fontWeight: 700,
                      display: 'block',
                      marginBottom: '8px'
                    }}>Full Name</label>
                    <input
                      type="text"
                      name="name"
                      placeholder="John Doe"
                      value={attendeeData.name}
                      onChange={handleAttendeeChange}
                      required
                      style={{
                        width: '100%',
                        padding: '16px 20px',
                        background: 'var(--bg-input)',
                        border: '2px solid var(--border-color)',
                        borderRadius: '14px',
                        fontSize: '15px',
                        color: 'var(--text-primary)',
                        transition: 'all 0.2s ease',
                        outline: 'none',
                        fontWeight: 500
                      }}
                      onFocus={(e) => {
                        e.target.style.borderColor = 'var(--primary)';
                        e.target.style.boxShadow = '0 0 0 4px var(--input-focus)';
                      }}
                      onBlur={(e) => {
                        e.target.style.borderColor = 'var(--border-color)';
                        e.target.style.boxShadow = 'none';
                      }}
                    />
                  </div>
                  <div>
                    <label style={{
                      fontSize: '12px',
                      textTransform: 'uppercase',
                      letterSpacing: '1.5px',
                      color: 'var(--text-muted)',
                      fontWeight: 700,
                      display: 'block',
                      marginBottom: '8px'
                    }}>Email Address</label>
                    <input
                      type="email"
                      name="email"
                      placeholder="john@example.com"
                      value={attendeeData.email}
                      onChange={handleAttendeeChange}
                      required
                      style={{
                        width: '100%',
                        padding: '16px 20px',
                        background: 'var(--bg-input)',
                        border: '2px solid var(--border-color)',
                        borderRadius: '14px',
                        fontSize: '15px',
                        color: 'var(--text-primary)',
                        transition: 'all 0.2s ease',
                        outline: 'none',
                        fontWeight: 500
                      }}
                      onFocus={(e) => {
                        e.target.style.borderColor = 'var(--primary)';
                        e.target.style.boxShadow = '0 0 0 4px var(--input-focus)';
                      }}
                      onBlur={(e) => {
                        e.target.style.borderColor = 'var(--border-color)';
                        e.target.style.boxShadow = 'none';
                      }}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isRegistering}
                    style={{
                      padding: '18px',
                      borderRadius: '14px',
                      border: 'none',
                      background: 'var(--primary-gradient)',
                      color: 'white',
                      fontWeight: 700,
                      fontSize: '16px',
                      cursor: isRegistering ? 'not-allowed' : 'pointer',
                      transition: 'all 0.3s ease',
                      boxShadow: '0 4px 20px rgba(108, 92, 231, 0.3)',
                      opacity: isRegistering ? 0.6 : 1,
                      marginTop: '8px'
                    }}
                    onMouseEnter={(e) => {
                      if (!isRegistering) {
                        e.target.style.transform = 'translateY(-2px)';
                        e.target.style.boxShadow = '0 8px 30px rgba(108, 92, 231, 0.4)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isRegistering) {
                        e.target.style.transform = 'translateY(0)';
                        e.target.style.boxShadow = '0 4px 20px rgba(108, 92, 231, 0.3)';
                      }
                    }}
                  >
                    {isRegistering ? 'Processing...' : 'Confirm Registration →'}
                  </button>
                </form>
              </>
            ) : (
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '80px', marginBottom: '8px' }}>🎉</div>
                <h2 style={{ color: '#00B894', marginBottom: '4px' }}>You're In!</h2>
                <p style={{ color: 'var(--text-muted)' }}>Show this QR code at the door</p>
                <div style={{
                  margin: '24px auto',
                  padding: '24px',
                  background: 'var(--bg-card)',
                  borderRadius: '20px',
                  display: 'inline-block',
                  boxShadow: 'var(--shadow-sm)',
                  border: '2px solid var(--border-color)'
                }}>
                  <QRCodeSVG
                    value={`TICKET-ID: ${ticketData.id} | GUEST: ${ticketData.name} | EVENT-ID: ${selectedEvent.id}`}
                    size={200}
                  />
                </div>
                <div style={{
                  background: 'var(--bg-hover)',
                  padding: '20px',
                  borderRadius: '16px',
                  marginBottom: '24px'
                }}>
                  <p style={{ fontWeight: 700, fontSize: '20px', color: 'var(--text-primary)', marginBottom: '4px' }}>
                    {ticketData.eventTitle}
                  </p>
                  <p style={{ fontWeight: 600, color: 'var(--text-secondary)', fontSize: '16px' }}>
                    {ticketData.name}
                  </p>
                  <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
                    Ticket #{ticketData.id}
                  </p>
                </div>
                <button
                  onClick={closeModal}
                  style={{
                    padding: '16px',
                    borderRadius: '14px',
                    border: 'none',
                    background: 'var(--primary-gradient)',
                    color: 'white',
                    fontWeight: 700,
                    fontSize: '16px',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease',
                    width: '100%',
                    boxShadow: '0 4px 20px rgba(108, 92, 231, 0.3)'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.transform = 'translateY(-2px)';
                    e.target.style.boxShadow = '0 8px 30px rgba(108, 92, 231, 0.4)';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.transform = 'translateY(0)';
                    e.target.style.boxShadow = '0 4px 20px rgba(108, 92, 231, 0.3)';
                  }}
                >
                  Back to Events
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Footer */}
      <footer style={{
        background: '#1A1A2E',
        color: 'white',
        padding: '60px 48px 30px',
        marginTop: '80px'
      }}>
        <div style={{
          maxWidth: '1280px',
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: '2fr 1fr 1fr',
          gap: '60px'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '16px' }}>
              <div style={{
                width: '44px',
                height: '44px',
                background: 'linear-gradient(135deg, #6C5CE7, #A29BFE)',
                borderRadius: '14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '22px',
                color: 'white',
                fontWeight: 800
              }}>🎓</div>
              <div>
                <div style={{ fontSize: '22px', fontWeight: 800, color: 'white' }}>Campus Vibe</div>
                <div style={{ fontSize: '12px', color: '#A29BFE' }}>by Kevin Makwana</div>
              </div>
            </div>
            <p style={{
              color: 'rgba(255,255,255,0.6)',
              fontSize: '15px',
              lineHeight: 1.8,
              maxWidth: '400px'
            }}>
              The premium platform for discovering, booking, and managing
              campus conferences, workshops, and networking events.
            </p>
            <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
              <a href="mailto:makwanakevin25@gmail.com" target="_blank" rel="noopener noreferrer" style={{
                width: '48px',
                height: '48px',
                borderRadius: '14px',
                background: 'rgba(255,255,255,0.05)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'rgba(255,255,255,0.6)',
                fontSize: '20px',
                transition: 'all 0.3s ease',
                textDecoration: 'none'
              }}
              onMouseEnter={(e) => {
                e.target.style.background = '#6C5CE7';
                e.target.style.color = 'white';
                e.target.style.transform = 'translateY(-3px)';
              }}
              onMouseLeave={(e) => {
                e.target.style.background = 'rgba(255,255,255,0.05)';
                e.target.style.color = 'rgba(255,255,255,0.6)';
                e.target.style.transform = 'translateY(0)';
              }}>
                <i className="fas fa-envelope"></i>
              </a>
              <a href="https://www.linkedin.com/in/kevin-makwana-1118063b0/" target="_blank" rel="noopener noreferrer" style={{
                width: '48px',
                height: '48px',
                borderRadius: '14px',
                background: 'rgba(255,255,255,0.05)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'rgba(255,255,255,0.6)',
                fontSize: '20px',
                transition: 'all 0.3s ease',
                textDecoration: 'none'
              }}
              onMouseEnter={(e) => {
                e.target.style.background = '#6C5CE7';
                e.target.style.color = 'white';
                e.target.style.transform = 'translateY(-3px)';
              }}
              onMouseLeave={(e) => {
                e.target.style.background = 'rgba(255,255,255,0.05)';
                e.target.style.color = 'rgba(255,255,255,0.6)';
                e.target.style.transform = 'translateY(0)';
              }}>
                <i className="fab fa-linkedin"></i>
              </a>
              <a href="https://www.github.com/LilNoobie2007" target="_blank" rel="noopener noreferrer" style={{
                width: '48px',
                height: '48px',
                borderRadius: '14px',
                background: 'rgba(255,255,255,0.05)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'rgba(255,255,255,0.6)',
                fontSize: '20px',
                transition: 'all 0.3s ease',
                textDecoration: 'none'
              }}
              onMouseEnter={(e) => {
                e.target.style.background = '#6C5CE7';
                e.target.style.color = 'white';
                e.target.style.transform = 'translateY(-3px)';
              }}
              onMouseLeave={(e) => {
                e.target.style.background = 'rgba(255,255,255,0.05)';
                e.target.style.color = 'rgba(255,255,255,0.6)';
                e.target.style.transform = 'translateY(0)';
              }}>
                <i className="fab fa-github"></i>
              </a>
            </div>
          </div>
          <div>
            <h4 style={{ color: 'rgba(255,255,255,0.4)', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '2px', fontWeight: 700, marginBottom: '20px' }}>Quick Links</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <Link to="/" style={{ color: 'rgba(255,255,255,0.6)', textDecoration: 'none', fontSize: '15px', transition: 'all 0.2s ease' }}
                onMouseEnter={(e) => { e.target.style.color = 'white'; e.target.style.transform = 'translateX(4px)'; }}
                onMouseLeave={(e) => { e.target.style.color = 'rgba(255,255,255,0.6)'; e.target.style.transform = 'translateX(0)'; }}>Home</Link>
              <Link to="/my-tickets" style={{ color: 'rgba(255,255,255,0.6)', textDecoration: 'none', fontSize: '15px', transition: 'all 0.2s ease' }}
                onMouseEnter={(e) => { e.target.style.color = 'white'; e.target.style.transform = 'translateX(4px)'; }}
                onMouseLeave={(e) => { e.target.style.color = 'rgba(255,255,255,0.6)'; e.target.style.transform = 'translateX(0)'; }}>My Tickets</Link>
              {!user && (
                <Link to="/login" style={{ color: 'rgba(255,255,255,0.6)', textDecoration: 'none', fontSize: '15px', transition: 'all 0.2s ease' }}
                  onMouseEnter={(e) => { e.target.style.color = 'white'; e.target.style.transform = 'translateX(4px)'; }}
                  onMouseLeave={(e) => { e.target.style.color = 'rgba(255,255,255,0.6)'; e.target.style.transform = 'translateX(0)'; }}>Login</Link>
              )}
            </div>
          </div>
          <div>
            <h4 style={{ color: 'rgba(255,255,255,0.4)', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '2px', fontWeight: 700, marginBottom: '20px' }}>Support</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <a
                href="mailto:makwanakevin25@gmail.com"
                style={{ color: 'rgba(255,255,255,0.6)', textDecoration: 'none', fontSize: '15px', transition: 'all 0.2s ease' }}
                onMouseEnter={(e) => { e.target.style.color = 'white'; e.target.style.transform = 'translateX(4px)'; }}
                onMouseLeave={(e) => { e.target.style.color = 'rgba(255,255,255,0.6)'; e.target.style.transform = 'translateX(0)'; }}
              >
                Contact
              </a>
              <a
                href="#"
                style={{ color: 'rgba(255,255,255,0.6)', textDecoration: 'none', fontSize: '15px', transition: 'all 0.2s ease' }}
                onMouseEnter={(e) => { e.target.style.color = 'white'; e.target.style.transform = 'translateX(4px)'; }}
                onMouseLeave={(e) => { e.target.style.color = 'rgba(255,255,255,0.6)'; e.target.style.transform = 'translateX(0)'; }}
              >
                FAQ
              </a>
              <a
                href="#"
                style={{ color: 'rgba(255,255,255,0.6)', textDecoration: 'none', fontSize: '15px', transition: 'all 0.2s ease' }}
                onMouseEnter={(e) => { e.target.style.color = 'white'; e.target.style.transform = 'translateX(4px)'; }}
                onMouseLeave={(e) => { e.target.style.color = 'rgba(255,255,255,0.6)'; e.target.style.transform = 'translateX(0)'; }}
              >
                Privacy Policy
              </a>
            </div>
          </div>
        </div>
        <div style={{
          textAlign: 'center',
          marginTop: '48px',
          paddingTop: '24px',
          borderTop: '1px solid rgba(255,255,255,0.06)',
          fontSize: '14px',
          color: 'rgba(255,255,255,0.3)'
        }}>
          &copy; {new Date().getFullYear()} Campus Vibe. Made with ❤️ by Kevin Makwana
        </div>
      </footer>

      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-20px) rotate(5deg); }
        }
        
        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 0.5; }
          50% { transform: scale(1.2); opacity: 1; }
        }
        
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        
        @keyframes scaleIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
      `}</style>
    </div>
  );
}