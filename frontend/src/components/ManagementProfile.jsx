import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import './App.css';
import ThemeToggle from './ThemeToggle';

const API_BASE_URL = 'http://localhost/techevents_demo/backend/api';
const UPLOADS_BASE_URL = 'http://localhost/techevents_demo/backend/uploads/';

export default function ManagementProfile() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [isSubAdmin, setIsSubAdmin] = useState(false);
  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: '',
    org_code: '',
    organization_name: '',
    management_type: '',
    fest_club_name: ''
  });
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [profilePreview, setProfilePreview] = useState(null);
  const [copySuccess, setCopySuccess] = useState(false);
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
    console.log('🔍 User:', parsedUser);
    
    // Check if user is management or sub admin
    const isManagementUser = parsedUser.user_type === 'management' || 
                             parsedUser.role === 'management' || 
                             parsedUser.loginType === 'management' ||
                             parsedUser.isManagement === true;
    
    const isSubAdminUser = parsedUser.user_type === 'sub_admin' || 
                           parsedUser.role === 'sub_admin' || 
                           parsedUser.loginType === 'subadmin';
    
    if (!isManagementUser && !isSubAdminUser) {
      navigate('/');
      return;
    }
    
    setUser(parsedUser);
    setIsSubAdmin(isSubAdminUser);
    
    if (isSubAdminUser) {
      fetchSubAdminProfile(parsedUser.id);
    } else {
      fetchManagementProfile(parsedUser.id);
    }
  }, [navigate]);

  // ============================================
  // FETCH MANAGEMENT PROFILE
  // ============================================
  const fetchManagementProfile = async (userId) => {
    setLoading(true);
    try {
      const response = await axios.post(
        `${API_BASE_URL}/management/get_management_profile.php`,
        { user_id: userId },
        {
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          }
        }
      );
      
      console.log('📥 Management Profile:', response.data);
      
      if (response.data.status === 'success') {
        const userData = response.data.user;
        setProfile(userData);
        setFormData({
          name: userData.name || '',
          email: userData.email || '',
          role: 'Management',
          org_code: userData.org_code || '',
          organization_name: userData.organization_name || '',
          management_type: userData.management_type || '',
          fest_club_name: userData.fest_club_name || ''
        });
        
        if (userData.profile_photo) {
          setProfilePreview(`${UPLOADS_BASE_URL}${userData.profile_photo}`);
        }
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      setMessage('❌ Failed to load profile data');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // FETCH SUB ADMIN PROFILE
  // Personal Info from sub_admins | Org Info from management
  // ============================================
  const fetchSubAdminProfile = async (userId) => {
    setLoading(true);
    try {
      const response = await axios.post(
        `${API_BASE_URL}/management/get_subadmin_profile.php`,
        { user_id: userId },
        {
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          }
        }
      );
      
      console.log('📥 Sub Admin Profile:', response.data);
      
      if (response.data.status === 'success') {
        const profileData = response.data.profile;
        setProfile(profileData);
        setFormData({
          name: profileData.name || '',
          email: profileData.email || '',
          role: profileData.role || 'Sub Admin',
          org_code: profileData.org_code || '',
          organization_name: profileData.organization_name || '',
          management_type: profileData.management_type || '',
          fest_club_name: profileData.fest_club_name || ''
        });
        
        if (profileData.profile_photo) {
          setProfilePreview(`${UPLOADS_BASE_URL}${profileData.profile_photo}`);
        } else if (profileData.management_profile_photo) {
          setProfilePreview(`${UPLOADS_BASE_URL}${profileData.management_profile_photo}`);
        }
        
        // Update user data
        const updatedUser = { ...user, name: profileData.name, email: profileData.email };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        setUser(updatedUser);
      }
    } catch (error) {
      console.error('Error fetching sub admin profile:', error);
      setMessage('❌ Failed to load profile data');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // HANDLE INPUT CHANGE
  // ============================================
  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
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
    setLoading(true);
    setMessage('');
    setMessageType('');

    try {
      const formDataToSend = new FormData();
      
      if (isSubAdmin) {
        formDataToSend.append('subadmin_id', user.id);
        formDataToSend.append('name', formData.name);
        
        if (profilePhoto) {
          formDataToSend.append('profile_photo', profilePhoto);
        }

        const response = await axios.post(
          `${API_BASE_URL}/management/update_subadmin_profile.php`,
          formDataToSend,
          {
            headers: {
              'Content-Type': 'multipart/form-data'
            }
          }
        );

        console.log('📥 Update Response:', response.data);

        if (response.data.status === 'success') {
          setMessage('✅ Profile updated successfully!');
          setMessageType('success');
          setEditMode(false);
          await fetchSubAdminProfile(user.id);
        } else {
          setMessage('❌ ' + response.data.message);
          setMessageType('error');
        }
      } else {
        formDataToSend.append('user_id', user.id);
        formDataToSend.append('name', formData.name);
        formDataToSend.append('mobile', formData.mobile || '');
        formDataToSend.append('management_type', formData.management_type);
        formDataToSend.append('organization_name', formData.organization_name);
        formDataToSend.append('fest_club_name', formData.fest_club_name);
        
        if (profilePhoto) {
          formDataToSend.append('profile_photo', profilePhoto);
        }

        const response = await axios.post(
          `${API_BASE_URL}/management/update_management_profile.php`,
          formDataToSend,
          {
            headers: {
              'Content-Type': 'multipart/form-data'
            }
          }
        );

        if (response.data.status === 'success') {
          setMessage('✅ Profile updated successfully!');
          setMessageType('success');
          setEditMode(false);
          await fetchManagementProfile(user.id);
        } else {
          setMessage('❌ ' + response.data.message);
          setMessageType('error');
        }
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
  // COPY ORGANIZATION CODE
  // ============================================
  const copyOrgCode = async () => {
    if (!formData.org_code) return;
    
    try {
      await navigator.clipboard.writeText(formData.org_code);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (err) {
      const textArea = document.createElement('textarea');
      textArea.value = formData.org_code;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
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
  // GO BACK TO DASHBOARD - FIXED
  // ============================================
  const goBackToDashboard = () => {
    // ✅ Both management and sub admin go to management-dashboard
    navigate('/management-dashboard');
  };

  // ============================================
  // GET USER INITIALS
  // ============================================
  const getUserInitials = () => {
    if (!formData.name) return '?';
    return formData.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  // ============================================
  // GET PROFILE PHOTO URL
  // ============================================
  const getProfilePhoto = () => {
    if (profilePreview) return profilePreview;
    return null;
  };

  // ============================================
  // GET USER ROLE DISPLAY
  // ============================================
  const getUserRoleDisplay = () => {
    if (isSubAdmin) return '🛡️ Sub Admin';
    return '🏛️ Management';
  };

  // ============================================
  // GET DASHBOARD TITLE
  // ============================================
  const getDashboardTitle = () => {
    if (isSubAdmin) return 'Sub Admin Profile';
    return 'Management Profile';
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
        }} />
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
      {/* TOP NAVIGATION */}
      <nav style={{
        background: 'var(--bg-nav)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '1px solid var(--border-color)',
        padding: '12px 32px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        transition: 'all 0.3s ease'
      }}>
        {/* ✅ FIX: Logo goes to management-dashboard for both roles */}
        <div 
          onClick={goBackToDashboard}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            cursor: 'pointer',
            textDecoration: 'none'
          }}
        >
          <div style={{
            width: '40px',
            height: '40px',
            background: 'var(--primary-gradient)',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '20px',
            color: 'white',
            fontWeight: 800,
            boxShadow: '0 4px 20px rgba(108,92,231,0.4)'
          }}>🎓</div>
          <div>
            <div style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}>Campus Vibe</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              {getDashboardTitle()}
            </div>
          </div>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <ThemeToggle />
          
          {/* ✅ FIX: Back button goes to dashboard */}
          <button
            onClick={goBackToDashboard}
            style={{
              padding: '8px 18px',
              borderRadius: '10px',
              border: '2px solid var(--border-color)',
              background: 'transparent',
              color: 'var(--text-primary)',
              fontWeight: 600,
              fontSize: '13px',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'var(--primary)';
              e.currentTarget.style.background = 'var(--bg-hover)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--border-color)';
              e.currentTarget.style.background = 'transparent';
            }}
          >
            ← Dashboard
          </button>
          
          <button
            onClick={handleLogout}
            style={{
              padding: '8px 18px',
              borderRadius: '10px',
              border: '2px solid rgba(255,107,107,0.15)',
              background: 'transparent',
              color: '#FF6B6B',
              fontWeight: 600,
              fontSize: '13px',
              cursor: 'pointer',
              transition: 'all 0.3s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(255,107,107,0.1)';
              e.currentTarget.style.borderColor = '#FF6B6B';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.borderColor = 'rgba(255,107,107,0.15)';
            }}
          >
            🚪 Logout
          </button>
        </div>
      </nav>

      {/* MAIN CONTENT */}
      <div style={{ padding: '32px', maxWidth: '900px', margin: '0 auto' }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '28px'
        }}>
          <div>
            <h1 style={{ fontSize: '28px', fontWeight: 800, color: 'var(--text-primary)', margin: 0, transition: 'color 0.3s ease' }}>
              {getDashboardTitle()}
            </h1>
            <p style={{ color: 'var(--text-muted)', marginTop: '4px', fontSize: '14px', transition: 'color 0.3s ease' }}>
              {isSubAdmin ? 'Manage your profile and view organization details' : 'Manage your organization profile'}
            </p>
          </div>
        </div>

        {/* Message */}
        {message && (
          <div style={{
            padding: '14px 20px',
            background: message.includes('✅') ? 'rgba(0,184,148,0.08)' : 'rgba(255,107,107,0.08)',
            borderRadius: '12px',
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
          background: 'var(--bg-card)',
          borderRadius: '20px',
          padding: '32px',
          border: '1px solid var(--border-color)',
          boxShadow: 'var(--shadow-sm)',
          textAlign: 'center',
          marginBottom: '28px',
          transition: 'all 0.3s ease'
        }}>
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <div
              style={{
                width: '120px',
                height: '120px',
                borderRadius: '50%',
                border: '4px solid var(--primary)',
                background: getProfilePhoto()
                  ? `url(${getProfilePhoto()}) center/cover`
                  : 'var(--primary-gradient)',
                color: 'white',
                fontSize: '48px',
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
                  width: '36px',
                  height: '36px',
                  color: 'white',
                  fontSize: '16px',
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

          <h2 style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-primary)', margin: '4px 0', transition: 'color 0.3s ease' }}>
            {formData.name || 'User'}
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', transition: 'color 0.3s ease' }}>{formData.email || ''}</p>
          
          {/* Role Badge */}
          <div style={{
            display: 'inline-block',
            marginTop: '4px',
            padding: '4px 16px',
            borderRadius: '50px',
            background: isSubAdmin ? 'rgba(108,92,231,0.1)' : 'rgba(0,184,148,0.1)',
            color: isSubAdmin ? '#6C5CE7' : '#00B894',
            fontSize: '12px',
            fontWeight: 600
          }}>
            {getUserRoleDisplay()}
          </div>
          
          {/* Organization Code */}
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '12px',
            marginTop: '12px',
            padding: '4px 16px 4px 20px',
            borderRadius: '50px',
            background: formData.org_code ? 'linear-gradient(135deg, rgba(108,92,231,0.1), rgba(162,155,254,0.1))' : 'rgba(255,107,107,0.08)',
            border: `1px solid ${formData.org_code ? 'rgba(108,92,231,0.2)' : 'rgba(255,107,107,0.2)'}`,
            color: formData.org_code ? 'var(--primary)' : '#FF6B6B',
            fontSize: '16px',
            fontWeight: 700,
            letterSpacing: '2px',
            position: 'relative'
          }}>
            <span>🔑 {formData.org_code || 'No Code'}</span>
            {formData.org_code && (
              <button
                onClick={copyOrgCode}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '4px',
                  color: copySuccess ? '#00B894' : 'var(--text-muted)',
                  fontSize: '16px',
                  transition: 'all 0.3s ease',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '6px'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = 'var(--primary)';
                  e.currentTarget.style.background = 'rgba(108,92,231,0.08)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = copySuccess ? '#00B894' : 'var(--text-muted)';
                  e.currentTarget.style.background = 'transparent';
                }}
                title="Copy organization code"
              >
                {copySuccess ? '✅' : '📋'}
              </button>
            )}
            {copySuccess && (
              <span style={{
                position: 'absolute',
                top: '-28px',
                right: '0',
                fontSize: '11px',
                color: '#00B894',
                fontWeight: 600,
                background: 'var(--bg-card)',
                padding: '2px 10px',
                borderRadius: '6px',
                border: '1px solid rgba(0,184,148,0.2)',
                boxShadow: 'var(--shadow-sm)'
              }}>
                Copied!
              </span>
            )}
          </div>
        </div>

        {/* Profile Information */}
        <div style={{
          background: 'var(--bg-card)',
          borderRadius: '20px',
          padding: '32px',
          border: '1px solid var(--border-color)',
          boxShadow: 'var(--shadow-sm)',
          transition: 'all 0.3s ease'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '24px'
          }}>
            <h2 style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)', margin: 0, transition: 'color 0.3s ease' }}>
              {editMode ? '✏️ Edit Profile' : '👤 Profile Information'}
            </h2>
            <button
              onClick={() => {
                if (editMode) {
                  // Reset form
                  if (isSubAdmin) {
                    fetchSubAdminProfile(user.id);
                  } else {
                    fetchManagementProfile(user.id);
                  }
                  setEditMode(false);
                  setMessage('');
                  setMessageType('');
                } else {
                  setEditMode(true);
                }
              }}
              style={{
                padding: '8px 24px',
                borderRadius: '10px',
                border: '2px solid var(--border-color)',
                background: 'transparent',
                color: 'var(--primary)',
                fontWeight: 600,
                fontSize: '14px',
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

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px' }}>
            {/* Personal Info */}
            <div>
              <label style={{
                fontSize: '11px',
                textTransform: 'uppercase',
                letterSpacing: '1px',
                color: 'var(--text-muted)',
                fontWeight: 700,
                display: 'block',
                marginBottom: '6px'
              }}>Full Name <span style={{ color: '#6C5CE7', fontWeight: 400 }}>(Personal)</span></label>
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
              {isSubAdmin && (
                <div style={{
                  fontSize: '9px',
                  color: '#6C5CE7',
                  marginTop: '2px'
                }}>
                  📝 From your sub admin profile
                </div>
              )}
            </div>
            
            {/* Email - ALWAYS READ-ONLY */}
            <div>
              <label style={{
                fontSize: '11px',
                textTransform: 'uppercase',
                letterSpacing: '1px',
                color: 'var(--text-muted)',
                fontWeight: 700,
                display: 'block',
                marginBottom: '6px'
              }}>Email Address <span style={{ color: '#6C5CE7', fontWeight: 400 }}>(Personal)</span></label>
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
              <div style={{
                fontSize: '10px',
                color: 'var(--text-muted)',
                marginTop: '4px'
              }}>
                Email cannot be changed
              </div>
            </div>

            {/* Role (Sub Admin Only) */}
            {isSubAdmin && (
              <div>
                <label style={{
                  fontSize: '11px',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                  color: 'var(--text-muted)',
                  fontWeight: 700,
                  display: 'block',
                  marginBottom: '6px'
                }}>Role</label>
                <input
                  type="text"
                  name="role"
                  value={formData.role}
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
            )}

            {/* Organization Code */}
            <div>
              <label style={{
                fontSize: '11px',
                textTransform: 'uppercase',
                letterSpacing: '1px',
                color: 'var(--text-muted)',
                fontWeight: 700,
                display: 'block',
                marginBottom: '6px'
              }}>Organization Code</label>
              <input
                type="text"
                name="org_code"
                value={formData.org_code}
                disabled={true}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  background: 'var(--bg-input)',
                  border: '2px solid var(--border-color)',
                  borderRadius: '10px',
                  fontSize: '14px',
                  color: 'var(--primary)',
                  transition: 'all 0.2s ease',
                  outline: 'none',
                  fontWeight: 700,
                  opacity: 0.7,
                  cursor: 'not-allowed',
                  letterSpacing: '2px'
                }}
              />
            </div>

            {/* Organization Info - From Management Table */}
            <div style={{ gridColumn: 'span 2' }}>
              <label style={{
                fontSize: '11px',
                textTransform: 'uppercase',
                letterSpacing: '1px',
                color: 'var(--text-muted)',
                fontWeight: 700,
                display: 'block',
                marginBottom: '6px'
              }}>Organization / College Name</label>
              <input
                type="text"
                name="organization_name"
                value={formData.organization_name}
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
                  opacity: 0.6,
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
              }}>Management Type</label>
              <input
                type="text"
                name="management_type"
                value={formData.management_type}
                disabled={true}
                placeholder="Not specified"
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
                  opacity: 0.6,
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
              }}>Fest / Club Name</label>
              <input
                type="text"
                name="fest_club_name"
                value={formData.fest_club_name}
                disabled={true}
                placeholder="Not specified"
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
                  opacity: 0.6,
                  cursor: 'not-allowed'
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
                  background: 'var(--primary-gradient)',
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