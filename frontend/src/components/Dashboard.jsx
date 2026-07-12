import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import './App.css';
import ThemeToggle from './ThemeToggle';
import TicketScanner from './TicketScanner';
import { 
  FiPlus, FiGrid, FiList, FiLogOut, FiUsers, FiEdit, 
  FiTrash2, FiCalendar, FiMapPin, FiPackage, FiUserCheck,
  FiTrendingUp, FiUser
} from 'react-icons/fi';

const API_BASE_URL = 'http://localhost/techevents_demo/backend/api';
const UPLOADS_BASE_URL = 'http://localhost/techevents_demo/backend/uploads/';

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [message, setMessage] = useState('');
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  
  const [eventData, setEventData] = useState({ 
    title: '', event_date: '', event_time: '', venue: '', 
    venue_map_link: '', capacity: '', description: '', additional_details: '' 
  });
  const [imageFile, setImageFile] = useState(null);
  const [editingEventId, setEditingEventId] = useState(null);

  const [showAttendeesModal, setShowAttendeesModal] = useState(false);
  const [currentEventTitle, setCurrentEventTitle] = useState('');
  const [attendeesList, setAttendeesList] = useState([]);
  const [loadingAttendees, setLoadingAttendees] = useState(false);

  useEffect(() => {
    const loggedInUser = localStorage.getItem('user');
    if (loggedInUser) {
      const parsedUser = JSON.parse(loggedInUser);
      setUser(parsedUser);
    } else {
      navigate('/login');
    }
  }, [navigate]);

  const fetchEvents = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const userType = user.role || user.loginType || 'user';
      
      const response = await axios.post(`${API_BASE_URL}/events/get.php`, {
        user_id: user.id,
        user_type: userType
      });
      
      if (response.data.status === 'success') {
        setEvents(response.data.events || []);
      }
    } catch (error) {
      console.error("API Link Error", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchEvents();
    }
  }, [user]);

  const totalEvents = events.length;
  const totalTicketsSold = events.reduce((sum, event) => sum + (parseInt(event.booked_seats) || 0), 0);
  const totalCapacity = events.reduce((sum, event) => sum + (parseInt(event.capacity) || 0), 0);
  const fillRate = totalCapacity > 0 ? Math.round((totalTicketsSold / totalCapacity) * 100) : 0;

  const handleLogout = () => {
    localStorage.removeItem('user');
    navigate('/login');
  };

  const handleEventChange = (e) => {
    setEventData({ ...eventData, [e.target.name]: e.target.value });
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const formData = new FormData();
      Object.keys(eventData).forEach(key => formData.append(key, eventData[key]));
      formData.append('user_id', user.id);
      formData.append('user_type', user.role || user.loginType || 'user');
      if (imageFile) { formData.append('image_file', imageFile); }

      const url = editingEventId 
        ? `${API_BASE_URL}/events/update.php` 
        : `${API_BASE_URL}/events/create.php`;
      if (editingEventId) formData.append('event_id', editingEventId);

      const response = await axios.post(url, formData);
      if (response.data.status === 'success') {
        setMessage(response.data.message);
        setTimeout(() => setMessage(''), 3000);
        cancelEdit();
        fetchEvents();
      } else {
        setMessage("Error: " + response.data.message);
      }
    } catch (error) {
      setMessage("Failed to connect to server.");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEvent = async (eventId) => {
    if (!window.confirm("Are you sure you want to delete this event?")) return;
    setLoading(true);
    try {
      const response = await axios.post(`${API_BASE_URL}/events/delete.php`, {
        event_id: eventId,
        user_id: user.id
      });
      if (response.data.status === 'success') {
        setMessage('✅ Event deleted successfully');
        fetchEvents();
      }
    } catch (error) {
      console.error("Delete error", error);
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (event) => {
    setEditingEventId(event.id);
    setEventData({
      title: event.title,
      event_date: event.event_date,
      event_time: event.event_time || '',
      venue: event.venue || '',
      venue_map_link: event.venue_map_link || '',
      capacity: event.capacity,
      description: event.description,
      additional_details: event.additional_details || ''
    });
    setActiveTab('create');
  };

  const cancelEdit = () => {
    setEditingEventId(null);
    setEventData({
      title: '', event_date: '', event_time: '', venue: '',
      venue_map_link: '', capacity: '', description: '', additional_details: ''
    });
    setActiveTab('dashboard');
  };

  const fetchAttendees = async (eventId, eventTitle) => {
    setCurrentEventTitle(eventTitle);
    setShowAttendeesModal(true);
    setLoadingAttendees(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/tickets/attendees.php?event_id=${eventId}`);
      if (response.data.status === 'success') {
        setAttendeesList(response.data.attendees || []);
      }
    } catch (error) {
      console.error("Guest fetch error", error);
    } finally {
      setLoadingAttendees(false);
    }
  };

  const StatCard = ({ icon: Icon, label, value, bgColor }) => (
    <div className="glass-card" style={{ 
      padding: '24px', 
      display: 'flex', 
      alignItems: 'center', 
      gap: '16px',
      borderLeft: '4px solid var(--primary)'
    }}>
      <div style={{ 
        width: '48px', 
        height: '48px', 
        borderRadius: '12px', 
        background: bgColor || 'rgba(108,92,231,0.1)',
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        fontSize: '20px', 
        color: 'var(--primary)'
      }}>
        <Icon size={20} />
      </div>
      <div>
        <div style={{ 
          fontSize: '11px', 
          color: 'var(--text-muted)', 
          fontWeight: '600', 
          textTransform: 'uppercase', 
          letterSpacing: '0.8px' 
        }}>
          {label}
        </div>
        <div style={{ 
          fontSize: '28px', 
          fontWeight: '700', 
          color: 'var(--text-primary)' 
        }}>
          {value}
        </div>
      </div>
    </div>
  );

  const EventList = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {events.length === 0 ? (
        <div className="glass-card" style={{ 
          textAlign: 'center', 
          padding: '60px 20px',
          color: 'var(--text-muted)'
        }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>📅</div>
          <h3 style={{ color: 'var(--text-secondary)' }}>No Events Yet</h3>
          <p style={{ fontSize: '14px' }}>Create your first event to get started!</p>
        </div>
      ) : (
        events.map((event) => {
          const booked = parseInt(event.booked_seats) || 0;
          const capacity = parseInt(event.capacity) || 0;
          const fillPercentage = capacity > 0 ? (booked / capacity) * 100 : 0;

          let imgUrl = event.image_url;
          if (imgUrl && imgUrl.startsWith('http')) { 
            imgUrl = imgUrl.split('/').pop(); 
          }
          const finalImage = imgUrl ? `${UPLOADS_BASE_URL}${imgUrl}` : null;

          return (
            <div key={event.id} className="glass-card" style={{ 
              display: 'flex', 
              gap: '20px', 
              alignItems: 'center', 
              padding: '20px 24px', 
              position: 'relative',
              flexWrap: 'wrap'
            }}>
              {finalImage ? (
                <img src={finalImage} alt="poster" style={{ 
                  width: '64px', 
                  height: '64px', 
                  objectFit: 'cover', 
                  borderRadius: '10px',
                  border: '1px solid var(--border-color)'
                }} />
              ) : (
                <div style={{ 
                  width: '64px', 
                  height: '64px', 
                  borderRadius: '10px', 
                  backgroundColor: 'var(--border-color)', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  fontSize: '10px', 
                  color: 'var(--text-muted)',
                  textAlign: 'center'
                }}>NO IMAGE</div>
              )}
              <div style={{ flex: 1, minWidth: '150px' }}>
                <h4 style={{ 
                  margin: 0, 
                  fontSize: '1.1rem', 
                  color: 'var(--text-primary)' 
                }}>
                  {event.title}
                </h4>
                <div style={{ 
                  display: 'flex', 
                  gap: '16px', 
                  marginTop: '4px', 
                  flexWrap: 'wrap' 
                }}>
                  <span style={{ 
                    fontSize: '13px', 
                    color: 'var(--text-muted)', 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '4px' 
                  }}>
                    <FiMapPin size={14} /> {event.venue || 'TBD'}
                  </span>
                  <span style={{ 
                    fontSize: '13px', 
                    color: 'var(--text-muted)', 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '4px' 
                  }}>
                    <FiCalendar size={14} /> {event.event_date}
                  </span>
                </div>
                <div style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '12px', 
                  marginTop: '8px' 
                }}>
                  <div style={{ 
                    flex: 1, 
                    height: '4px', 
                    backgroundColor: 'var(--border-color)', 
                    borderRadius: '10px', 
                    overflow: 'hidden', 
                    maxWidth: '200px'
                  }}>
                    <div style={{ 
                      width: `${fillPercentage}%`, 
                      height: '100%', 
                      backgroundColor: fillPercentage > 80 ? '#FF6B6B' : 'var(--primary)',
                      borderRadius: '10px',
                      transition: 'width 0.6s ease'
                    }}></div>
                  </div>
                  <span style={{ 
                    fontSize: '13px', 
                    fontWeight: '600', 
                    color: 'var(--text-primary)' 
                  }}>
                    {booked}/{capacity}
                  </span>
                </div>
              </div>
              <div style={{ 
                display: 'flex', 
                gap: '8px', 
                flexWrap: 'wrap',
                marginLeft: 'auto'
              }}>
                <button 
                  onClick={() => fetchAttendees(event.id, event.title)} 
                  className="nav-btn" 
                  style={{ 
                    fontSize: '12px', 
                    padding: '6px 12px',
                    background: 'rgba(108,92,231,0.08)',
                    borderRadius: '6px'
                  }}
                >
                  <FiUsers size={14} /> Guests
                </button>
                <button 
                  onClick={() => handleEditClick(event)} 
                  className="nav-btn" 
                  style={{ 
                    fontSize: '12px', 
                    padding: '6px 12px',
                    background: 'rgba(108,92,231,0.08)',
                    borderRadius: '6px'
                  }}
                >
                  <FiEdit size={14} /> Edit
                </button>
                <button 
                  onClick={() => handleDeleteEvent(event.id)} 
                  className="nav-btn" 
                  style={{ 
                    fontSize: '12px', 
                    padding: '6px 12px', 
                    color: '#FF6B6B',
                    background: 'rgba(255,107,107,0.08)',
                    borderRadius: '6px'
                  }}
                >
                  <FiTrash2 size={14} /> Delete
                </button>
              </div>
            </div>
          );
        })
      )}
    </div>
  );

  if (!user) return null;

  const getDashboardTitle = () => {
    if (user.role === 'management' || user.loginType === 'management') {
      return 'Management Dashboard';
    } else if (user.role === 'sub_admin' || user.loginType === 'subadmin') {
      return 'Sub Admin Dashboard';
    }
    return 'User Dashboard';
  };

  const getDashboardIcon = () => {
    if (user.role === 'management' || user.loginType === 'management') {
      return '🏛️';
    } else if (user.role === 'sub_admin' || user.loginType === 'subadmin') {
      return '🛡️';
    }
    return '👤';
  };

  return (
    <div className="admin-font" style={{ 
      display: 'flex', 
      minHeight: '100vh', 
      backgroundColor: 'var(--bg-body)', 
      color: 'var(--text-primary)',
      transition: 'all 0.3s ease'
    }}>
      <aside style={{ 
        width: '280px', 
        padding: '32px 20px', 
        borderRight: '1px solid var(--border-color)', 
        backgroundColor: 'var(--card-bg)',
        display: 'flex', 
        flexDirection: 'column',
        position: 'sticky',
        top: 0,
        height: '100vh',
        overflowY: 'auto'
      }}>
        <div style={{ marginBottom: '40px' }}>
          <h2 style={{ 
            fontSize: '24px', 
            fontWeight: '700', 
            marginBottom: '2px',
            background: 'linear-gradient(135deg, #6C5CE7, #A29BFE)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            Campus Vibe
          </h2>
          <p style={{ 
            fontSize: '10px', 
            letterSpacing: '2px', 
            color: 'var(--primary)', 
            fontWeight: '600', 
            textTransform: 'uppercase' 
          }}>
            {getDashboardTitle()}
          </p>
          {user && (
            <div style={{ 
              marginTop: '16px', 
              padding: '14px', 
              background: 'var(--bg-hover)', 
              borderRadius: '10px',
              border: '1px solid var(--border-color)'
            }}>
              <div style={{ 
                fontSize: '13px', 
                fontWeight: '600', 
                color: 'var(--text-primary)' 
              }}>
                {getDashboardIcon()} {user.name}
              </div>
              <div style={{ 
                fontSize: '11px', 
                color: 'var(--text-muted)',
                marginTop: '2px'
              }}>
                {user.email}
              </div>
              <div style={{ 
                fontSize: '10px', 
                color: 'var(--primary)',
                marginTop: '4px',
                fontWeight: '600',
                textTransform: 'capitalize'
              }}>
                {user.role || user.loginType || 'user'}
              </div>
            </div>
          )}
        </div>
        
        <nav style={{ 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '4px', 
          flex: 1 
        }}>
          <button 
            onClick={() => setActiveTab('dashboard')} 
            className={`nav-btn ${activeTab === 'dashboard' ? 'active-tab' : ''}`}
            style={{ 
              justifyContent: 'flex-start',
              width: '100%'
            }}
          >
            <FiGrid size={18} /> Dashboard
          </button>
          <button 
            onClick={() => { cancelEdit(); setActiveTab('create'); }} 
            className={`nav-btn ${activeTab === 'create' ? 'active-tab' : ''}`}
            style={{ 
              justifyContent: 'flex-start',
              width: '100%'
            }}
          >
            <FiPlus size={18} /> New Event
          </button>
          <button 
            onClick={() => setActiveTab('manage')} 
            className={`nav-btn ${activeTab === 'manage' ? 'active-tab' : ''}`}
            style={{ 
              justifyContent: 'flex-start',
              width: '100%'
            }}
          >
            <FiList size={18} /> Archives
          </button>
          <Link to="/" className="nav-btn" style={{ 
            justifyContent: 'flex-start', 
            marginTop: '8px',
            width: '100%'
          }}>
            <FiPackage size={18} /> Live Site
          </Link>
        </nav>
        
        <button 
          onClick={handleLogout} 
          className="primary-btn" 
          style={{ 
            marginTop: 'auto', 
            backgroundColor: '#FF6B6B',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            width: '100%'
          }}
        >
          <FiLogOut size={18} /> Logout
        </button>
      </aside>

      <main style={{ 
        flex: 1, 
        display: 'flex', 
        flexDirection: 'column', 
        minWidth: 0 
      }}>
        <header className="sleek-nav">
          <div style={{ 
            color: message && message.includes('Error') ? '#FF6B6B' : '#00B894', 
            fontWeight: '500',
            fontSize: '14px'
          }}>
            {message}
          </div>
          <div style={{ 
            marginLeft: 'auto', 
            display: 'flex', 
            alignItems: 'center', 
            gap: '16px' 
          }}>
            <ThemeToggle />
            <button 
              onClick={() => setIsScannerOpen(true)} 
              className="primary-btn"
              style={{ 
                padding: '8px 16px', 
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <FiUserCheck size={16} /> Scanner
            </button>
          </div>
        </header>

        <div style={{ padding: '32px', flex: '1 0 auto' }}>
          {activeTab === 'dashboard' && (
            <div className="fade-in">
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center', 
                marginBottom: '32px',
                flexWrap: 'wrap',
                gap: '12px'
              }}>
                <h1 style={{ fontWeight: '700', margin: 0, color: 'var(--text-primary)' }}>
                  {getDashboardIcon()} {getDashboardTitle()}
                </h1>
                <button 
                  onClick={() => { cancelEdit(); setActiveTab('create'); }} 
                  className="premium-submit-btn"
                  style={{ 
                    padding: '10px 20px', 
                    fontSize: '13px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <FiPlus size={16} /> Create Event
                </button>
              </div>
              
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
                gap: '16px', 
                marginBottom: '32px' 
              }}>
                <StatCard 
                  icon={FiGrid} 
                  label="Total Events" 
                  value={totalEvents} 
                  bgColor="rgba(108,92,231,0.1)"
                />
                <StatCard 
                  icon={FiUsers} 
                  label="Total Bookings" 
                  value={totalTicketsSold} 
                  bgColor="rgba(0,184,148,0.1)"
                />
                <StatCard 
                  icon={FiTrendingUp} 
                  label="Fill Rate" 
                  value={`${fillRate}%`} 
                  bgColor="rgba(253,203,110,0.1)"
                />
              </div>

              <div style={{ marginTop: '32px' }}>
                <div style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  marginBottom: '20px'
                }}>
                  <h3 style={{ margin: 0, color: 'var(--text-primary)' }}>Your Events</h3>
                  <span style={{ 
                    fontSize: '13px', 
                    color: 'var(--text-muted)',
                    background: 'var(--card-bg)',
                    padding: '4px 12px',
                    borderRadius: '12px',
                    border: '1px solid var(--border-color)'
                  }}>
                    {events.length} event{events.length !== 1 ? 's' : ''}
                  </span>
                </div>
                {loading ? (
                  <div style={{ textAlign: 'center', padding: '40px' }}>
                    <div style={{ 
                      display: 'inline-block',
                      width: '40px',
                      height: '40px',
                      border: '3px solid var(--border-color)',
                      borderTop: '3px solid var(--primary)',
                      borderRadius: '50%',
                      animation: 'spin 0.8s linear infinite'
                    }}></div>
                    <p style={{ marginTop: '12px', color: 'var(--text-muted)' }}>Loading events...</p>
                  </div>
                ) : (
                  <EventList />
                )}
              </div>
            </div>
          )}

          {activeTab === 'create' && (
            <div className="fade-in" style={{ maxWidth: '800px', margin: '0 auto' }}>
              <h1 style={{ fontWeight: '700', marginBottom: '8px', color: 'var(--text-primary)' }}>
                {editingEventId ? "Edit Event" : "Create New Event"}
              </h1>
              <p style={{ color: 'var(--text-muted)', marginBottom: '32px' }}>
                {editingEventId ? "Update your event details" : "Fill in the details to create a new event"}
              </p>
              <div className="glass-card" style={{ padding: '40px' }}>
                <form onSubmit={handleFormSubmit} style={{ 
                  display: 'grid', 
                  gridTemplateColumns: '1fr 1fr', 
                  gap: '24px' 
                }}>
                  <div style={{ gridColumn: 'span 2' }}>
                    <label className="minimal-label">Event Title</label>
                    <input 
                      type="text" 
                      name="title" 
                      value={eventData.title} 
                      onChange={handleEventChange} 
                      required 
                      className="minimal-input" 
                      placeholder="e.g., Tech Conference 2024"
                    />
                  </div>
                  <div>
                    <label className="minimal-label">Date</label>
                    <input 
                      type="date" 
                      name="event_date" 
                      value={eventData.event_date} 
                      onChange={handleEventChange} 
                      required 
                      className="minimal-input" 
                    />
                  </div>
                  <div>
                    <label className="minimal-label">Time</label>
                    <input 
                      type="time" 
                      name="event_time" 
                      value={eventData.event_time} 
                      onChange={handleEventChange} 
                      className="minimal-input" 
                    />
                  </div>
                  <div style={{ gridColumn: 'span 2' }}>
                    <label className="minimal-label">Venue</label>
                    <input 
                      type="text" 
                      name="venue" 
                      value={eventData.venue} 
                      onChange={handleEventChange} 
                      className="minimal-input" 
                      placeholder="e.g., Convention Center, Hall A"
                    />
                  </div>
                  <div style={{ gridColumn: 'span 2' }}>
                    <label className="minimal-label">Venue Map Link</label>
                    <input 
                      type="url" 
                      name="venue_map_link" 
                      value={eventData.venue_map_link} 
                      onChange={handleEventChange} 
                      className="minimal-input" 
                      placeholder="https://maps.google.com/..."
                    />
                  </div>
                  <div>
                    <label className="minimal-label">Capacity</label>
                    <input 
                      type="number" 
                      name="capacity" 
                      value={eventData.capacity} 
                      onChange={handleEventChange} 
                      required 
                      className="minimal-input" 
                      placeholder="100"
                    />
                  </div>
                  <div>
                    <label className="minimal-label">Event Image</label>
                    <input 
                      type="file" 
                      onChange={(e) => setImageFile(e.target.files[0])} 
                      className="minimal-input" 
                      style={{ border: 'none', padding: '8px 0' }}
                      accept="image/*"
                    />
                  </div>
                  <div style={{ gridColumn: 'span 2' }}>
                    <label className="minimal-label">Description</label>
                    <textarea 
                      name="description" 
                      value={eventData.description} 
                      onChange={handleEventChange} 
                      required 
                      className="minimal-input" 
                      rows="3"
                      placeholder="Describe your event..."
                    />
                  </div>
                  <div style={{ gridColumn: 'span 2' }}>
                    <label className="minimal-label">Additional Details</label>
                    <textarea 
                      name="additional_details" 
                      value={eventData.additional_details} 
                      onChange={handleEventChange} 
                      className="minimal-input" 
                      rows="2"
                      placeholder="Any extra information..."
                    />
                  </div>
                  <div style={{ 
                    gridColumn: 'span 2', 
                    display: 'flex', 
                    gap: '12px',
                    marginTop: '8px'
                  }}>
                    <button type="submit" className="premium-submit-btn" disabled={loading}>
                      {loading ? "Saving..." : (editingEventId ? "Update Event" : "Publish Event")}
                    </button>
                    {editingEventId && (
                      <button 
                        type="button" 
                        onClick={cancelEdit} 
                        className="primary-btn"
                        style={{ 
                          backgroundColor: 'var(--border-color)',
                          color: 'var(--text-secondary)'
                        }}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </div>
          )}

          {activeTab === 'manage' && (
            <div className="fade-in">
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center',
                marginBottom: '32px'
              }}>
                <h1 style={{ fontWeight: '700', margin: 0, color: 'var(--text-primary)' }}>Archives</h1>
                <span style={{ 
                  fontSize: '13px', 
                  color: 'var(--text-muted)',
                  background: 'var(--card-bg)',
                  padding: '4px 12px',
                  borderRadius: '12px',
                  border: '1px solid var(--border-color)'
                }}>
                  {events.length} events
                </span>
              </div>
              {loading ? (
                <div style={{ textAlign: 'center', padding: '40px' }}>
                  <div style={{ 
                    display: 'inline-block',
                    width: '40px',
                    height: '40px',
                    border: '3px solid var(--border-color)',
                    borderTop: '3px solid var(--primary)',
                    borderRadius: '50%',
                    animation: 'spin 0.8s linear infinite'
                  }}></div>
                  <p style={{ marginTop: '12px', color: 'var(--text-muted)' }}>Loading events...</p>
                </div>
              ) : (
                <EventList />
              )}
            </div>
          )}
        </div>

        <footer className="site-footer">
          <div className="footer-container">
            <div className="footer-brand">
              <h3>Campus Vibe</h3>
              <p className="subtitle">by Kevin Makwana</p>
              <span className="footer-desc">
                The premium platform for discovering, booking, and managing campus events.
              </span>
            </div>
            <div className="footer-social-block">
              <h4 className="footer-heading">Support & Contact</h4>
              <div className="footer-links-row">
                <a href="https://mail.google.com/mail/?view=cm&fs=1&to=makwanakevin25@gmail.com" target="_blank" rel="noopener noreferrer" title="Email">
                  <i className="fas fa-envelope"></i>
                </a>
                <a href="https://www.linkedin.com/in/kevin-makwana-1118063b0/" target="_blank" rel="noopener noreferrer" title="LinkedIn">
                  <i className="fab fa-linkedin"></i>
                </a>
                <a href="https://www.github.com/LilNoobie2007" target="_blank" rel="noopener noreferrer" title="GitHub">
                  <i className="fab fa-github"></i>
                </a>
              </div>
            </div>
          </div>
          <div className="footer-bottom">
            &copy; {new Date().getFullYear()} Campus Vibe. All rights reserved.
          </div>
        </footer>
      </main>

      {showAttendeesModal && (
        <div className="modal-backdrop">
          <div className="modal-content">
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              marginBottom: '20px'
            }}>
              <div>
                <h2 style={{ margin: 0, color: 'var(--text-primary)' }}>Guest List</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '14px', margin: '4px 0 0 0' }}>
                  {currentEventTitle}
                </p>
              </div>
              <button 
                onClick={() => setShowAttendeesModal(false)} 
                style={{ 
                  background: 'none', 
                  border: 'none', 
                  color: 'var(--text-secondary)',
                  fontSize: '24px',
                  cursor: 'pointer',
                  padding: '4px 8px'
                }}
              >
                ✕
              </button>
            </div>
            
            {loadingAttendees ? (
              <div style={{ textAlign: 'center', padding: '40px' }}>
                <div style={{ 
                  display: 'inline-block',
                  width: '32px',
                  height: '32px',
                  border: '3px solid var(--border-color)',
                  borderTop: '3px solid var(--primary)',
                  borderRadius: '50%',
                  animation: 'spin 0.8s linear infinite'
                }}></div>
                <p style={{ marginTop: '12px', color: 'var(--text-muted)' }}>Loading attendees...</p>
              </div>
            ) : attendeesList.length === 0 ? (
              <div style={{ 
                textAlign: 'center', 
                padding: '40px',
                color: 'var(--text-muted)'
              }}>
                <div style={{ fontSize: '48px', marginBottom: '12px' }}>👤</div>
                <p>No attendees registered yet</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {attendeesList.map((g, i) => (
                  <div key={i} style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    padding: '12px 16px',
                    background: 'var(--bg-hover)',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)'
                  }}>
                    <div>
                      <div style={{ fontWeight: '600', fontSize: '14px', color: 'var(--text-primary)' }}>
                        {g.name}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        {g.email}
                      </div>
                    </div>
                    <div style={{ 
                      color: g.is_scanned == 1 ? '#00B894' : 'var(--text-muted)', 
                      fontSize: '12px', 
                      fontWeight: '600',
                      padding: '4px 12px',
                      borderRadius: '12px',
                      background: g.is_scanned == 1 ? 'rgba(0,184,148,0.1)' : 'rgba(142, 142, 160, 0.1)'
                    }}>
                      {g.is_scanned == 1 ? "✓ SCANNED" : "⏳ PENDING"}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {isScannerOpen && (
        <TicketScanner userId={user?.id} closeScanner={() => setIsScannerOpen(false)} />
      )}

      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}