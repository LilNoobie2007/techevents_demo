import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import ThemeToggle from './ThemeToggle';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await axios.post('http://localhost/techevents_demo/backend/login.php', { email, password });
      if (response.data.status === 'success') {
        localStorage.setItem('user', JSON.stringify(response.data.user));
        navigate('/dashboard');
      } else {
        setMessage(response.data.message || 'Invalid credentials.');
      }
    } catch (error) {
      setMessage("Server connection failed.");
    } finally {
      setLoading(false);
    }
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
          <Link to="/signup" style={{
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
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 8px 30px rgba(108, 99, 255, 0.4)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 4px 20px rgba(108, 99, 255, 0.3)';
          }}>
            Sign Up
          </Link>
        </div>
      </nav>

      {/* Login Form */}
      <div style={{
        flex: 1,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '40px 20px'
      }}>
        <div style={{
          background: 'white',
          borderRadius: '32px',
          padding: '48px',
          maxWidth: '440px',
          width: '100%',
          boxShadow: '0 20px 60px rgba(108, 99, 255, 0.1)',
          border: '1px solid rgba(108, 99, 255, 0.06)'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '32px' }}>
            <div style={{
              width: '64px',
              height: '64px',
              background: 'linear-gradient(135deg, #6C63FF, #8B83FF)',
              borderRadius: '20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '28px',
              margin: '0 auto 16px',
              boxShadow: '0 8px 30px rgba(108, 99, 255, 0.25)'
            }}>🔐</div>
            <h1 style={{
              fontSize: '28px',
              fontWeight: 800,
              color: '#1A1A2E',
              marginBottom: '8px'
            }}>Welcome Back</h1>
            <p style={{ color: '#8A8AA8', fontSize: '15px' }}>
              Sign in to manage your events
            </p>
          </div>

          {message && (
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
              {message}
            </div>
          )}

          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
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
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="admin@techevents.com"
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
                  e.currentTarget.style.borderColor = '#6C63FF';
                  e.currentTarget.style.boxShadow = '0 0 0 4px rgba(108, 99, 255, 0.08)';
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(108, 99, 255, 0.08)';
                  e.currentTarget.style.boxShadow = 'none';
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
              }}>Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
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
                    fontWeight: 500,
                    paddingRight: '48px'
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
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: '16px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: '#8A8AA8',
                    cursor: 'pointer',
                    fontSize: '18px',
                    padding: '4px'
                  }}
                >
                  {showPassword ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>
            </div>

            <div style={{
              display: 'flex',
              justifyContent: 'flex-end',
              marginTop: '4px'
            }}>
              <Link to="/forgot-password" style={{
                fontSize: '14px',
                color: '#6C63FF',
                textDecoration: 'none',
                fontWeight: 600,
                transition: 'color 0.2s ease'
              }}
              onMouseEnter={(e) => e.currentTarget.style.color = '#4A3FF5'}
              onMouseLeave={(e) => e.currentTarget.style.color = '#6C63FF'}>
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                padding: '18px',
                borderRadius: '14px',
                border: 'none',
                background: 'linear-gradient(135deg, #6C63FF, #8B83FF)',
                color: 'white',
                fontWeight: 700,
                fontSize: '16px',
                cursor: loading ? 'not-allowed' : 'pointer',
                transition: 'all 0.3s ease',
                boxShadow: '0 4px 20px rgba(108, 99, 255, 0.3)',
                opacity: loading ? 0.6 : 1,
                marginTop: '8px'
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
              {loading ? 'Signing in...' : 'Sign In →'}
            </button>
          </form>

          <p style={{
            textAlign: 'center',
            marginTop: '24px',
            color: '#8A8AA8',
            fontSize: '14px'
          }}>
            Don't have an account?{' '}
            <Link to="/signup" style={{
              color: '#6C63FF',
              textDecoration: 'none',
              fontWeight: 600
            }}
            onMouseEnter={(e) => e.currentTarget.style.color = '#4A3FF5'}
            onMouseLeave={(e) => e.currentTarget.style.color = '#6C63FF'}>
              Create one
            </Link>
          </p>
        </div>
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
      </footer>
    </div>
  );
}