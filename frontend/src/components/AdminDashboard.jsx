import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import './App.css';
import ThemeToggle from './ThemeToggle';

const API_BASE_URL = 'http://localhost/campus_vibe/backend/api';

export default function AdminDashboard() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAttendees, setSelectedAttendees] = useState(null);
  const [attendeesList, setAttendeesList] = useState([]);
  const [loadingAttendees, setLoadingAttendees] = useState(false);
  const [message, setMessage] = useState('');
  const navigate = useNavigate();
  
  // Get admin user from localStorage
  const adminUser = JSON.parse(localStorage.getItem('user'));

  // ============================================
  // FETCH EVENTS
  // ============================================
  const fetchEvents = async () => {
    if (!adminUser) return;
    
    setLoading(true);
    try {
      const response = await axios.post(`${API_BASE_URL}/events/get.php`, {
        user_id: adminUser.id,
        user_type: adminUser.user_type || 'management'
      });
      
      if (response.data.status === 'success') {
        setEvents(response.data.events || []);
      } else {
        setMessage(response.data.message || 'Failed to fetch events');
      }
    } catch (error) {
      console.error('Error fetching events:', error);
      setMessage('Failed to connect to server');
    } finally {
      setLoading(false);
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
        user_id: adminUser.id,
        user_type: adminUser.user_type || 'management'
      });
      
      if (response.data.status === 'success') {
        setMessage('✅ Event deleted successfully');
        fetchEvents(); // Refresh list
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
  // INITIAL LOAD
  // ============================================
  useEffect(() => {
    if (!adminUser) {
      navigate('/login');
      return;
    }
    fetchEvents();
  }, []);

  // ============================================
  // RENDER
  // ============================================
  if (!adminUser) return null;

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #F8F9FF 0%, #EEF0F8 100%)',
      fontFamily: "'Inter', -apple-system, sans-serif"
    }}>
      {/* Navigation */}
      <nav className="sleek-nav">
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '12px', textDecoration: 'none' }}>
          <div className="brand-logo">🎓</div>
          <div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)' }}>Campus Vibe</div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500 }}>Admin Dashboard</div>
          </div>
        </Link>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <ThemeToggle />
          <Link to="/" className="secondary-btn" style={{ padding: '8px 16px', fontSize: '13px' }}>
            🏠 Home
          </Link>
          <button onClick={handleLogout} className="primary-btn" style={{ padding: '8px 20px', fontSize: '13px' }}>
            🚪 Logout
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <div style={{ padding: '40px 20px', maxWidth: '1200px', margin: '0 auto' }}>
        {/* Welcome Section */}
        <div style={{
          background: 'white',
          borderRadius: '24px',
          padding: '32px',
          marginBottom: '30px',
          boxShadow: '0 4px 20px rgba(108, 92, 231, 0.06)',
          border: '1px solid rgba(108, 92, 231, 0.06)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <h1 style={{ fontSize: '28px', fontWeight: 800, color: '#1A1A2E', margin: 0 }}>
                Welcome back, {adminUser.name || 'Admin'}! 👋
              </h1>
              <p style={{ color: '#8A8AA8', marginTop: '4px' }}>
                {adminUser.user_type === 'management' ? '🏛️ Management Dashboard' : '📋 Admin Dashboard'}
                {adminUser.organization_name && ` • ${adminUser.organization_name}`}
              </p>
            </div>
            <div style={{ display: 'flex', gap: '12px' }}>
              <Link to="/create-event" className="primary-btn" style={{ padding: '10px 20px', fontSize: '14px' }}>
                ➕ Create Event
              </Link>
            </div>
          </div>

          {/* Stats */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '16px',
            marginTop: '20px'
          }}>
            <div style={{ background: '#F8F9FE', borderRadius: '12px', padding: '16px', textAlign: 'center' }}>
              <div style={{ fontSize: '28px', fontWeight: 700, color: '#6C5CE7' }}>{events.length}</div>
              <div style={{ fontSize: '13px', color: '#8A8AA8' }}>Total Events</div>
            </div>
            <div style={{ background: '#F8F9FE', borderRadius: '12px', padding: '16px', textAlign: 'center' }}>
              <div style={{ fontSize: '28px', fontWeight: 700, color: '#00B894' }}>
                {events.reduce((sum, e) => sum + (parseInt(e.booked_seats) || 0), 0)}
              </div>
              <div style={{ fontSize: '13px', color: '#8A8AA8' }}>Total Registrations</div>
            </div>
            <div style={{ background: '#F8F9FE', borderRadius: '12px', padding: '16px', textAlign: 'center' }}>
              <div style={{ fontSize: '28px', fontWeight: 700, color: '#FFB347' }}>
                {events.filter(e => e.status === 'upcoming').length}
              </div>
              <div style={{ fontSize: '13px', color: '#8A8AA8' }}>Upcoming Events</div>
            </div>
          </div>
        </div>

        {/* Message */}
        {message && (
          <div style={{
            padding: '14px',
            background: message.includes('✅') ? 'rgba(0,184,148,0.08)' : 'rgba(255,107,107,0.08)',
            borderRadius: '12px',
            color: message.includes('✅') ? '#00B894' : '#FF6B6B',
            textAlign: 'center',
            marginBottom: '20px',
            fontSize: '14px',
            fontWeight: 500
          }}>
            {message}
          </div>
        )}

        {/* Events & Attendees */}
        <div style={{ display: 'flex', gap: '30px', flexWrap: 'wrap' }}>
          {/* Events List */}
          <div style={{ flex: '2', minWidth: '300px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 700, color: '#1A1A2E', marginBottom: '16px' }}>
              📋 Your Events
            </h2>

            {loading ? (
              <div style={{ textAlign: 'center', padding: '40px' }}>
                <div style={{
                  display: 'inline-block',
                  width: '40px',
                  height: '40px',
                  border: '4px solid rgba(108,92,231,0.1)',
                  borderTop: '4px solid #6C5CE7',
                  borderRadius: '50%',
                  animation: 'spin 0.8s linear infinite'
                }}></div>
                <p style={{ marginTop: '12px', color: '#8A8AA8' }}>Loading events...</p>
              </div>
            ) : events.length === 0 ? (
              <div style={{
                background: 'white',
                borderRadius: '16px',
                padding: '60px 20px',
                textAlign: 'center',
                border: '1px solid rgba(108,92,231,0.06)'
              }}>
                <div style={{ fontSize: '48px', marginBottom: '12px' }}>📅</div>
                <h3 style={{ color: '#4A4A6A', marginBottom: '8px' }}>No events yet</h3>
                <p style={{ color: '#8A8AA8', marginBottom: '16px' }}>Create your first event to get started!</p>
                <Link to="/create-event" className="primary-btn">Create Event</Link>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {events.map((event) => {
                  const booked = parseInt(event.booked_seats) || 0;
                  const capacity = parseInt(event.capacity) || 0;
                  const fillPercentage = capacity > 0 ? (booked / capacity) * 100 : 0;

                  return (
                    <div key={event.id} style={{
                      background: 'white',
                      borderRadius: '16px',
                      padding: '20px',
                      border: '1px solid rgba(108,92,231,0.06)',
                      boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
                      transition: 'all 0.3s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.boxShadow = '0 4px 20px rgba(108,92,231,0.08)';
                      e.currentTarget.style.borderColor = '#6C5CE7';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.02)';
                      e.currentTarget.style.borderColor = 'rgba(108,92,231,0.06)';
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                        <div style={{ flex: 1 }}>
                          <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#1A1A2E', marginBottom: '4px' }}>
                            {event.title}
                          </h3>
                          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '8px' }}>
                            <span style={{ fontSize: '13px', color: '#8A8AA8' }}>📅 {event.event_date}</span>
                            {event.event_time && <span style={{ fontSize: '13px', color: '#8A8AA8' }}>⏰ {event.event_time}</span>}
                            {event.venue && <span style={{ fontSize: '13px', color: '#8A8AA8' }}>📍 {event.venue}</span>}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <span style={{ fontSize: '14px', fontWeight: 600, color: '#1A1A2E' }}>
                              🎟️ {booked}/{capacity}
                            </span>
                            <div style={{ width: '100px', height: '4px', background: 'rgba(0,0,0,0.06)', borderRadius: '10px', overflow: 'hidden' }}>
                              <div style={{
                                width: `${fillPercentage}%`,
                                height: '100%',
                                background: fillPercentage > 80 ? '#FF6B6B' : '#6C5CE7',
                                borderRadius: '10px',
                                transition: 'width 0.6s ease'
                              }}></div>
                            </div>
                            <span style={{
                              fontSize: '11px',
                              fontWeight: 600,
                              padding: '2px 12px',
                              borderRadius: '50px',
                              background: event.status === 'upcoming' ? 'rgba(108,92,231,0.1)' :
                                        event.status === 'ongoing' ? 'rgba(0,184,148,0.1)' : 'rgba(255,107,107,0.1)',
                              color: event.status === 'upcoming' ? '#6C5CE7' :
                                     event.status === 'ongoing' ? '#00B894' : '#FF6B6B'
                            }}>
                              {event.status || 'upcoming'}
                            </span>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          <button
                            onClick={() => fetchAttendees(event.id, event.title)}
                            className="secondary-btn"
                            style={{ padding: '6px 14px', fontSize: '12px' }}
                          >
                            👥 Attendees
                          </button>
                          <button
                            onClick={() => navigate(`/edit-event/${event.id}`)}
                            className="secondary-btn"
                            style={{ padding: '6px 14px', fontSize: '12px' }}
                          >
                            ✏️ Edit
                          </button>
                          <button
                            onClick={() => handleDelete(event.id)}
                            className="secondary-btn"
                            style={{ padding: '6px 14px', fontSize: '12px', color: '#FF6B6B', borderColor: '#FF6B6B' }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.background = 'rgba(255,107,107,0.08)';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.background = 'transparent';
                            }}
                          >
                            🗑️ Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Attendees Panel */}
          {selectedAttendees && (
            <div style={{
              flex: '1',
              minWidth: '250px',
              background: 'white',
              borderRadius: '16px',
              padding: '24px',
              border: '1px solid rgba(108,92,231,0.06)',
              maxHeight: '500px',
              overflowY: 'auto',
              position: 'sticky',
              top: '80px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#1A1A2E', margin: 0 }}>
                  👥 Attendees
                </h3>
                <button
                  onClick={() => setSelectedAttendees(null)}
                  style={{
                    background: 'none',
                    border: 'none',
                    fontSize: '20px',
                    cursor: 'pointer',
                    color: '#8A8AA8',
                    padding: '4px'
                  }}
                >
                  ✕
                </button>
              </div>
              <p style={{ fontSize: '13px', color: '#8A8AA8', marginBottom: '16px' }}>
                {selectedAttendees}
              </p>

              {loadingAttendees ? (
                <div style={{ textAlign: 'center', padding: '20px' }}>
                  <div style={{
                    display: 'inline-block',
                    width: '30px',
                    height: '30px',
                    border: '3px solid rgba(108,92,231,0.1)',
                    borderTop: '3px solid #6C5CE7',
                    borderRadius: '50%',
                    animation: 'spin 0.8s linear infinite'
                  }}></div>
                </div>
              ) : attendeesList.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px 20px', color: '#8A8AA8' }}>
                  <div style={{ fontSize: '32px', marginBottom: '8px' }}>👤</div>
                  <p>No attendees yet</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {attendeesList.map((attendee, index) => (
                    <div key={index} style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '12px 16px',
                      background: '#F8F9FE',
                      borderRadius: '10px',
                      border: '1px solid rgba(108,92,231,0.04)'
                    }}>
                      <div>
                        <div style={{ fontSize: '14px', fontWeight: 600, color: '#1A1A2E' }}>
                          {attendee.name}
                        </div>
                        <div style={{ fontSize: '12px', color: '#8A8AA8' }}>
                          {attendee.email}
                        </div>
                      </div>
                      <span style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        padding: '2px 10px',
                        borderRadius: '50px',
                        background: attendee.is_scanned == 1 ? 'rgba(0,184,148,0.1)' : 'rgba(255,179,71,0.1)',
                        color: attendee.is_scanned == 1 ? '#00B894' : '#FFB347'
                      }}>
                        {attendee.is_scanned == 1 ? '✅ Scanned' : '⏳ Pending'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}