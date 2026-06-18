import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { QRCodeSVG } from 'qrcode.react';
import './App.css';
import ThemeToggle from './ThemeToggle';

export default function Home() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('upcoming');
  
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [attendeeData, setAttendeeData] = useState({ name: '', email: '' });
  const [modalMessage, setModalMessage] = useState('');
  const [ticketData, setTicketData] = useState(null);
  const [isRegistering, setIsRegistering] = useState(false);
  const [expandedEvents, setExpandedEvents] = useState({});

  const UPLOADS_BASE_URL = "http://localhost/techevents_demo/backend/uploads/";

  useEffect(() => {
    const fetchPublicEvents = async () => {
      try {
        const response = await axios.get('http://localhost/techevents_demo/backend/get_all_events.php');
        if (response.data.status === 'success') {
          setEvents(response.data.events);
        }
      } catch (error) {
        console.error("Failed to fetch public events", error);
      } finally {
        setLoading(false);
      }
    };
    fetchPublicEvents();
  }, []);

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

  const handleAttendeeChange = (e) => {
    setAttendeeData({ ...attendeeData, [e.target.name]: e.target.value });
  };

  const showModal = (event) => {
    setSelectedEvent(event);
    setModalMessage('');
    setAttendeeData({ name: '', email: '' });
    setTicketData(null);
    setIsRegistering(false);
  };

  const submitRegistration = async (e) => {
    e.preventDefault();
    setIsRegistering(true);
    try {
      const payload = { event_id: selectedEvent.id, name: attendeeData.name, email: attendeeData.email };
      const response = await axios.post('http://localhost/techevents_demo/backend/register_for_event.php', payload);
      
      if(response.data.status === 'success') {
        setTicketData({ id: response.data.ticket_id, name: attendeeData.name, eventTitle: selectedEvent.title });
        setEvents(events.map(ev => ev.id === selectedEvent.id ? { ...ev, booked_seats: (parseInt(ev.booked_seats) || 0) + 1 } : ev));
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

  const upcomingEvents = events.filter(e => new Date(e.event_date) >= new Date()).length;

  // Featured categories
  const categories = [
    { icon: '💻', name: 'Tech Conferences', color: '#6C63FF' },
    { icon: '🔬', name: 'Workshops', color: '#00D2A0' },
    { icon: '🌐', name: 'Networking', color: '#FF6B6B' },
    { icon: '🚀', name: 'Startups', color: '#FFB347' },
  ];

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #F8F9FF 0%, #F0F2FF 100%)',
      fontFamily: "'Inter', -apple-system, sans-serif"
    }}>
      {/* Navigation */}
      <nav style={{
        background: 'rgba(255, 255, 255, 0.85)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(108, 99, 255, 0.08)',
        padding: '16px 48px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        position: 'sticky',
        top: 0,
        zIndex: 1000,
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        <Link to="/" style={{
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
          textDecoration: 'none'
        }}>
          <div style={{
            width: '44px',
            height: '44px',
            background: 'linear-gradient(135deg, #6C63FF, #8B83FF)',
            borderRadius: '14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '22px',
            color: 'white',
            fontWeight: 800,
            boxShadow: '0 4px 15px rgba(108, 99, 255, 0.3)'
          }}>T</div>
          <div>
            <div style={{ fontSize: '22px', fontWeight: 800, color: '#1A1A2E', letterSpacing: '-0.5px' }}>
              Tech Events
            </div>
            <div style={{ fontSize: '12px', color: '#8A8AA8', fontWeight: 500 }}>by Kevin Makwana</div>
          </div>
        </Link>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <ThemeToggle />
          <Link to="/my-tickets" style={{
            padding: '10px 20px',
            borderRadius: '12px',
            fontWeight: 600,
            fontSize: '14px',
            textDecoration: 'none',
            color: '#1A1A2E',
            background: 'transparent',
            border: '2px solid rgba(108, 99, 255, 0.15)',
            transition: 'all 0.3s ease'
          }}
          onMouseEnter={(e) => {
            e.target.style.background = 'rgba(108, 99, 255, 0.05)';
            e.target.style.borderColor = '#6C63FF';
          }}
          onMouseLeave={(e) => {
            e.target.style.background = 'transparent';
            e.target.style.borderColor = 'rgba(108, 99, 255, 0.15)';
          }}>
            🎫 My Tickets
          </Link>
          <Link to="/login" style={{
            padding: '10px 24px',
            borderRadius: '12px',
            fontWeight: 600,
            fontSize: '14px',
            textDecoration: 'none',
            color: 'white',
            background: 'linear-gradient(135deg, #6C63FF, #8B83FF)',
            boxShadow: '0 4px 20px rgba(108, 99, 255, 0.3)',
            transition: 'all 0.3s ease'
          }}
          onMouseEnter={(e) => {
            e.target.style.transform = 'translateY(-2px)';
            e.target.style.boxShadow = '0 8px 30px rgba(108, 99, 255, 0.4)';
          }}
          onMouseLeave={(e) => {
            e.target.style.transform = 'translateY(0)';
            e.target.style.boxShadow = '0 4px 20px rgba(108, 99, 255, 0.3)';
          }}>
            Admin Login
          </Link>
        </div>
      </nav>

      {/* Main Content */}
      <div style={{ padding: '40px 48px', maxWidth: '1280px', margin: '0 auto' }}>
        {/* Hero Section */}
        <div style={{
          background: 'linear-gradient(135deg, #6C63FF 0%, #8B83FF 50%, #A89BFF 100%)',
          borderRadius: '32px',
          padding: '80px 64px',
          position: 'relative',
          overflow: 'hidden',
          marginBottom: '60px',
          minHeight: '380px',
          display: 'flex',
          alignItems: 'center'
        }}>
          {/* Decorative elements */}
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
          <div style={{
            position: 'absolute',
            top: '50%',
            right: '10%',
            width: '80px',
            height: '80px',
            borderRadius: '50%',
            background: 'rgba(255, 255, 255, 0.08)',
            animation: 'pulse 4s ease-in-out infinite'
          }}></div>

          <div style={{ position: 'relative', zIndex: 1, maxWidth: '650px' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              background: 'rgba(255, 255, 255, 0.15)',
              backdropFilter: 'blur(10px)',
              padding: '8px 20px',
              borderRadius: '50px',
              fontSize: '14px',
              fontWeight: 600,
              color: 'white',
              marginBottom: '24px'
            }}>
              <span style={{ animation: 'pulse 2s ease-in-out infinite' }}>🔥</span>
              {upcomingEvents} Upcoming Events This Month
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
                background: 'linear-gradient(135deg, #FFD700, #FF6B6B)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent'
              }}>Tech Events</span>
            </h1>
            <p style={{
              fontSize: '1.2rem',
              color: 'rgba(255, 255, 255, 0.9)',
              marginBottom: '32px',
              lineHeight: 1.6,
              maxWidth: '500px'
            }}>
              Book your tickets for the best technology conferences, workshops, and networking events.
            </p>
            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
              <button
                onClick={() => document.getElementById('events-section')?.scrollIntoView({ behavior: 'smooth' })}
                style={{
                  padding: '16px 40px',
                  borderRadius: '16px',
                  border: 'none',
                  background: 'white',
                  color: '#6C63FF',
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
                  e.target.style.transform = 'translateY(-3px)';
                  e.target.style.boxShadow = '0 12px 40px rgba(0,0,0,0.25)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = '0 8px 30px rgba(0,0,0,0.15)';
                }}
              >
                Explore Events →
              </button>
              <button style={{
                padding: '16px 32px',
                borderRadius: '16px',
                border: '2px solid rgba(255,255,255,0.3)',
                background: 'rgba(255,255,255,0.1)',
                color: 'white',
                fontWeight: 600,
                fontSize: '16px',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                backdropFilter: 'blur(10px)'
              }}
              onMouseEnter={(e) => {
                e.target.style.background = 'rgba(255,255,255,0.2)';
                e.target.style.borderColor = 'rgba(255,255,255,0.5)';
              }}
              onMouseLeave={(e) => {
                e.target.style.background = 'rgba(255,255,255,0.1)';
                e.target.style.borderColor = 'rgba(255,255,255,0.3)';
              }}>
                📅 View Calendar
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
              background: 'white',
              padding: '24px',
              borderRadius: '20px',
              textAlign: 'center',
              border: '1px solid rgba(108, 99, 255, 0.08)',
              transition: 'all 0.4s ease',
              cursor: 'pointer',
              boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-6px)';
              e.currentTarget.style.boxShadow = '0 12px 40px rgba(108, 99, 255, 0.12)';
              e.currentTarget.style.borderColor = cat.color;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.02)';
              e.currentTarget.style.borderColor = 'rgba(108, 99, 255, 0.08)';
            }}>
              <div style={{ fontSize: '40px', marginBottom: '8px' }}>{cat.icon}</div>
              <div style={{ fontWeight: 600, color: '#1A1A2E', fontSize: '15px' }}>{cat.name}</div>
            </div>
          ))}
        </div>

        {/* Search */}
        <div style={{ marginBottom: '48px' }}>
          <div style={{
            display: 'flex',
            gap: '12px',
            background: 'white',
            padding: '8px',
            borderRadius: '20px',
            border: '2px solid rgba(108, 99, 255, 0.1)',
            transition: 'all 0.3s ease',
            maxWidth: '800px',
            margin: '0 auto',
            boxShadow: '0 4px 20px rgba(0,0,0,0.04)'
          }}
          onFocus={(e) => {
            e.currentTarget.style.borderColor = '#6C63FF';
            e.currentTarget.style.boxShadow = '0 4px 30px rgba(108, 99, 255, 0.15)';
          }}
          onBlur={(e) => {
            e.currentTarget.style.borderColor = 'rgba(108, 99, 255, 0.1)';
            e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.04)';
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
                color: '#1A1A2E',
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
                background: '#F8F9FF',
                borderRadius: '14px',
                fontSize: '14px',
                color: '#1A1A2E',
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
                color: '#1A1A2E',
                margin: 0
              }}>
                {searchTerm ? `Results for "${searchTerm}"` : 'Featured Events'}
              </h2>
              <p style={{ color: '#8A8AA8', marginTop: '4px' }}>
                {filteredEvents.length} event{filteredEvents.length !== 1 ? 's' : ''} available
              </p>
            </div>
            <span style={{
              color: '#8A8AA8',
              fontSize: '14px',
              background: 'white',
              padding: '6px 18px',
              borderRadius: '50px',
              border: '1px solid rgba(108, 99, 255, 0.1)',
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
                  background: 'white',
                  borderRadius: '24px',
                  padding: '24px',
                  border: '1px solid rgba(0,0,0,0.04)',
                  boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
                }}>
                  <div style={{
                    height: '200px',
                    background: 'linear-gradient(135deg, #E8E8FF, #F0F2FF)',
                    borderRadius: '16px',
                    marginBottom: '16px',
                    animation: 'shimmer 1.5s infinite',
                    backgroundSize: '200% 100%'
                  }}></div>
                  <div style={{
                    height: '24px',
                    background: '#F0F2FF',
                    borderRadius: '8px',
                    marginBottom: '8px',
                    width: '70%'
                  }}></div>
                  <div style={{
                    height: '16px',
                    background: '#F0F2FF',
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
                const isExpanded = expandedEvents[event.id] || false;

                let imgUrl = event.image_url;
                if (imgUrl && imgUrl.startsWith('http')) {
                  imgUrl = imgUrl.split('/').pop();
                }
                const finalImageSrc = imgUrl ? `${UPLOADS_BASE_URL}${imgUrl}` : null;

                const getBadge = () => {
                  if (isSoldOut) return { bg: '#FFE8E8', color: '#FF6B6B', text: 'Sold Out' };
                  if (new Date(event.event_date) < new Date()) return { bg: '#E0F7F0', color: '#00D2A0', text: 'Live Now' };
                  return { bg: '#E8E8FF', color: '#6C63FF', text: 'Upcoming' };
                };

                const badge = getBadge();

                return (
                  <div
                    key={event.id}
                    style={{
                      background: 'white',
                      borderRadius: '24px',
                      border: '1px solid rgba(108, 99, 255, 0.06)',
                      overflow: 'hidden',
                      transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                      boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
                      animation: `fadeInUp 0.6s ease ${index * 0.08}s both`
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-8px)';
                      e.currentTarget.style.boxShadow = '0 20px 60px rgba(108, 99, 255, 0.12)';
                      e.currentTarget.style.borderColor = '#6C63FF';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.02)';
                      e.currentTarget.style.borderColor = 'rgba(108, 99, 255, 0.06)';
                    }}
                  >
                    <div style={{ position: 'relative' }}>
                      {finalImageSrc ? (
                        <img src={finalImageSrc} alt={event.title} style={{
                          width: '100%',
                          height: '240px',
                          objectFit: 'cover',
                          background: '#F8F9FF'
                        }} />
                      ) : (
                        <div style={{
                          height: '240px',
                          background: 'linear-gradient(135deg, #F0F2FF, #E8E8FF)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '64px'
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
                      {isSoldOut && (
                        <div style={{
                          position: 'absolute',
                          top: '50%',
                          left: '50%',
                          transform: 'translate(-50%, -50%)',
                          background: 'rgba(0,0,0,0.6)',
                          backdropFilter: 'blur(4px)',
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
                    <div style={{ padding: '24px' }}>
                      <h3 style={{
                        fontSize: '1.3rem',
                        fontWeight: 700,
                        marginBottom: '8px',
                        color: '#1A1A2E'
                      }}>{event.title}</h3>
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
                          color: '#8A8AA8'
                        }}>📅 {event.event_date}</span>
                        {event.event_time && (
                          <span style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '13px',
                            color: '#8A8AA8'
                          }}>⏰ {event.event_time}</span>
                        )}
                        {event.venue && (
                          <span style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '13px',
                            color: '#8A8AA8'
                          }}>📍 {event.venue}</span>
                        )}
                      </div>
                      <p style={{
                        color: '#4A4A6A',
                        fontSize: '14px',
                        lineHeight: '1.7',
                        margin: '8px 0',
                        display: '-webkit-box',
                        WebkitLineClamp: isExpanded ? 'unset' : 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden'
                      }}>
                        {event.description}
                      </p>
                      {isExpanded && event.additional_details && (
                        <div style={{
                          marginTop: '12px',
                          padding: '16px',
                          background: '#F8F9FF',
                          borderRadius: '12px',
                          border: '1px solid rgba(108, 99, 255, 0.06)'
                        }}>
                          <strong style={{ fontSize: '13px', color: '#1A1A2E' }}>📌 Additional Info</strong>
                          <p style={{
                            margin: '8px 0 0 0',
                            fontSize: '14px',
                            color: '#4A4A6A',
                            whiteSpace: 'pre-wrap'
                          }}>
                            {event.additional_details}
                          </p>
                        </div>
                      )}
                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        paddingTop: '16px',
                        borderTop: '1px solid rgba(108, 99, 255, 0.06)',
                        marginTop: '16px'
                      }}>
                        <div>
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            fontSize: '14px',
                            fontWeight: 600,
                            color: '#1A1A2E'
                          }}>
                            🎟️ {booked}/{capacity}
                          </div>
                          <div style={{
                            width: '120px',
                            height: '4px',
                            background: '#F0F2FF',
                            borderRadius: '10px',
                            overflow: 'hidden',
                            marginTop: '6px'
                          }}>
                            <div style={{
                              width: `${capacity > 0 ? (booked / capacity) * 100 : 0}%`,
                              height: '100%',
                              background: isSoldOut ? '#FF6B6B' : 'linear-gradient(90deg, #6C63FF, #8B83FF)',
                              borderRadius: '10px',
                              transition: 'width 0.6s ease'
                            }}></div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            onClick={() => setExpandedEvents({ ...expandedEvents, [event.id]: !isExpanded })}
                            style={{
                              padding: '8px 14px',
                              borderRadius: '12px',
                              border: '2px solid rgba(108, 99, 255, 0.1)',
                              background: 'transparent',
                              fontSize: '12px',
                              fontWeight: 600,
                              color: '#8A8AA8',
                              cursor: 'pointer',
                              transition: 'all 0.3s ease'
                            }}
                            onMouseEnter={(e) => {
                              e.target.style.borderColor = '#6C63FF';
                              e.target.style.color = '#6C63FF';
                            }}
                            onMouseLeave={(e) => {
                              e.target.style.borderColor = 'rgba(108, 99, 255, 0.1)';
                              e.target.style.color = '#8A8AA8';
                            }}
                          >
                            {isExpanded ? '▲ Less' : '▼ More'}
                          </button>
                          <button
                            onClick={() => !isSoldOut && showModal(event)}
                            style={{
                              padding: '8px 24px',
                              borderRadius: '12px',
                              border: 'none',
                              background: isSoldOut ? '#E8E8E8' : 'linear-gradient(135deg, #6C63FF, #8B83FF)',
                              color: isSoldOut ? '#8A8AA8' : 'white',
                              fontWeight: 700,
                              fontSize: '13px',
                              cursor: isSoldOut ? 'not-allowed' : 'pointer',
                              transition: 'all 0.3s ease',
                              boxShadow: isSoldOut ? 'none' : '0 4px 20px rgba(108, 99, 255, 0.3)'
                            }}
                            disabled={isSoldOut}
                            onMouseEnter={(e) => {
                              if (!isSoldOut) {
                                e.target.style.transform = 'translateY(-2px)';
                                e.target.style.boxShadow = '0 8px 30px rgba(108, 99, 255, 0.4)';
                              }
                            }}
                            onMouseLeave={(e) => {
                              if (!isSoldOut) {
                                e.target.style.transform = 'translateY(0)';
                                e.target.style.boxShadow = '0 4px 20px rgba(108, 99, 255, 0.3)';
                              }
                            }}
                          >
                            {isSoldOut ? 'Sold Out' : 'Register'}
                          </button>
                        </div>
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
                color: '#8A8AA8'
              }}>
                <div style={{ fontSize: '64px', marginBottom: '16px' }}>🔍</div>
                <h3 style={{ color: '#4A4A6A', marginBottom: '8px' }}>No events found</h3>
                <p>Try adjusting your search or filters to find what you're looking for</p>
              </div>
            )}
          </div>
        </div>
      </div>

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
                background: 'linear-gradient(135deg, #6C63FF, #8B83FF)',
                borderRadius: '14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '22px',
                color: 'white',
                fontWeight: 800
              }}>T</div>
              <div>
                <div style={{ fontSize: '22px', fontWeight: 800, color: 'white' }}>Tech Events</div>
                <div style={{ fontSize: '12px', color: '#8B83FF' }}>by Kevin Makwana</div>
              </div>
            </div>
            <p style={{
              color: 'rgba(255,255,255,0.6)',
              fontSize: '15px',
              lineHeight: 1.8,
              maxWidth: '400px'
            }}>
              The premium platform for discovering, booking, and managing
              technology conferences and workshops.
            </p>
            <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
              <a href="https://mail.google.com/mail/?view=cm&fs=1&to=makwanakevin25@gmail.com" target="_blank" rel="noopener noreferrer" style={{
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
                e.target.style.background = '#6C63FF';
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
                e.target.style.background = '#6C63FF';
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
                e.target.style.background = '#6C63FF';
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
              <Link to="/login" style={{ color: 'rgba(255,255,255,0.6)', textDecoration: 'none', fontSize: '15px', transition: 'all 0.2s ease' }}
                onMouseEnter={(e) => { e.target.style.color = 'white'; e.target.style.transform = 'translateX(4px)'; }}
                onMouseLeave={(e) => { e.target.style.color = 'rgba(255,255,255,0.6)'; e.target.style.transform = 'translateX(0)'; }}>Admin Login</Link>
            </div>
          </div>
          <div>
            <h4 style={{ color: 'rgba(255,255,255,0.4)', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '2px', fontWeight: 700, marginBottom: '20px' }}>Support</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <a href="mailto:makwanakevin25@gmail.com" style={{ color: 'rgba(255,255,255,0.6)', textDecoration: 'none', fontSize: '15px', transition: 'all 0.2s ease' }}
                onMouseEnter={(e) => { e.target.style.color = 'white'; e.target.style.transform = 'translateX(4px)'; }}
                onMouseLeave={(e) => { e.target.style.color = 'rgba(255,255,255,0.6)'; e.target.style.transform = 'translateX(0)'; }}>Contact</a>
              <a href="#" style={{ color: 'rgba(255,255,255,0.6)', textDecoration: 'none', fontSize: '15px', transition: 'all 0.2s ease' }}
                onMouseEnter={(e) => { e.target.style.color = 'white'; e.target.style.transform = 'translateX(4px)'; }}
                onMouseLeave={(e) => { e.target.style.color = 'rgba(255,255,255,0.6)'; e.target.style.transform = 'translateX(0)'; }}>FAQ</a>
              <a href="#" style={{ color: 'rgba(255,255,255,0.6)', textDecoration: 'none', fontSize: '15px', transition: 'all 0.2s ease' }}
                onMouseEnter={(e) => { e.target.style.color = 'white'; e.target.style.transform = 'translateX(4px)'; }}
                onMouseLeave={(e) => { e.target.style.color = 'rgba(255,255,255,0.6)'; e.target.style.transform = 'translateX(0)'; }}>Privacy Policy</a>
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
          &copy; {new Date().getFullYear()} Tech Events. Made with ❤️ by Kevin Makwana
        </div>
      </footer>

      {/* Registration Modal */}
      {selectedEvent && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.6)',
          backdropFilter: 'blur(16px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '20px',
          zIndex: 1000,
          animation: 'fadeIn 0.3s ease'
        }}>
          <div style={{
            background: 'white',
            borderRadius: '28px',
            padding: '48px',
            maxWidth: '480px',
            width: '100%',
            boxShadow: '0 40px 100px rgba(0,0,0,0.3)',
            animation: 'scaleIn 0.3s ease'
          }}>
            <button
              onClick={closeModal}
              style={{
                float: 'right',
                background: 'none',
                border: 'none',
                fontSize: '28px',
                cursor: 'pointer',
                color: '#8A8AA8',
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
                  <h2 style={{ margin: '8px 0 4px', color: '#1A1A2E' }}>Register for</h2>
                  <p style={{ color: '#6C63FF', fontSize: '18px', fontWeight: 700 }}>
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
                      color: '#8A8AA8',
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
                        background: '#F8F9FF',
                        border: '2px solid rgba(108, 99, 255, 0.08)',
                        borderRadius: '14px',
                        fontSize: '15px',
                        color: '#1A1A2E',
                        transition: 'all 0.2s ease',
                        outline: 'none',
                        fontWeight: 500
                      }}
                      onFocus={(e) => {
                        e.target.style.borderColor = '#6C63FF';
                        e.target.style.boxShadow = '0 0 0 4px rgba(108, 99, 255, 0.08)';
                      }}
                      onBlur={(e) => {
                        e.target.style.borderColor = 'rgba(108, 99, 255, 0.08)';
                        e.target.style.boxShadow = 'none';
                      }}
                    />
                  </div>
                  <div>
                    <label style={{
                      fontSize: '12px',
                      textTransform: 'uppercase',
                      letterSpacing: '1.5px',
                      color: '#8A8AA8',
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
                        background: '#F8F9FF',
                        border: '2px solid rgba(108, 99, 255, 0.08)',
                        borderRadius: '14px',
                        fontSize: '15px',
                        color: '#1A1A2E',
                        transition: 'all 0.2s ease',
                        outline: 'none',
                        fontWeight: 500
                      }}
                      onFocus={(e) => {
                        e.target.style.borderColor = '#6C63FF';
                        e.target.style.boxShadow = '0 0 0 4px rgba(108, 99, 255, 0.08)';
                      }}
                      onBlur={(e) => {
                        e.target.style.borderColor = 'rgba(108, 99, 255, 0.08)';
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
                      background: 'linear-gradient(135deg, #6C63FF, #8B83FF)',
                      color: 'white',
                      fontWeight: 700,
                      fontSize: '16px',
                      cursor: isRegistering ? 'not-allowed' : 'pointer',
                      transition: 'all 0.3s ease',
                      boxShadow: '0 4px 20px rgba(108, 99, 255, 0.3)',
                      opacity: isRegistering ? 0.6 : 1,
                      marginTop: '8px'
                    }}
                    onMouseEnter={(e) => {
                      if (!isRegistering) {
                        e.target.style.transform = 'translateY(-2px)';
                        e.target.style.boxShadow = '0 8px 30px rgba(108, 99, 255, 0.4)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isRegistering) {
                        e.target.style.transform = 'translateY(0)';
                        e.target.style.boxShadow = '0 4px 20px rgba(108, 99, 255, 0.3)';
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
                <h2 style={{ color: '#00D2A0', marginBottom: '4px' }}>You're In!</h2>
                <p style={{ color: '#8A8AA8' }}>Show this QR code at the door</p>
                <div style={{
                  margin: '24px auto',
                  padding: '24px',
                  background: 'white',
                  borderRadius: '20px',
                  display: 'inline-block',
                  boxShadow: '0 4px 30px rgba(0,0,0,0.08)',
                  border: '2px solid rgba(108, 99, 255, 0.06)'
                }}>
                  <QRCodeSVG
                    value={`TICKET-ID: ${ticketData.id} | GUEST: ${ticketData.name} | EVENT-ID: ${selectedEvent.id}`}
                    size={200}
                  />
                </div>
                <div style={{
                  background: '#F8F9FF',
                  padding: '20px',
                  borderRadius: '16px',
                  marginBottom: '24px'
                }}>
                  <p style={{ fontWeight: 700, fontSize: '20px', color: '#1A1A2E', marginBottom: '4px' }}>
                    {ticketData.eventTitle}
                  </p>
                  <p style={{ fontWeight: 600, color: '#4A4A6A', fontSize: '16px' }}>
                    {ticketData.name}
                  </p>
                  <p style={{ fontSize: '14px', color: '#8A8AA8' }}>
                    Ticket #{ticketData.id}
                  </p>
                </div>
                <button
                  onClick={closeModal}
                  style={{
                    padding: '16px',
                    borderRadius: '14px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #6C63FF, #8B83FF)',
                    color: 'white',
                    fontWeight: 700,
                    fontSize: '16px',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease',
                    width: '100%',
                    boxShadow: '0 4px 20px rgba(108, 99, 255, 0.3)'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.transform = 'translateY(-2px)';
                    e.target.style.boxShadow = '0 8px 30px rgba(108, 99, 255, 0.4)';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.transform = 'translateY(0)';
                    e.target.style.boxShadow = '0 4px 20px rgba(108, 99, 255, 0.3)';
                  }}
                >
                  Back to Events
                </button>
              </div>
            )}
          </div>
        </div>
      )}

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
        
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
      `}</style>
    </div>
  );
}