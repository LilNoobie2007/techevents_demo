// src/components/TicketBooking.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { QRCodeSVG } from 'qrcode.react';

const API_BASE_URL = 'http://localhost/techevents_demo/backend/api';

export default function TicketBooking({ eventId, onClose }) {
  const [ticketTypes, setTicketTypes] = useState([]);
  const [selectedTicketType, setSelectedTicketType] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [step, setStep] = useState(1); // 1: Select, 2: Payment, 3: Confirmation
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [qrCodeData, setQrCodeData] = useState('');
  const [user, setUser] = useState(null);

  useEffect(() => {
    const loggedInUser = localStorage.getItem('user');
    if (loggedInUser) {
      const parsedUser = JSON.parse(loggedInUser);
      setUser(parsedUser);
      setName(parsedUser.name || '');
      setEmail(parsedUser.email || '');
    }
    fetchTicketTypes();
  }, [eventId]);

  const fetchTicketTypes = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/events/manage_ticket_types.php?action=get&event_id=${eventId}`);
      if (response.data.status === 'success') {
        setTicketTypes(response.data.ticket_types || []);
      }
    } catch (error) {
      console.error('Error fetching ticket types:', error);
    }
  };

  const handleBooking = async () => {
    if (!name || !email) {
      setMessage('❌ Please fill in your details');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const response = await axios.post(`${API_BASE_URL}/tickets/book_ticket.php`, {
        event_id: eventId,
        ticket_type_id: selectedTicketType?.id || null,
        name,
        email,
        phone,
        quantity,
        user_id: user?.id || null
      });

      if (response.data.status === 'success') {
        setBooking(response.data);
        if (response.data.total_amount > 0) {
          setStep(2);
        } else {
          // Free event - auto confirm
          await confirmBooking(response.data.booking_id);
        }
      } else {
        setMessage('❌ ' + response.data.message);
      }
    } catch (error) {
      console.error('Booking error:', error);
      setMessage('❌ Failed to book ticket');
    } finally {
      setLoading(false);
    }
  };

  const confirmBooking = async (bookingId) => {
    setLoading(true);
    try {
      const response = await axios.post(`${API_BASE_URL}/payments/process_payment.php`, {
        booking_id: bookingId,
        payment_method: 'free'
      });

      if (response.data.status === 'success') {
        setQrCodeData(response.data.qr_code);
        setStep(3);
        setMessage('✅ Booking confirmed successfully!');
      }
    } catch (error) {
      setMessage('❌ Failed to confirm booking');
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async () => {
    if (!booking) return;
    
    setLoading(true);
    try {
      // Simulate payment processing
      const response = await axios.post(`${API_BASE_URL}/payments/process_payment.php`, {
        booking_id: booking.booking_id,
        payment_method: 'upi'
      });

      if (response.data.status === 'success') {
        setQrCodeData(response.data.qr_code);
        setStep(3);
        setMessage('✅ Payment successful! Your ticket is ready.');
      }
    } catch (error) {
      setMessage('❌ Payment failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getTotalPrice = () => {
    if (!selectedTicketType) return 0;
    return selectedTicketType.price * quantity;
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.7)',
      backdropFilter: 'blur(16px)',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 1000,
      padding: '20px'
    }}>
      <div style={{
        background: 'var(--card-bg)',
        borderRadius: '24px',
        padding: '40px',
        maxWidth: '500px',
        width: '100%',
        maxHeight: '90vh',
        overflowY: 'auto',
        border: '1px solid var(--border-color)',
        boxShadow: 'var(--shadow-xl)'
      }}>
        <button
          onClick={onClose}
          style={{
            float: 'right',
            background: 'none',
            border: 'none',
            fontSize: '24px',
            cursor: 'pointer',
            color: 'var(--text-muted)'
          }}
        >
          ✕
        </button>

        <h2 style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
          🎟️ Book Tickets
        </h2>

        {message && (
          <div style={{
            padding: '12px',
            borderRadius: '8px',
            marginBottom: '16px',
            background: message.includes('✅') ? 'rgba(0,184,148,0.08)' : 'rgba(255,107,107,0.08)',
            color: message.includes('✅') ? '#00B894' : '#FF6B6B',
            textAlign: 'center'
          }}>
            {message}
          </div>
        )}

        {step === 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Ticket Type Selection */}
            {ticketTypes.length > 0 && (
              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>
                  Select Pass Type
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
                  {ticketTypes.map((type) => (
                    <div
                      key={type.id}
                      onClick={() => setSelectedTicketType(type)}
                      style={{
                        padding: '12px 16px',
                        borderRadius: '10px',
                        border: selectedTicketType?.id === type.id ? '2px solid var(--primary)' : '2px solid var(--border-color)',
                        background: selectedTicketType?.id === type.id ? 'var(--bg-active)' : 'var(--bg-input)',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                            {type.name}
                          </div>
                          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                            {type.description}
                          </div>
                        </div>
                        <div style={{ fontWeight: 700, color: 'var(--primary)' }}>
                          ₹{type.price}
                        </div>
                      </div>
                      {type.features && type.features.length > 0 && (
                        <div style={{ display: 'flex', gap: '4px', marginTop: '4px', flexWrap: 'wrap' }}>
                          {type.features.map((feature, i) => (
                            <span key={i} style={{
                              fontSize: '10px',
                              padding: '2px 8px',
                              borderRadius: '50px',
                              background: 'rgba(108,92,231,0.08)',
                              color: '#6C5CE7'
                            }}>
                              ✓ {feature}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity */}
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>
                Quantity
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '4px' }}>
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    border: '2px solid var(--border-color)',
                    background: 'transparent',
                    fontSize: '18px',
                    cursor: 'pointer'
                  }}
                >
                  -
                </button>
                <span style={{ fontSize: '18px', fontWeight: 600, minWidth: '40px', textAlign: 'center' }}>
                  {quantity}
                </span>
                <button
                  onClick={() => setQuantity(quantity + 1)}
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    border: '2px solid var(--border-color)',
                    background: 'transparent',
                    fontSize: '18px',
                    cursor: 'pointer'
                  }}
                >
                  +
                </button>
                {selectedTicketType && selectedTicketType.max_purchase_per_user > 0 && (
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    Max: {selectedTicketType.max_purchase_per_user}
                  </span>
                )}
              </div>
            </div>

            {/* User Details */}
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>
                Full Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  borderRadius: '10px',
                  border: '2px solid var(--border-color)',
                  background: 'var(--bg-input)',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                  outline: 'none',
                  marginTop: '4px'
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>
                Email *
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  borderRadius: '10px',
                  border: '2px solid var(--border-color)',
                  background: 'var(--bg-input)',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                  outline: 'none',
                  marginTop: '4px'
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>
                Phone Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  borderRadius: '10px',
                  border: '2px solid var(--border-color)',
                  background: 'var(--bg-input)',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                  outline: 'none',
                  marginTop: '4px'
                }}
              />
            </div>

            {selectedTicketType && (
              <div style={{
                padding: '16px',
                background: 'var(--bg-hover)',
                borderRadius: '10px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Total Amount</div>
                  <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    ₹{getTotalPrice()}
                  </div>
                </div>
                <button
                  onClick={handleBooking}
                  disabled={loading || !selectedTicketType}
                  style={{
                    padding: '12px 32px',
                    borderRadius: '10px',
                    border: 'none',
                    background: loading || !selectedTicketType ? 'var(--border-color)' : 'var(--primary-gradient)',
                    color: loading || !selectedTicketType ? 'var(--text-muted)' : 'white',
                    fontWeight: 700,
                    fontSize: '15px',
                    cursor: loading || !selectedTicketType ? 'not-allowed' : 'pointer',
                    transition: 'all 0.3s ease',
                    opacity: loading || !selectedTicketType ? 0.6 : 1
                  }}
                >
                  {loading ? 'Processing...' : 'Continue'}
                </button>
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ textAlign: 'center', padding: '20px 0' }}>
              <div style={{ fontSize: '48px', marginBottom: '8px' }}>💳</div>
              <h3 style={{ color: 'var(--text-primary)', marginBottom: '4px' }}>Complete Payment</h3>
              <p style={{ color: 'var(--text-muted)' }}>
                Total Amount: ₹{booking?.total_amount || 0}
              </p>
            </div>

            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '8px'
            }}>
              <button
                onClick={handlePayment}
                disabled={loading}
                style={{
                  padding: '14px',
                  borderRadius: '10px',
                  border: 'none',
                  background: 'var(--primary-gradient)',
                  color: 'white',
                  fontWeight: 700,
                  fontSize: '16px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.6 : 1
                }}
              >
                {loading ? 'Processing...' : 'Pay Now'}
              </button>
              <button
                onClick={() => setStep(1)}
                style={{
                  padding: '12px',
                  borderRadius: '10px',
                  border: '2px solid var(--border-color)',
                  background: 'transparent',
                  color: 'var(--text-secondary)',
                  fontWeight: 600,
                  fontSize: '14px',
                  cursor: 'pointer'
                }}
              >
                ← Go Back
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <div style={{ fontSize: '64px', marginBottom: '8px' }}>🎉</div>
            <h2 style={{ color: '#00B894', marginBottom: '4px' }}>Ticket Confirmed!</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '16px' }}>
              Your ticket has been booked successfully.
            </p>

            {qrCodeData && (
              <div style={{
                padding: '16px',
                background: 'white',
                borderRadius: '12px',
                display: 'inline-block',
                marginBottom: '16px'
              }}>
                <QRCodeSVG value={qrCodeData} size={150} />
              </div>
            )}

            <div style={{
              background: 'var(--bg-hover)',
              padding: '16px',
              borderRadius: '12px',
              marginBottom: '16px'
            }}>
              <p style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                {booking?.ticket_details?.event_title || 'Event'}
              </p>
              <p style={{ color: 'var(--text-secondary)' }}>
                Ticket #{booking?.booking_id}
              </p>
            </div>

            <button
              onClick={onClose}
              style={{
                padding: '12px 32px',
                borderRadius: '10px',
                border: 'none',
                background: 'var(--primary-gradient)',
                color: 'white',
                fontWeight: 700,
                fontSize: '15px',
                cursor: 'pointer'
              }}
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
}