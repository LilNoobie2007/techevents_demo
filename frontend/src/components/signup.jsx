import { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import './App.css';
import ThemeToggle from './ThemeToggle';

const API_BASE_URL = 'http://localhost/techevents_demo/backend/api';

export default function Signup() {
  const [formData, setFormData] = useState({
    userType: 'user',
    managementType: 'college',
    name: '',
    email: '',
    mobile: '',
    organizationName: '',
    festClubName: '',
    password: '',
    confirmPassword: ''
  });
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [idCard, setIdCard] = useState(null);
  const [profilePreview, setProfilePreview] = useState(null);
  const [idPreview, setIdPreview] = useState(null);
  const [emailOtp, setEmailOtp] = useState('');
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpTimer, setOtpTimer] = useState(0);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const navigate = useNavigate();
  
  const profileInputRef = useRef(null);
  const idInputRef = useRef(null);

  useEffect(() => {
    let interval;
    if (otpTimer > 0) {
      interval = setInterval(() => {
        setOtpTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [otpTimer]);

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
  const strengthColors = ['#FF6B6B', '#FDCB6E', '#00B894', '#6C5CE7'];

  const validateEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const handleProfilePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setProfilePhoto(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfilePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleIdCardChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
      if (!validTypes.includes(file.type)) {
        setMessage('❌ Please upload a valid image or PDF file.');
        return;
      }
      
      if (file.size > 5 * 1024 * 1024) {
        setMessage('❌ File size must be less than 5MB.');
        return;
      }
      
      setIdCard(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setIdPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const sendEmailOtp = async () => {
    if (!formData.email || !validateEmail(formData.email)) {
      setMessage('❌ Please enter a valid email address.');
      return;
    }

    setLoading(true);
    setMessage('');
    
    try {
      const response = await axios.post(`${API_BASE_URL}/otp/send_email_otp.php`, {
        email: formData.email
      });
      
      if (response.data.status === 'success') {
        setOtpSent(true);
        setOtpTimer(60);
        setMessage('✅ OTP sent to your email! Please check your inbox/spam.');
      } else {
        setMessage('❌ ' + (response.data.message || 'Failed to send OTP'));
      }
    } catch (error) {
      console.error('OTP Error:', error);
      if (error.response) {
        setMessage('❌ Server error: ' + (error.response.data?.message || 'Please try again'));
      } else if (error.request) {
        setMessage('❌ No response from server. Check if XAMPP is running.');
      } else {
        setMessage('❌ Failed to send OTP: ' + error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const verifyEmailOtp = async () => {
    if (!emailOtp || emailOtp.length < 4) {
      setMessage('❌ Please enter the OTP sent to your email.');
      return;
    }

    setLoading(true);
    setMessage('');
    try {
      const response = await axios.post(`${API_BASE_URL}/otp/verify_email_otp.php`, {
        email: formData.email,
        otp: emailOtp
      });
      
      if (response.data.status === 'success') {
        setIsEmailVerified(true);
        setMessage('✅ Email verified successfully!');
      } else {
        setMessage('❌ ' + (response.data.message || 'Invalid OTP'));
      }
    } catch (error) {
      console.error('Verify Error:', error);
      setMessage('❌ Failed to verify OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    
    if (!isEmailVerified) {
      setMessage('❌ Please verify your email first.');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setMessage('❌ Passwords do not match!');
      return;
    }

    if (formData.password.length < 6) {
      setMessage('❌ Password must be at least 6 characters long!');
      return;
    }

    setLoading(true);
    setMessage('');
    
    try {
      const formDataToSend = new FormData();
      formDataToSend.append('name', formData.name);
      formDataToSend.append('email', formData.email);
      formDataToSend.append('mobile', formData.mobile);
      formDataToSend.append('password', formData.password);
      formDataToSend.append('user_type', formData.userType);
      formDataToSend.append('management_type', formData.managementType);
      formDataToSend.append('organization_name', formData.organizationName);
      formDataToSend.append('fest_club_name', formData.festClubName);
      
      if (profilePhoto) {
        formDataToSend.append('profile_photo', profilePhoto);
      }
      if (idCard) {
        formDataToSend.append('id_card', idCard);
      }

      // ✅ LOG THE REQUEST DATA FOR DEBUGGING
      console.log('📤 Sending signup data:');
      for (let pair of formDataToSend.entries()) {
        console.log(pair[0] + ':', pair[1] instanceof File ? pair[1].name : pair[1]);
      }

      const response = await axios.post(`${API_BASE_URL}/auth/signup.php`, formDataToSend, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      console.log('📥 Signup Response:', response.data);

      if (response.data.status === 'success') {
        setMessage("✅ Registration successful! Redirecting to login...");
        setTimeout(() => navigate('/login'), 2000);
      } else {
        const errorMsg = response.data.message || "Failed to register.";
        setMessage("❌ " + errorMsg);
        console.error('❌ Signup failed:', response.data);
      }
    } catch (error) {
      console.error("❌ Signup Error:", error);
      if (error.response) {
        console.error('Response data:', error.response.data);
        setMessage("❌ Server error: " + (error.response.data?.message || 'Please try again'));
      } else if (error.request) {
        setMessage("❌ No response from server. Check if XAMPP is running.");
      } else {
        setMessage("❌ Request failed: " + error.message);
      }
    } finally {
      setLoading(false);
    }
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
      {/* Navigation */}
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
        gap: '16px',
        transition: 'all 0.3s ease'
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
            background: 'linear-gradient(135deg, #6C5CE7, #A29BFE)',
            borderRadius: '14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '22px',
            color: 'white',
            fontWeight: 800,
            boxShadow: '0 4px 15px rgba(108, 92, 231, 0.3)'
          }}>🎓</div>
          <div>
            <div style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.5px', transition: 'color 0.3s ease' }}>
              Campus Vibe
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500, transition: 'color 0.3s ease' }}>by Kevin Makwana</div>
          </div>
        </Link>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <ThemeToggle />
          <Link to="/login" style={{
            padding: '10px 24px',
            borderRadius: '12px',
            fontWeight: 600,
            fontSize: '14px',
            textDecoration: 'none',
            color: 'white',
            background: 'linear-gradient(135deg, #6C5CE7, #A29BFE)',
            boxShadow: '0 4px 20px rgba(108, 92, 231, 0.3)',
            transition: 'all 0.3s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 8px 30px rgba(108, 92, 231, 0.4)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 4px 20px rgba(108, 92, 231, 0.3)';
          }}>
            Sign In
          </Link>
        </div>
      </nav>

      {/* Signup Form */}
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
          maxWidth: '580px',
          width: '100%',
          boxShadow: 'var(--shadow-lg)',
          border: '1px solid var(--border-color)',
          animation: 'fadeInUp 0.5s ease',
          transition: 'all 0.3s ease'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '32px' }}>
            <div style={{
              width: '64px',
              height: '64px',
              background: 'linear-gradient(135deg, #6C5CE7, #A29BFE)',
              borderRadius: '20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '28px',
              margin: '0 auto 16px',
              boxShadow: '0 8px 30px rgba(108, 92, 231, 0.25)'
            }}>
              🎓
            </div>
            <h1 style={{
              fontSize: '28px',
              fontWeight: 800,
              color: 'var(--text-primary)',
              marginBottom: '8px',
              transition: 'color 0.3s ease'
            }}>
              Join Campus Vibe
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '15px', transition: 'color 0.3s ease' }}>
              Create your account and start exploring campus events
            </p>
          </div>

          {message && (
            <div style={{
              padding: '14px',
              background: message.includes('✅') ? 'rgba(0, 184, 148, 0.08)' : 'rgba(255,107,107,0.08)',
              borderRadius: '12px',
              color: message.includes('✅') ? '#00B894' : '#FF6B6B',
              textAlign: 'center',
              marginBottom: '20px',
              fontSize: '14px',
              fontWeight: 500,
              border: `1px solid ${message.includes('✅') ? 'rgba(0, 184, 148, 0.1)' : 'rgba(255,107,107,0.1)'}`
            }}>
              {message}
            </div>
          )}

          <form onSubmit={handleSignup} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            {/* User Type Selection */}
            <div>
              <label style={{
                fontSize: '12px',
                textTransform: 'uppercase',
                letterSpacing: '1.5px',
                color: 'var(--text-muted)',
                fontWeight: 700,
                display: 'block',
                marginBottom: '8px'
              }}>I AM A</label>
              <div style={{
                display: 'flex',
                background: 'var(--bg-hover)',
                borderRadius: '12px',
                padding: '4px',
                border: '1px solid var(--border-color)',
                transition: 'all 0.3s ease'
              }}>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, userType: 'user' })}
                  style={{
                    flex: 1,
                    padding: '12px',
                    border: 'none',
                    borderRadius: '10px',
                    background: formData.userType === 'user' ? 'linear-gradient(135deg, #6C5CE7, #A29BFE)' : 'transparent',
                    color: formData.userType === 'user' ? 'white' : 'var(--text-secondary)',
                    fontWeight: 600,
                    fontSize: '14px',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease'
                  }}
                >
                  👤 User
                </button>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, userType: 'management' })}
                  style={{
                    flex: 1,
                    padding: '12px',
                    border: 'none',
                    borderRadius: '10px',
                    background: formData.userType === 'management' ? 'linear-gradient(135deg, #6C5CE7, #A29BFE)' : 'transparent',
                    color: formData.userType === 'management' ? 'white' : 'var(--text-secondary)',
                    fontWeight: 600,
                    fontSize: '14px',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease'
                  }}
                >
                  🏛️ Management
                </button>
              </div>
            </div>

            {/* Management Type */}
            {formData.userType === 'management' && (
              <div>
                <label style={{
                  fontSize: '12px',
                  textTransform: 'uppercase',
                  letterSpacing: '1.5px',
                  color: 'var(--text-muted)',
                  fontWeight: 700,
                  display: 'block',
                  marginBottom: '8px'
                }}>Management Type</label>
                <select
                  value={formData.managementType}
                  onChange={(e) => setFormData({ ...formData, managementType: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '16px 20px',
                    background: 'var(--bg-input)',
                    border: '2px solid var(--border-color)',
                    borderRadius: '14px',
                    fontSize: '15px',
                    color: 'var(--text-primary)',
                    outline: 'none',
                    fontWeight: 500,
                    cursor: 'pointer',
                    transition: 'all 0.3s ease'
                  }}
                >
                  <option value="college">🏛️ College</option>
                  <option value="institute">📚 Institute</option>
                  <option value="organization">🏢 Organization</option>
                  <option value="company">🏭 Company</option>
                </select>
              </div>
            )}

            {/* Full Name */}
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
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                placeholder="John Doe"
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
            </div>

            {/* Mobile Number */}
            <div>
              <label style={{
                fontSize: '12px',
                textTransform: 'uppercase',
                letterSpacing: '1.5px',
                color: 'var(--text-muted)',
                fontWeight: 700,
                display: 'block',
                marginBottom: '8px'
              }}>Mobile Number <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(Optional)</span></label>
              <input
                type="tel"
                value={formData.mobile}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '');
                  if (val.length <= 10) {
                    setFormData({ ...formData, mobile: val });
                  }
                }}
                placeholder="Enter 10-digit mobile number"
                maxLength="10"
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
            </div>

            {/* Email with OTP */}
            <div>
              <label style={{
                fontSize: '12px',
                textTransform: 'uppercase',
                letterSpacing: '1.5px',
                color: 'var(--text-muted)',
                fontWeight: 700,
                display: 'block',
                marginBottom: '8px'
              }}>Email Address <span style={{ color: '#FF6B6B' }}>*</span></label>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  placeholder="your@email.com"
                  style={{
                    flex: 1,
                    padding: '16px 20px',
                    background: 'var(--bg-input)',
                    border: `2px solid ${isEmailVerified ? '#00B894' : 'var(--border-color)'}`,
                    borderRadius: '14px',
                    fontSize: '15px',
                    color: 'var(--text-primary)',
                    transition: 'all 0.2s ease',
                    outline: 'none',
                    fontWeight: 500,
                    backgroundColor: isEmailVerified ? 'rgba(0, 184, 148, 0.05)' : 'var(--bg-input)'
                  }}
                  onFocus={(e) => {
                    if (!isEmailVerified) {
                      e.currentTarget.style.borderColor = 'var(--primary)';
                      e.currentTarget.style.boxShadow = '0 0 0 4px var(--input-focus)';
                    }
                  }}
                  onBlur={(e) => {
                    if (!isEmailVerified) {
                      e.currentTarget.style.borderColor = 'var(--border-color)';
                      e.currentTarget.style.boxShadow = 'none';
                    }
                  }}
                  disabled={isEmailVerified}
                />
                {!isEmailVerified ? (
                  <button
                    type="button"
                    onClick={sendEmailOtp}
                    disabled={loading || !formData.email || otpTimer > 0}
                    style={{
                      padding: '14px 20px',
                      borderRadius: '12px',
                      border: 'none',
                      background: (loading || !formData.email || otpTimer > 0) ? 'var(--border-color)' : 'linear-gradient(135deg, #6C5CE7, #A29BFE)',
                      color: (loading || !formData.email || otpTimer > 0) ? 'var(--text-muted)' : 'white',
                      fontWeight: 600,
                      fontSize: '13px',
                      cursor: (loading || !formData.email || otpTimer > 0) ? 'not-allowed' : 'pointer',
                      transition: 'all 0.3s ease',
                      whiteSpace: 'nowrap',
                      minWidth: '100px'
                    }}
                  >
                    {otpTimer > 0 ? `${otpTimer}s` : 'Send OTP'}
                  </button>
                ) : (
                  <div style={{
                    padding: '10px 20px',
                    borderRadius: '12px',
                    background: 'rgba(0, 184, 148, 0.1)',
                    color: '#00B894',
                    fontWeight: 600,
                    fontSize: '13px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}>
                    ✅ Verified
                  </div>
                )}
              </div>
              {formData.email && !isEmailVerified && (
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '6px' }}>
                  {otpSent ? 'Enter OTP sent to your email' : 'Click "Send OTP" to verify your email'}
                </div>
              )}
              {isEmailVerified && (
                <div style={{ fontSize: '12px', color: '#00B894', marginTop: '6px' }}>
                  ✅ Email verified
                </div>
              )}
            </div>

            {/* OTP Input */}
            {otpSent && !isEmailVerified && (
              <div>
                <label style={{
                  fontSize: '12px',
                  textTransform: 'uppercase',
                  letterSpacing: '1.5px',
                  color: 'var(--text-muted)',
                  fontWeight: 700,
                  display: 'block',
                  marginBottom: '8px'
                }}>Enter OTP</label>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <input
                    type="text"
                    value={emailOtp}
                    onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter OTP from your email"
                    maxLength="6"
                    style={{
                      flex: 1,
                      padding: '16px 20px',
                      background: 'var(--bg-input)',
                      border: '2px solid var(--border-color)',
                      borderRadius: '14px',
                      fontSize: '18px',
                      color: 'var(--text-primary)',
                      transition: 'all 0.2s ease',
                      outline: 'none',
                      fontWeight: 500,
                      letterSpacing: '4px',
                      textAlign: 'center'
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
                    onClick={verifyEmailOtp}
                    disabled={loading || emailOtp.length < 4}
                    style={{
                      padding: '14px 20px',
                      borderRadius: '12px',
                      border: 'none',
                      background: (loading || emailOtp.length < 4) ? 'var(--border-color)' : 'linear-gradient(135deg, #00B894, #55EFC4)',
                      color: (loading || emailOtp.length < 4) ? 'var(--text-muted)' : 'white',
                      fontWeight: 600,
                      fontSize: '13px',
                      cursor: (loading || emailOtp.length < 4) ? 'not-allowed' : 'pointer',
                      transition: 'all 0.3s ease',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {loading ? 'Verifying...' : 'Verify OTP'}
                  </button>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '6px' }}>
                  Didn't receive OTP?{' '}
                  <button
                    type="button"
                    onClick={sendEmailOtp}
                    disabled={loading || otpTimer > 0}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--primary)',
                      fontWeight: 600,
                      cursor: (loading || otpTimer > 0) ? 'not-allowed' : 'pointer',
                      padding: '0',
                      fontSize: '12px'
                    }}
                  >
                    Resend {otpTimer > 0 ? `(${otpTimer}s)` : ''}
                  </button>
                </div>
              </div>
            )}

            {/* Organization Name - Management Only */}
            {formData.userType === 'management' && (
              <div>
                <label style={{
                  fontSize: '12px',
                  textTransform: 'uppercase',
                  letterSpacing: '1.5px',
                  color: 'var(--text-muted)',
                  fontWeight: 700,
                  display: 'block',
                  marginBottom: '8px'
                }}>Organization / College Name</label>
                <input
                  type="text"
                  value={formData.organizationName}
                  onChange={(e) => setFormData({ ...formData, organizationName: e.target.value })}
                  placeholder="Enter your organization name"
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
              </div>
            )}

            {/* Fest/Club Name - Management Only */}
            {formData.userType === 'management' && (
              <div>
                <label style={{
                  fontSize: '12px',
                  textTransform: 'uppercase',
                  letterSpacing: '1.5px',
                  color: 'var(--text-muted)',
                  fontWeight: 700,
                  display: 'block',
                  marginBottom: '8px'
                }}>Fest / Club Name</label>
                <input
                  type="text"
                  value={formData.festClubName}
                  onChange={(e) => setFormData({ ...formData, festClubName: e.target.value })}
                  placeholder="e.g., TechFest, Cultural Club, etc."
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
              </div>
            )}

            {/* Profile Photo */}
            <div>
              <label style={{
                fontSize: '12px',
                textTransform: 'uppercase',
                letterSpacing: '1.5px',
                color: 'var(--text-muted)',
                fontWeight: 700,
                display: 'block',
                marginBottom: '8px'
              }}>Profile Photo</label>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                padding: '16px 20px',
                background: 'var(--bg-input)',
                border: `2px dashed ${profilePreview ? 'var(--primary)' : 'var(--border-color)'}`,
                borderRadius: '14px',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
              onClick={() => profileInputRef.current?.click()}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--primary)';
                e.currentTarget.style.background = 'var(--bg-hover)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = profilePreview ? 'var(--primary)' : 'var(--border-color)';
                e.currentTarget.style.background = 'var(--bg-input)';
              }}>
                {profilePreview ? (
                  <img src={profilePreview} alt="Profile" style={{
                    width: '60px',
                    height: '60px',
                    borderRadius: '50%',
                    objectFit: 'cover'
                  }} />
                ) : (
                  <div style={{
                    width: '60px',
                    height: '60px',
                    borderRadius: '50%',
                    background: 'rgba(108, 92, 231, 0.08)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '28px'
                  }}>📸</div>
                )}
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                    {profilePhoto ? profilePhoto.name : 'Upload Photo'}
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                    {profilePhoto ? 'Click to change' : 'Upload a profile photo (optional)'}
                  </div>
                </div>
              </div>
              <input
                ref={profileInputRef}
                type="file"
                accept="image/*"
                onChange={handleProfilePhotoChange}
                style={{ display: 'none' }}
              />
            </div>

            {/* ID Card */}
            <div>
              <label style={{
                fontSize: '12px',
                textTransform: 'uppercase',
                letterSpacing: '1.5px',
                color: 'var(--text-muted)',
                fontWeight: 700,
                display: 'block',
                marginBottom: '8px'
              }}>ID Card <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(Optional)</span></label>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                padding: '16px 20px',
                background: 'var(--bg-input)',
                border: `2px dashed ${idPreview ? 'var(--primary)' : 'var(--border-color)'}`,
                borderRadius: '14px',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
              onClick={() => idInputRef.current?.click()}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--primary)';
                e.currentTarget.style.background = 'var(--bg-hover)';
              }}
              onMouseLeave={(e) => {
                if (!idPreview) {
                  e.currentTarget.style.borderColor = 'var(--border-color)';
                }
                e.currentTarget.style.background = 'var(--bg-input)';
              }}>
                {idPreview ? (
                  idInputRef.current?.files[0]?.type?.startsWith('image/') ? (
                    <img src={idPreview} alt="ID Card" style={{
                      width: '60px',
                      height: '60px',
                      borderRadius: '8px',
                      objectFit: 'cover'
                    }} />
                  ) : (
                    <div style={{
                      width: '60px',
                      height: '60px',
                      borderRadius: '8px',
                      background: 'rgba(108, 92, 231, 0.08)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '28px'
                    }}>📄</div>
                  )
                ) : (
                  <div style={{
                    width: '60px',
                    height: '60px',
                    borderRadius: '8px',
                    background: 'rgba(108, 92, 231, 0.08)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '28px'
                  }}>🪪</div>
                )}
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                    {idCard ? idCard.name : 'Upload ID Card'}
                  </div>
                  <div style={{ fontSize: '13px', color: idPreview ? '#00B894' : 'var(--text-muted)' }}>
                    {idCard ? '✅ Uploaded successfully' : 'Upload your ID card (optional)'}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                    Supported: JPG, PNG, PDF (Max 5MB)
                  </div>
                </div>
              </div>
              <input
                ref={idInputRef}
                type="file"
                accept="image/*,.pdf"
                onChange={handleIdCardChange}
                style={{ display: 'none' }}
              />
            </div>

            {/* Password */}
            <div>
              <label style={{
                fontSize: '12px',
                textTransform: 'uppercase',
                letterSpacing: '1.5px',
                color: 'var(--text-muted)',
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
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label style={{
                fontSize: '12px',
                textTransform: 'uppercase',
                letterSpacing: '1.5px',
                color: 'var(--text-muted)',
                fontWeight: 700,
                display: 'block',
                marginBottom: '8px'
              }}>Confirm Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  required
                  placeholder="••••••••"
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
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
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
                  {showConfirmPassword ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>
              {formData.confirmPassword && formData.password && formData.password !== formData.confirmPassword && (
                <div style={{ marginTop: '8px', fontSize: '13px', color: '#FF6B6B', fontWeight: 500 }}>
                  ❌ Passwords do not match!
                </div>
              )}
              {formData.confirmPassword && formData.password && formData.password === formData.confirmPassword && (
                <div style={{ marginTop: '8px', fontSize: '13px', color: '#00B894', fontWeight: 500 }}>
                  ✅ Passwords match!
                </div>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || !isEmailVerified}
              style={{
                padding: '18px',
                borderRadius: '14px',
                border: 'none',
                background: (loading || !isEmailVerified) ? 'var(--border-color)' : 'linear-gradient(135deg, #6C5CE7, #A29BFE)',
                color: (loading || !isEmailVerified) ? 'var(--text-muted)' : 'white',
                fontWeight: 700,
                fontSize: '16px',
                cursor: (loading || !isEmailVerified) ? 'not-allowed' : 'pointer',
                transition: 'all 0.3s ease',
                boxShadow: (loading || !isEmailVerified) ? 'none' : '0 4px 20px rgba(108, 92, 231, 0.3)',
                opacity: (loading || !isEmailVerified) ? 0.6 : 1,
                marginTop: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
              onMouseEnter={(e) => {
                if (!loading && isEmailVerified) {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 8px 30px rgba(108, 92, 231, 0.4)';
                }
              }}
              onMouseLeave={(e) => {
                if (!loading && isEmailVerified) {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 4px 20px rgba(108, 92, 231, 0.3)';
                }
              }}
            >
              {loading ? 'Creating Account...' : 'Create Account →'}
            </button>

            {/* Terms */}
            <p style={{
              textAlign: 'center',
              marginTop: '8px',
              color: 'var(--text-muted)',
              fontSize: '13px'
            }}>
              By signing up, you agree to our{' '}
              <Link to="#" style={{ color: 'var(--primary)', textDecoration: 'none', fontWeight: 600 }}>Terms</Link>
              {' '}and{' '}
              <Link to="#" style={{ color: 'var(--primary)', textDecoration: 'none', fontWeight: 600 }}>Privacy Policy</Link>
            </p>
          </form>

          {/* Login Link */}
          <div style={{
            marginTop: '20px',
            paddingTop: '20px',
            borderTop: '1px solid var(--border-color)',
            textAlign: 'center'
          }}>
            <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
              Already have an account?{' '}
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
            </p>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}