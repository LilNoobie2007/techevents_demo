import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import './App.css';
import ThemeToggle from './ThemeToggle';

const API_BASE_URL = 'http://localhost/techevents_demo/backend/api';

export default function CreateEvent() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(true);

  // Load user from localStorage on component mount
  useEffect(() => {
    const loggedInUser = localStorage.getItem('user');
    if (loggedInUser) {
      const parsedUser = JSON.parse(loggedInUser);
      setUser(parsedUser);
      console.log('👤 Current User:', parsedUser);
      console.log('📋 User Type:', parsedUser.user_type);
      console.log('📋 Org Code:', parsedUser.org_code);
    } else {
      // Redirect to login if no user found
      navigate('/login');
    }
    setLoadingUser(false);
  }, [navigate]);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'conference',
    event_date: '',
    event_time: '',
    end_date: '',
    end_time: '',
    venue: '',
    venue_address: '',
    venue_map_link: '',
    room_hall: '',
    parking_info: '',
    capacity: '',
    min_attendees: '',
    max_per_person: '1',
    ticket_price: '0',
    early_bird_price: '',
    early_bird_deadline: '',
    registration_deadline: '',
    requires_approval: false,
    organizer_name: '',
    organizer_email: '',
    organizer_phone: '',
    event_website: '',
    speakers: '',
    agenda: '',
    rules: '',
    refund_policy: '',
    hashtag: '',
    visibility: 'public',
    is_featured: false,
    color_theme: '#6C5CE7',
    status: 'published'
  });

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [activeSection, setActiveSection] = useState('basic');
  const [isFocused, setIsFocused] = useState({});
  const [progress, setProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  // Calculate form progress
  useEffect(() => {
    const requiredFields = ['title', 'description', 'event_date', 'capacity'];
    const filled = requiredFields.filter(field => formData[field]?.trim()).length;
    setProgress(Math.round((filled / requiredFields.length) * 100));
  }, [formData]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  const handleFocus = (name) => {
    setIsFocused({ ...isFocused, [name]: true });
  };

  const handleBlur = (name) => {
    setIsFocused({ ...isFocused, [name]: false });
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // ============================================
  // SUBMIT FORM - FIXED for sub admin
  // ============================================
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setMessageType('');

    if (!formData.title || !formData.description || !formData.event_date || !formData.capacity) {
      setMessage('❌ Please fill in all required fields.');
      setMessageType('error');
      setLoading(false);
      return;
    }

    try {
      // Get user from localStorage
      const loggedInUser = localStorage.getItem('user');
      console.log('📤 Raw user from localStorage:', loggedInUser);
      
      let currentUser = null;
      if (loggedInUser) {
        currentUser = JSON.parse(loggedInUser);
        console.log('📤 Parsed User:', currentUser);
      }

      // ✅ Check if user exists
      if (!currentUser) {
        console.error('❌ No user found in localStorage');
        setMessage('❌ Please login again.');
        setMessageType('error');
        setLoading(false);
        return;
      }

      // ✅ Check if org_code exists
      if (!currentUser.org_code) {
        console.error('❌ No org_code found in user data');
        setMessage('❌ Organization code not found. Please logout and login again.');
        setMessageType('error');
        setLoading(false);
        return;
      }

      // ✅ IMPORTANT: Get the correct user_type
      let userType = 'management'; // default
      
      if (currentUser.user_type === 'sub_admin' || 
          currentUser.role === 'sub_admin' || 
          currentUser.loginType === 'subadmin' ||
          currentUser.user_type === 'subadmin' ||
          currentUser.role === 'subadmin') {
        userType = 'sub_admin';
      }

      console.log('✅ Org Code found:', currentUser.org_code);
      console.log('✅ User Type determined:', userType);
      console.log('✅ User ID:', currentUser.id);

      const formDataToSend = new FormData();
      
      Object.keys(formData).forEach((key) => {
        if (formData[key] !== null && formData[key] !== undefined) {
          formDataToSend.append(key, formData[key]);
        }
      });
      
      // ✅ Send correct user_type
      formDataToSend.append('user_id', currentUser.id);
      formDataToSend.append('user_type', userType);
      formDataToSend.append('org_code', currentUser.org_code);
      
      console.log('📤 Sending to API:');
      console.log('user_id:', currentUser.id);
      console.log('user_type:', userType);
      console.log('org_code:', currentUser.org_code);
      
      // Log all form data for debugging
      console.log('📤 FormData entries:');
      for (let pair of formDataToSend.entries()) {
        console.log(pair[0] + ':', pair[1] instanceof File ? pair[1].name : pair[1]);
      }
      
      if (imageFile) {
        formDataToSend.append('image_file', imageFile);
      }

      const response = await axios.post(`${API_BASE_URL}/events/create.php`, formDataToSend, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setProgress(percentCompleted);
        }
      });

      console.log('📥 API Response:', response.data);

      if (response.data.status === 'success') {
        setMessage('✅ ' + response.data.message);
        setMessageType('success');
        setTimeout(() => {
          navigate('/management-dashboard');
        }, 2000);
      } else {
        setMessage('❌ ' + (response.data.message || 'Failed to create event.'));
        setMessageType('error');
      }
    } catch (error) {
      console.error('❌ Create event error:', error);
      if (error.response) {
        console.error('Response data:', error.response.data);
        setMessage('❌ ' + (error.response.data?.message || 'Server error occurred'));
      } else if (error.request) {
        setMessage('❌ No response from server. Please check your connection.');
      } else {
        setMessage('❌ Failed to create event. Please try again.');
      }
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const categories = [
    { value: 'conference', label: 'Conference', icon: '🎤', color: '#6C5CE7' },
    { value: 'workshop', label: 'Workshop', icon: '🔧', color: '#00B894' },
    { value: 'cultural', label: 'Cultural Fest', icon: '🎭', color: '#FDCB6E' },
    { value: 'sports', label: 'Sports', icon: '⚽', color: '#FF6B6B' },
    { value: 'academic', label: 'Academic', icon: '📚', color: '#0984E3' },
    { value: 'seminar', label: 'Seminar', icon: '📋', color: '#E17055' },
    { value: 'networking', label: 'Networking', icon: '🤝', color: '#6C5CE7' },
    { value: 'other', label: 'Other', icon: '📌', color: '#636E72' }
  ];

  const visibilityOptions = [
    { value: 'public', label: 'Public', icon: '🌍' },
    { value: 'private', label: 'Private', icon: '🔒' },
    { value: 'unlisted', label: 'Unlisted', icon: '🔗' }
  ];

  const sections = [
    { id: 'basic', label: 'Basic Info', icon: '📋' },
    { id: 'datetime', label: 'Date & Time', icon: '📅' },
    { id: 'venue', label: 'Venue', icon: '📍' },
    { id: 'tickets', label: 'Tickets', icon: '🎟️' },
    { id: 'organizer', label: 'Organizer', icon: '👤' },
    { id: 'details', label: 'Details', icon: '📎' },
    { id: 'settings', label: 'Settings', icon: '⚙️' }
  ];

  const scrollToSection = (sectionId) => {
    setActiveSection(sectionId);
    const element = document.getElementById(`section-${sectionId}`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Futuristic input style
  const futuristicInputStyle = (name) => ({
    width: '100%',
    padding: '14px 18px',
    background: isFocused[name] ? 'rgba(108,92,231,0.05)' : 'rgba(255,255,255,0.04)',
    border: `1.5px solid ${isFocused[name] ? '#6C5CE7' : 'rgba(255,255,255,0.08)'}`,
    borderRadius: '16px',
    fontSize: '14px',
    color: '#ffffff',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    outline: 'none',
    fontWeight: 500,
    boxShadow: isFocused[name] ? '0 0 0 4px rgba(108,92,231,0.1), inset 0 0 20px rgba(108,92,231,0.02)' : 'none',
    transform: isFocused[name] ? 'scale(1.005)' : 'scale(1)',
    backdropFilter: 'blur(4px)',
    WebkitBackdropFilter: 'blur(4px)',
    fontFamily: "'Inter', -apple-system, sans-serif"
  });

  // Check if user is sub admin for display
  const isSubAdmin = user?.user_type === 'sub_admin' || user?.role === 'sub_admin' || user?.loginType === 'subadmin';

  // Show loading state while checking user
  if (loadingUser) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        background: 'var(--bg-body)'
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

  // Redirect if no user
  if (!user) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        background: 'var(--bg-body)',
        flexDirection: 'column',
        gap: '16px'
      }}>
        <div style={{ fontSize: '48px' }}>🔒</div>
        <h2 style={{ color: 'var(--text-primary)' }}>Please Login</h2>
        <p style={{ color: 'var(--text-muted)' }}>You need to be logged in to create an event</p>
        <Link to="/login" style={{
          padding: '12px 32px',
          borderRadius: '12px',
          background: 'var(--primary-gradient)',
          color: 'white',
          textDecoration: 'none',
          fontWeight: 600
        }}>
          Go to Login
        </Link>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(145deg, #0b0d1a 0%, #14182b 50%, #0f1222 100%)',
      fontFamily: "'Inter', -apple-system, sans-serif",
      padding: '30px 20px',
      position: 'relative'
    }}>
      {/* Background Decorative Elements */}
      <div style={{
        position: 'fixed',
        top: '-300px',
        right: '-200px',
        width: '600px',
        height: '600px',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(108,92,231,0.06) 0%, transparent 70%)',
        pointerEvents: 'none',
        zIndex: 0
      }} />
      <div style={{
        position: 'fixed',
        bottom: '-300px',
        left: '-200px',
        width: '600px',
        height: '600px',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(162,155,254,0.05) 0%, transparent 70%)',
        pointerEvents: 'none',
        zIndex: 0
      }} />
      <div style={{
        position: 'fixed',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: '800px',
        height: '800px',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(0,184,148,0.02) 0%, transparent 60%)',
        pointerEvents: 'none',
        zIndex: 0
      }} />

      {/* Premium Header */}
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto 30px',
        background: 'rgba(20,25,45,0.7)',
        backdropFilter: 'blur(24px) saturate(1.4)',
        WebkitBackdropFilter: 'blur(24px) saturate(1.4)',
        borderRadius: '32px',
        padding: '24px 36px',
        border: '1px solid rgba(255,255,255,0.04)',
        boxShadow: '0 8px 40px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.03)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px',
        position: 'relative',
        zIndex: 1,
        animation: 'slideDown 0.6s ease'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{
            width: '52px',
            height: '52px',
            background: 'linear-gradient(135deg, #6C5CE7, #A29BFE)',
            borderRadius: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '24px',
            color: 'white',
            fontWeight: 800,
            boxShadow: '0 6px 24px rgba(108,92,231,0.35)',
            transition: 'transform 0.3s ease',
            animation: 'pulseGlow 2s ease-in-out infinite'
          }}>🎓</div>
          <div>
            <h1 style={{
              fontSize: '26px',
              fontWeight: 800,
              margin: 0,
              letterSpacing: '-0.5px',
              background: 'linear-gradient(135deg, #ffffff, #b3b8ff)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}>
              Create New Event
            </h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '4px' }}>
              <p style={{
                color: '#8a8fbf',
                fontSize: '14px',
                margin: 0,
                fontWeight: 500
              }}>
                {isSubAdmin ? '🛡️ Sub Admin - Create Event' : '🏛️ Management - Create Event'}
              </p>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '2px 14px',
                borderRadius: '20px',
                background: progress === 100 ? 'rgba(0,184,148,0.12)' : 'rgba(108,92,231,0.12)',
                color: progress === 100 ? '#55efc4' : '#a29bfe',
                fontSize: '11px',
                fontWeight: 600,
                border: `1px solid ${progress === 100 ? 'rgba(0,184,148,0.15)' : 'rgba(108,92,231,0.15)'}`
              }}>
                <span style={{ fontSize: '14px' }}>{progress === 100 ? '✅' : '📊'}</span>
                {progress}% Complete
              </span>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '6px 16px',
            borderRadius: '12px',
            background: 'rgba(108,92,231,0.06)',
            border: '1px solid rgba(108,92,231,0.08)'
          }}>
            <div style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: progress === 100 ? '#00B894' : '#FDCB6E',
              animation: progress === 100 ? 'none' : 'pulse 1.5s ease-in-out infinite'
            }} />
            <span style={{
              fontSize: '12px',
              color: progress === 100 ? '#55efc4' : '#8a8fbf',
              fontWeight: 600
            }}>
              {progress === 100 ? 'Ready to Publish' : `${progress}% Complete`}
            </span>
          </div>
          <ThemeToggle />
          <button
            onClick={() => navigate('/management-dashboard')}
            style={{
              padding: '10px 24px',
              borderRadius: '14px',
              border: '1.5px solid rgba(108,92,231,0.15)',
              background: 'transparent',
              color: '#b3b8ff',
              fontWeight: 600,
              fontSize: '14px',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              backdropFilter: 'blur(4px)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = '#6C5CE7';
              e.currentTarget.style.color = '#ffffff';
              e.currentTarget.style.background = 'rgba(108,92,231,0.08)';
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 4px 20px rgba(108,92,231,0.1)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'rgba(108,92,231,0.15)';
              e.currentTarget.style.color = '#b3b8ff';
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            ← Dashboard
          </button>
        </div>
      </div>

      {/* Message */}
      {message && (
        <div style={{
          maxWidth: '1200px',
          margin: '0 auto 20px',
          padding: '16px 24px',
          borderRadius: '16px',
          textAlign: 'center',
          fontSize: '14px',
          fontWeight: 500,
          background: messageType === 'success' 
            ? 'rgba(0,184,148,0.08)' 
            : 'rgba(255,107,107,0.08)',
          color: messageType === 'success' ? '#55efc4' : '#ff6b6b',
          border: `1px solid ${messageType === 'success' ? 'rgba(0,184,148,0.12)' : 'rgba(255,107,107,0.12)'}`,
          animation: 'slideDown 0.5s ease',
          backdropFilter: 'blur(10px)',
          position: 'relative',
          zIndex: 1
        }}>
          {message}
        </div>
      )}

      {/* Progress Bar */}
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto 24px',
        height: '3px',
        borderRadius: '4px',
        background: 'rgba(255,255,255,0.04)',
        position: 'relative',
        zIndex: 1,
        overflow: 'hidden',
        animation: 'fadeInUp 0.6s ease 0.05s both'
      }}>
        <div style={{
          width: `${progress}%`,
          height: '100%',
          background: 'linear-gradient(90deg, #6C5CE7, #A29BFE, #55efc4)',
          borderRadius: '4px',
          transition: 'width 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
          boxShadow: '0 0 30px rgba(108,92,231,0.2)'
        }} />
      </div>

      {/* Premium Navigation Pills */}
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto 24px',
        display: 'flex',
        gap: '4px',
        flexWrap: 'wrap',
        padding: '6px',
        background: 'rgba(16,20,40,0.5)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderRadius: '60px',
        border: '1px solid rgba(255,255,255,0.03)',
        boxShadow: '0 4px 30px rgba(0,0,0,0.2)',
        position: 'relative',
        zIndex: 1,
        animation: 'fadeInUp 0.6s ease 0.1s both'
      }}>
        {sections.map((section) => (
          <button
            key={section.id}
            onClick={() => scrollToSection(section.id)}
            style={{
              padding: '8px 20px',
              borderRadius: '40px',
              border: 'none',
              background: activeSection === section.id 
                ? 'linear-gradient(135deg, #6C5CE7, #A29BFE)' 
                : 'transparent',
              color: activeSection === section.id 
                ? 'white' 
                : '#8a8fbf',
              fontWeight: activeSection === section.id ? 600 : 500,
              fontSize: '12px',
              cursor: 'pointer',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              whiteSpace: 'nowrap',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: activeSection === section.id 
                ? '0 4px 20px rgba(108,92,231,0.35)' 
                : 'none',
              transform: activeSection === section.id ? 'scale(1.02)' : 'scale(1)'
            }}
            onMouseEnter={(e) => {
              if (activeSection !== section.id) {
                e.currentTarget.style.background = 'rgba(108,92,231,0.08)';
                e.currentTarget.style.color = '#d0d4ff';
              }
            }}
            onMouseLeave={(e) => {
              if (activeSection !== section.id) {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.color = '#8a8fbf';
              }
            }}
          >
            <span style={{ fontSize: '15px' }}>{section.icon}</span>
            {section.label}
            {activeSection === section.id && (
              <span style={{
                display: 'inline-block',
                width: '5px',
                height: '5px',
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.5)',
                animation: 'pulse 1.5s ease-in-out infinite'
              }} />
            )}
          </button>
        ))}
      </div>

      {/* Main Form */}
      <form onSubmit={handleSubmit} style={{
        maxWidth: '1200px',
        margin: '0 auto',
        background: 'rgba(18,22,45,0.55)',
        backdropFilter: 'blur(28px) saturate(1.5)',
        WebkitBackdropFilter: 'blur(28px) saturate(1.5)',
        borderRadius: '40px',
        padding: '48px 56px',
        border: '1px solid rgba(255,255,255,0.03)',
        boxShadow: '0 8px 48px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.02)',
        position: 'relative',
        zIndex: 1,
        animation: 'fadeInUp 0.7s ease 0.2s both'
      }}>
        
        {/* ========== BASIC INFORMATION ========== */}
        <div id="section-basic" style={{ marginBottom: '40px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            marginBottom: '20px'
          }}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: '12px',
              background: 'rgba(108,92,231,0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '18px',
              color: '#a29bfe'
            }}>📋</div>
            <h3 style={{
              fontSize: '18px',
              fontWeight: 600,
              color: '#f0f2fa',
              margin: 0,
              letterSpacing: '-0.3px'
            }}>
              Basic Information
            </h3>
            <div style={{
              flex: 1,
              height: '1px',
              background: 'linear-gradient(90deg, rgba(108,92,231,0.15), transparent)'
            }} />
            <span style={{
              fontSize: '10px',
              color: '#6a6f8a',
              fontWeight: 600,
              padding: '2px 12px',
              borderRadius: '20px',
              background: 'rgba(108,92,231,0.06)',
              border: '1px solid rgba(108,92,231,0.06)'
            }}>Required *</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div style={{ animation: 'fadeInUp 0.5s ease 0.1s both' }}>
              <label style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.5px',
                textTransform: 'uppercase'
              }}>
                Category
              </label>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                onFocus={() => handleFocus('category')}
                onBlur={() => handleBlur('category')}
                style={{
                  ...futuristicInputStyle('category'),
                  appearance: 'none',
                  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%236a6f8a' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E")`,
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'right 16px center',
                  paddingRight: '40px',
                  cursor: 'pointer'
                }}
              >
                {categories.map(cat => (
                  <option key={cat.value} value={cat.value} style={{ background: '#14182b', color: '#f0f2fa' }}>
                    {cat.icon} {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ animation: 'fadeInUp 0.5s ease 0.15s both' }}>
              <label style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.5px',
                textTransform: 'uppercase'
              }}>
                Event Title <span style={{ color: '#ff6b6b' }}>*</span>
              </label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                onFocus={() => handleFocus('title')}
                onBlur={() => handleBlur('title')}
                placeholder="Enter event title"
                style={futuristicInputStyle('title')}
              />
            </div>

            <div style={{ gridColumn: 'span 2', animation: 'fadeInUp 0.5s ease 0.2s both' }}>
              <label style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.5px',
                textTransform: 'uppercase'
              }}>
                Description <span style={{ color: '#ff6b6b' }}>*</span>
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                onFocus={() => handleFocus('description')}
                onBlur={() => handleBlur('description')}
                rows="4"
                placeholder="Describe your event"
                style={{
                  ...futuristicInputStyle('description'),
                  resize: 'vertical',
                  minHeight: '100px',
                  fontFamily: 'inherit'
                }}
              />
            </div>
          </div>
        </div>

        {/* ========== DATE & TIME ========== */}
        <div id="section-datetime" style={{ marginBottom: '40px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            marginBottom: '20px'
          }}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: '12px',
              background: 'rgba(108,92,231,0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '18px',
              color: '#a29bfe'
            }}>📅</div>
            <h3 style={{
              fontSize: '18px',
              fontWeight: 600,
              color: '#f0f2fa',
              margin: 0,
              letterSpacing: '-0.3px'
            }}>
              Date & Time
            </h3>
            <div style={{
              flex: 1,
              height: '1px',
              background: 'linear-gradient(90deg, rgba(108,92,231,0.15), transparent)'
            }} />
          </div>
          
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: '1fr 1fr', 
            gap: '16px' 
          }}>
            <div style={{ animation: 'fadeInUp 0.5s ease 0.25s both' }}>
              <label style={{
                fontSize: '11px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.8px',
                textTransform: 'uppercase'
              }}>
                Start Date <span style={{ color: '#ff6b6b' }}>*</span>
              </label>
              <div style={{
                position: 'relative',
                background: 'rgba(0,0,0,0.25)',
                border: `1.5px solid ${isFocused.event_date ? '#6C5CE7' : 'rgba(255,255,255,0.06)'}`,
                borderRadius: '16px',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                boxShadow: isFocused.event_date ? '0 0 0 4px rgba(108,92,231,0.08), inset 0 0 20px rgba(108,92,231,0.02)' : 'none',
                backdropFilter: 'blur(4px)',
                WebkitBackdropFilter: 'blur(4px)',
                overflow: 'hidden'
              }}>
                <input
                  type="date"
                  name="event_date"
                  value={formData.event_date}
                  onChange={handleChange}
                  onFocus={() => handleFocus('event_date')}
                  onBlur={() => handleBlur('event_date')}
                  style={{
                    width: '100%',
                    padding: '14px 16px',
                    background: 'transparent',
                    border: 'none',
                    fontSize: '14px',
                    color: '#ffffff',
                    outline: 'none',
                    fontWeight: 500,
                    fontFamily: "'Inter', -apple-system, sans-serif",
                    cursor: 'pointer'
                  }}
                />
              </div>
            </div>

            <div style={{ animation: 'fadeInUp 0.5s ease 0.3s both' }}>
              <label style={{
                fontSize: '11px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.8px',
                textTransform: 'uppercase'
              }}>
                Start Time
              </label>
              <div style={{
                position: 'relative',
                background: 'rgba(0,0,0,0.25)',
                border: `1.5px solid ${isFocused.event_time ? '#6C5CE7' : 'rgba(255,255,255,0.06)'}`,
                borderRadius: '16px',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                boxShadow: isFocused.event_time ? '0 0 0 4px rgba(108,92,231,0.08), inset 0 0 20px rgba(108,92,231,0.02)' : 'none'
              }}>
                <input
                  type="time"
                  name="event_time"
                  value={formData.event_time}
                  onChange={handleChange}
                  onFocus={() => handleFocus('event_time')}
                  onBlur={() => handleBlur('event_time')}
                  style={{
                    width: '100%',
                    padding: '14px 16px',
                    background: 'transparent',
                    border: 'none',
                    fontSize: '14px',
                    color: '#ffffff',
                    outline: 'none',
                    fontWeight: 500,
                    fontFamily: "'Inter', -apple-system, sans-serif",
                    cursor: 'pointer'
                  }}
                />
              </div>
            </div>

            <div style={{ animation: 'fadeInUp 0.5s ease 0.35s both' }}>
              <label style={{
                fontSize: '11px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.8px',
                textTransform: 'uppercase'
              }}>
                End Date
              </label>
              <div style={{
                position: 'relative',
                background: 'rgba(0,0,0,0.25)',
                border: `1.5px solid ${isFocused.end_date ? '#6C5CE7' : 'rgba(255,255,255,0.06)'}`,
                borderRadius: '16px',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
              }}>
                <input
                  type="date"
                  name="end_date"
                  value={formData.end_date}
                  onChange={handleChange}
                  onFocus={() => handleFocus('end_date')}
                  onBlur={() => handleBlur('end_date')}
                  style={{
                    width: '100%',
                    padding: '14px 16px',
                    background: 'transparent',
                    border: 'none',
                    fontSize: '14px',
                    color: '#ffffff',
                    outline: 'none',
                    fontWeight: 500,
                    fontFamily: "'Inter', -apple-system, sans-serif",
                    cursor: 'pointer'
                  }}
                />
              </div>
            </div>

            <div style={{ animation: 'fadeInUp 0.5s ease 0.4s both' }}>
              <label style={{
                fontSize: '11px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.8px',
                textTransform: 'uppercase'
              }}>
                End Time
              </label>
              <div style={{
                position: 'relative',
                background: 'rgba(0,0,0,0.25)',
                border: `1.5px solid ${isFocused.end_time ? '#6C5CE7' : 'rgba(255,255,255,0.06)'}`,
                borderRadius: '16px',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
              }}>
                <input
                  type="time"
                  name="end_time"
                  value={formData.end_time}
                  onChange={handleChange}
                  onFocus={() => handleFocus('end_time')}
                  onBlur={() => handleBlur('end_time')}
                  style={{
                    width: '100%',
                    padding: '14px 16px',
                    background: 'transparent',
                    border: 'none',
                    fontSize: '14px',
                    color: '#ffffff',
                    outline: 'none',
                    fontWeight: 500,
                    fontFamily: "'Inter', -apple-system, sans-serif",
                    cursor: 'pointer'
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* ========== VENUE DETAILS ========== */}
        <div id="section-venue" style={{ marginBottom: '40px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            marginBottom: '20px'
          }}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: '12px',
              background: 'rgba(108,92,231,0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '18px',
              color: '#a29bfe'
            }}>📍</div>
            <h3 style={{
              fontSize: '18px',
              fontWeight: 600,
              color: '#f0f2fa',
              margin: 0,
              letterSpacing: '-0.3px'
            }}>
              Venue Details
            </h3>
            <div style={{
              flex: 1,
              height: '1px',
              background: 'linear-gradient(90deg, rgba(108,92,231,0.15), transparent)'
            }} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div style={{ animation: 'fadeInUp 0.5s ease 0.45s both' }}>
              <label style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.5px',
                textTransform: 'uppercase'
              }}>
                Venue Name
              </label>
              <input
                type="text"
                name="venue"
                value={formData.venue}
                onChange={handleChange}
                onFocus={() => handleFocus('venue')}
                onBlur={() => handleBlur('venue')}
                placeholder="Enter venue name"
                style={futuristicInputStyle('venue')}
              />
            </div>

            <div style={{ animation: 'fadeInUp 0.5s ease 0.5s both' }}>
              <label style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.5px',
                textTransform: 'uppercase'
              }}>
                Room / Hall
              </label>
              <input
                type="text"
                name="room_hall"
                value={formData.room_hall}
                onChange={handleChange}
                onFocus={() => handleFocus('room_hall')}
                onBlur={() => handleBlur('room_hall')}
                placeholder="e.g., Hall A, Room 101"
                style={futuristicInputStyle('room_hall')}
              />
            </div>

            <div style={{ gridColumn: 'span 2', animation: 'fadeInUp 0.5s ease 0.55s both' }}>
              <label style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.5px',
                textTransform: 'uppercase'
              }}>
                Venue Address
              </label>
              <input
                type="text"
                name="venue_address"
                value={formData.venue_address}
                onChange={handleChange}
                onFocus={() => handleFocus('venue_address')}
                onBlur={() => handleBlur('venue_address')}
                placeholder="Full address of the venue"
                style={futuristicInputStyle('venue_address')}
              />
            </div>

            <div style={{ gridColumn: 'span 2', animation: 'fadeInUp 0.5s ease 0.6s both' }}>
              <label style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.5px',
                textTransform: 'uppercase'
              }}>
                Venue Map Link
              </label>
              <input
                type="url"
                name="venue_map_link"
                value={formData.venue_map_link}
                onChange={handleChange}
                onFocus={() => handleFocus('venue_map_link')}
                onBlur={() => handleBlur('venue_map_link')}
                placeholder="https://maps.google.com/..."
                style={futuristicInputStyle('venue_map_link')}
              />
            </div>

            <div style={{ gridColumn: 'span 2', animation: 'fadeInUp 0.5s ease 0.65s both' }}>
              <label style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.5px',
                textTransform: 'uppercase'
              }}>
                Parking Information
              </label>
              <input
                type="text"
                name="parking_info"
                value={formData.parking_info}
                onChange={handleChange}
                onFocus={() => handleFocus('parking_info')}
                onBlur={() => handleBlur('parking_info')}
                placeholder="Parking details for attendees"
                style={futuristicInputStyle('parking_info')}
              />
            </div>
          </div>
        </div>

        {/* ========== CAPACITY & TICKETS ========== */}
        <div id="section-tickets" style={{ marginBottom: '40px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            marginBottom: '20px'
          }}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: '12px',
              background: 'rgba(108,92,231,0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '18px',
              color: '#a29bfe'
            }}>🎟️</div>
            <h3 style={{
              fontSize: '18px',
              fontWeight: 600,
              color: '#f0f2fa',
              margin: 0,
              letterSpacing: '-0.3px'
            }}>
              Capacity & Tickets
            </h3>
            <div style={{
              flex: 1,
              height: '1px',
              background: 'linear-gradient(90deg, rgba(108,92,231,0.15), transparent)'
            }} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div style={{ animation: 'fadeInUp 0.5s ease 0.7s both' }}>
              <label style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.5px',
                textTransform: 'uppercase'
              }}>
                Capacity <span style={{ color: '#ff6b6b' }}>*</span>
              </label>
              <input
                type="number"
                name="capacity"
                value={formData.capacity}
                onChange={handleChange}
                onFocus={() => handleFocus('capacity')}
                onBlur={() => handleBlur('capacity')}
                placeholder="e.g., 100"
                style={futuristicInputStyle('capacity')}
              />
            </div>

            <div style={{ animation: 'fadeInUp 0.5s ease 0.75s both' }}>
              <label style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.5px',
                textTransform: 'uppercase'
              }}>
                Minimum Attendees
              </label>
              <input
                type="number"
                name="min_attendees"
                value={formData.min_attendees}
                onChange={handleChange}
                onFocus={() => handleFocus('min_attendees')}
                onBlur={() => handleBlur('min_attendees')}
                placeholder="e.g., 10"
                style={futuristicInputStyle('min_attendees')}
              />
            </div>

            <div style={{ animation: 'fadeInUp 0.5s ease 0.8s both' }}>
              <label style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.5px',
                textTransform: 'uppercase'
              }}>
                Max Per Person
              </label>
              <input
                type="number"
                name="max_per_person"
                value={formData.max_per_person}
                onChange={handleChange}
                onFocus={() => handleFocus('max_per_person')}
                onBlur={() => handleBlur('max_per_person')}
                placeholder="e.g., 2"
                style={futuristicInputStyle('max_per_person')}
              />
            </div>

            <div style={{ animation: 'fadeInUp 0.5s ease 0.85s both' }}>
              <label style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.5px',
                textTransform: 'uppercase'
              }}>
                Ticket Price (₹)
              </label>
              <input
                type="number"
                name="ticket_price"
                value={formData.ticket_price}
                onChange={handleChange}
                onFocus={() => handleFocus('ticket_price')}
                onBlur={() => handleBlur('ticket_price')}
                placeholder="0 for free"
                style={futuristicInputStyle('ticket_price')}
              />
            </div>

            <div style={{ animation: 'fadeInUp 0.5s ease 0.9s both' }}>
              <label style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.5px',
                textTransform: 'uppercase'
              }}>
                Early Bird Price (₹)
              </label>
              <input
                type="number"
                name="early_bird_price"
                value={formData.early_bird_price}
                onChange={handleChange}
                onFocus={() => handleFocus('early_bird_price')}
                onBlur={() => handleBlur('early_bird_price')}
                placeholder="Discounted price"
                style={futuristicInputStyle('early_bird_price')}
              />
            </div>

            <div style={{ animation: 'fadeInUp 0.5s ease 0.95s both' }}>
              <label style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.5px',
                textTransform: 'uppercase'
              }}>
                Early Bird Deadline
              </label>
              <div style={{
                position: 'relative',
                background: 'rgba(0,0,0,0.25)',
                border: `1.5px solid ${isFocused.early_bird_deadline ? '#6C5CE7' : 'rgba(255,255,255,0.06)'}`,
                borderRadius: '16px',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
              }}>
                <input
                  type="date"
                  name="early_bird_deadline"
                  value={formData.early_bird_deadline}
                  onChange={handleChange}
                  onFocus={() => handleFocus('early_bird_deadline')}
                  onBlur={() => handleBlur('early_bird_deadline')}
                  style={{
                    width: '100%',
                    padding: '14px 16px',
                    background: 'transparent',
                    border: 'none',
                    fontSize: '14px',
                    color: '#ffffff',
                    outline: 'none',
                    fontWeight: 500,
                    fontFamily: "'Inter', -apple-system, sans-serif",
                    cursor: 'pointer'
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* ========== ORGANIZER ========== */}
        <div id="section-organizer" style={{ marginBottom: '40px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            marginBottom: '20px'
          }}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: '12px',
              background: 'rgba(108,92,231,0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '18px',
              color: '#a29bfe'
            }}>👤</div>
            <h3 style={{
              fontSize: '18px',
              fontWeight: 600,
              color: '#f0f2fa',
              margin: 0,
              letterSpacing: '-0.3px'
            }}>
              Organizer Information
            </h3>
            <div style={{
              flex: 1,
              height: '1px',
              background: 'linear-gradient(90deg, rgba(108,92,231,0.15), transparent)'
            }} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div style={{ animation: 'fadeInUp 0.5s ease 1s both' }}>
              <label style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.5px',
                textTransform: 'uppercase'
              }}>
                Organizer Name
              </label>
              <input
                type="text"
                name="organizer_name"
                value={formData.organizer_name}
                onChange={handleChange}
                onFocus={() => handleFocus('organizer_name')}
                onBlur={() => handleBlur('organizer_name')}
                placeholder="Name of organizer"
                style={futuristicInputStyle('organizer_name')}
              />
            </div>

            <div style={{ animation: 'fadeInUp 0.5s ease 1.05s both' }}>
              <label style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.5px',
                textTransform: 'uppercase'
              }}>
                Organizer Email
              </label>
              <input
                type="email"
                name="organizer_email"
                value={formData.organizer_email}
                onChange={handleChange}
                onFocus={() => handleFocus('organizer_email')}
                onBlur={() => handleBlur('organizer_email')}
                placeholder="contact@example.com"
                style={futuristicInputStyle('organizer_email')}
              />
            </div>

            <div style={{ animation: 'fadeInUp 0.5s ease 1.1s both' }}>
              <label style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.5px',
                textTransform: 'uppercase'
              }}>
                Organizer Phone
              </label>
              <input
                type="text"
                name="organizer_phone"
                value={formData.organizer_phone}
                onChange={handleChange}
                onFocus={() => handleFocus('organizer_phone')}
                onBlur={() => handleBlur('organizer_phone')}
                placeholder="Phone number"
                style={futuristicInputStyle('organizer_phone')}
              />
            </div>

            <div style={{ animation: 'fadeInUp 0.5s ease 1.15s both' }}>
              <label style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.5px',
                textTransform: 'uppercase'
              }}>
                Event Website
              </label>
              <input
                type="url"
                name="event_website"
                value={formData.event_website}
                onChange={handleChange}
                onFocus={() => handleFocus('event_website')}
                onBlur={() => handleBlur('event_website')}
                placeholder="https://example.com"
                style={futuristicInputStyle('event_website')}
              />
            </div>

            <div style={{ gridColumn: 'span 2', animation: 'fadeInUp 0.5s ease 1.2s both' }}>
              <label style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.5px',
                textTransform: 'uppercase'
              }}>
                Speakers
              </label>
              <input
                type="text"
                name="speakers"
                value={formData.speakers}
                onChange={handleChange}
                onFocus={() => handleFocus('speakers')}
                onBlur={() => handleBlur('speakers')}
                placeholder="e.g., John Doe, Jane Smith (separate with commas)"
                style={futuristicInputStyle('speakers')}
              />
            </div>
          </div>
        </div>

        {/* ========== ADDITIONAL DETAILS ========== */}
        <div id="section-details" style={{ marginBottom: '40px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            marginBottom: '20px'
          }}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: '12px',
              background: 'rgba(108,92,231,0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '18px',
              color: '#a29bfe'
            }}>📎</div>
            <h3 style={{
              fontSize: '18px',
              fontWeight: 600,
              color: '#f0f2fa',
              margin: 0,
              letterSpacing: '-0.3px'
            }}>
              Additional Details
            </h3>
            <div style={{
              flex: 1,
              height: '1px',
              background: 'linear-gradient(90deg, rgba(108,92,231,0.15), transparent)'
            }} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div style={{ gridColumn: 'span 2', animation: 'fadeInUp 0.5s ease 1.25s both' }}>
              <label style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.5px',
                textTransform: 'uppercase'
              }}>
                Agenda
              </label>
              <textarea
                name="agenda"
                value={formData.agenda}
                onChange={handleChange}
                onFocus={() => handleFocus('agenda')}
                onBlur={() => handleBlur('agenda')}
                rows="3"
                placeholder="Event schedule or agenda"
                style={{
                  ...futuristicInputStyle('agenda'),
                  resize: 'vertical',
                  minHeight: '80px',
                  fontFamily: 'inherit'
                }}
              />
            </div>

            <div style={{ gridColumn: 'span 2', animation: 'fadeInUp 0.5s ease 1.3s both' }}>
              <label style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.5px',
                textTransform: 'uppercase'
              }}>
                Rules & Guidelines
              </label>
              <textarea
                name="rules"
                value={formData.rules}
                onChange={handleChange}
                onFocus={() => handleFocus('rules')}
                onBlur={() => handleBlur('rules')}
                rows="2"
                placeholder="Event rules and guidelines"
                style={{
                  ...futuristicInputStyle('rules'),
                  resize: 'vertical',
                  minHeight: '60px',
                  fontFamily: 'inherit'
                }}
              />
            </div>

            <div style={{ gridColumn: 'span 2', animation: 'fadeInUp 0.5s ease 1.35s both' }}>
              <label style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.5px',
                textTransform: 'uppercase'
              }}>
                Refund Policy
              </label>
              <textarea
                name="refund_policy"
                value={formData.refund_policy}
                onChange={handleChange}
                onFocus={() => handleFocus('refund_policy')}
                onBlur={() => handleBlur('refund_policy')}
                rows="2"
                placeholder="Cancellation and refund policy"
                style={{
                  ...futuristicInputStyle('refund_policy'),
                  resize: 'vertical',
                  minHeight: '60px',
                  fontFamily: 'inherit'
                }}
              />
            </div>

            <div style={{ animation: 'fadeInUp 0.5s ease 1.4s both' }}>
              <label style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.5px',
                textTransform: 'uppercase'
              }}>
                Event Hashtag
              </label>
              <input
                type="text"
                name="hashtag"
                value={formData.hashtag}
                onChange={handleChange}
                onFocus={() => handleFocus('hashtag')}
                onBlur={() => handleBlur('hashtag')}
                placeholder="#EventName"
                style={futuristicInputStyle('hashtag')}
              />
            </div>

            <div style={{ animation: 'fadeInUp 0.5s ease 1.45s both' }}>
              <label style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.5px',
                textTransform: 'uppercase'
              }}>
                Registration Deadline
              </label>
              <div style={{
                position: 'relative',
                background: 'rgba(0,0,0,0.25)',
                border: `1.5px solid ${isFocused.registration_deadline ? '#6C5CE7' : 'rgba(255,255,255,0.06)'}`,
                borderRadius: '16px',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
              }}>
                <input
                  type="date"
                  name="registration_deadline"
                  value={formData.registration_deadline}
                  onChange={handleChange}
                  onFocus={() => handleFocus('registration_deadline')}
                  onBlur={() => handleBlur('registration_deadline')}
                  style={{
                    width: '100%',
                    padding: '14px 16px',
                    background: 'transparent',
                    border: 'none',
                    fontSize: '14px',
                    color: '#ffffff',
                    outline: 'none',
                    fontWeight: 500,
                    fontFamily: "'Inter', -apple-system, sans-serif",
                    cursor: 'pointer'
                  }}
                />
              </div>
            </div>

            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '12px', 
              paddingTop: '10px',
              animation: 'fadeInUp 0.5s ease 1.5s both' 
            }}>
              <label style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                fontSize: '14px',
                color: '#b3b8ff',
                fontWeight: 500,
                cursor: 'pointer'
              }}>
                <input
                  type="checkbox"
                  name="requires_approval"
                  checked={formData.requires_approval}
                  onChange={handleChange}
                  style={{
                    width: '18px',
                    height: '18px',
                    accentColor: '#6C5CE7',
                    cursor: 'pointer',
                    borderRadius: '6px',
                    transition: 'all 0.2s ease'
                  }}
                />
                Requires Admin Approval
              </label>
            </div>
          </div>
        </div>

        {/* ========== SETTINGS ========== */}
        <div id="section-settings" style={{ marginBottom: '40px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            marginBottom: '20px'
          }}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: '12px',
              background: 'rgba(108,92,231,0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '18px',
              color: '#a29bfe'
            }}>⚙️</div>
            <h3 style={{
              fontSize: '18px',
              fontWeight: 600,
              color: '#f0f2fa',
              margin: 0,
              letterSpacing: '-0.3px'
            }}>
              Settings
            </h3>
            <div style={{
              flex: 1,
              height: '1px',
              background: 'linear-gradient(90deg, rgba(108,92,231,0.15), transparent)'
            }} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div style={{ animation: 'fadeInUp 0.5s ease 1.55s both' }}>
              <label style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.5px',
                textTransform: 'uppercase'
              }}>
                Visibility
              </label>
              <select
                name="visibility"
                value={formData.visibility}
                onChange={handleChange}
                onFocus={() => handleFocus('visibility')}
                onBlur={() => handleBlur('visibility')}
                style={{
                  ...futuristicInputStyle('visibility'),
                  appearance: 'none',
                  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%236a6f8a' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E")`,
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'right 16px center',
                  paddingRight: '40px',
                  cursor: 'pointer'
                }}
              >
                {visibilityOptions.map(opt => (
                  <option key={opt.value} value={opt.value} style={{ background: '#14182b', color: '#f0f2fa' }}>
                    {opt.icon} {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '12px', 
              paddingTop: '10px',
              animation: 'fadeInUp 0.5s ease 1.6s both' 
            }}>
              <label style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                fontSize: '14px',
                color: '#b3b8ff',
                fontWeight: 500,
                cursor: 'pointer'
              }}>
                <input
                  type="checkbox"
                  name="is_featured"
                  checked={formData.is_featured}
                  onChange={handleChange}
                  style={{
                    width: '18px',
                    height: '18px',
                    accentColor: '#6C5CE7',
                    cursor: 'pointer',
                    borderRadius: '6px'
                  }}
                />
                ⭐ Featured Event
              </label>
            </div>

            <div style={{ gridColumn: 'span 2', animation: 'fadeInUp 0.5s ease 1.65s both' }}>
              <label style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#8a8fbf',
                display: 'block',
                marginBottom: '6px',
                letterSpacing: '0.5px',
                textTransform: 'uppercase'
              }}>
                Color Theme
              </label>
              <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                <input
                  type="color"
                  name="color_theme"
                  value={formData.color_theme}
                  onChange={handleChange}
                  style={{
                    width: '48px',
                    height: '48px',
                    padding: '2px',
                    border: '2px solid rgba(255,255,255,0.08)',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    background: 'transparent',
                    transition: 'all 0.3s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = '#6C5CE7';
                    e.currentTarget.style.transform = 'scale(1.05)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)';
                    e.currentTarget.style.transform = 'scale(1)';
                  }}
                />
                <input
                  type="text"
                  value={formData.color_theme}
                  onChange={(e) => setFormData({ ...formData, color_theme: e.target.value })}
                  onFocus={() => handleFocus('color_theme')}
                  onBlur={() => handleBlur('color_theme')}
                  style={{
                    ...futuristicInputStyle('color_theme'),
                    flex: 1
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* ========== EVENT IMAGE ========== */}
        <div style={{ marginBottom: '40px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            marginBottom: '20px'
          }}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: '12px',
              background: 'rgba(108,92,231,0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '18px',
              color: '#a29bfe'
            }}>🖼️</div>
            <h3 style={{
              fontSize: '18px',
              fontWeight: 600,
              color: '#f0f2fa',
              margin: 0,
              letterSpacing: '-0.3px'
            }}>
              Event Image
            </h3>
            <div style={{
              flex: 1,
              height: '1px',
              background: 'linear-gradient(90deg, rgba(108,92,231,0.15), transparent)'
            }} />
          </div>
          <div
            onClick={() => document.getElementById('image-upload').click()}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '24px',
              padding: '24px 32px',
              background: imagePreview ? 'rgba(108,92,231,0.04)' : 'rgba(255,255,255,0.02)',
              border: `1.5px dashed ${isDragging ? '#6C5CE7' : imagePreview ? '#6C5CE7' : 'rgba(255,255,255,0.06)'}`,
              borderRadius: '20px',
              cursor: 'pointer',
              transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
              animation: 'fadeInUp 0.5s ease 1.7s both',
              boxShadow: isDragging ? '0 0 0 4px rgba(108,92,231,0.06)' : imagePreview ? '0 0 0 4px rgba(108,92,231,0.03)' : 'none',
              transform: isDragging ? 'scale(1.01)' : 'scale(1)',
              backdropFilter: 'blur(4px)'
            }}
            onMouseEnter={(e) => {
              if (!isDragging) {
                e.currentTarget.style.borderColor = '#6C5CE7';
                e.currentTarget.style.background = 'rgba(108,92,231,0.04)';
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 8px 32px rgba(108,92,231,0.04)';
              }
            }}
            onMouseLeave={(e) => {
              if (!isDragging) {
                if (!imagePreview) {
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)';
                }
                e.currentTarget.style.background = imagePreview ? 'rgba(108,92,231,0.04)' : 'rgba(255,255,255,0.02)';
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = imagePreview ? '0 0 0 4px rgba(108,92,231,0.03)' : 'none';
              }
            }}
          >
            {imagePreview ? (
              <img src={imagePreview} alt="Event" style={{
                width: '90px',
                height: '90px',
                borderRadius: '14px',
                objectFit: 'cover',
                border: '2px solid #6C5CE7',
                boxShadow: '0 4px 20px rgba(108,92,231,0.15)',
                transition: 'all 0.3s ease'
              }} />
            ) : (
              <div style={{
                width: '90px',
                height: '90px',
                borderRadius: '14px',
                background: isDragging ? 'rgba(108,92,231,0.08)' : 'rgba(255,255,255,0.03)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '36px',
                color: '#6a6f8a',
                border: '1px dashed rgba(108,92,231,0.08)',
                transition: 'all 0.3s ease'
              }}>🖼️</div>
            )}
            <div>
              <div style={{
                fontWeight: 600,
                color: '#f0f2fa',
                fontSize: '16px',
                marginBottom: '4px'
              }}>
                {imageFile ? imageFile.name : 'Click or drag to upload image'}
              </div>
              <div style={{
                fontSize: '14px',
                color: '#8a8fbf',
                marginBottom: '6px'
              }}>
                {imageFile ? 'Click to change' : 'Upload an event image (optional)'}
              </div>
              <div style={{
                display: 'flex',
                gap: '16px',
                flexWrap: 'wrap'
              }}>
                <span style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '4px 12px',
                  background: 'rgba(108,92,231,0.04)',
                  borderRadius: '20px',
                  fontSize: '12px',
                  color: '#6a6f8a',
                  border: '1px solid rgba(255,255,255,0.04)'
                }}>📁 JPG, PNG, GIF</span>
                <span style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '4px 12px',
                  background: 'rgba(108,92,231,0.04)',
                  borderRadius: '20px',
                  fontSize: '12px',
                  color: '#6a6f8a',
                  border: '1px solid rgba(255,255,255,0.04)'
                }}>📏 Max 5MB</span>
                {isDragging && (
                  <span style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '4px 12px',
                    background: 'rgba(108,92,231,0.12)',
                    borderRadius: '20px',
                    fontSize: '12px',
                    color: '#a29bfe',
                    fontWeight: 600,
                    border: '1px solid rgba(108,92,231,0.15)',
                    animation: 'pulse 1s ease-in-out infinite'
                  }}>📤 Drop here!</span>
                )}
              </div>
            </div>
            {imagePreview && (
              <div style={{
                marginLeft: 'auto',
                padding: '6px 16px',
                background: 'rgba(0,184,148,0.08)',
                borderRadius: '20px',
                color: '#55efc4',
                fontSize: '13px',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                border: '1px solid rgba(0,184,148,0.1)'
              }}>
                ✅ Uploaded
              </div>
            )}
          </div>
          <input
            id="image-upload"
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            style={{ display: 'none' }}
          />
        </div>

        {/* Submit Buttons */}
        <div style={{
          display: 'flex',
          gap: '16px',
          paddingTop: '28px',
          borderTop: '1px solid rgba(255,255,255,0.04)',
          animation: 'fadeInUp 0.5s ease 1.8s both'
        }}>
          <button
            type="submit"
            disabled={loading}
            style={{
              flex: 1,
              padding: '18px 32px',
              borderRadius: '20px',
              border: 'none',
              background: loading 
                ? 'rgba(255,255,255,0.05)' 
                : 'linear-gradient(135deg, #6C5CE7, #A29BFE)',
              color: loading ? '#6a6f8a' : 'white',
              fontWeight: 700,
              fontSize: '16px',
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              boxShadow: loading 
                ? 'none' 
                : '0 4px 28px rgba(108,92,231,0.3)',
              opacity: loading ? 0.5 : 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '12px',
              position: 'relative',
              overflow: 'hidden'
            }}
            onMouseEnter={(e) => {
              if (!loading) {
                e.currentTarget.style.transform = 'translateY(-3px)';
                e.currentTarget.style.boxShadow = '0 8px 40px rgba(108,92,231,0.4)';
              }
            }}
            onMouseLeave={(e) => {
              if (!loading) {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 28px rgba(108,92,231,0.3)';
              }
            }}
          >
            {loading ? (
              <>
                <span style={{
                  display: 'inline-block',
                  width: '24px',
                  height: '24px',
                  border: '2px solid rgba(255,255,255,0.2)',
                  borderTop: '2px solid #a29bfe',
                  borderRadius: '50%',
                  animation: 'spin 0.8s linear infinite'
                }} />
                Creating Event...
              </>
            ) : (
              <>
                <span style={{ fontSize: '20px' }}>🚀</span>
                {isSubAdmin ? 'Create Event as Sub Admin' : 'Publish Event'}
                <span style={{
                  display: 'inline-block',
                  padding: '2px 12px',
                  borderRadius: '20px',
                  background: 'rgba(255,255,255,0.12)',
                  fontSize: '11px',
                  fontWeight: 600
                }}>
                  {progress}% Complete
                </span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => navigate('/management-dashboard')}
            style={{
              padding: '18px 32px',
              borderRadius: '20px',
              border: '1.5px solid rgba(255,255,255,0.06)',
              background: 'transparent',
              color: '#b3b8ff',
              fontWeight: 600,
              fontSize: '16px',
              cursor: 'pointer',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              backdropFilter: 'blur(4px)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = '#6C5CE7';
              e.currentTarget.style.color = '#ffffff';
              e.currentTarget.style.background = 'rgba(108,92,231,0.06)';
              e.currentTarget.style.transform = 'translateY(-3px)';
              e.currentTarget.style.boxShadow = '0 4px 20px rgba(108,92,231,0.06)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)';
              e.currentTarget.style.color = '#b3b8ff';
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            Cancel
          </button>
        </div>
      </form>

      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(30px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 0.5; }
          50% { transform: scale(1.2); opacity: 1; }
        }
        @keyframes pulseGlow {
          0%, 100% { box-shadow: 0 6px 24px rgba(108,92,231,0.35); }
          50% { box-shadow: 0 6px 40px rgba(108,92,231,0.55); }
        }
        ::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        ::-webkit-scrollbar-track {
          background: rgba(255,255,255,0.02);
          border-radius: 10px;
        }
        ::-webkit-scrollbar-thumb {
          background: rgba(108,92,231,0.3);
          border-radius: 10px;
        }
        ::-webkit-scrollbar-thumb:hover {
          background: rgba(108,92,231,0.5);
        }
        input[type="date"]::-webkit-calendar-picker-indicator,
        input[type="time"]::-webkit-calendar-picker-indicator {
          filter: invert(0.8) sepia(1) saturate(3) hue-rotate(220deg);
          cursor: pointer;
          opacity: 0.5;
          transition: 0.3s;
        }
        input[type="date"]::-webkit-calendar-picker-indicator:hover,
        input[type="time"]::-webkit-calendar-picker-indicator:hover {
          opacity: 1;
          transform: scale(1.1);
        }
        input[type="date"]::-moz-calendar-picker-indicator,
        input[type="time"]::-moz-calendar-picker-indicator {
          filter: invert(0.8) sepia(1) saturate(3) hue-rotate(220deg);
        }
      `}</style>
    </div>
  );
}