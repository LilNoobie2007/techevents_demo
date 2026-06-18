import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { QRCodeSVG } from 'qrcode.react';
import ThemeToggle from './ThemeToggle';

export default function MyTickets() {
  const [email, setEmail] = useState('');
  const [tickets, setTickets] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  // Check if user is logged in on component mount
  useEffect(() => {
    const loggedInUser = localStorage.getItem('user');
    if (loggedInUser) {
      const parsedUser = JSON.parse(loggedInUser);
      setUser(parsedUser);
      setIsLoggedIn(true);
      // Auto-fetch tickets for logged-in user
      fetchUserTickets(parsedUser.email);
    }
  }, []);

  const fetchUserTickets = async (userEmail) => {
    setLoading(true);
    setHasSearched(true);
    try {
      const response = await axios.post('http://localhost/techevents_demo/backend/get_my_tickets.php', { 
        email: userEmail 
      });
      if (response.data.status === 'success') {
        setTickets(response.data.tickets);
        if (response.data.tickets.length === 0) {
          setMessage("🎫 You haven't registered for any events yet.");
        }
      } else {
        setMessage(response.data.message || "Failed to retrieve tickets.");
        setTickets([]);
      }
    } catch (error) {
      setMessage("❌ Failed to connect to the server.");
      setTickets([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setMessage("📧 Please enter your email address.");
      return;
    }
    setLoading(true);
    setMessage('');
    setHasSearched(true);
    try {
      const response = await axios.post('http://localhost/techevents_demo/backend/get_my_tickets.php', { 
        email: email.trim() 
      });
      if (response.data.status === 'success') {
        setTickets(response.data.tickets);
        if (response.data.tickets.length === 0) {
          setMessage("🎫 No tickets found for this email.");
        }
      } else {
        setMessage(response.data.message || "Failed to retrieve tickets.");
        setTickets([]);
      }
    } catch (error) {
      setMessage("❌ Failed to connect to the server.");
      setTickets([]);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    setIsLoggedIn(false);
    setUser(null);
    setTickets([]);
    setHasSearched(false);
    setMessage('');
    navigate('/');
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #F8F9FF 0%, #F0F2FF 100%)',
      display: 'flex',
      flexDirection: 'column',
      fontFamily: "'Inter', -apple-system, sans-serif"
    }}>
      {/* Navigation */}
      <nav style={{
        background: 'rgba(255, 255, 255, 0.85)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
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
          <Link to="/" style={{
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
            e.currentTarget.style.background = 'rgba(108, 99, 255, 0.05)';
            e.currentTarget.style.borderColor = '#6C63FF';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.borderColor = 'rgba(108, 99, 255, 0.15)';
          }}>
            🏠 Home
          </Link>
          {isLoggedIn && (
            <button
              onClick={handleLogout}
              style={{
                padding: '10px 20px',
                borderRadius: '12px',
                fontWeight: 600,
                fontSize: '14px',
                textDecoration: 'none',
                color: '#FF6B6B',
                background: 'transparent',
                border: '2px solid rgba(255,107,107,0.2)',
                transition: 'all 0.3s ease',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255,107,107,0.05)';
                e.currentTarget.style.borderColor = '#FF6B6B';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.borderColor = 'rgba(255,107,107,0.2)';
              }}>
              🚪 Logout
            </button>
          )}
        </div>
      </nav>

      {/* Main Content */}
      <div style={{
        flex: 1,
        padding: '60px 48px',
        maxWidth: '900px',
        margin: '0 auto',
        width: '100%'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '48px' }}>
          <div style={{
            width: '80px',
            height: '80px',
            background: 'linear-gradient(135deg, #6C63FF, #8B83FF)',
            borderRadius: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '36px',
            margin: '0 auto 16px',
            boxShadow: '0 8px 30px rgba(108, 99, 255, 0.25)'
          }}>🎫</div>
          <h1 style={{
            fontSize: '36px',
            fontWeight: 800,
            color: '#1A1A2E',
            marginBottom: '8px'
          }}>My Tickets</h1>
          <p style={{ color: '#8A8AA8', fontSize: '16px' }}>
            {isLoggedIn 
              ? `Welcome back, ${user?.name || 'User'}! Here are your tickets.` 
              : 'Enter your email to view all your event passes'}
          </p>
          {isLoggedIn && (
            <div style={{
              display: 'inline-block',
              marginTop: '8px',
              padding: '6px 16px',
              borderRadius: '50px',
              background: 'rgba(108,99,255,0.08)',
              color: '#6C63FF',
              fontSize: '13px',
              fontWeight: 600
            }}>
              ✓ Signed in as {user?.email}
            </div>
          )}
        </div>

        {/* Search Form - Only show if not logged in */}
        {!isLoggedIn && (
          <div style={{
            background: 'white',
            borderRadius: '24px',
            padding: '32px',
            boxShadow: '0 4px 20px rgba(108, 99, 255, 0.06)',
            border: '1px solid rgba(108, 99, 255, 0.06)',
            marginBottom: '40px'
          }}>
            <form onSubmit={handleSearch} style={{
              display: 'flex',
              gap: '16px',
              flexWrap: 'wrap'
            }}>
              <input
                type="email"
                placeholder="Enter your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={{
                  flex: 1,
                  padding: '16px 20px',
                  background: '#F8F9FF',
                  border: '2px solid rgba(108, 99, 255, 0.08)',
                  borderRadius: '14px',
                  fontSize: '15px',
                  color: '#1A1A2E',
                  transition: 'all 0.2s ease',
                  outline: 'none',
                  fontWeight: 500,
                  minWidth: '200px'
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = '#6C63FF';
                  e.currentTarget.style.boxShadow = '0 0 0 4px rgba(108, 99, 255, 0.08)';
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(108, 99, 255, 0.08)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              />
              <button
                type="submit"
                disabled={loading}
                style={{
                  padding: '16px 40px',
                  borderRadius: '14px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #6C63FF, #8B83FF)',
                  color: 'white',
                  fontWeight: 700,
                  fontSize: '15px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  transition: 'all 0.3s ease',
                  boxShadow: '0 4px 20px rgba(108, 99, 255, 0.3)',
                  opacity: loading ? 0.6 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
                onMouseEnter={(e) => {
                  if (!loading) {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 8px 30px rgba(108, 99, 255, 0.4)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!loading) {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 4px 20px rgba(108, 99, 255, 0.3)';
                  }
                }}
              >
                {loading ? 'Searching...' : '🔍 Find Tickets'}
              </button>
            </form>

            <div style={{
              marginTop: '16px',
              textAlign: 'center',
              color: '#8A8AA8',
              fontSize: '13px'
            }}>
              <span>Already have an account? </span>
              <Link to="/login" style={{
                color: '#6C63FF',
                textDecoration: 'none',
                fontWeight: 600
              }}
              onMouseEnter={(e) => e.currentTarget.style.color = '#4A3FF5'}
              onMouseLeave={(e) => e.currentTarget.style.color = '#6C63FF'}>
                Sign in
              </Link>
              <span style={{ margin: '0 4px' }}>or</span>
              <Link to="/signup" style={{
                color: '#6C63FF',
                textDecoration: 'none',
                fontWeight: 600
              }}
              onMouseEnter={(e) => e.currentTarget.style.color = '#4A3FF5'}
              onMouseLeave={(e) => e.currentTarget.style.color = '#6C63FF'}>
                Create an account
              </Link>
            </div>
          </div>
        )}

        {/* Message Display */}
        {message && (
          <div style={{
            marginBottom: '24px',
            padding: '16px 20px',
            background: message.includes('✅') ? 'rgba(0,210,160,0.08)' : 
                         message.includes('🎫') ? 'rgba(255,179,71,0.08)' : 
                         message.includes('📧') ? 'rgba(108,99,255,0.08)' :
                         'rgba(255,107,107,0.08)',
            borderRadius: '14px',
            color: message.includes('✅') ? '#00D2A0' : 
                   message.includes('🎫') ? '#FFB347' : 
                   message.includes('📧') ? '#6C63FF' :
                   '#FF6B6B',
            textAlign: 'center',
            fontSize: '14px',
            fontWeight: 500,
            border: `1px solid ${message.includes('✅') ? 'rgba(0,210,160,0.1)' : 
                                  message.includes('🎫') ? 'rgba(255,179,71,0.1)' : 
                                  message.includes('📧') ? 'rgba(108,99,255,0.1)' :
                                  'rgba(255,107,107,0.1)'}`
          }}>
            {message}
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div style={{
            textAlign: 'center',
            padding: '60px 20px',
            color: '#8A8AA8'
          }}>
            <div style={{
              width: '48px',
              height: '48px',
              border: '4px solid rgba(108,99,255,0.1)',
              borderTop: '4px solid #6C63FF',
              borderRadius: '50%',
              margin: '0 auto 16px',
              animation: 'spin 0.8s linear infinite'
            }}></div>
            <p>Loading your tickets...</p>
          </div>
        )}

        {/* Tickets List */}
        {!loading && tickets.length > 0 && (
          <div style={{
            display: 'grid',
            gap: '20px',
            animation: 'fadeInUp 0.5s ease'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '8px',
              flexWrap: 'wrap',
              gap: '12px'
            }}>
              <h2 style={{
                fontSize: '20px',
                fontWeight: 700,
                color: '#1A1A2E',
                margin: 0
              }}>
                🎟️ Your Passes ({tickets.length})
              </h2>
              {isLoggedIn && (
                <Link to="/" style={{
                  padding: '8px 20px',
                  borderRadius: '12px',
                  fontWeight: 600,
                  fontSize: '13px',
                  textDecoration: 'none',
                  color: 'white',
                  background: 'linear-gradient(135deg, #6C63FF, #8B83FF)',
                  boxShadow: '0 4px 15px rgba(108, 99, 255, 0.2)',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 8px 25px rgba(108, 99, 255, 0.3)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 4px 15px rgba(108, 99, 255, 0.2)';
                }}>
                  📅 Browse Events
                </Link>
              )}
            </div>

            {tickets.map((ticket, index) => (
              <div key={index} style={{
                background: 'white',
                borderRadius: '20px',
                padding: '24px',
                border: '1px solid rgba(108, 99, 255, 0.06)',
                display: 'flex',
                gap: '24px',
                alignItems: 'center',
                flexWrap: 'wrap',
                transition: 'all 0.3s ease',
                animation: `fadeInUp 0.5s ease ${index * 0.1}s both`,
                boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateX(4px)';
                e.currentTarget.style.boxShadow = '0 8px 30px rgba(108, 99, 255, 0.08)';
                e.currentTarget.style.borderColor = '#6C63FF';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateX(0)';
                e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.02)';
                e.currentTarget.style.borderColor = 'rgba(108, 99, 255, 0.06)';
              }}>
                <div style={{
                  background: 'white',
                  padding: '12px',
                  borderRadius: '14px',
                  boxShadow: '0 4px 15px rgba(0,0,0,0.06)',
                  border: '2px solid rgba(108, 99, 255, 0.06)',
                  flexShrink: 0
                }}>
                  <QRCodeSVG
                    value={`TICKET-ID: ${ticket.id} | GUEST: ${ticket.name} | EVENT-ID: ${ticket.event_id}`}
                    size={120}
                  />
                </div>
                <div style={{ flex: 1, minWidth: '150px' }}>
                  <div style={{
                    display: 'inline-block',
                    padding: '4px 14px',
                    borderRadius: '50px',
                    fontSize: '11px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    background: 'rgba(108,99,255,0.08)',
                    color: '#6C63FF',
                    marginBottom: '8px'
                  }}>
                    ✓ Verified
                  </div>
                  <h3 style={{
                    fontSize: '20px',
                    fontWeight: 700,
                    color: '#1A1A2E',
                    marginBottom: '4px'
                  }}>{ticket.event_title}</h3>
                  <p style={{
                    color: '#4A4A6A',
                    fontSize: '15px',
                    marginBottom: '4px'
                  }}>
                    <strong>Guest:</strong> {ticket.name}
                  </p>
                  <p style={{
                    color: '#8A8AA8',
                    fontSize: '14px'
                  }}>
                    🎟️ Pass #{ticket.id}
                  </p>
                </div>
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-end',
                  gap: '4px'
                }}>
                  <div style={{
                    padding: '6px 16px',
                    borderRadius: '12px',
                    background: 'rgba(0,210,160,0.08)',
                    color: '#00D2A0',
                    fontWeight: 600,
                    fontSize: '13px'
                  }}>
                    ✅ Active
                  </div>
                  <span style={{
                    fontSize: '11px',
                    color: '#8A8AA8'
                  }}>
                    Valid Entry Pass
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* No Tickets Found */}
        {!loading && hasSearched && tickets.length === 0 && !message && (
          <div style={{
            textAlign: 'center',
            padding: '80px 20px',
            background: 'white',
            borderRadius: '24px',
            border: '1px solid rgba(108, 99, 255, 0.06)',
            boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
          }}>
            <div style={{ fontSize: '64px', marginBottom: '16px' }}>🎫</div>
            <h3 style={{ color: '#4A4A6A', marginBottom: '8px', fontSize: '24px', fontWeight: 700 }}>
              No tickets found
            </h3>
            <p style={{ color: '#8A8AA8', marginBottom: '24px' }}>
              {isLoggedIn 
                ? "You haven't registered for any events yet." 
                : "Try checking your email address or book a new event"}
            </p>
            <Link to="/" style={{
              padding: '12px 32px',
              borderRadius: '14px',
              fontWeight: 600,
              fontSize: '15px',
              textDecoration: 'none',
              color: 'white',
              background: 'linear-gradient(135deg, #6C63FF, #8B83FF)',
              boxShadow: '0 4px 20px rgba(108, 99, 255, 0.3)',
              transition: 'all 0.3s ease',
              display: 'inline-block'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 8px 30px rgba(108, 99, 255, 0.4)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 20px rgba(108, 99, 255, 0.3)';
            }}>
              📅 Browse Events
            </Link>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer style={{
        background: '#1A1A2E',
        color: 'white',
        padding: '40px 48px 24px',
        marginTop: '40px'
      }}>
        <div style={{
          maxWidth: '1280px',
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '20px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              background: 'linear-gradient(135deg, #6C63FF, #8B83FF)',
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '18px',
              color: 'white',
              fontWeight: 800
            }}>T</div>
            <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: '14px' }}>
              © 2024 Tech Events
            </span>
          </div>
          <div style={{ display: 'flex', gap: '24px' }}>
            <a href="#" style={{ color: 'rgba(255,255,255,0.4)', textDecoration: 'none', fontSize: '13px', transition: 'color 0.2s' }}
              onMouseEnter={(e) => e.currentTarget.style.color = 'white'}
              onMouseLeave={(e) => e.currentTarget.style.color = 'rgba(255,255,255,0.4)'}>
              Privacy
            </a>
            <a href="#" style={{ color: 'rgba(255,255,255,0.4)', textDecoration: 'none', fontSize: '13px', transition: 'color 0.2s' }}
              onMouseEnter={(e) => e.currentTarget.style.color = 'white'}
              onMouseLeave={(e) => e.currentTarget.style.color = 'rgba(255,255,255,0.4)'}>
              Terms
            </a>
            <a href="#" style={{ color: 'rgba(255,255,255,0.4)', textDecoration: 'none', fontSize: '13px', transition: 'color 0.2s' }}
              onMouseEnter={(e) => e.currentTarget.style.color = 'white'}
              onMouseLeave={(e) => e.currentTarget.style.color = 'rgba(255,255,255,0.4)'}>
              Support
            </a>
          </div>
        </div>
        <div style={{
          textAlign: 'center',
          marginTop: '20px',
          paddingTop: '16px',
          borderTop: '1px solid rgba(255,255,255,0.04)',
          fontSize: '12px',
          color: 'rgba(255,255,255,0.2)'
        }}>
          Need help? Contact us at{' '}
          <a href="mailto:makwanakevin25@gmail.com" style={{
            color: '#8B83FF',
            textDecoration: 'none',
            transition: 'color 0.2s'
          }}
          onMouseEnter={(e) => e.currentTarget.style.color = 'white'}
          onMouseLeave={(e) => e.currentTarget.style.color = '#8B83FF'}>
            makwanakevin25@gmail.com
          </a>
        </div>
      </footer>

      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}