import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import ThemeToggle from './ThemeToggle';

export default function Signup() {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    organization: '',
    adminType: 'College'
  });
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  // Password strength calculator
  const calculateStrength = (pass) => {
    let score = 0;
    if (!pass) return 0;
    if (pass.length >= 8) score += 1;
    if (/[A-Z]/.test(pass) && /[a-z]/.test(pass)) score += 1;
    if (/[0-9]/.test(pass)) score += 1;
    if (/[^A-Za-z0-9]/.test(pass)) score += 1;
    return Math.min(score, 4);
  };

  const strengthScore = calculateStrength(formData.password);
  const strengthLabels = ['Weak', 'Fair', 'Good', 'Strong'];
  const strengthColors = ['#FF6B6B', '#FFB347', '#00D2A0', '#6C63FF'];

  const handleSignup = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      const payload = {
        name: formData.name,
        email: formData.email,
        password: formData.password,
        organization: formData.organization,
        admin_type: formData.adminType
      };
      const response = await axios.post('http://localhost/techevents_demo/backend/signup.php', payload);
      if (response.data.status === 'success') {
        setMessage("✅ Verification code sent to your email!");
        setStep(2);
      } else {
        setMessage("❌ " + (response.data.message || "Failed to initiate registration."));
      }
    } catch (error) {
      setMessage("❌ Registration gateway connection error.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      const response = await axios.post('http://localhost/techevents_demo/backend/verify_otp.php', {
        email: formData.email,
        otp: otp
      });
      if (response.data.status === 'success') {
        setMessage("✅ Identity verified successfully! Redirecting...");
        setTimeout(() => navigate('/login'), 2000);
      } else {
        setMessage("❌ " + (response.data.message || 'Invalid or expired code.'));
      }
    } catch (error) {
      setMessage("❌ Failed to verify authentication code.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setLoading(true);
    setMessage('');
    try {
      const response = await axios.post('http://localhost/techevents_demo/backend/resend_otp.php', {
        email: formData.email
      });
      if (response.data.status === 'success') {
        setMessage("✅ New verification code sent to your email!");
      } else {
        setMessage("❌ Failed to resend code. Please try again.");
      }
    } catch (error) {
      setMessage("❌ Server error. Please try again.");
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

      {/* Main Content */}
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
          maxWidth: '520px',
          width: '100%',
          boxShadow: '0 20px 60px rgba(108, 99, 255, 0.1)',
          border: '1px solid rgba(108, 99, 255, 0.06)',
          animation: 'fadeInUp 0.5s ease'
        }}>
          {/* Header */}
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
              {step === 1 ? '🚀' : '📧'}
            </div>
            <h1 style={{
              fontSize: '28px',
              fontWeight: 800,
              color: '#1A1A2E',
              marginBottom: '8px'
            }}>
              {step === 1 ? 'Create Account' : 'Verify Email'}
            </h1>
            <p style={{ color: '#8A8AA8', fontSize: '15px' }}>
              {step === 1
                ? 'Join the premium tech ecosystem 🎯'
                : `Enter the 6-digit code sent to ${formData.email}`}
            </p>
          </div>

          {/* Message */}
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

          {/* Step 1: Registration Form */}
          {step === 1 ? (
            <form onSubmit={handleSignup} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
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
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    placeholder="John Doe"
                    style={{
                      width: '100%',
                      padding: '14px 16px',
                      background: '#F8F9FF',
                      border: '2px solid rgba(108, 99, 255, 0.08)',
                      borderRadius: '12px',
                      fontSize: '14px',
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
                  }}>Entity Type</label>
                  <select
                    value={formData.adminType}
                    onChange={(e) => setFormData({ ...formData, adminType: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '14px 16px',
                      background: '#F8F9FF',
                      border: '2px solid rgba(108, 99, 255, 0.08)',
                      borderRadius: '12px',
                      fontSize: '14px',
                      color: '#1A1A2E',
                      outline: 'none',
                      fontWeight: 500,
                      cursor: 'pointer'
                    }}
                  >
                    <option value="College">🏛️ University</option>
                    <option value="Corporate">🏢 Corporate</option>
                    <option value="Startup">🚀 Startup</option>
                    <option value="Individual">👤 Individual</option>
                  </select>
                </div>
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
                }}>Organization</label>
                <input
                  type="text"
                  value={formData.organization}
                  onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                  required
                  placeholder="Tech University / Company Name"
                  style={{
                    width: '100%',
                    padding: '14px 16px',
                    background: '#F8F9FF',
                    border: '2px solid rgba(108, 99, 255, 0.08)',
                    borderRadius: '12px',
                    fontSize: '14px',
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
                }}>Official Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  placeholder="admin@university.edu"
                  style={{
                    width: '100%',
                    padding: '14px 16px',
                    background: '#F8F9FF',
                    border: '2px solid rgba(108, 99, 255, 0.08)',
                    borderRadius: '12px',
                    fontSize: '14px',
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
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    required
                    placeholder="••••••••"
                    style={{
                      width: '100%',
                      padding: '14px 16px',
                      background: '#F8F9FF',
                      border: '2px solid rgba(108, 99, 255, 0.08)',
                      borderRadius: '12px',
                      fontSize: '14px',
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

                {/* Password Strength Indicator */}
                {formData.password && (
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
                          background: i < strengthScore ? strengthColors[strengthScore - 1] : 'rgba(0,0,0,0.08)',
                          transition: 'background 0.3s ease'
                        }} />
                      ))}
                    </div>
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '12px',
                      color: strengthScore > 0 ? strengthColors[strengthScore - 1] : '#8A8AA8',
                      fontWeight: 600
                    }}>
                      <span>Password Strength</span>
                      <span>{strengthScore > 0 ? strengthLabels[strengthScore - 1] : 'Enter password'}</span>
                    </div>
                    <div style={{
                      fontSize: '11px',
                      color: '#8A8AA8',
                      marginTop: '4px'
                    }}>
                      {strengthScore < 3 && 'Use 8+ chars with uppercase, number & special character'}
                    </div>
                  </div>
                )}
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
                  marginTop: '8px',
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
                {loading ? 'Creating Account...' : 'Create Account →'}
              </button>
            </form>
          ) : (
            /* Step 2: OTP Verification */
            <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <label style={{
                  fontSize: '12px',
                  textTransform: 'uppercase',
                  letterSpacing: '1.5px',
                  color: '#8A8AA8',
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
                    background: '#F8F9FF',
                    border: '2px solid rgba(108, 99, 255, 0.08)',
                    borderRadius: '14px',
                    fontSize: '28px',
                    letterSpacing: '12px',
                    textAlign: 'center',
                    color: '#1A1A2E',
                    transition: 'all 0.2s ease',
                    outline: 'none',
                    fontWeight: 700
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
                <div style={{
                  textAlign: 'center',
                  marginTop: '8px',
                  fontSize: '13px',
                  color: '#8A8AA8'
                }}>
                  Enter the code sent to <strong style={{ color: '#1A1A2E' }}>{formData.email}</strong>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                style={{
                  padding: '18px',
                  borderRadius: '14px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #6C63FF, #8B83FF)',
                  color: 'white',
                  fontWeight: 700,
                  fontSize: '16px',
                  cursor: (loading || otp.length !== 6) ? 'not-allowed' : 'pointer',
                  transition: 'all 0.3s ease',
                  boxShadow: '0 4px 20px rgba(108, 99, 255, 0.3)',
                  opacity: (loading || otp.length !== 6) ? 0.6 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
                onMouseEnter={(e) => {
                  if (!loading && otp.length === 6) {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 8px 30px rgba(108, 99, 255, 0.4)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!loading && otp.length === 6) {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 4px 20px rgba(108, 99, 255, 0.3)';
                  }
                }}
              >
                {loading ? 'Verifying...' : 'Verify & Complete →'}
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
                    color: '#8A8AA8',
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontWeight: 500,
                    transition: 'color 0.2s',
                    padding: '4px'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.color = '#6C63FF'}
                  onMouseLeave={(e) => e.currentTarget.style.color = '#8A8AA8'}
                >
                  ← Back to registration
                </button>

                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={loading}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#6C63FF',
                    cursor: loading ? 'not-allowed' : 'pointer',
                    fontSize: '14px',
                    fontWeight: 600,
                    transition: 'all 0.2s',
                    padding: '4px',
                    opacity: loading ? 0.6 : 1
                  }}
                  onMouseEnter={(e) => {
                    if (!loading) {
                      e.currentTarget.style.color = '#4A3FF5';
                      e.currentTarget.style.transform = 'scale(1.05)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!loading) {
                      e.currentTarget.style.color = '#6C63FF';
                      e.currentTarget.style.transform = 'scale(1)';
                    }
                  }}
                >
                  {loading ? 'Sending...' : 'Resend Code 🔄'}
                </button>
              </div>
            </form>
          )}

          {/* Footer Links */}
          <div style={{
            marginTop: '28px',
            paddingTop: '20px',
            borderTop: '1px solid rgba(108, 99, 255, 0.06)',
            textAlign: 'center'
          }}>
            <p style={{
              color: '#8A8AA8',
              fontSize: '14px',
              margin: 0
            }}>
              {step === 1 ? (
                <>
                  Already have an account?{' '}
                  <Link to="/login" style={{
                    color: '#6C63FF',
                    textDecoration: 'none',
                    fontWeight: 600,
                    transition: 'color 0.2s'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.color = '#4A3FF5'}
                  onMouseLeave={(e) => e.currentTarget.style.color = '#6C63FF'}>
                    Sign in
                  </Link>
                </>
              ) : (
                <>
                  Didn't receive the code?{' '}
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={loading}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#6C63FF',
                      cursor: loading ? 'not-allowed' : 'pointer',
                      fontWeight: 600,
                      fontSize: '14px',
                      transition: 'all 0.2s',
                      padding: '0',
                      opacity: loading ? 0.6 : 1
                    }}
                    onMouseEnter={(e) => {
                      if (!loading) {
                        e.currentTarget.style.color = '#4A3FF5';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!loading) {
                        e.currentTarget.style.color = '#6C63FF';
                      }
                    }}
                  >
                    Resend OTP
                  </button>
                </>
              )}
            </p>
          </div>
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