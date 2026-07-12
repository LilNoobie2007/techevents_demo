// src/components/EventDetail.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { QRCodeSVG } from 'qrcode.react';
import ThemeToggle from './ThemeToggle';

const API_BASE_URL = 'http://localhost/techevents_demo/backend/api';

export default function EventDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [subEvents, setSubEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('details');
  const [user, setUser] = useState(null);
  const [ticketTypes, setTicketTypes] = useState([]);
  const [purchasedTickets, setPurchasedTickets] = useState([]);
  const [selectedTicketType, setSelectedTicketType] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedPassCount, setSelectedPassCount] = useState(1);
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [selectedTicketForUse, setSelectedTicketForUse] = useState(null);
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [registrationMessage, setRegistrationMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [timeLeft, setTimeLeft] = useState(null);
  const [isRegistered, setIsRegistered] = useState(false);
  const [qrValue, setQrValue] = useState('');
  const [ticketData, setTicketData] = useState(null);
  const [forceRender, setForceRender] = useState(0);
  const [showRegistrationModal, setShowRegistrationModal] = useState(false);
  const [attendeeData, setAttendeeData] = useState({ name: '', email: '' });
  const [registering, setRegistering] = useState(false);

  useEffect(() => {
    const loggedInUser = localStorage.getItem('user');
    if (loggedInUser) {
      const parsedUser = JSON.parse(loggedInUser);
      setUser(parsedUser);
      setAttendeeData({
        name: parsedUser.name || '',
        email: parsedUser.email || ''
      });
    }
  }, []);

  useEffect(() => {
    const fetchEventDetails = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem('token');
        
        const response = await axios.get(`${API_BASE_URL}/events/get_single.php?event_id=${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (response.data.status === 'success') {
          const eventData = response.data.event;
          setEvent(eventData);
          
          // Set ticket types if available
          if (eventData.ticket_types && eventData.ticket_types.length > 0) {
            setTicketTypes(eventData.ticket_types);
          }
          
          // Fetch sub-events
          fetchSubEvents(eventData.id);
          
          // If user is logged in, fetch their tickets
          if (user) {
            fetchUserTickets(eventData.id);
            checkRegistration(eventData.id);
          }
        }
      } catch (error) {
        console.error('Error fetching event:', error);
        setEvent(null);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchEventDetails();
    }
  }, [id, user]);

  useEffect(() => {
    if (event) {
      const timer = setInterval(() => {
        updateTimeLeft();
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [event]);

  const updateTimeLeft = () => {
    if (!event) return;
    const eventDate = new Date(event.event_date + 'T' + (event.event_time || '00:00:00'));
    const now = new Date();
    const diff = eventDate - now;

    if (diff <= 0) {
      setTimeLeft('Event Started');
      return;
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    setTimeLeft(`${days}d ${hours}h ${minutes}m ${seconds}s`);
  };

  const fetchSubEvents = async (eventId) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/events/get_sub_events.php`, {
        parent_event_id: eventId
      });
      if (response.data.status === 'success') {
        setSubEvents(response.data.sub_events || []);
      }
    } catch (error) {
      console.error('Error fetching sub-events:', error);
    }
  };

  const fetchUserTickets = async (eventId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `${API_BASE_URL}/events/get_user_tickets.php?event_id=${eventId}&user_id=${user.id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (response.data.status === 'success') {
        setPurchasedTickets(response.data.tickets || []);
      }
    } catch (error) {
      console.error('Error fetching tickets:', error);
    }
  };

  const checkRegistration = async (eventId) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/tickets/check_registration.php`, {
        event_id: eventId,
        email: user?.email
      });
      if (response.data.registered) {
        setIsRegistered(true);
        setTicketData({
          id: response.data.booking?.id,
          ticket_code: response.data.ticket_code
        });
        const ticketId = response.data.booking?.id || Math.floor(Math.random() * 1000000);
        setQrValue(`TICKET-ID: ${ticketId} | GUEST: ${user.name} | EVENT-ID: ${id}`);
      }
    } catch (error) {
      console.log('Registration check failed:', error);
    }
  };

  const handleRegistration = async (e) => {
    e.preventDefault();
    setRegistering(true);
    setRegistrationMessage('');

    try {
      const response = await axios.post(`${API_BASE_URL}/tickets/book.php`, {
        event_id: id,
        name: attendeeData.name,
        email: attendeeData.email
      });

      if (response.data.status === 'success') {
        setIsRegistered(true);
        setTicketData({
          id: response.data.ticket_id,
          ticket_code: response.data.ticket_code
        });
        setQrValue(`TICKET-ID: ${response.data.ticket_id} | GUEST: ${attendeeData.name} | EVENT-ID: ${id}`);
        
        setRegistrationMessage('✅ Registration successful! QR code unlocked!');
        setMessageType('success');
        setShowRegistrationModal(false);
        
        // Update booked seats
        setEvent(prev => ({
          ...prev,
          booked_seats: (prev.booked_seats || 0) + 1
        }));
        
        setTimeout(() => setRegistrationMessage(''), 3000);
      } else {
        setRegistrationMessage('❌ ' + response.data.message);
        setMessageType('error');
      }
    } catch (error) {
      console.error('Registration error:', error);
      setRegistrationMessage('❌ Failed to register. Please try again.');
      setMessageType('error');
    } finally {
      setRegistering(false);
    }
  };

  const handlePurchase = async () => {
    if (!selectedTicketType) {
      setRegistrationMessage('❌ Please select a ticket type');
      setMessageType('error');
      return;
    }

    if (selectedTicketType.type === 'daily' && !selectedDate) {
      setRegistrationMessage('❌ Please select a date for daily pass');
      setMessageType('error');
      return;
    }

    setPaymentProcessing(true);
    try {
      const token = localStorage.getItem('token');
      const purchaseData = {
        event_id: id,
        user_id: user.id,
        ticket_type_id: selectedTicketType.id,
        quantity: selectedPassCount,
        selected_date: selectedDate,
        total_amount: selectedTicketType.price * selectedPassCount,
        user_name: user.name,
        user_email: user.email
      };

      const response = await axios.post(
        `${API_BASE_URL}/tickets/book_paid.php`,
        purchaseData,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.status === 'success') {
        setRegistrationMessage('✅ Tickets purchased successfully!');
        setMessageType('success');
        setShowPurchaseModal(false);
        setSelectedTicketType(null);
        setSelectedDate(null);
        setSelectedPassCount(1);
        
        // Update ticket data and unlock QR
        setIsRegistered(true);
        setQrValue(`TICKET-ID: ${response.data.ticket_ids[0]} | GUEST: ${user.name} | EVENT-ID: ${id}`);
        
        // Fetch updated tickets
        await fetchUserTickets(id);
        setForceRender(prev => prev + 1);
        
        setTimeout(() => setRegistrationMessage(''), 3000);
      } else {
        setRegistrationMessage('❌ ' + response.data.message);
        setMessageType('error');
      }
    } catch (error) {
      console.error('Purchase error:', error);
      setRegistrationMessage('❌ Failed to purchase tickets. Please try again.');
      setMessageType('error');
    } finally {
      setPaymentProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading event details...</p>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="error-container">
        <h2>❌ Event not found</h2>
        <p>The event you're looking for doesn't exist or has been removed.</p>
        <button onClick={() => navigate('/events')}>Back to Events</button>
      </div>
    );
  }

  const isEventActive = new Date(event.event_date + 'T' + (event.event_time || '00:00:00')) > new Date();
  const isPaidEvent = event.is_paid == 1;
  const hasTicketTypes = ticketTypes && ticketTypes.length > 0;
  const showBuyButton = isEventActive && user && isPaidEvent && hasTicketTypes;
  const showRegisterButton = isEventActive && user && !isPaidEvent && !isRegistered;

  return (
    <div className="event-detail-container">
      {/* Navigation */}
      <nav className="event-nav">
        <div className="nav-left">
          <Link to="/" className="nav-brand">
            <span className="brand-icon">🎓</span>
            <span className="brand-name">Campus Vibe</span>
          </Link>
        </div>
        <div className="nav-right">
          <ThemeToggle />
          <button onClick={() => navigate(-1)} className="back-btn">← Back</button>
        </div>
      </nav>

      {/* Header */}
      <div className="event-header">
        <div className="event-header-content">
          <div className="event-category-badge">{event.category}</div>
          <h1 className="event-title">{event.title}</h1>
          <div className="event-meta">
            <span>📅 {event.event_date}</span>
            <span>⏰ {event.event_time || 'TBD'}</span>
            <span>📍 {event.venue || 'TBD'}</span>
          </div>
          <div className="event-stats">
            <div className="stat-item">
              <span className="stat-value">{event.capacity || 0}</span>
              <span className="stat-label">Total Capacity</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{event.booked_seats || 0}</span>
              <span className="stat-label">Booked</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{purchasedTickets.length}</span>
              <span className="stat-label">Your Tickets</span>
            </div>
          </div>
        </div>
      </div>

      {/* Countdown Timer */}
      {timeLeft && timeLeft !== 'Event Started' && (
        <div className="countdown-banner">
          <span>⏱️ Event starts in: {timeLeft}</span>
        </div>
      )}

      {/* Message */}
      {registrationMessage && (
        <div className={`message-banner ${messageType}`}>
          {registrationMessage}
        </div>
      )}

      {/* Main Content */}
      <div className="event-main-content">
        <div className="event-left-column">
          <div className="tabs">
            <button
              className={`tab-btn ${activeTab === 'details' ? 'active' : ''}`}
              onClick={() => setActiveTab('details')}
            >
              📋 Details
            </button>
            {subEvents.length > 0 && (
              <button
                className={`tab-btn ${activeTab === 'sub-events' ? 'active' : ''}`}
                onClick={() => setActiveTab('sub-events')}
              >
                🎯 Sub-Events ({subEvents.length})
              </button>
            )}
            <button
              className={`tab-btn ${activeTab === 'my-tickets' ? 'active' : ''}`}
              onClick={() => setActiveTab('my-tickets')}
            >
              🎫 My Tickets ({purchasedTickets.length})
            </button>
          </div>

          <div className="tab-content">
            {activeTab === 'details' && (
              <div className="details-tab">
                {/* QR Code Section - Show if registered */}
                {isRegistered && (
                  <div className="qr-section">
                    <div className="qr-header">
                      <div>
                        <h3>🎟️ Entry Pass</h3>
                        <p>Show this QR at the entrance</p>
                        {ticketData && (
                          <p className="ticket-id">Ticket #{String(ticketData.id || ticketData.ticket_code).padStart(6, '0')}</p>
                        )}
                      </div>
                    </div>
                    <div className="qr-container">
                      <div className="qr-wrapper">
                        <QRCodeSVG value={qrValue || 'registered'} size={180} />
                      </div>
                      <div className="qr-status">
                        <span className="status-badge unlocked">✅ Unlocked</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* ✅ FOR PAID EVENTS - Show Ticket Purchase Section */}
                {isPaidEvent && hasTicketTypes && (
                  <div className="ticket-types-section">
                    <h3>🎟️ Available Passes</h3>
                    <div className="ticket-types-grid">
                      {ticketTypes.map((type) => (
                        <div key={type.id} className="ticket-type-card">
                          <div className="ticket-type-header">
                            <span className="ticket-type-name">{type.name}</span>
                            <span className="ticket-type-price">₹{type.price}</span>
                          </div>
                          <div className="ticket-type-desc">{type.description}</div>
                          <div className="ticket-type-limit">Max per user: {type.max_purchase_per_user || 5}</div>
                          {type.type && (
                            <div className="ticket-type-badge-type">
                              {type.type === 'daily' && '📅 Daily Pass'}
                              {type.type === 'season' && '🌟 Season Pass'}
                              {type.type === 'vip' && '⭐ VIP Pass'}
                              {type.type === 'general' && '🎫 General Pass'}
                            </div>
                          )}
                          {type.features && type.features.length > 0 && (
                            <div className="ticket-features">
                              {type.features.map((feature, i) => (
                                <span key={i} className="feature-tag">✦ {feature}</span>
                              ))}
                            </div>
                          )}
                          <button
                            className="buy-ticket-btn"
                            onClick={() => {
                              setSelectedTicketType(type);
                              setShowPurchaseModal(true);
                            }}
                            disabled={!isEventActive || !user}
                          >
                            {!user ? 'Login to Buy' : !isEventActive ? 'Event Ended' : 'Buy Now'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ✅ FOR FREE EVENTS - Show Registration Button */}
                {!isPaidEvent && !isRegistered && (
                  <div className="free-registration-section">
                    <h3>🎟️ Free Event Registration</h3>
                    <p>Register for free to get your entry pass</p>
                    <button
                      className="register-btn"
                      onClick={() => setShowRegistrationModal(true)}
                    >
                      Register Now
                    </button>
                  </div>
                )}

                {/* ✅ IF REGISTERED OR PURCHASED - Show message */}
                {isRegistered && (
                  <div className="registered-message">
                    <span>✅ You are registered for this event</span>
                  </div>
                )}

                {/* Event Details */}
                <div className="event-details-grid">
                  <div className="detail-item">
                    <span className="detail-label">Event Title</span>
                    <span className="detail-value">{event.title}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Category</span>
                    <span className="detail-value">{event.category || 'General'}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Date & Time</span>
                    <span className="detail-value">
                      {event.event_date} {event.event_time ? `at ${event.event_time}` : ''}
                    </span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Venue</span>
                    <span className="detail-value">{event.venue || 'TBD'}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Capacity</span>
                    <span className="detail-value">{event.capacity} seats</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Booked</span>
                    <span className="detail-value">{event.booked_seats || 0}</span>
                  </div>
                  {event.organizer_name && (
                    <div className="detail-item full-width">
                      <span className="detail-label">Organizer</span>
                      <span className="detail-value">{event.organizer_name}</span>
                    </div>
                  )}
                  {event.speakers && (
                    <div className="detail-item full-width">
                      <span className="detail-label">Speakers</span>
                      <span className="detail-value">{event.speakers}</span>
                    </div>
                  )}
                  {event.description && (
                    <div className="detail-item full-width">
                      <span className="detail-label">Description</span>
                      <span className="detail-value description-text">{event.description}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'sub-events' && subEvents.length > 0 && (
              <div className="sub-events-tab">
                {subEvents.map((subEvent, index) => (
                  <div key={index} className="sub-event-card">
                    <h4>{subEvent.title}</h4>
                    <p>{subEvent.description}</p>
                    <div className="sub-event-meta">
                      <span>🎟️ Capacity: {subEvent.capacity}</span>
                      {subEvent.start_time && <span>⏰ {subEvent.start_time}</span>}
                      {subEvent.venue && <span>📍 {subEvent.venue}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'my-tickets' && (
              <div className="tickets-tab">
                {purchasedTickets.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon">🎫</div>
                    <p>No tickets purchased yet</p>
                    {isPaidEvent && hasTicketTypes && (
                      <button
                        className="browse-tickets-btn"
                        onClick={() => setActiveTab('details')}
                      >
                        Browse Tickets
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="tickets-grid">
                    {purchasedTickets.map((ticket) => (
                      <div key={ticket.id} className="ticket-card">
                        <div className="ticket-card-header">
                          <span className="ticket-type-badge">{ticket.ticket_type || ticket.type_name || 'General'}</span>
                          <span className={`ticket-status ${ticket.used ? 'used' : 'active'}`}>
                            {ticket.used ? '🔒 Used' : '✅ Active'}
                          </span>
                        </div>
                        <div className="ticket-card-body">
                          <div className="ticket-number"># {ticket.ticket_code || ticket.ticket_number}</div>
                          <div className="ticket-price">💰 ₹{ticket.price || 0}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Column */}
        <div className="event-right-column">
          <div className="quick-info-card">
            <h4>ℹ️ Quick Info</h4>
            <div className="info-item">
              <span>Visibility:</span>
              <span className="info-value">{event.visibility || 'Public'}</span>
            </div>
            <div className="info-item">
              <span>Status:</span>
              <span className={`info-value ${isEventActive ? 'active' : 'ended'}`}>
                {isEventActive ? '🟢 Active' : '🔴 Ended'}
              </span>
            </div>
            <div className="info-item">
              <span>Event Type:</span>
              <span className="info-value">{isPaidEvent ? '💰 Paid' : '🆓 Free'}</span>
            </div>
            {event.organizer_name && (
              <div className="info-item">
                <span>Organizer:</span>
                <span className="info-value">{event.organizer_name}</span>
              </div>
            )}
          </div>

          <div className="summary-card">
            <h4>📊 Summary</h4>
            <div className="summary-item">
              <span>Total Capacity</span>
              <span>{event.capacity || 0}</span>
            </div>
            <div className="summary-item">
              <span>Booked Seats</span>
              <span>{event.booked_seats || 0}</span>
            </div>
            <div className="summary-item">
              <span>Available</span>
              <span>{event.capacity - (event.booked_seats || 0)}</span>
            </div>
            <div className="summary-item">
              <span>Your Tickets</span>
              <span>{purchasedTickets.length}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Registration Modal (for free events) */}
      {showRegistrationModal && (
        <div className="modal-overlay">
          <div className="modal-content registration-modal">
            <button className="modal-close" onClick={() => setShowRegistrationModal(false)}>✕</button>
            <h2 className="modal-title">🎟️ Register for {event?.title}</h2>
            <form onSubmit={handleRegistration}>
              <div className="form-group">
                <label>Full Name</label>
                <input
                  type="text"
                  value={attendeeData.name}
                  onChange={(e) => setAttendeeData({ ...attendeeData, name: e.target.value })}
                  required
                  placeholder="Enter your full name"
                />
              </div>
              <div className="form-group">
                <label>Email Address</label>
                <input
                  type="email"
                  value={attendeeData.email}
                  onChange={(e) => setAttendeeData({ ...attendeeData, email: e.target.value })}
                  required
                  placeholder="Enter your email"
                />
              </div>
              <button type="submit" className="confirm-register-btn" disabled={registering}>
                {registering ? 'Registering...' : '✅ Confirm Registration'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Purchase Modal (for paid events) */}
      {showPurchaseModal && selectedTicketType && (
        <div className="modal-overlay">
          <div className="modal-content purchase-modal">
            <button className="modal-close" onClick={() => {
              setShowPurchaseModal(false);
              setSelectedTicketType(null);
              setSelectedDate(null);
              setSelectedPassCount(1);
            }}>✕</button>
            
            <h2 className="modal-title">💳 Purchase Tickets</h2>
            
            <div className="purchase-details">
              <div className="purchase-row">
                <span>Ticket Type:</span>
                <span className="purchase-value">{selectedTicketType.name}</span>
              </div>
              <div className="purchase-row">
                <span>Price:</span>
                <span className="purchase-price">₹{selectedTicketType.price}</span>
              </div>
              
              {selectedTicketType.type === 'daily' && (
                <div className="date-picker-group">
                  <label>Select Date:</label>
                  <input
                    type="date"
                    value={selectedDate || ''}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    min={event?.event_date}
                    max={event?.end_date || event?.event_date}
                    className="date-picker"
                  />
                </div>
              )}
              
              <div className="quantity-group">
                <label>Quantity:</label>
                <div className="quantity-controls">
                  <button
                    className="qty-btn"
                    onClick={() => setSelectedPassCount(Math.max(1, selectedPassCount - 1))}
                  >-</button>
                  <span className="qty-value">{selectedPassCount}</span>
                  <button
                    className="qty-btn"
                    onClick={() => setSelectedPassCount(Math.min(
                      selectedTicketType?.max_purchase_per_user || 5,
                      selectedPassCount + 1
                    ))}
                  >+</button>
                  <span className="qty-limit">
                    Max: {selectedTicketType?.max_purchase_per_user || 5}
                  </span>
                </div>
              </div>
              
              <div className="purchase-total">
                <span>Total:</span>
                <span className="total-amount">₹{selectedTicketType.price * selectedPassCount}</span>
              </div>
            </div>
            
            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => {
                setShowPurchaseModal(false);
                setSelectedTicketType(null);
              }}>Cancel</button>
              <button
                className="purchase-btn"
                onClick={handlePurchase}
                disabled={paymentProcessing}
              >
                {paymentProcessing ? 'Processing...' : '💳 Pay Now'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        /* All your CSS styles here */
        .event-detail-container {
          min-height: 100vh;
          background: linear-gradient(145deg, #0b0d1a 0%, #14182b 50%, #0f1222 100%);
          padding: 20px;
          font-family: 'Inter', -apple-system, sans-serif;
          color: #f0f2fa;
        }
        .event-nav {
          max-width: 1200px;
          margin: 0 auto 20px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px 24px;
          background: rgba(20, 25, 45, 0.7);
          backdrop-filter: blur(20px);
          border-radius: 16px;
          border: 1px solid rgba(255, 255, 255, 0.04);
        }
        .nav-left { display: flex; align-items: center; gap: 12px; }
        .nav-brand { display: flex; align-items: center; gap: 10px; text-decoration: none; color: #f0f2fa; }
        .brand-icon { font-size: 24px; }
        .brand-name { font-size: 18px; font-weight: 700; }
        .nav-right { display: flex; align-items: center; gap: 12px; }
        .back-btn { padding: 8px 16px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.08); background: transparent; color: #f0f2fa; font-weight: 600; font-size: 13px; cursor: pointer; transition: all 0.3s ease; }
        .back-btn:hover { border-color: #6C5CE7; background: rgba(108,92,231,0.08); }
        
        .event-header {
          max-width: 1200px;
          margin: 0 auto 24px;
          background: rgba(20, 25, 45, 0.7);
          backdrop-filter: blur(24px);
          border-radius: 24px;
          padding: 32px 40px;
          border: 1px solid rgba(255, 255, 255, 0.04);
          box-shadow: 0 8px 40px rgba(0, 0, 0, 0.4);
        }
        .event-category-badge { display: inline-block; padding: 4px 16px; border-radius: 50px; background: rgba(108,92,231,0.15); color: #a29bfe; font-size: 12px; font-weight: 600; margin-bottom: 12px; }
        .event-title { font-size: 32px; font-weight: 800; margin: 0 0 12px 0; background: linear-gradient(135deg, #ffffff, #b3b8ff); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
        .event-meta { display: flex; gap: 24px; flex-wrap: wrap; color: #8a8fbf; font-size: 14px; margin-bottom: 16px; }
        .event-stats { display: flex; gap: 40px; }
        .stat-item { display: flex; flex-direction: column; }
        .stat-value { font-size: 22px; font-weight: 700; color: #f0f2fa; }
        .stat-label { font-size: 12px; color: #8a8fbf; text-transform: uppercase; letter-spacing: 0.5px; }
        
        .countdown-banner { max-width: 1200px; margin: 0 auto 16px; padding: 12px 20px; border-radius: 12px; background: rgba(253,203,110,0.08); border: 1px solid rgba(253,203,110,0.12); color: #fdcb6e; font-weight: 600; text-align: center; }
        .message-banner { max-width: 1200px; margin: 0 auto 16px; padding: 12px 20px; border-radius: 12px; text-align: center; font-weight: 500; }
        .message-banner.success { background: rgba(0,184,148,0.08); color: #55efc4; border: 1px solid rgba(0,184,148,0.12); }
        .message-banner.error { background: rgba(255,107,107,0.08); color: #ff6b6b; border: 1px solid rgba(255,107,107,0.12); }
        
        .event-main-content { max-width: 1200px; margin: 0 auto; display: grid; grid-template-columns: 2fr 1fr; gap: 24px; }
        .event-left-column { background: rgba(18,22,45,0.55); backdrop-filter: blur(28px); border-radius: 24px; padding: 28px; border: 1px solid rgba(255,255,255,0.03); }
        .event-right-column { display: flex; flex-direction: column; gap: 20px; }
        
        .tabs { display: flex; gap: 8px; margin-bottom: 24px; border-bottom: 1px solid rgba(255,255,255,0.04); padding-bottom: 12px; }
        .tab-btn { padding: 10px 20px; border: none; background: transparent; color: #8a8fbf; font-size: 14px; font-weight: 600; cursor: pointer; border-radius: 10px; transition: all 0.3s ease; }
        .tab-btn:hover { color: #f0f2fa; background: rgba(255,255,255,0.04); }
        .tab-btn.active { color: #f0f2fa; background: rgba(108,92,231,0.12); }
        
        .qr-section { background: rgba(255,255,255,0.03); border-radius: 16px; padding: 20px; margin-bottom: 24px; border: 1px solid rgba(255,255,255,0.04); }
        .qr-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
        .qr-header h3 { font-size: 16px; font-weight: 700; color: #f0f2fa; }
        .qr-header p { font-size: 13px; color: #8a8fbf; }
        .ticket-id { font-size: 12px; color: #55efc4; margin-top: 4px; }
        .qr-container { display: flex; flex-direction: column; align-items: center; gap: 12px; }
        .qr-wrapper { padding: 16px; background: white; border-radius: 12px; }
        .qr-status .status-badge { padding: 4px 16px; border-radius: 50px; font-size: 12px; font-weight: 600; }
        .status-badge.unlocked { background: rgba(0,184,148,0.12); color: #55efc4; }
        
        .ticket-types-section { margin-bottom: 24px; }
        .ticket-types-section h3 { font-size: 18px; font-weight: 700; color: #f0f2fa; margin-bottom: 16px; }
        .ticket-types-grid { display: grid; gap: 16px; }
        .ticket-type-card { background: rgba(255,255,255,0.03); border-radius: 16px; padding: 20px; border: 1px solid rgba(255,255,255,0.04); transition: all 0.3s ease; }
        .ticket-type-card:hover { border-color: rgba(108,92,231,0.3); transform: translateY(-2px); }
        .ticket-type-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
        .ticket-type-name { font-size: 16px; font-weight: 600; color: #f0f2fa; }
        .ticket-type-price { font-size: 20px; font-weight: 700; color: #55efc4; }
        .ticket-type-desc { font-size: 13px; color: #8a8fbf; margin-bottom: 4px; }
        .ticket-type-limit { font-size: 12px; color: #fdcb6e; margin-bottom: 8px; }
        .ticket-type-badge-type { display: inline-block; padding: 2px 12px; border-radius: 50px; font-size: 11px; font-weight: 600; background: rgba(108,92,231,0.08); color: #a29bfe; margin-bottom: 8px; }
        .ticket-features { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 12px; }
        .feature-tag { padding: 2px 10px; border-radius: 12px; font-size: 11px; background: rgba(108,92,231,0.08); color: #a29bfe; }
        .buy-ticket-btn { width: 100%; padding: 10px; border: none; border-radius: 10px; background: linear-gradient(135deg, #6C5CE7, #A29BFE); color: white; font-weight: 600; font-size: 14px; cursor: pointer; transition: all 0.3s ease; }
        .buy-ticket-btn:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 4px 20px rgba(108,92,231,0.3); }
        .buy-ticket-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        
        .free-registration-section { background: rgba(0,184,148,0.05); border-radius: 16px; padding: 20px; text-align: center; border: 1px solid rgba(0,184,148,0.1); margin-bottom: 24px; }
        .free-registration-section h3 { font-size: 18px; font-weight: 700; color: #f0f2fa; margin-bottom: 8px; }
        .free-registration-section p { font-size: 14px; color: #8a8fbf; margin-bottom: 16px; }
        .register-btn { padding: 12px 32px; border: none; border-radius: 10px; background: linear-gradient(135deg, #55efc4, #00B894); color: white; font-weight: 600; font-size: 15px; cursor: pointer; transition: all 0.3s ease; }
        .register-btn:hover { transform: translateY(-2px); box-shadow: 0 4px 20px rgba(0,184,148,0.3); }
        
        .registered-message { background: rgba(0,184,148,0.08); border: 1px solid rgba(0,184,148,0.12); border-radius: 10px; padding: 12px 16px; text-align: center; color: #55efc4; margin-bottom: 20px; }
        
        .event-details-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
        .detail-item { display: flex; flex-direction: column; gap: 4px; }
        .detail-item.full-width { grid-column: span 2; }
        .detail-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; color: #8a8fbf; font-weight: 600; }
        .detail-value { font-size: 15px; color: #f0f2fa; font-weight: 500; }
        .description-text { line-height: 1.6; font-weight: 400; }
        
        .quick-info-card, .summary-card { background: rgba(18,22,45,0.55); backdrop-filter: blur(28px); border-radius: 24px; padding: 20px; border: 1px solid rgba(255,255,255,0.03); }
        .quick-info-card h4, .summary-card h4 { color: #f0f2fa; font-size: 16px; margin: 0 0 12px 0; }
        .info-item, .summary-item { display: flex; justify-content: space-between; padding: 8px 0; color: #8a8fbf; font-size: 14px; border-bottom: 1px solid rgba(255,255,255,0.04); }
        .info-item:last-child, .summary-item:last-child { border-bottom: none; }
        .info-value { color: #f0f2fa; }
        .info-value.active { color: #55efc4; }
        .info-value.ended { color: #ff6b6b; }
        .summary-item span:last-child { color: #f0f2fa; font-weight: 600; }
        
        .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.7); backdrop-filter: blur(16px); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 20px; animation: fadeIn 0.3s ease; }
        .modal-content { background: rgba(20,25,45,0.95); border-radius: 24px; padding: 32px; max-width: 480px; width: 100%; max-height: 90vh; overflow-y: auto; border: 1px solid rgba(255,255,255,0.04); position: relative; animation: scaleIn 0.3s ease; }
        .modal-close { position: absolute; top: 16px; right: 20px; background: none; border: none; color: #8a8fbf; font-size: 24px; cursor: pointer; transition: all 0.3s ease; }
        .modal-close:hover { color: #f0f2fa; transform: rotate(90deg); }
        .modal-title { font-size: 22px; font-weight: 700; color: #f0f2fa; margin: 0 0 24px 0; text-align: center; }
        
        .form-group { margin-bottom: 16px; }
        .form-group label { display: block; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; color: #8a8fbf; font-weight: 600; margin-bottom: 6px; }
        .form-group input { width: 100%; padding: 12px 16px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.08); background: rgba(255,255,255,0.04); color: #f0f2fa; font-size: 14px; outline: none; transition: all 0.3s ease; }
        .form-group input:focus { border-color: #6C5CE7; box-shadow: 0 0 0 4px rgba(108,92,231,0.1); }
        .confirm-register-btn { width: 100%; padding: 14px; border: none; border-radius: 10px; background: linear-gradient(135deg, #6C5CE7, #A29BFE); color: white; font-weight: 700; font-size: 16px; cursor: pointer; transition: all 0.3s ease; margin-top: 8px; }
        .confirm-register-btn:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 4px 20px rgba(108,92,231,0.3); }
        .confirm-register-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        
        .purchase-row { display: flex; justify-content: space-between; padding: 8px 0; color: #b3b8ff; font-size: 14px; border-bottom: 1px solid rgba(255,255,255,0.04); }
        .purchase-value { color: #f0f2fa; font-weight: 500; }
        .purchase-price { color: #55efc4; font-weight: 700; }
        .date-picker-group { margin: 12px 0; }
        .date-picker-group label { color: #8a8fbf; font-size: 13px; display: block; margin-bottom: 4px; }
        .date-picker { width: 100%; padding: 10px 14px; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); border-radius: 10px; color: #f0f2fa; font-size: 14px; outline: none; transition: all 0.3s ease; }
        .date-picker:focus { border-color: #6C5CE7; box-shadow: 0 0 0 4px rgba(108,92,231,0.1); }
        .quantity-group { margin: 12px 0; }
        .quantity-group label { color: #8a8fbf; font-size: 13px; display: block; margin-bottom: 4px; }
        .quantity-controls { display: flex; align-items: center; gap: 12px; }
        .qty-btn { width: 32px; height: 32px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.08); background: transparent; color: #f0f2fa; font-size: 18px; cursor: pointer; transition: all 0.3s ease; }
        .qty-btn:hover { border-color: #6C5CE7; background: rgba(108,92,231,0.1); }
        .qty-value { font-size: 18px; font-weight: 700; color: #f0f2fa; min-width: 40px; text-align: center; }
        .qty-limit { font-size: 12px; color: #fdcb6e; margin-left: 8px; }
        .purchase-total { display: flex; justify-content: space-between; padding: 12px 0; border-top: 2px solid rgba(255,255,255,0.08); margin-top: 12px; font-size: 18px; font-weight: 700; color: #f0f2fa; }
        .total-amount { color: #55efc4; font-size: 22px; }
        .modal-actions { display: flex; gap: 12px; }
        .cancel-btn { flex: 1; padding: 12px; border: 1px solid rgba(255,255,255,0.06); border-radius: 10px; background: transparent; color: #8a8fbf; font-weight: 600; cursor: pointer; transition: all 0.3s ease; }
        .cancel-btn:hover { border-color: rgba(255,255,255,0.15); color: #f0f2fa; }
        .purchase-btn { flex: 2; padding: 12px; border: none; border-radius: 10px; background: linear-gradient(135deg, #6C5CE7, #A29BFE); color: white; font-weight: 700; cursor: pointer; transition: all 0.3s ease; }
        .purchase-btn:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 4px 20px rgba(108,92,231,0.3); }
        .purchase-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        
        .empty-state { text-align: center; padding: 60px 20px; color: #8a8fbf; }
        .empty-icon { font-size: 64px; margin-bottom: 16px; }
        .browse-tickets-btn { margin-top: 16px; padding: 10px 24px; border: none; border-radius: 10px; background: linear-gradient(135deg, #6C5CE7, #A29BFE); color: white; font-weight: 600; cursor: pointer; transition: all 0.3s ease; }
        
        .tickets-grid { display: grid; gap: 16px; }
        .ticket-card { background: rgba(255,255,255,0.03); border-radius: 16px; padding: 16px; border: 1px solid rgba(255,255,255,0.04); transition: all 0.3s ease; }
        .ticket-card:hover { border-color: rgba(108,92,231,0.2); transform: translateY(-2px); }
        .ticket-card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
        .ticket-type-badge { padding: 4px 12px; border-radius: 50px; background: rgba(108,92,231,0.12); color: #a29bfe; font-size: 12px; font-weight: 600; text-transform: uppercase; }
        .ticket-status { font-size: 12px; font-weight: 600; }
        .ticket-status.active { color: #55efc4; }
        .ticket-status.used { color: #8a8fbf; }
        .ticket-number { font-size: 14px; font-weight: 600; color: #f0f2fa; }
        .ticket-price { font-size: 16px; font-weight: 700; color: #55efc4; }
        
        .loading-container { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; background: linear-gradient(145deg, #0b0d1a 0%, #14182b 50%, #0f1222 100%); color: #8a8fbf; gap: 16px; }
        .loading-spinner { width: 40px; height: 40px; border: 4px solid rgba(255,255,255,0.04); border-top: 4px solid #6C5CE7; border-radius: 50%; animation: spin 0.8s linear infinite; }
        .error-container { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; background: linear-gradient(145deg, #0b0d1a 0%, #14182b 50%, #0f1222 100%); color: #f0f2fa; gap: 16px; }
        .error-container button { padding: 12px 32px; border: none; border-radius: 12px; background: linear-gradient(135deg, #6C5CE7, #A29BFE); color: white; font-weight: 600; cursor: pointer; transition: all 0.3s ease; }
        
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes scaleIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
        
        @media (max-width: 768px) {
          .event-main-content { grid-template-columns: 1fr; }
          .event-header { padding: 20px; }
          .event-title { font-size: 24px; }
          .event-meta { gap: 12px; font-size: 12px; }
          .event-stats { gap: 20px; }
          .stat-value { font-size: 18px; }
          .event-left-column { padding: 16px; }
          .tabs { overflow-x: auto; flex-wrap: nowrap; }
          .tab-btn { font-size: 12px; padding: 8px 14px; white-space: nowrap; }
          .event-details-grid { grid-template-columns: 1fr; }
          .detail-item.full-width { grid-column: span 1; }
          .modal-content { padding: 20px; margin: 10px; }
          .modal-actions { flex-direction: column; }
        }
      `}</style>
    </div>
  );
}