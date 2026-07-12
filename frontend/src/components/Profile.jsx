import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import './App.css';
import ThemeToggle from './ThemeToggle';

const API_BASE_URL = 'http://localhost/techevents_demo/backend/api';
const UPLOADS_BASE_URL = 'http://localhost/techevents_demo/backend/uploads/';

export default function Profile() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    mobile: '',
    college: '',
    department: ''
  });
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [profilePreview, setProfilePreview] = useState(null);
  const [stats, setStats] = useState({
    totalTickets: 0,
    upcomingEvents: 0,
    eventsAttended: 0
  });
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  // ============================================
  // LOAD USER DATA
  // ============================================
  useEffect(() => {
    const loggedInUser = localStorage.getItem('user');
    if (!loggedInUser) {
      navigate('/login');
      return;
    }
    const parsedUser = JSON.parse(loggedInUser);
    setUser(parsedUser);
    fetchUserProfile(parsedUser.id);
    fetchUserStats(parsedUser.id);
  }, [navigate]);

  // ============================================
  // FETCH USER PROFILE FROM DATABASE
  // ============================================
  const fetchUserProfile = async (userId) => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/user/get_profile.php?user_id=${userId}`);
      
      if (response.data.status === 'success') {
        const userData = response.data.user;
        setFormData({
          name: userData.name || '',
          email: userData.email || '',
          mobile: userData.mobile || '',
          college: userData.college || '',
          department: userData.department || ''
        });
        
        if (userData.profile_photo) {
          setProfilePreview(`${UPLOADS_BASE_URL}${userData.profile_photo}`);
        }
        
        const updatedUser = { ...user, ...userData };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        setUser(updatedUser);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // FETCH USER STATS
  // ============================================
  const fetchUserStats = async (userId) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/user/stats.php?user_id=${userId}`);
      if (response.data.status === 'success') {
        setStats(response.data.stats);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  // ============================================
  // HANDLE INPUT CHANGE WITH VALIDATION
  // ============================================
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    // Mobile number validation - only allow digits and max 10
    if (name === 'mobile') {
      const digitsOnly = value.replace(/\D/g, '');
      if (digitsOnly.length <= 10) {
        setFormData({ ...formData, [name]: digitsOnly });
      }
      return;
    }
    
    setFormData({ ...formData, [name]: value });
  };

  // ============================================
  // HANDLE PHOTO CHANGE
  // ============================================
  const handlePhotoChange = (e) => {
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

  // ============================================
  // SAVE PROFILE
  // ============================================
  const handleSave = async () => {
    // Validate mobile number if provided
    if (formData.mobile && formData.mobile.length !== 10) {
      setMessage('❌ Mobile number must be exactly 10 digits');
      setMessageType('error');
      return;
    }

    setLoading(true);
    setMessage('');
    setMessageType('');

    try {
      const formDataToSend = new FormData();
      formDataToSend.append('user_id', user.id);
      formDataToSend.append('name', formData.name);
      formDataToSend.append('email', formData.email);
      formDataToSend.append('mobile', formData.mobile);
      formDataToSend.append('college', formData.college);
      formDataToSend.append('department', formData.department);
      
      if (profilePhoto) {
        formDataToSend.append('profile_photo', profilePhoto);
      }

      const response = await axios.post(`${API_BASE_URL}/user/update_profile.php`, formDataToSend, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (response.data.status === 'success') {
        const updatedUser = { ...user, ...response.data.user };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        setUser(updatedUser);
        setEditMode(false);
        setMessage('✅ Profile updated successfully!');
        setMessageType('success');
        fetchUserProfile(user.id);
      } else {
        setMessage('❌ ' + response.data.message);
        setMessageType('error');
      }
    } catch (error) {
      console.error('Save error:', error);
      setMessage('❌ Failed to update profile.');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // LOGOUT
  // ============================================
  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      localStorage.removeItem('user');
      navigate('/login');
    }
  };

  // ============================================
  // GET USER INITIALS
  // ============================================
  const getUserInitials = () => {
    if (!user || !user.name) return '?';
    return user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  // ============================================
  // GET PROFILE PHOTO URL
  // ============================================
  const getProfilePhoto = () => {
    if (profilePreview) return profilePreview;
    if (user?.profile_photo) {
      if (user.profile_photo.startsWith('http')) {
        return user.profile_photo;
      }
      return `${UPLOADS_BASE_URL}${user.profile_photo}`;
    }
    return null;
  };

  // ============================================
  // GET USER ROLE
  // ============================================
  const getUserRole = () => {
    if (user?.user_type === 'management') return 'Management';
    if (user?.user_type === 'sub_admin') return 'Sub Admin';
    return 'Student';
  };

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'var(--bg-body)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        fontFamily: 'var(--font-family)',
        transition: 'all 0.3s ease'
      }}>
        <div style={{
          display: 'inline-block',
          width: '40px',
          height: '40px',
          border: '4px solid var(--border-color)',
          borderTop: '4px solid var(--primary)',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite'
        }}></div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--bg-body)',
      fontFamily: 'var(--font-family)',
      transition: 'all 0.3s ease'
    }}>
      {/* ============================================ */}
      {/* TOP NAVIGATION */}
      {/* ============================================ */}
      <nav style={{
        background: 'var(--nav-bg)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '1px solid var(--border-color)',
        padding: '12px 40px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        position: 'sticky',
        top: 0,
        zIndex: 1000,
        transition: 'all 0.3s ease'
      }}>
        <Link to="/" style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          textDecoration: 'none'
        }}>
          <div style={{
            width: '38px',
            height: '38px',
            background: 'linear-gradient(135deg, #6C5CE7, #A29BFE)',
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '18px',
            color: 'white',
            fontWeight: 800,
            boxShadow: '0 4px 15px rgba(108, 92, 231, 0.3)'
          }}>🎓</div>
          <div>
            <div style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-primary)' }}>Campus Vibe</div>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Profile</div>
          </div>
        </Link>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <ThemeToggle />
          <Link to="/" style={{
            padding: '8px 20px',
            borderRadius: '10px',
            fontWeight: 600,
            fontSize: '13px',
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
        </div>
      </nav>

      {/* ============================================ */}
      {/* MAIN CONTENT */}
      {/* ============================================ */}
      <div style={{
        maxWidth: '800px',
        margin: '0 auto',
        padding: '40px 24px'
      }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '32px'
        }}>
          <div>
            <h1 style={{ fontSize: '28px', fontWeight: 800, color: 'var(--text-primary)', margin: 0, transition: 'color 0.3s ease' }}>
              Edit Profile
            </h1>
            <p style={{ color: 'var(--text-muted)', marginTop: '4px', fontSize: '14px', transition: 'color 0.3s ease' }}>
              Manage your personal information
            </p>
          </div>
        </div>

        {/* Message */}
        {message && (
          <div style={{
            padding: '12px 16px',
            background: message.includes('✅') ? 'rgba(0,184,148,0.08)' : 'rgba(255,107,107,0.08)',
            borderRadius: '10px',
            color: message.includes('✅') ? '#00B894' : '#FF6B6B',
            textAlign: 'center',
            marginBottom: '24px',
            fontSize: '14px',
            fontWeight: 500,
            border: `1px solid ${message.includes('✅') ? 'rgba(0,184,148,0.1)' : 'rgba(255,107,107,0.1)'}`
          }}>
            {message}
          </div>
        )}

        {/* Profile Card */}
        <div style={{
          background: 'var(--card-bg)',
          borderRadius: '20px',
          padding: '32px',
          boxShadow: 'var(--shadow-sm)',
          border: '1px solid var(--border-color)',
          textAlign: 'center',
          marginBottom: '32px',
          transition: 'all 0.3s ease'
        }}>
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <div
              style={{
                width: '100px',
                height: '100px',
                borderRadius: '50%',
                border: '4px solid var(--primary)',
                background: getProfilePhoto()
                  ? `url(${getProfilePhoto()}) center/cover`
                  : 'linear-gradient(135deg, #6C5CE7, #A29BFE)',
                color: 'white',
                fontSize: '36px',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 12px',
                boxShadow: '0 8px 30px rgba(108,92,231,0.2)',
                transition: 'all 0.3s ease'
              }}
            >
              {!getProfilePhoto() && getUserInitials()}
            </div>
            {editMode && (
              <button
                onClick={() => fileInputRef.current?.click()}
                style={{
                  position: 'absolute',
                  bottom: '4px',
                  right: '4px',
                  background: 'var(--primary)',
                  border: 'none',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  color: 'white',
                  fontSize: '14px',
                  cursor: 'pointer',
                  boxShadow: '0 4px 15px rgba(108,92,231,0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
                onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
              >
                📷
              </button>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              style={{ display: 'none' }}
            />
          </div>

          <h2 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)', margin: '4px 0', transition: 'color 0.3s ease' }}>
            {user?.name || 'User'}
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', transition: 'color 0.3s ease' }}>{user?.email || ''}</p>
          <div style={{
            display: 'inline-block',
            marginTop: '6px',
            padding: '4px 16px',
            borderRadius: '50px',
            background: 'rgba(108,92,231,0.08)',
            color: 'var(--primary)',
            fontSize: '12px',
            fontWeight: 600
          }}>
            {getUserRole()}
          </div>
        </div>

        {/* Profile Stats */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '12px',
          marginBottom: '32px'
        }}>
          <div style={{
            background: 'var(--card-bg)',
            borderRadius: '12px',
            padding: '16px',
            textAlign: 'center',
            border: '1px solid var(--border-color)',
            transition: 'all 0.3s ease'
          }}>
            <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--primary)' }}>{stats.totalTickets}</div>
            <div style={{ color: 'var(--text-muted)', fontSize: '12px' }}>🎫 Tickets</div>
          </div>
          <div style={{
            background: 'var(--card-bg)',
            borderRadius: '12px',
            padding: '16px',
            textAlign: 'center',
            border: '1px solid var(--border-color)',
            transition: 'all 0.3s ease'
          }}>
            <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--success)' }}>{stats.upcomingEvents}</div>
            <div style={{ color: 'var(--text-muted)', fontSize: '12px' }}>📅 Upcoming</div>
          </div>
          <div style={{
            background: 'var(--card-bg)',
            borderRadius: '12px',
            padding: '16px',
            textAlign: 'center',
            border: '1px solid var(--border-color)',
            transition: 'all 0.3s ease'
          }}>
            <div style={{ fontSize: '24px', fontWeight: 700, color: '#FFB347' }}>{stats.eventsAttended}</div>
            <div style={{ color: 'var(--text-muted)', fontSize: '12px' }}>✅ Attended</div>
          </div>
        </div>

        {/* Profile Form */}
        <div style={{
          background: 'var(--card-bg)',
          borderRadius: '20px',
          padding: '32px',
          boxShadow: 'var(--shadow-sm)',
          border: '1px solid var(--border-color)',
          transition: 'all 0.3s ease'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '24px'
          }}>
            <h2 style={{
              fontSize: '18px',
              fontWeight: 700,
              color: 'var(--text-primary)',
              margin: 0,
              transition: 'color 0.3s ease'
            }}>
              {editMode ? '✏️ Edit Profile' : '👤 Profile Information'}
            </h2>
            <button
              onClick={() => {
                if (editMode) {
                  setFormData({
                    name: user.name || '',
                    email: user.email || '',
                    mobile: user.mobile || '',
                    college: user.college || '',
                    department: user.department || ''
                  });
                  if (user.profile_photo) {
                    setProfilePreview(`${UPLOADS_BASE_URL}${user.profile_photo}`);
                  } else {
                    setProfilePreview(null);
                  }
                  setEditMode(false);
                  setMessage('');
                  setMessageType('');
                } else {
                  setEditMode(true);
                }
              }}
              style={{
                padding: '6px 20px',
                borderRadius: '8px',
                border: '2px solid var(--border-color)',
                background: 'transparent',
                color: 'var(--primary)',
                fontWeight: 600,
                fontSize: '13px',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'var(--bg-hover)';
                e.currentTarget.style.borderColor = 'var(--primary)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.borderColor = 'var(--border-color)';
              }}
            >
              {editMode ? 'Cancel' : '✏️ Edit'}
            </button>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '16px'
          }}>
            <div>
              <label style={{
                fontSize: '11px',
                textTransform: 'uppercase',
                letterSpacing: '1px',
                color: 'var(--text-muted)',
                fontWeight: 700,
                display: 'block',
                marginBottom: '6px'
              }}>Full Name</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                disabled={!editMode}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  background: 'var(--bg-input)',
                  border: '2px solid var(--border-color)',
                  borderRadius: '10px',
                  fontSize: '14px',
                  color: 'var(--text-primary)',
                  transition: 'all 0.2s ease',
                  outline: 'none',
                  fontWeight: 500,
                  opacity: editMode ? 1 : 0.6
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

            <div>
              <label style={{
                fontSize: '11px',
                textTransform: 'uppercase',
                letterSpacing: '1px',
                color: 'var(--text-muted)',
                fontWeight: 700,
                display: 'block',
                marginBottom: '6px'
              }}>Email Address</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                disabled={true}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  background: 'var(--bg-input)',
                  border: '2px solid var(--border-color)',
                  borderRadius: '10px',
                  fontSize: '14px',
                  color: 'var(--text-primary)',
                  transition: 'all 0.2s ease',
                  outline: 'none',
                  fontWeight: 500,
                  opacity: 0.5,
                  cursor: 'not-allowed'
                }}
              />
            </div>

            <div>
              <label style={{
                fontSize: '11px',
                textTransform: 'uppercase',
                letterSpacing: '1px',
                color: 'var(--text-muted)',
                fontWeight: 700,
                display: 'block',
                marginBottom: '6px'
              }}>
                Mobile Number
                <span style={{ 
                  color: 'var(--text-muted)', 
                  fontWeight: 400, 
                  fontSize: '9px',
                  marginLeft: '4px'
                }}>
                  (10 digits)
                </span>
              </label>
              <input
                type="tel"
                name="mobile"
                value={formData.mobile}
                onChange={handleInputChange}
                disabled={!editMode}
                placeholder={editMode ? "Enter 10-digit mobile number" : "Not specified"}
                maxLength="10"
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  background: 'var(--bg-input)',
                  border: `2px solid ${
                    editMode && formData.mobile && formData.mobile.length > 0 && formData.mobile.length !== 10 
                      ? '#FF6B6B' 
                      : 'var(--border-color)'
                  }`,
                  borderRadius: '10px',
                  fontSize: '14px',
                  color: 'var(--text-primary)',
                  transition: 'all 0.2s ease',
                  outline: 'none',
                  fontWeight: 500,
                  opacity: editMode ? 1 : 0.6
                }}
                onFocus={(e) => {
                  if (editMode) {
                    e.currentTarget.style.borderColor = 'var(--primary)';
                    e.currentTarget.style.boxShadow = '0 0 0 4px var(--input-focus)';
                  }
                }}
                onBlur={(e) => {
                  if (editMode) {
                    e.currentTarget.style.borderColor = 'var(--border-color)';
                    e.currentTarget.style.boxShadow = 'none';
                  }
                }}
              />
              {editMode && formData.mobile && formData.mobile.length > 0 && formData.mobile.length !== 10 && (
                <div style={{ 
                  marginTop: '4px', 
                  fontSize: '12px', 
                  color: '#FF6B6B',
                  fontWeight: 500
                }}>
                  ⚠️ Mobile number must be exactly 10 digits
                </div>
              )}
              {editMode && formData.mobile && formData.mobile.length === 10 && (
                <div style={{ 
                  marginTop: '4px', 
                  fontSize: '12px', 
                  color: '#00B894',
                  fontWeight: 500
                }}>
                  ✅ Valid 10-digit number
                </div>
              )}
            </div>

            <div>
              <label style={{
                fontSize: '11px',
                textTransform: 'uppercase',
                letterSpacing: '1px',
                color: 'var(--text-muted)',
                fontWeight: 700,
                display: 'block',
                marginBottom: '6px'
              }}>College</label>
              <input
                type="text"
                name="college"
                value={formData.college || ''}
                onChange={handleInputChange}
                disabled={!editMode}
                placeholder={editMode ? "Enter your college" : "Not specified"}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  background: 'var(--bg-input)',
                  border: '2px solid var(--border-color)',
                  borderRadius: '10px',
                  fontSize: '14px',
                  color: 'var(--text-primary)',
                  transition: 'all 0.2s ease',
                  outline: 'none',
                  fontWeight: 500,
                  opacity: editMode ? 1 : 0.6
                }}
                onFocus={(e) => {
                  if (editMode) {
                    e.currentTarget.style.borderColor = 'var(--primary)';
                    e.currentTarget.style.boxShadow = '0 0 0 4px var(--input-focus)';
                  }
                }}
                onBlur={(e) => {
                  if (editMode) {
                    e.currentTarget.style.borderColor = 'var(--border-color)';
                    e.currentTarget.style.boxShadow = 'none';
                  }
                }}
              />
            </div>

            <div style={{ gridColumn: 'span 2' }}>
              <label style={{
                fontSize: '11px',
                textTransform: 'uppercase',
                letterSpacing: '1px',
                color: 'var(--text-muted)',
                fontWeight: 700,
                display: 'block',
                marginBottom: '6px'
              }}>Department</label>
              <input
                type="text"
                name="department"
                value={formData.department || ''}
                onChange={handleInputChange}
                disabled={!editMode}
                placeholder={editMode ? "Enter your department" : "Not specified"}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  background: 'var(--bg-input)',
                  border: '2px solid var(--border-color)',
                  borderRadius: '10px',
                  fontSize: '14px',
                  color: 'var(--text-primary)',
                  transition: 'all 0.2s ease',
                  outline: 'none',
                  fontWeight: 500,
                  opacity: editMode ? 1 : 0.6
                }}
                onFocus={(e) => {
                  if (editMode) {
                    e.currentTarget.style.borderColor = 'var(--primary)';
                    e.currentTarget.style.boxShadow = '0 0 0 4px var(--input-focus)';
                  }
                }}
                onBlur={(e) => {
                  if (editMode) {
                    e.currentTarget.style.borderColor = 'var(--border-color)';
                    e.currentTarget.style.boxShadow = 'none';
                  }
                }}
              />
            </div>
          </div>

          {editMode && (
            <div style={{ marginTop: '24px', display: 'flex', gap: '12px' }}>
              <button
                onClick={handleSave}
                disabled={loading}
                style={{
                  flex: 1,
                  padding: '12px',
                  borderRadius: '10px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #6C5CE7, #A29BFE)',
                  color: 'white',
                  fontWeight: 700,
                  fontSize: '15px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  transition: 'all 0.3s ease',
                  boxShadow: '0 4px 20px rgba(108,92,231,0.3)',
                  opacity: loading ? 0.6 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
                onMouseEnter={(e) => {
                  if (!loading) {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 8px 30px rgba(108,92,231,0.4)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!loading) {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 4px 20px rgba(108,92,231,0.3)';
                  }
                }}
              >
                {loading ? 'Saving...' : '💾 Save Changes'}
              </button>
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