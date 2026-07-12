import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import './App.css';
import ThemeToggle from './ThemeToggle';

const API_BASE_URL = 'http://localhost/techevents_demo/backend/api';

export default function Settings() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [settings, setSettings] = useState({
    notifications: true,
    emailUpdates: true,
    eventReminders: true
  });
  
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
    otp: ''
  });
  const [showPassword, setShowPassword] = useState({
    current: false,
    new: false,
    confirm: false
  });
  const [step, setStep] = useState(1);
  const [otpTimer, setOtpTimer] = useState(0);
  const [canSendOtp, setCanSendOtp] = useState(true);
  
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  
  const navigate = useNavigate();

  useEffect(() => {
    const loggedInUser = localStorage.getItem('user');
    if (!loggedInUser) {
      navigate('/login');
      return;
    }
    setUser(JSON.parse(loggedInUser));
    
    const savedSettings = localStorage.getItem('user_settings');
    if (savedSettings) {
      setSettings(JSON.parse(savedSettings));
    }
  }, [navigate]);

  useEffect(() => {
    let interval;
    if (otpTimer > 0) {
      interval = setInterval(() => {
        setOtpTimer((prev) => prev - 1);
        setCanSendOtp(false);
      }, 1000);
    } else {
      setCanSendOtp(true);
    }
    return () => clearInterval(interval);
  }, [otpTimer]);

  const handleSettingChange = (key) => {
    const newSettings = { ...settings, [key]: !settings[key] };
    setSettings(newSettings);
    localStorage.setItem('user_settings', JSON.stringify(newSettings));
  };

  const handlePasswordChange = (e) => {
    setPasswordData({ ...passwordData, [e.target.name]: e.target.value });
  };

  const sendPasswordOtp = async () => {
    if (!passwordData.currentPassword) {
      setMessage('❌ Please enter your current password');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const verifyResponse = await axios.post(`${API_BASE_URL}/auth/verify_password.php`, {
        user_id: user.id,
        current_password: passwordData.currentPassword
      });

      if (verifyResponse.data.status !== 'success') {
        setMessage('❌ ' + (verifyResponse.data.message || 'Current password is incorrect'));
        setLoading(false);
        return;
      }

      const response = await axios.post(`${API_BASE_URL}/user/send_password_otp.php`, {
        user_id: user.id,
        email: user.email
      });

      if (response.data.status === 'success') {
        setMessage('✅ ' + response.data.message);
        setStep(2);
        setOtpTimer(60);
        setPasswordData({ ...passwordData, otp: '' });
      } else {
        if (response.data.debug_otp) {
          setMessage('❌ ' + (response.data.message || 'Failed to send OTP') + ` (Debug OTP: ${response.data.debug_otp})`);
        } else {
          setMessage('❌ ' + (response.data.message || 'Failed to send OTP'));
        }
      }
    } catch (error) {
      console.error('OTP Error:', error);
      if (error.response) {
        setMessage('❌ ' + (error.response.data?.message || 'Server error occurred'));
      } else if (error.request) {
        setMessage('❌ No response from server. Please check your connection.');
      } else {
        setMessage('❌ Failed to send OTP. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const verifyOtpAndUpdatePassword = async () => {
    if (!passwordData.otp || passwordData.otp.length < 4) {
      setMessage('❌ Please enter the OTP sent to your email');
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setMessage('❌ Passwords do not match!');
      return;
    }

    if (passwordData.newPassword.length < 6) {
      setMessage('❌ Password must be at least 6 characters!');
      return;
    }

    if (passwordData.newPassword === passwordData.currentPassword) {
      setMessage('❌ New password must be different from current password');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const response = await axios.post(`${API_BASE_URL}/user/verify_password_otp.php`, {
        user_id: user.id,
        otp: passwordData.otp,
        new_password: passwordData.newPassword
      });

      if (response.data.status === 'success') {
        setMessage('✅ Password changed successfully!');
        setPasswordData({
          currentPassword: '',
          newPassword: '',
          confirmPassword: '',
          otp: ''
        });
        setStep(1);
        setOtpTimer(0);
      } else {
        setMessage('❌ ' + (response.data.message || 'Failed to change password'));
      }
    } catch (error) {
      console.error('Verify Error:', error);
      setMessage('❌ Failed to change password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const resendOtp = async () => {
    setOtpTimer(60);
    setMessage('');
    
    try {
      const response = await axios.post(`${API_BASE_URL}/user/send_password_otp_simple.php`, {
        user_id: user.id,
        email: user.email
      });

      if (response.data.status === 'success') {
        setMessage('✅ New OTP sent to your email!');
      } else {
        setMessage('❌ ' + (response.data.message || 'Failed to resend OTP'));
      }
    } catch (error) {
      setMessage('❌ Failed to resend OTP. Please try again.');
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== 'DELETE') {
      setMessage('❌ Please type "DELETE" to confirm');
      return;
    }

    setDeleteLoading(true);
    setMessage('');

    try {
      const response = await axios.post(`${API_BASE_URL}/user/delete_account.php`, {
        user_id: user.id
      });

      if (response.data.status === 'success') {
        setMessage('✅ Account deleted successfully!');
        localStorage.removeItem('user');
        setTimeout(() => {
          navigate('/login');
        }, 2000);
      } else {
        setMessage('❌ ' + (response.data.message || 'Failed to delete account'));
      }
    } catch (error) {
      console.error('Delete Error:', error);
      if (error.response) {
        setMessage('❌ ' + (error.response.data?.message || 'Server error occurred'));
      } else if (error.request) {
        setMessage('❌ No response from server. Please check your connection.');
      } else {
        setMessage('❌ Failed to delete account. Please try again.');
      }
    } finally {
      setDeleteLoading(false);
      setShowDeleteModal(false);
      setDeleteConfirmText('');
    }
  };

  const toggleDeleteModal = () => {
    setShowDeleteModal(!showDeleteModal);
    setDeleteConfirmText('');
    setMessage('');
  };

  if (!user) return null;

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--bg-body)',
      fontFamily: 'var(--font-family)',
      transition: 'all 0.3s ease'
    }}>
      <nav className="sleek-nav">
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '14px', textDecoration: 'none' }}>
          <div className="brand-logo">🎓</div>
          <div>
            <div style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.5px' }}>
              Campus Vibe
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500 }}>by Kevin Makwana</div>
          </div>
        </Link>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <ThemeToggle />
          <Link to="/" className="secondary-btn" style={{ padding: '8px 16px', fontSize: '13px' }}>
            🏠 Home
          </Link>
          <Link to="/profile" className="secondary-btn" style={{ padding: '8px 16px', fontSize: '13px' }}>
            👤 Profile
          </Link>
        </div>
      </nav>

      <div style={{ padding: '40px 20px', maxWidth: '800px', margin: '0 auto' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
          ⚙️ Settings
        </h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: '32px' }}>
          Manage your account preferences and security settings
        </p>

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

        <div style={{
          background: 'var(--card-bg)',
          borderRadius: '24px',
          padding: '32px',
          marginBottom: '24px',
          boxShadow: 'var(--shadow-sm)',
          border: '1px solid var(--border-color)'
        }}>
          <h2 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>
            🔐 Change Password
          </h2>
          <p style={{ fontSize: '14px', color: 'var(--text-muted)', marginBottom: '20px' }}>
            {step === 1 ? 'Enter your current password to receive OTP' : 'Enter OTP and new password'}
          </p>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '20px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                background: step === 1 ? 'var(--primary)' : 'var(--success)',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '12px',
                fontWeight: 700
              }}>
                {step === 1 ? '1' : '✓'}
              </div>
              <span style={{
                fontSize: '13px',
                color: step === 1 ? 'var(--text-primary)' : 'var(--success)',
                fontWeight: step === 1 ? 700 : 600
              }}>
                Verify Password
              </span>
            </div>
            <div style={{ flex: 1, height: '2px', background: step === 2 ? 'var(--primary)' : 'var(--border-color)' }}></div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                background: step === 2 ? 'var(--primary)' : 'var(--border-color)',
                color: step === 2 ? 'white' : 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '12px',
                fontWeight: 700
              }}>
                2
              </div>
              <span style={{
                fontSize: '13px',
                color: step === 2 ? 'var(--text-primary)' : 'var(--text-muted)',
                fontWeight: step === 2 ? 700 : 400
              }}>
                OTP & New Password
              </span>
            </div>
          </div>

          <form onSubmit={(e) => {
            e.preventDefault();
            if (step === 1) {
              sendPasswordOtp();
            } else {
              verifyOtpAndUpdatePassword();
            }
          }}>
            {step === 1 ? (
              <>
                <div>
                  <label className="minimal-label">Current Password</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showPassword.current ? "text" : "password"}
                      name="currentPassword"
                      value={passwordData.currentPassword}
                      onChange={handlePasswordChange}
                      required
                      className="premium-input"
                      placeholder="Enter current password"
                      style={{ paddingRight: '48px' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword({ ...showPassword, current: !showPassword.current })}
                      style={{
                        position: 'absolute',
                        right: '16px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        fontSize: '18px',
                        cursor: 'pointer',
                        color: 'var(--text-muted)'
                      }}
                    >
                      {showPassword.current ? '👁️' : '👁️‍🗨️'}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="primary-btn"
                  style={{ alignSelf: 'flex-start', padding: '12px 32px', display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                  {loading ? 'Sending...' : '📧 Send OTP'}
                </button>
              </>
            ) : (
              <>
                <div>
                  <label className="minimal-label">OTP from Email</label>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    <input
                      type="text"
                      name="otp"
                      value={passwordData.otp}
                      onChange={handlePasswordChange}
                      required
                      className="premium-input"
                      placeholder="Enter 6-digit OTP"
                      maxLength="6"
                      style={{ flex: 1, letterSpacing: '4px', fontSize: '20px', fontWeight: 700, textAlign: 'center' }}
                    />
                    <button
                      type="button"
                      onClick={resendOtp}
                      disabled={!canSendOtp || loading}
                      style={{
                        padding: '12px 20px',
                        borderRadius: '12px',
                        border: '2px solid var(--primary)',
                        background: 'transparent',
                        color: canSendOtp ? 'var(--primary)' : 'var(--text-muted)',
                        fontWeight: 600,
                        fontSize: '13px',
                        cursor: canSendOtp ? 'pointer' : 'not-allowed',
                        whiteSpace: 'nowrap',
                        transition: 'all 0.3s ease'
                      }}
                    >
                      {otpTimer > 0 ? `${otpTimer}s` : 'Resend'}
                    </button>
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '6px' }}>
                    Enter the OTP sent to {user?.email}
                  </div>
                </div>

                <div>
                  <label className="minimal-label">New Password</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showPassword.new ? "text" : "password"}
                      name="newPassword"
                      value={passwordData.newPassword}
                      onChange={handlePasswordChange}
                      required
                      className="premium-input"
                      placeholder="Enter new password (min 6 characters)"
                      minLength="6"
                      style={{ paddingRight: '48px' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword({ ...showPassword, new: !showPassword.new })}
                      style={{
                        position: 'absolute',
                        right: '16px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        fontSize: '18px',
                        cursor: 'pointer',
                        color: 'var(--text-muted)'
                      }}
                    >
                      {showPassword.new ? '👁️' : '👁️‍🗨️'}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="minimal-label">Confirm New Password</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showPassword.confirm ? "text" : "password"}
                      name="confirmPassword"
                      value={passwordData.confirmPassword}
                      onChange={handlePasswordChange}
                      required
                      className="premium-input"
                      placeholder="Confirm new password"
                      minLength="6"
                      style={{ paddingRight: '48px' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword({ ...showPassword, confirm: !showPassword.confirm })}
                      style={{
                        position: 'absolute',
                        right: '16px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        fontSize: '18px',
                        cursor: 'pointer',
                        color: 'var(--text-muted)'
                      }}
                    >
                      {showPassword.confirm ? '👁️' : '👁️‍🗨️'}
                    </button>
                  </div>
                  {passwordData.confirmPassword && passwordData.newPassword && passwordData.newPassword !== passwordData.confirmPassword && (
                    <div style={{ marginTop: '6px', fontSize: '13px', color: '#FF6B6B', fontWeight: 500 }}>
                      ❌ Passwords do not match!
                    </div>
                  )}
                  {passwordData.confirmPassword && passwordData.newPassword && passwordData.newPassword === passwordData.confirmPassword && (
                    <div style={{ marginTop: '6px', fontSize: '13px', color: '#00B894', fontWeight: 500 }}>
                      ✅ Passwords match!
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                  <button
                    type="submit"
                    disabled={loading}
                    className="primary-btn"
                    style={{ padding: '12px 32px', display: 'flex', alignItems: 'center', gap: '8px' }}
                  >
                    {loading ? 'Updating...' : '🔓 Update Password'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStep(1);
                      setPasswordData({
                        currentPassword: '',
                        newPassword: '',
                        confirmPassword: '',
                        otp: ''
                      });
                      setMessage('');
                      setOtpTimer(0);
                    }}
                    className="secondary-btn"
                  >
                    Cancel
                  </button>
                </div>
              </>
            )}
          </form>
        </div>

        <div style={{
          background: 'var(--card-bg)',
          borderRadius: '24px',
          padding: '32px',
          marginBottom: '24px',
          boxShadow: 'var(--shadow-sm)',
          border: '1px solid var(--border-color)'
        }}>
          <h2 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '20px' }}>
            🔔 Notifications
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid var(--border-color)' }}>
              <div>
                <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Push Notifications</div>
                <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Receive notifications about events</div>
              </div>
              <button
                onClick={() => handleSettingChange('notifications')}
                style={{
                  width: '50px',
                  height: '28px',
                  borderRadius: '50px',
                  border: 'none',
                  background: settings.notifications ? 'var(--primary)' : 'var(--border-color)',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  position: 'relative'
                }}
              >
                <div style={{
                  position: 'absolute',
                  top: '2px',
                  left: settings.notifications ? '24px' : '2px',
                  width: '24px',
                  height: '24px',
                  borderRadius: '50%',
                  background: 'white',
                  transition: 'all 0.3s ease',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                }}></div>
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid var(--border-color)' }}>
              <div>
                <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Email Updates</div>
                <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Get event updates via email</div>
              </div>
              <button
                onClick={() => handleSettingChange('emailUpdates')}
                style={{
                  width: '50px',
                  height: '28px',
                  borderRadius: '50px',
                  border: 'none',
                  background: settings.emailUpdates ? 'var(--primary)' : 'var(--border-color)',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  position: 'relative'
                }}
              >
                <div style={{
                  position: 'absolute',
                  top: '2px',
                  left: settings.emailUpdates ? '24px' : '2px',
                  width: '24px',
                  height: '24px',
                  borderRadius: '50%',
                  background: 'white',
                  transition: 'all 0.3s ease',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                }}></div>
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0' }}>
              <div>
                <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Event Reminders</div>
                <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Remind me before events start</div>
              </div>
              <button
                onClick={() => handleSettingChange('eventReminders')}
                style={{
                  width: '50px',
                  height: '28px',
                  borderRadius: '50px',
                  border: 'none',
                  background: settings.eventReminders ? 'var(--primary)' : 'var(--border-color)',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  position: 'relative'
                }}
              >
                <div style={{
                  position: 'absolute',
                  top: '2px',
                  left: settings.eventReminders ? '24px' : '2px',
                  width: '24px',
                  height: '24px',
                  borderRadius: '50%',
                  background: 'white',
                  transition: 'all 0.3s ease',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                }}></div>
              </button>
            </div>
          </div>
        </div>

        <div style={{
          background: 'var(--card-bg)',
          borderRadius: '24px',
          padding: '32px',
          boxShadow: 'var(--shadow-sm)',
          border: '1px solid var(--border-color)'
        }}>
          <h2 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '20px' }}>
            🗑️ Account
          </h2>
          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
            <button
              onClick={() => {
                if (window.confirm('Are you sure you want to logout?')) {
                  localStorage.removeItem('user');
                  navigate('/login');
                }
              }}
              className="secondary-btn"
              style={{ color: '#FF6B6B', borderColor: '#FF6B6B' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255,107,107,0.05)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
              }}
            >
              🚪 Logout
            </button>

            <button
              onClick={toggleDeleteModal}
              className="secondary-btn"
              style={{ color: '#DC3545', borderColor: '#DC3545' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(220,53,69,0.05)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
              }}
            >
              🗑️ Delete Account
            </button>
          </div>
        </div>
      </div>

      {showDeleteModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.6)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '20px',
          zIndex: 2000,
          animation: 'fadeIn 0.3s ease'
        }}>
          <div style={{
            background: 'var(--card-bg)',
            borderRadius: '24px',
            padding: '40px',
            maxWidth: '480px',
            width: '100%',
            boxShadow: 'var(--shadow-xl)',
            animation: 'scaleIn 0.3s ease',
            border: '1px solid var(--border-color)'
          }}>
            <div style={{ textAlign: 'center', marginBottom: '24px' }}>
              <div style={{ fontSize: '56px', marginBottom: '8px' }}>⚠️</div>
              <h2 style={{ fontSize: '24px', fontWeight: 800, color: '#DC3545', margin: '0' }}>
                Delete Account
              </h2>
              <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>
                This action cannot be undone. All your data will be permanently deleted.
              </p>
            </div>

            <div style={{
              background: '#FFF3CD',
              border: '1px solid #FFEAA7',
              borderRadius: '12px',
              padding: '16px',
              marginBottom: '20px'
            }}>
              <p style={{ fontSize: '14px', color: '#856404', margin: 0 }}>
                <strong>⚠️ Warning:</strong> This will permanently delete:
              </p>
              <ul style={{ fontSize: '13px', color: '#856404', margin: '8px 0 0 0', paddingLeft: '20px' }}>
                <li>Your account profile</li>
                <li>All your tickets</li>
                <li>All your bookings</li>
                <li>All your personal data</li>
              </ul>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label className="minimal-label" style={{ color: '#DC3545' }}>
                Type <strong>DELETE</strong> to confirm
              </label>
              <input
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="Type DELETE to confirm"
                className="premium-input"
                style={{ borderColor: deleteConfirmText === 'DELETE' ? '#DC3545' : 'var(--border-color)' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={handleDeleteAccount}
                disabled={deleteConfirmText !== 'DELETE' || deleteLoading}
                className="primary-btn"
                style={{
                  flex: 1,
                  background: deleteConfirmText === 'DELETE' ? '#DC3545' : 'var(--border-color)',
                  color: deleteConfirmText === 'DELETE' ? 'white' : 'var(--text-muted)',
                  cursor: deleteConfirmText === 'DELETE' ? 'pointer' : 'not-allowed',
                  justifyContent: 'center',
                  padding: '14px'
                }}
              >
                {deleteLoading ? 'Deleting...' : '🗑️ Delete Account'}
              </button>
              <button
                onClick={toggleDeleteModal}
                className="secondary-btn"
                style={{ padding: '14px 32px' }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes scaleIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}