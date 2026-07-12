import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import ThemeToggle from './ThemeToggle';

export default function ForgotPassword() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const calculateStrength = (pass) => {
    let score = 0;
    if (!pass) return 0;
    if (pass.length >= 8) score += 1;
    if (/[A-Z]/.test(pass) && /[a-z]/.test(pass)) score += 1;
    if (/[0-9]/.test(pass)) score += 1;
    if (/[^A-Za-z0-9]/.test(pass)) score += 1;
    return Math.min(score, 4);
  };

  const strengthScore = calculateStrength(newPassword);
  const strengthLabels = ['Weak', 'Fair', 'Good', 'Strong'];
  const strengthColors = ['#FF6B6B', '#FFB347', '#00D2A0', '#6C63FF'];

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      const res = await axios.post('http://localhost/event-management/backend/request_reset_otp.php', { email });
      if (res.data.status === 'success') {
        setMessage("✅ Reset code sent to your email!");
        setStep(2);
      } else {
        setMessage("❌ " + res.data.message);
      }
    } catch (err) {
      setMessage("❌ Server error. Please try again.");
    }
    setLoading(false);
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      const res = await axios.post('http://localhost/event-management/backend/reset_password.php', {
        email,
        otp,
        new_password: newPassword
      });
      if (res.data.status === 'success') {
        setMessage("✅ Password updated successfully! Redirecting...");
        setTimeout(() => navigate('/login'), 2000);
      } else {
        setMessage("❌ " + res.data.message);
      }
    } catch (err) {
      setMessage("❌ Server error. Please try again.");
    }
    setLoading(false);
  };

  const handleResendOtp = async () => {
    setLoading(true);
    setMessage('');
    try {
      const res = await axios.post('http://localhost/event-management/backend/resend_reset_otp.php', { email });
      if (res.data.status === 'success') {
        setMessage("✅ New reset code sent to your email!");
      } else {
        setMessage("❌ Failed to resend code. Please try again.");
      }
    } catch (err) {
      setMessage("❌ Server error. Please try again.");
    }
    setLoading(false);
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--bg-body)',
      display: 'flex',
      flexDirection: 'column',
      fontFamily: 'var(--font-family)',
      transition: 'all 0.3s ease'
    }}>
      <nav style={{
        background: 'var(--nav-bg)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '1px solid var(--border-color)',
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
            <div style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.5px' }}>
              Tech Events
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500 }}>by Kevin Makwana</div>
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
            🏠 Home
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
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 8px 30px rgba(108, 99, 255, 0.4)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 4px 20px rgba(108, 99, 255, 0.3)';
          }}>
            Sign In
          </Link>
        </div>
      </nav>

      <div style={{
        flex: 1,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '40px 20px'
      }}>
        <div style={{
          background: 'var(--card-bg)',
          borderRadius: '32px',
          padding: '48px',
          maxWidth: '440px',
          width: '100%',
          boxShadow: 'var(--shadow-lg)',
          border: '1px solid var(--border-color)',
          animation: 'fadeInUp 0.5s ease'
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
            }}>
              {step === 1 ? '🔑' : '🔐'}
            </div>
            <h1 style={{
              fontSize: '28px',
              fontWeight: 800,
              color: 'var(--text-primary)',
              marginBottom: '8px'
            }}>
              {step === 1 ? 'Reset Password' : 'Create New Password'}
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '15px' }}>
              {step === 1
                ? 'Enter your email to get a reset code'
                : 'Enter the code and your new password'}
            </p>
          </div>

          {message && (
            <div style={{
              padding: '14px',
              background: message.includes('✅') ? 'rgba(0,210,160,0.08)' : 'rgba(255,107,107,0.08)',
              borderRadius: '12px',
              color: message.includes('✅') ? '#00D2A0' : '#FF6B6B',
              textAlign: 'center',
              marginBottom: '20px',
              fontSize: '14px',
              fontWeight: 500,
              border: `1px solid ${message.includes('✅') ? 'rgba(0,210,160,0.1)' : 'rgba(255,107,107,0.1)'}`
            }}>
              {message}
            </div>
          )}

          {step === 1 ? (
            <form onSubmit={handleRequestReset} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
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
                  placeholder="admin@techevents.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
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
                    e.currentTarget.style.borderColor = 'var(--primary)';
                    e.currentTarget.style.boxShadow = '0 0 0 4px var(--input-focus)';
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = 'var(--border-color)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                />
                <div style={{
                  marginTop: '8px',
                  fontSize: '13px',
                  color: 'var(--text-muted)'
                }}>
                  We'll send a 6-digit code to this email
                </div>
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
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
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
                {loading ? 'Sending...' : 'Send Reset Code →'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div>
                <label style={{
                  fontSize: '12px',
                  textTransform: 'uppercase',
                  letterSpacing: '1.5px',
                  color: 'var(--text-muted)',
                  fontWeight: 700,
                  display: 'block',
                  marginBottom: '8px',
                  textAlign: 'center'
                }}>6-Digit Verification Code</label>
                <input
                  type="text"
                  maxLength="6"
                  placeholder="000000"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  required
                  style={{
                    width: '100%',
                    padding: '18px',
                    background: 'var(--bg-input)',
                    border: '2px solid var(--border-color)',
                    borderRadius: '14px',
                    fontSize: '28px',
                    letterSpacing: '12px',
                    textAlign: 'center',
                    color: 'var(--text-primary)',
                    transition: 'all 0.2s ease',
                    outline: 'none',
                    fontWeight: 700
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = 'var(--primary)';
                    e.currentTarget.style.boxShadow = '0 0 0 4px var(--input-focus)';
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = 'var(--border-color)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                />
                <div style={{
                  textAlign: 'center',
                  marginTop: '8px',
                  fontSize: '13px',
                  color: 'var(--text-muted)'
                }}>
                  Enter the code sent to <strong style={{ color: 'var(--text-primary)' }}>{email}</strong>
                </div>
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
                }}>New Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    minLength="8"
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
                      fontWeight: 500,
                      paddingRight: '48px'
                    }}
                    onFocus={(e) => {
                      e.currentTarget.style.borderColor = 'var(--primary)';
                      e.currentTarget.style.boxShadow = '0 0 0 4px var(--input-focus)';
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.borderColor = 'var(--border-color)';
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
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      fontSize: '18px',
                      padding: '4px'
                    }}
                  >
                    {showPassword ? '👁️' : '👁️‍🗨️'}
                  </button>
                </div>

                {newPassword && (
                  <div style={{ marginTop: '12px' }}>
                    <div style={{
                      display: 'flex',
                      gap: '6px',
                      marginBottom: '4px'
                    }}>
                      {[...Array(4)].map((_, i) => (
                        <div key={i} style={{
                          flex: 1,
                          height: '4px',
                          borderRadius: '4px',
                          background: i < strengthScore ? strengthColors[strengthScore - 1] : 'var(--border-color)',
                          transition: 'background 0.3s ease'
                        }} />
                      ))}
                    </div>
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '12px',
                      color: strengthScore > 0 ? strengthColors[strengthScore - 1] : 'var(--text-muted)',
                      fontWeight: 600
                    }}>
                      <span>Password Strength</span>
                      <span>{strengthScore > 0 ? strengthLabels[strengthScore - 1] : 'Enter password'}</span>
                    </div>
                    <div style={{
                      fontSize: '11px',
                      color: 'var(--text-muted)',
                      marginTop: '4px'
                    }}>
                      {strengthScore < 3 && 'Use 8+ chars with uppercase, number & special character'}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={loading || otp.length !== 6 || newPassword.length < 8}
                style={{
                  padding: '18px',
                  borderRadius: '14px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #6C63FF, #8B83FF)',
                  color: 'white',
                  fontWeight: 700,
                  fontSize: '16px',
                  cursor: (loading || otp.length !== 6 || newPassword.length < 8) ? 'not-allowed' : 'pointer',
                  transition: 'all 0.3s ease',
                  boxShadow: '0 4px 20px rgba(108, 99, 255, 0.3)',
                  opacity: (loading || otp.length !== 6 || newPassword.length < 8) ? 0.6 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  marginTop: '8px'
                }}
                onMouseEnter={(e) => {
                  if (!loading && otp.length === 6 && newPassword.length >= 8) {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 8px 30px rgba(108, 99, 255, 0.4)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!loading && otp.length === 6 && newPassword.length >= 8) {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 4px 20px rgba(108, 99, 255, 0.3)';
                  }
                }}
              >
                {loading ? 'Updating...' : 'Reset Password →'}
              </button>

              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                flexWrap: 'wrap'
              }}>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontWeight: 500,
                    transition: 'color 0.2s',
                    padding: '4px'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.color = 'var(--primary)'}
                  onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                >
                  ← Back to email
                </button>

                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={loading}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--primary)',
                    cursor: loading ? 'not-allowed' : 'pointer',
                    fontSize: '14px',
                    fontWeight: 600,
                    transition: 'all 0.2s',
                    padding: '4px',
                    opacity: loading ? 0.6 : 1
                  }}
                  onMouseEnter={(e) => {
                    if (!loading) {
                      e.currentTarget.style.color = 'var(--primary-dark)';
                      e.currentTarget.style.transform = 'scale(1.05)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!loading) {
                      e.currentTarget.style.color = 'var(--primary)';
                      e.currentTarget.style.transform = 'scale(1)';
                    }
                  }}
                >
                  {loading ? 'Sending...' : 'Resend Code 🔄'}
                </button>
              </div>
            </form>
          )}

          <div style={{
            marginTop: '28px',
            paddingTop: '20px',
            borderTop: '1px solid var(--border-color)',
            textAlign: 'center'
          }}>
            <p style={{
              color: 'var(--text-muted)',
              fontSize: '14px',
              margin: 0
            }}>
              {step === 1 ? (
                <>
                  Remember your password?{' '}
                  <Link to="/login" style={{
                    color: 'var(--primary)',
                    textDecoration: 'none',
                    fontWeight: 600,
                    transition: 'color 0.2s'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.color = 'var(--primary-dark)'}
                  onMouseLeave={(e) => e.currentTarget.style.color = 'var(--primary)'}>
                    Sign in
                  </Link>
                </>
              ) : (
                <>
                  Need to start over?{' '}
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--primary)',
                      cursor: 'pointer',
                      fontWeight: 600,
                      fontSize: '14px',
                      transition: 'color 0.2s',
                      padding: '0'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.color = 'var(--primary-dark)'}
                    onMouseLeave={(e) => e.currentTarget.style.color = 'var(--primary)'}
                  >
                    Go back
                  </button>
                </>
              )}
            </p>
          </div>
        </div>
      </div>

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
      `}</style>
    </div>
  );
}