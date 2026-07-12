// src/components/CreateEvent.jsx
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

  // ============================================
  // EVENT TYPE SELECTION POPUP
  // ============================================
  const [showEventTypePopup, setShowEventTypePopup] = useState(true);
  const [selectedEventType, setSelectedEventType] = useState(null);

  // ============================================
  // STEP MANAGEMENT
  // ============================================
  const [step, setStep] = useState(1);
  const [eventId, setEventId] = useState(null);
  const [subEvents, setSubEvents] = useState([]);
  const [editingSubEventIndex, setEditingSubEventIndex] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');

  useEffect(() => {
    const loggedInUser = localStorage.getItem('user');
    if (loggedInUser) {
      const parsedUser = JSON.parse(loggedInUser);
      setUser(parsedUser);
    } else {
      navigate('/login');
    }
    setLoadingUser(false);
  }, [navigate]);

  // ============================================
  // EVENT FORM DATA
  // ============================================
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'conference',
    custom_category: '',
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
    status: 'published',
    is_paid: false,
    max_free_tickets: 1
  });

  // ============================================
  // TICKET TYPES STATE
  // ============================================
  const [ticketTypes, setTicketTypes] = useState([]);
  const [editingTicketIndex, setEditingTicketIndex] = useState(null);

  // ============================================
  // SUB-EVENT FORM DATA
  // ============================================
  const [subEventData, setSubEventData] = useState({
    title: '',
    description: '',
    capacity: '',
    duration: '',
    start_time: '',
    end_time: '',
    venue: '',
    speaker: '',
    max_participants: '',
    is_limited: false
  });

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [activeSection, setActiveSection] = useState('basic');
  const [isFocused, setIsFocused] = useState({});
  const [progress, setProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  // Predefined category options with icons
  const predefinedCategories = [
    { value: 'conference', label: '🎤 Conference' },
    { value: 'workshop', label: '🔧 Workshop' },
    { value: 'cultural', label: '🎭 Cultural Fest' },
    { value: 'sports', label: '⚽ Sports' },
    { value: 'academic', label: '📚 Academic' },
    { value: 'seminar', label: '📋 Seminar' },
    { value: 'networking', label: '🤝 Networking' },
    { value: 'college_event', label: '🏫 College Event' },
    { value: 'comedy_show', label: '😂 Comedy Show' },
    { value: 'music_festival', label: '🎵 Music Festival' },
    { value: 'food_festival', label: '🍔 Food Festival' },
    { value: 'tech_conf', label: '💻 Tech Conference' },
    { value: 'hackathon', label: '💡 Hackathon' },
    { value: 'career_fair', label: '💼 Career Fair' },
    { value: 'other', label: '📌 Other (Custom)' }
  ];

  const [showCustomCategory, setShowCustomCategory] = useState(false);

  useEffect(() => {
    const requiredFields = ['title', 'description', 'event_date', 'capacity'];
    const filled = requiredFields.filter(field => formData[field]?.trim()).length;
    setProgress(Math.round((filled / requiredFields.length) * 100));
  }, [formData]);

  // ============================================
  // HANDLE EVENT TYPE SELECTION
  // ============================================
  const handleEventTypeSelect = (type) => {
    setSelectedEventType(type);
    setFormData({ ...formData, is_paid: type === 'paid' });
    if (type === 'paid' && ticketTypes.length === 0) {
      setTicketTypes([{
        id: Date.now(),
        name: 'General Pass',
        description: 'Standard entry pass',
        price: 100,
        type: 'general',
        max_purchase_per_user: 5,
        available_quantity: 100,
        features: ['Standard Access']
      }]);
    }
    setShowEventTypePopup(false);
  };

  const handleEventChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    if (name === 'category') {
      setShowCustomCategory(value === 'other');
      if (value !== 'other') {
        setFormData({
          ...formData,
          category: value,
          custom_category: ''
        });
      } else {
        setFormData({
          ...formData,
          category: value
        });
      }
      return;
    }

    if (name === 'custom_category') {
      setFormData({
        ...formData,
        custom_category: value
      });
      return;
    }

    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  const getFinalCategory = () => {
    if (formData.category === 'other' && formData.custom_category.trim()) {
      return formData.custom_category.trim();
    }
    return formData.category;
  };

  const handleSubEventChange = (e) => {
    const { name, value, type, checked } = e.target;
    setSubEventData({
      ...subEventData,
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
  // TICKET TYPE CRUD OPERATIONS
  // ============================================
  const addTicketType = () => {
    const newType = {
      id: Date.now(),
      name: `Pass ${ticketTypes.length + 1}`,
      description: 'New ticket type',
      price: 0,
      type: 'general',
      max_purchase_per_user: 5,
      available_quantity: 100,
      features: ['Standard Access']
    };
    setTicketTypes([...ticketTypes, newType]);
    setEditingTicketIndex(ticketTypes.length);
  };

  const updateTicketType = (index, field, value) => {
    const updated = [...ticketTypes];
    updated[index][field] = value;
    setTicketTypes(updated);
  };

  const removeTicketType = (index) => {
    if (window.confirm('Remove this ticket type?')) {
      setTicketTypes(ticketTypes.filter((_, i) => i !== index));
      if (editingTicketIndex === index) {
        setEditingTicketIndex(null);
      }
    }
  };

  // ============================================
  // STEP 1: Create Main Event
  // ============================================
  const createMainEvent = async () => {
    setLoading(true);
    setMessage('');
    setMessageType('');

    if (!formData.title || !formData.description || !formData.event_date || !formData.capacity) {
      setMessage('❌ Please fill in all required fields.');
      setMessageType('error');
      setLoading(false);
      return;
    }

    if (formData.category === 'other' && !formData.custom_category.trim()) {
      setMessage('❌ Please enter a custom category name.');
      setMessageType('error');
      setLoading(false);
      return;
    }

    try {
      const loggedInUser = localStorage.getItem('user');
      let currentUser = null;
      if (loggedInUser) {
        currentUser = JSON.parse(loggedInUser);
      }

      if (!currentUser || !currentUser.org_code) {
        setMessage('❌ Organization code not found. Please logout and login again.');
        setMessageType('error');
        setLoading(false);
        return;
      }

      let userType = 'management';
      if (currentUser.user_type === 'sub_admin' || 
          currentUser.role === 'sub_admin' || 
          currentUser.loginType === 'subadmin' ||
          currentUser.user_type === 'subadmin' ||
          currentUser.role === 'subadmin') {
        userType = 'sub_admin';
      }

      const formDataToSend = new FormData();
      
      const finalCategory = getFinalCategory();
      
      Object.keys(formData).forEach((key) => {
        if (key === 'custom_category') return;
        if (formData[key] !== null && formData[key] !== undefined) {
          formDataToSend.append(key, formData[key]);
        }
      });
      
      formDataToSend.append('category', finalCategory);
      
      if (formData.is_paid) {
        const ticketTypesWithLimit = ticketTypes.map(ticket => ({
          ...ticket,
          max_purchase_per_user: ticket.max_purchase_per_user || 5
        }));
        formDataToSend.append('ticket_types', JSON.stringify(ticketTypesWithLimit));
      }
      
      formDataToSend.append('user_id', currentUser.id);
      formDataToSend.append('user_type', userType);
      formDataToSend.append('org_code', currentUser.org_code);
      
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

      if (response.data.status === 'success') {
        setEventId(response.data.event_id);
        setStep(2);
        setMessage('✅ Main event created! Now add sub-events.');
        setMessageType('success');
      } else {
        setMessage('❌ ' + (response.data.message || 'Failed to create event.'));
        setMessageType('error');
      }
    } catch (error) {
      console.error('Create event error:', error);
      setMessage('❌ Server error. Please try again.');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // STEP 2: Add Sub-Event
  // ============================================
  const addSubEvent = async () => {
    setLoading(true);
    setMessage('');
    setMessageType('');

    if (!subEventData.title || !subEventData.capacity) {
      setMessage('❌ Please fill in sub-event title and capacity.');
      setMessageType('error');
      setLoading(false);
      return;
    }

    try {
      const formDataToSend = new FormData();
      formDataToSend.append('parent_event_id', eventId);
      formDataToSend.append('title', subEventData.title);
      formDataToSend.append('description', subEventData.description);
      formDataToSend.append('capacity', subEventData.capacity);
      formDataToSend.append('duration', subEventData.duration);
      formDataToSend.append('start_time', subEventData.start_time);
      formDataToSend.append('end_time', subEventData.end_time);
      formDataToSend.append('venue', subEventData.venue);
      formDataToSend.append('speaker', subEventData.speaker);
      formDataToSend.append('max_participants', subEventData.max_participants);
      formDataToSend.append('is_limited', subEventData.is_limited ? '1' : '0');
      formDataToSend.append('user_id', user.id);
      formDataToSend.append('user_type', user.user_type || 'management');

      const response = await axios.post(
        `${API_BASE_URL}/events/create_sub_event.php`,
        formDataToSend,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );

      if (response.data.status === 'success') {
        setSubEvents([...subEvents, { 
          ...subEventData, 
          id: response.data.sub_event_id,
          registered_count: 0 
        }]);
        
        setSubEventData({
          title: '',
          description: '',
          capacity: '',
          duration: '',
          start_time: '',
          end_time: '',
          venue: '',
          speaker: '',
          max_participants: '',
          is_limited: false
        });
        
        setMessage('✅ Sub-event added successfully!');
        setMessageType('success');
        setEditingSubEventIndex(null);
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('❌ ' + response.data.message);
        setMessageType('error');
      }
    } catch (error) {
      console.error('Create sub-event error:', error);
      setMessage('❌ Failed to create sub-event. Please try again.');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const editSubEvent = (index) => {
    setSubEventData(subEvents[index]);
    setEditingSubEventIndex(index);
    document.getElementById('subevent-form')?.scrollIntoView({ behavior: 'smooth' });
  };

  const removeSubEvent = (index) => {
    if (window.confirm('Are you sure you want to remove this sub-event?')) {
      setSubEvents(subEvents.filter((_, i) => i !== index));
      if (editingSubEventIndex === index) {
        setEditingSubEventIndex(null);
        setSubEventData({
          title: '',
          description: '',
          capacity: '',
          duration: '',
          start_time: '',
          end_time: '',
          venue: '',
          speaker: '',
          max_participants: '',
          is_limited: false
        });
      }
    }
  };

  const publishAll = async () => {
    setLoading(true);
    setMessage('');
    setMessageType('');

    try {
      if (subEvents.length === 0) {
        setMessage('✅ Event published successfully!');
        setMessageType('success');
        setTimeout(() => {
          navigate('/event-dashboard');
        }, 1500);
        return;
      }

      setMessage(`✅ Event with ${subEvents.length} sub-event${subEvents.length > 1 ? 's' : ''} published successfully!`);
      setMessageType('success');
      setTimeout(() => {
        navigate('/event-dashboard');
      }, 2000);
    } catch (error) {
      console.error('Publish error:', error);
      setMessage('❌ Failed to publish. Please try again.');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const goBack = () => {
    if (step === 2) {
      setStep(1);
    } else if (step === 3) {
      setStep(2);
    }
  };

  const goToSummary = () => {
    setStep(3);
  };

  const goToDashboard = () => {
    navigate('/event-dashboard');
  };

  const isSubAdmin = user?.user_type === 'sub_admin' || user?.role === 'sub_admin' || user?.loginType === 'subadmin';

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

      {/* ============================================ */}
      {/* EVENT TYPE SELECTION POPUP */}
      {/* ============================================ */}
      {showEventTypePopup && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.7)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '20px',
          zIndex: 9999,
          animation: 'fadeIn 0.3s ease'
        }}>
          <div style={{
            background: 'rgba(20,25,45,0.9)',
            borderRadius: '32px',
            padding: '48px',
            maxWidth: '500px',
            width: '100%',
            border: '1px solid rgba(255,255,255,0.06)',
            boxShadow: '0 8px 48px rgba(0,0,0,0.4)',
            animation: 'scaleIn 0.3s ease'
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
                boxShadow: '0 8px 30px rgba(108,92,231,0.25)'
              }}>🎯</div>
              <h2 style={{
                fontSize: '24px',
                fontWeight: 800,
                color: '#f0f2fa',
                marginBottom: '8px'
              }}>
                Choose Event Type
              </h2>
              <p style={{ color: '#8a8fbf', fontSize: '14px' }}>
                Select the type of event you want to create
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <button
                onClick={() => handleEventTypeSelect('free')}
                style={{
                  padding: '24px',
                  borderRadius: '16px',
                  border: '2px solid rgba(255,255,255,0.06)',
                  background: 'rgba(255,255,255,0.02)',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  textAlign: 'left',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#6C5CE7';
                  e.currentTarget.style.background = 'rgba(108,92,231,0.05)';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)';
                  e.currentTarget.style.background = 'rgba(255,255,255,0.02)';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '12px',
                  background: 'rgba(0,184,148,0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '24px'
                }}>🆓</div>
                <div>
                  <div style={{ fontWeight: 700, color: '#f0f2fa', fontSize: '16px' }}>
                    Free Event
                  </div>
                  <div style={{ color: '#8a8fbf', fontSize: '13px', marginTop: '2px' }}>
                    No payment required • Users can book free tickets
                  </div>
                </div>
              </button>

              <button
                onClick={() => handleEventTypeSelect('paid')}
                style={{
                  padding: '24px',
                  borderRadius: '16px',
                  border: '2px solid rgba(255,255,255,0.06)',
                  background: 'rgba(255,255,255,0.02)',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  textAlign: 'left',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#FDCB6E';
                  e.currentTarget.style.background = 'rgba(253,203,110,0.05)';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)';
                  e.currentTarget.style.background = 'rgba(255,255,255,0.02)';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '12px',
                  background: 'rgba(253,203,110,0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '24px'
                }}>💰</div>
                <div>
                  <div style={{ fontWeight: 700, color: '#f0f2fa', fontSize: '16px' }}>
                    Paid Event
                  </div>
                  <div style={{ color: '#8a8fbf', fontSize: '13px', marginTop: '2px' }}>
                    Multiple ticket types • Payment required • Revenue tracking
                  </div>
                </div>
              </button>
            </div>

            <div style={{ marginTop: '24px', textAlign: 'center' }}>
              <button
                onClick={goToDashboard}
                style={{
                  padding: '10px 24px',
                  borderRadius: '10px',
                  border: '1.5px solid rgba(255,255,255,0.06)',
                  background: 'transparent',
                  color: '#8a8fbf',
                  fontSize: '13px',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)';
                  e.currentTarget.style.color = '#f0f2fa';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)';
                  e.currentTarget.style.color = '#8a8fbf';
                }}
              >
                ← Go Back
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Premium Header */}
      {!showEventTypePopup && (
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
                {step === 1 ? 'Create New Event' : step === 2 ? 'Add Sub-Events' : 'Event Summary'}
              </h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '4px' }}>
                <p style={{
                  color: '#8a8fbf',
                  fontSize: '14px',
                  margin: 0,
                  fontWeight: 500
                }}>
                  {isSubAdmin ? '🛡️ Sub Admin' : '🏛️ Management'}
                </p>
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '2px 14px',
                  borderRadius: '20px',
                  background: formData.is_paid ? 'rgba(253,203,110,0.15)' : 'rgba(0,184,148,0.12)',
                  color: formData.is_paid ? '#FDCB6E' : '#55efc4',
                  fontSize: '11px',
                  fontWeight: 600,
                  border: `1px solid ${formData.is_paid ? 'rgba(253,203,110,0.15)' : 'rgba(0,184,148,0.15)'}`
                }}>
                  {formData.is_paid ? '💰 Paid Event' : '🆓 Free Event'}
                </span>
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
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '2px 14px',
                  borderRadius: '20px',
                  background: 'rgba(108,92,231,0.12)',
                  color: '#a29bfe',
                  fontSize: '11px',
                  fontWeight: 600,
                  border: '1px solid rgba(108,92,231,0.15)'
                }}>
                  Step {step} of 3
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
              onClick={goToDashboard}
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
              📊 Dashboard
            </button>
          </div>
        </div>
      )}

      {!showEventTypePopup && (
        <div style={{
          maxWidth: '1200px',
          margin: '0 auto 30px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          position: 'relative',
          zIndex: 1
        }}>
          {[1, 2, 3].map((s) => (
            <div key={s} style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '10px 20px',
                borderRadius: '50px',
                background: step >= s ? 'rgba(108,92,231,0.15)' : 'rgba(255,255,255,0.03)',
                border: `1.5px solid ${step >= s ? 'rgba(108,92,231,0.3)' : 'rgba(255,255,255,0.04)'}`,
                flex: 1
              }}>
                <div style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  background: step >= s ? 'linear-gradient(135deg, #6C5CE7, #A29BFE)' : 'rgba(255,255,255,0.05)',
                  color: step >= s ? 'white' : 'rgba(255,255,255,0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '13px',
                  fontWeight: 700
                }}>
                  {step > s ? '✓' : s}
                </div>
                <span style={{
                  fontSize: '13px',
                  fontWeight: step >= s ? 600 : 400,
                  color: step >= s ? 'white' : 'rgba(255,255,255,0.3)'
                }}>
                  {s === 1 ? 'Event Details' : s === 2 ? 'Sub-Events' : 'Summary'}
                </span>
                {step > s && (
                  <span style={{ marginLeft: 'auto', color: '#55efc4', fontSize: '14px' }}>✅</span>
                )}
              </div>
              {s < 3 && (
                <div style={{
                  flex: 1,
                  height: '2px',
                  background: step > s ? 'rgba(108,92,231,0.3)' : 'rgba(255,255,255,0.04)',
                  maxWidth: '40px'
                }} />
              )}
            </div>
          ))}
        </div>
      )}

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

      {/* ============================================ */}
      {/* STEP 1: EVENT DETAILS */}
      {/* ============================================ */}
      {!showEventTypePopup && step === 1 && (
        <form onSubmit={(e) => { e.preventDefault(); createMainEvent(); }} style={{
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
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px'
          }}>
            <div>
              <h2 style={{
                fontSize: '22px',
                fontWeight: 700,
                color: '#f0f2fa',
                marginBottom: '4px'
              }}>
                📋 Event Details
              </h2>
              <p style={{
                color: '#8a8fbf',
                fontSize: '14px'
              }}>
                Fill in the basic event information
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowEventTypePopup(true);
                setSelectedEventType(null);
              }}
              style={{
                padding: '6px 16px',
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.06)',
                background: 'transparent',
                color: '#8a8fbf',
                fontSize: '12px',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = '#6C5CE7';
                e.currentTarget.style.color = '#f0f2fa';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)';
                e.currentTarget.style.color = '#8a8fbf';
              }}
            >
              🔄 Change Event Type
            </button>
          </div>
          
          <div style={{
            height: '3px',
            borderRadius: '4px',
            background: 'rgba(255,255,255,0.04)',
            position: 'relative',
            marginBottom: '24px',
            overflow: 'hidden'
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

          {/* Basic Information */}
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
                  Category <span style={{ color: '#ff6b6b' }}>*</span>
                </label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleEventChange}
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
                  {predefinedCategories.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              {showCustomCategory && (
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
                    Custom Category Name <span style={{ color: '#ff6b6b' }}>*</span>
                  </label>
                  <input
                    type="text"
                    name="custom_category"
                    value={formData.custom_category}
                    onChange={handleEventChange}
                    onFocus={() => handleFocus('custom_category')}
                    onBlur={() => handleBlur('custom_category')}
                    placeholder="e.g., College Event, Comedy Show, Tech Meetup..."
                    style={{
                      ...futuristicInputStyle('custom_category'),
                      borderColor: isFocused.custom_category ? '#6C5CE7' : 'rgba(108,92,231,0.3)',
                      background: 'rgba(108,92,231,0.05)'
                    }}
                  />
                  <div style={{
                    fontSize: '11px',
                    color: '#8a8fbf',
                    marginTop: '4px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}>
                    <span>💡</span>
                    <span>Enter any category name like "College Event", "Comedy Show", etc.</span>
                  </div>
                </div>
              )}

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
                  onChange={handleEventChange}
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
                  onChange={handleEventChange}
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

          {/* Date & Time */}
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
                    onChange={handleEventChange}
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
                    onChange={handleEventChange}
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
                    onChange={handleEventChange}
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
                    onChange={handleEventChange}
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

          {/* Venue Details */}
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
                  onChange={handleEventChange}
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
                  onChange={handleEventChange}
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
                  onChange={handleEventChange}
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
                  onChange={handleEventChange}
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
                  onChange={handleEventChange}
                  onFocus={() => handleFocus('parking_info')}
                  onBlur={() => handleBlur('parking_info')}
                  placeholder="Parking details for attendees"
                  style={futuristicInputStyle('parking_info')}
                />
              </div>
            </div>
          </div>

          {/* ============================================ */}
          {/* 🎟️ CAPACITY & TICKETS */}
          {/* ============================================ */}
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

            {/* Event Type Badge */}
            <div style={{
              marginBottom: '20px',
              padding: '10px 16px',
              borderRadius: '10px',
              background: formData.is_paid ? 'rgba(253,203,110,0.08)' : 'rgba(0,184,148,0.08)',
              border: `1px solid ${formData.is_paid ? 'rgba(253,203,110,0.15)' : 'rgba(0,184,148,0.15)'}`,
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <span style={{ fontSize: '16px' }}>{formData.is_paid ? '💰' : '🆓'}</span>
              <span style={{ fontSize: '13px', color: '#f0f2fa' }}>
                {formData.is_paid ? 'Paid Event - Configure ticket types below' : 'Free Event - Users can book tickets for free'}
              </span>
            </div>

            {/* Max tickets per user for FREE events */}
            {!formData.is_paid && (
              <div style={{ marginBottom: '16px' }}>
                <label style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#8a8fbf',
                  display: 'block',
                  marginBottom: '6px',
                  letterSpacing: '0.5px',
                  textTransform: 'uppercase'
                }}>
                  Max Free Tickets Per User
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, max_free_tickets: Math.max(1, (formData.max_free_tickets || 1) - 1) })}
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '50%',
                      border: '2px solid rgba(255,255,255,0.08)',
                      background: 'transparent',
                      color: '#ffffff',
                      fontSize: '18px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    -
                  </button>
                  <input
                    type="number"
                    name="max_free_tickets"
                    value={formData.max_free_tickets || 1}
                    onChange={handleEventChange}
                    min="1"
                    max="100"
                    style={{
                      width: '80px',
                      padding: '10px 14px',
                      background: 'rgba(255,255,255,0.04)',
                      border: '1.5px solid rgba(255,255,255,0.08)',
                      borderRadius: '12px',
                      fontSize: '18px',
                      color: '#ffffff',
                      textAlign: 'center',
                      outline: 'none',
                      fontWeight: 600
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, max_free_tickets: (formData.max_free_tickets || 1) + 1 })}
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '50%',
                      border: '2px solid rgba(255,255,255,0.08)',
                      background: 'transparent',
                      color: '#ffffff',
                      fontSize: '18px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    +
                  </button>
                  <span style={{ fontSize: '13px', color: '#8a8fbf', marginLeft: '4px' }}>
                    tickets per user
                  </span>
                </div>
                <div style={{ fontSize: '12px', color: '#6a6f8a', marginTop: '4px' }}>
                  Each user can book up to {formData.max_free_tickets || 1} ticket{formData.max_free_tickets > 1 ? 's' : ''} for this free event
                </div>
              </div>
            )}

            {/* Regular capacity fields */}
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
                  onChange={handleEventChange}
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
                  onChange={handleEventChange}
                  onFocus={() => handleFocus('min_attendees')}
                  onBlur={() => handleBlur('min_attendees')}
                  placeholder="e.g., 10"
                  style={futuristicInputStyle('min_attendees')}
                />
              </div>
            </div>

            {/* ============================================ */}
            {/* 🎫 TICKET TYPES */}
            {/* ============================================ */}
            {formData.is_paid && (
              <div style={{ 
                marginTop: '28px', 
                borderTop: '1px solid rgba(255,255,255,0.06)', 
                paddingTop: '24px'
              }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '16px'
                }}>
                  <div>
                    <span style={{ fontSize: '16px', fontWeight: 700, color: '#f0f2fa' }}>
                      🎫 Ticket Types
                    </span>
                    <span style={{ 
                      marginLeft: '12px',
                      fontSize: '12px', 
                      color: '#8a8fbf',
                      background: 'rgba(255,255,255,0.04)',
                      padding: '2px 12px',
                      borderRadius: '50px'
                    }}>
                      {ticketTypes.length} type{ticketTypes.length !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={addTicketType}
                    style={{
                      padding: '8px 20px',
                      borderRadius: '10px',
                      border: '1px dashed rgba(108,92,231,0.4)',
                      background: 'rgba(108,92,231,0.08)',
                      color: '#a29bfe',
                      fontSize: '13px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'all 0.3s ease',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'rgba(108,92,231,0.15)';
                      e.currentTarget.style.borderColor = 'rgba(108,92,231,0.6)';
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 4px 20px rgba(108,92,231,0.15)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'rgba(108,92,231,0.08)';
                      e.currentTarget.style.borderColor = 'rgba(108,92,231,0.4)';
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    ➕ Add Ticket Type
                  </button>
                </div>

                {/* Ticket Types Grid */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {ticketTypes.map((type, index) => (
                    <div
                      key={type.id}
                      style={{
                        background: 'rgba(255,255,255,0.03)',
                        borderRadius: '16px',
                        padding: '20px 24px',
                        border: '1px solid rgba(255,255,255,0.06)',
                        transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                        animation: 'fadeInUp 0.4s ease',
                        position: 'relative',
                        overflow: 'hidden'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = 'rgba(108,92,231,0.3)';
                        e.currentTarget.style.background = 'rgba(108,92,231,0.04)';
                        e.currentTarget.style.transform = 'translateX(6px)';
                        e.currentTarget.style.boxShadow = '0 8px 30px rgba(0,0,0,0.2)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)';
                        e.currentTarget.style.background = 'rgba(255,255,255,0.03)';
                        e.currentTarget.style.transform = 'translateX(0)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    >
                      {/* Gradient accent line */}
                      <div style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '4px',
                        height: '100%',
                        background: 'linear-gradient(180deg, #6C5CE7, #A29BFE)',
                        borderRadius: '4px 0 0 4px',
                        opacity: 0.5
                      }} />

                      {/* Ticket Type Header */}
                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: '12px',
                        flexWrap: 'wrap',
                        marginBottom: '14px'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                          <div style={{
                            width: '40px',
                            height: '40px',
                            borderRadius: '10px',
                            background: 'rgba(108,92,231,0.12)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '18px',
                            color: '#a29bfe'
                          }}>
                            🎫
                          </div>
                          <div>
                            <input
                              type="text"
                              value={type.name}
                              onChange={(e) => updateTicketType(index, 'name', e.target.value)}
                              placeholder="Pass Name"
                              style={{
                                background: 'transparent',
                                border: 'none',
                                color: '#f0f2fa',
                                fontSize: '18px',
                                fontWeight: 700,
                                outline: 'none',
                                width: '180px',
                                padding: '2px 4px',
                                borderBottom: '2px solid transparent',
                                transition: 'border-color 0.3s ease'
                              }}
                              onFocus={(e) => {
                                e.currentTarget.style.borderColor = '#6C5CE7';
                              }}
                              onBlur={(e) => {
                                e.currentTarget.style.borderColor = 'transparent';
                              }}
                            />
                            <div style={{ 
                              fontSize: '12px', 
                              color: '#8a8fbf',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                              marginTop: '2px'
                            }}>
                              <span style={{
                                padding: '1px 10px',
                                borderRadius: '50px',
                                background: 'rgba(108,92,231,0.1)',
                                color: '#a29bfe',
                                fontSize: '10px',
                                fontWeight: 600,
                                textTransform: 'capitalize'
                              }}>
                                {type.type || 'general'}
                              </span>
                              <span style={{
                                padding: '1px 10px',
                                borderRadius: '50px',
                                background: 'rgba(0,184,148,0.08)',
                                color: '#55efc4',
                                fontSize: '10px',
                                fontWeight: 600
                              }}>
                                Max: {type.max_purchase_per_user || 5} per user
                              </span>
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          <button
                            type="button"
                            onClick={() => removeTicketType(index)}
                            style={{
                              padding: '4px 12px',
                              borderRadius: '6px',
                              border: '1px solid rgba(255,107,107,0.2)',
                              background: 'transparent',
                              color: '#ff6b6b',
                              fontSize: '12px',
                              cursor: 'pointer',
                              transition: 'all 0.3s ease',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.background = 'rgba(255,107,107,0.1)';
                              e.currentTarget.style.borderColor = '#ff6b6b';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.background = 'transparent';
                              e.currentTarget.style.borderColor = 'rgba(255,107,107,0.2)';
                            }}
                          >
                            🗑️ Remove
                          </button>
                        </div>
                      </div>

                      {/* Ticket Type Fields */}
                      <div style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr 1fr 1fr 1fr',
                        gap: '12px',
                        marginTop: '4px'
                      }}>
                        <div>
                          <label style={{
                            fontSize: '10px',
                            textTransform: 'uppercase',
                            letterSpacing: '0.5px',
                            color: '#6a6f8a',
                            fontWeight: 600,
                            display: 'block',
                            marginBottom: '4px'
                          }}>
                            Price (₹)
                          </label>
                          <input
                            type="number"
                            value={type.price}
                            onChange={(e) => updateTicketType(index, 'price', parseFloat(e.target.value) || 0)}
                            placeholder="0"
                            style={{
                              width: '100%',
                              padding: '8px 12px',
                              borderRadius: '8px',
                              border: '1px solid rgba(255,255,255,0.06)',
                              background: 'rgba(255,255,255,0.04)',
                              color: '#ffffff',
                              fontSize: '14px',
                              fontWeight: 600,
                              outline: 'none',
                              transition: 'all 0.3s ease'
                            }}
                            onFocus={(e) => {
                              e.currentTarget.style.borderColor = '#6C5CE7';
                              e.currentTarget.style.boxShadow = '0 0 0 4px rgba(108,92,231,0.1)';
                            }}
                            onBlur={(e) => {
                              e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)';
                              e.currentTarget.style.boxShadow = 'none';
                            }}
                          />
                        </div>

                        <div>
                          <label style={{
                            fontSize: '10px',
                            textTransform: 'uppercase',
                            letterSpacing: '0.5px',
                            color: '#6a6f8a',
                            fontWeight: 600,
                            display: 'block',
                            marginBottom: '4px'
                          }}>
                            Available
                          </label>
                          <input
                            type="number"
                            value={type.available_quantity}
                            onChange={(e) => updateTicketType(index, 'available_quantity', parseInt(e.target.value) || 0)}
                            placeholder="100"
                            style={{
                              width: '100%',
                              padding: '8px 12px',
                              borderRadius: '8px',
                              border: '1px solid rgba(255,255,255,0.06)',
                              background: 'rgba(255,255,255,0.04)',
                              color: '#ffffff',
                              fontSize: '14px',
                              fontWeight: 600,
                              outline: 'none',
                              transition: 'all 0.3s ease'
                            }}
                            onFocus={(e) => {
                              e.currentTarget.style.borderColor = '#6C5CE7';
                              e.currentTarget.style.boxShadow = '0 0 0 4px rgba(108,92,231,0.1)';
                            }}
                            onBlur={(e) => {
                              e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)';
                              e.currentTarget.style.boxShadow = 'none';
                            }}
                          />
                        </div>

                        <div>
                          <label style={{
                            fontSize: '10px',
                            textTransform: 'uppercase',
                            letterSpacing: '0.5px',
                            color: '#6a6f8a',
                            fontWeight: 600,
                            display: 'block',
                            marginBottom: '4px'
                          }}>
                            Max Per User
                          </label>
                          <input
                            type="number"
                            value={type.max_purchase_per_user || 5}
                            onChange={(e) => updateTicketType(index, 'max_purchase_per_user', parseInt(e.target.value) || 0)}
                            placeholder="5"
                            min="1"
                            style={{
                              width: '100%',
                              padding: '8px 12px',
                              borderRadius: '8px',
                              border: '1px solid rgba(255,255,255,0.06)',
                              background: 'rgba(255,255,255,0.04)',
                              color: '#ffffff',
                              fontSize: '14px',
                              fontWeight: 600,
                              outline: 'none',
                              transition: 'all 0.3s ease'
                            }}
                            onFocus={(e) => {
                              e.currentTarget.style.borderColor = '#6C5CE7';
                              e.currentTarget.style.boxShadow = '0 0 0 4px rgba(108,92,231,0.1)';
                            }}
                            onBlur={(e) => {
                              e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)';
                              e.currentTarget.style.boxShadow = 'none';
                            }}
                          />
                        </div>

                        <div>
                          <label style={{
                            fontSize: '10px',
                            textTransform: 'uppercase',
                            letterSpacing: '0.5px',
                            color: '#6a6f8a',
                            fontWeight: 600,
                            display: 'block',
                            marginBottom: '4px'
                          }}>
                            Type
                          </label>
                          <select
                            value={type.type}
                            onChange={(e) => updateTicketType(index, 'type', e.target.value)}
                            style={{
                              width: '100%',
                              padding: '8px 12px',
                              borderRadius: '8px',
                              border: '1px solid rgba(255,255,255,0.06)',
                              background: 'rgba(255,255,255,0.04)',
                              color: '#ffffff',
                              fontSize: '13px',
                              outline: 'none',
                              cursor: 'pointer',
                              transition: 'all 0.3s ease'
                            }}
                            onFocus={(e) => {
                              e.currentTarget.style.borderColor = '#6C5CE7';
                            }}
                            onBlur={(e) => {
                              e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)';
                            }}
                          >
                            <option value="general" style={{ background: '#14182b' }}>General</option>
                            <option value="season" style={{ background: '#14182b' }}>Season Pass</option>
                            <option value="daily" style={{ background: '#14182b' }}>Daily Pass</option>
                            <option value="vip" style={{ background: '#14182b' }}>VIP Pass</option>
                            <option value="premium" style={{ background: '#14182b' }}>Premium</option>
                            <option value="group" style={{ background: '#14182b' }}>Group Pass</option>
                          </select>
                        </div>

                        <div>
                          <label style={{
                            fontSize: '10px',
                            textTransform: 'uppercase',
                            letterSpacing: '0.5px',
                            color: '#6a6f8a',
                            fontWeight: 600,
                            display: 'block',
                            marginBottom: '4px'
                          }}>
                            Status
                          </label>
                          <select
                            value={type.status || 'active'}
                            onChange={(e) => updateTicketType(index, 'status', e.target.value)}
                            style={{
                              width: '100%',
                              padding: '8px 12px',
                              borderRadius: '8px',
                              border: '1px solid rgba(255,255,255,0.06)',
                              background: 'rgba(255,255,255,0.04)',
                              color: '#ffffff',
                              fontSize: '13px',
                              outline: 'none',
                              cursor: 'pointer',
                              transition: 'all 0.3s ease'
                            }}
                          >
                            <option value="active" style={{ background: '#14182b' }}>🟢 Active</option>
                            <option value="inactive" style={{ background: '#14182b' }}>🔴 Inactive</option>
                          </select>
                        </div>
                      </div>

                      {/* Description and Features */}
                      <div style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr',
                        gap: '12px',
                        marginTop: '12px'
                      }}>
                        <div>
                          <label style={{
                            fontSize: '10px',
                            textTransform: 'uppercase',
                            letterSpacing: '0.5px',
                            color: '#6a6f8a',
                            fontWeight: 600,
                            display: 'block',
                            marginBottom: '4px'
                          }}>
                            Description
                          </label>
                          <input
                            type="text"
                            value={type.description}
                            onChange={(e) => updateTicketType(index, 'description', e.target.value)}
                            placeholder="e.g., Standard entry pass"
                            style={{
                              width: '100%',
                              padding: '8px 12px',
                              borderRadius: '8px',
                              border: '1px solid rgba(255,255,255,0.06)',
                              background: 'rgba(255,255,255,0.04)',
                              color: '#b3b8ff',
                              fontSize: '13px',
                              outline: 'none',
                              transition: 'all 0.3s ease'
                            }}
                            onFocus={(e) => {
                              e.currentTarget.style.borderColor = '#6C5CE7';
                            }}
                            onBlur={(e) => {
                              e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)';
                            }}
                          />
                        </div>
                        <div>
                          <label style={{
                            fontSize: '10px',
                            textTransform: 'uppercase',
                            letterSpacing: '0.5px',
                            color: '#6a6f8a',
                            fontWeight: 600,
                            display: 'block',
                            marginBottom: '4px'
                          }}>
                            Features <span style={{ fontWeight: 400, color: '#6a6f8a' }}>(comma separated)</span>
                          </label>
                          <input
                            type="text"
                            value={type.features ? type.features.join(', ') : ''}
                            onChange={(e) => {
                              const features = e.target.value.split(',').map(f => f.trim()).filter(f => f);
                              updateTicketType(index, 'features', features);
                            }}
                            placeholder="VIP Access, Meet & Greet"
                            style={{
                              width: '100%',
                              padding: '8px 12px',
                              borderRadius: '8px',
                              border: '1px solid rgba(255,255,255,0.06)',
                              background: 'rgba(255,255,255,0.04)',
                              color: '#8a8fbf',
                              fontSize: '13px',
                              outline: 'none',
                              transition: 'all 0.3s ease'
                            }}
                            onFocus={(e) => {
                              e.currentTarget.style.borderColor = '#6C5CE7';
                            }}
                            onBlur={(e) => {
                              e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)';
                            }}
                          />
                        </div>
                      </div>

                      {/* Feature badges */}
                      {type.features && type.features.length > 0 && (
                        <div style={{
                          display: 'flex',
                          gap: '6px',
                          flexWrap: 'wrap',
                          marginTop: '10px',
                          paddingTop: '10px',
                          borderTop: '1px solid rgba(255,255,255,0.04)'
                        }}>
                          {type.features.map((feature, fi) => (
                            <span key={fi} style={{
                              padding: '3px 12px',
                              borderRadius: '50px',
                              fontSize: '11px',
                              fontWeight: 500,
                              background: 'rgba(108,92,231,0.1)',
                              color: '#a29bfe',
                              border: '1px solid rgba(108,92,231,0.1)'
                            }}>
                              ✦ {feature}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {ticketTypes.length === 0 && (
                  <div style={{
                    textAlign: 'center',
                    padding: '40px 20px',
                    border: '1px dashed rgba(255,255,255,0.06)',
                    borderRadius: '16px',
                    color: '#8a8fbf',
                    fontSize: '14px',
                    animation: 'fadeInUp 0.5s ease'
                  }}>
                    <div style={{ fontSize: '40px', marginBottom: '8px' }}>🎫</div>
                    <p style={{ marginBottom: '4px', fontWeight: 500 }}>No ticket types configured</p>
                    <p style={{ fontSize: '13px', color: '#6a6f8a' }}>Click "Add Ticket Type" to create your first ticket</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Organizer */}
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
                  onChange={handleEventChange}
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
                  onChange={handleEventChange}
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
                  onChange={handleEventChange}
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
                  onChange={handleEventChange}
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
                  onChange={handleEventChange}
                  onFocus={() => handleFocus('speakers')}
                  onBlur={() => handleBlur('speakers')}
                  placeholder="e.g., John Doe, Jane Smith (separate with commas)"
                  style={futuristicInputStyle('speakers')}
                />
              </div>
            </div>
          </div>

          {/* Additional Details */}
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
                  onChange={handleEventChange}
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
                  onChange={handleEventChange}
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
                  onChange={handleEventChange}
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
                  onChange={handleEventChange}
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
                    onChange={handleEventChange}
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
                    onChange={handleEventChange}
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

          {/* Settings */}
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
                  onChange={handleEventChange}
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
                  <option value="public">🌍 Public</option>
                  <option value="private">🔒 Private</option>
                  <option value="unlisted">🔗 Unlisted</option>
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
                    onChange={handleEventChange}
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
                    onChange={handleEventChange}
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

          {/* Event Image */}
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

          {/* Navigation Buttons */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginTop: '24px',
            paddingTop: '24px',
            borderTop: '1px solid rgba(255,255,255,0.04)'
          }}>
            <button
              onClick={goToDashboard}
              style={{
                padding: '12px 32px',
                borderRadius: '14px',
                border: '1.5px solid rgba(255,255,255,0.06)',
                background: 'transparent',
                color: '#b3b8ff',
                fontWeight: 600,
                fontSize: '14px',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
            >
              Cancel
            </button>
            <button
              onClick={createMainEvent}
              disabled={loading}
              style={{
                padding: '12px 40px',
                borderRadius: '14px',
                border: 'none',
                background: loading ? 'rgba(255,255,255,0.05)' : 'linear-gradient(135deg, #6C5CE7, #A29BFE)',
                color: loading ? '#6a6f8a' : 'white',
                fontWeight: 700,
                fontSize: '15px',
                cursor: loading ? 'not-allowed' : 'pointer',
                transition: 'all 0.3s ease',
                boxShadow: loading ? 'none' : '0 4px 28px rgba(108,92,231,0.3)',
                opacity: loading ? 0.5 : 1,
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              {loading ? 'Creating...' : 'Next → Add Sub-Events'}
            </button>
          </div>
        </form>
      )}

      {/* STEP 2: ADD SUB-EVENTS */}
      {!showEventTypePopup && step === 2 && (
        <div style={{
          maxWidth: '1200px',
          margin: '0 auto',
          background: 'rgba(18,22,45,0.55)',
          backdropFilter: 'blur(28px) saturate(1.5)',
          WebkitBackdropFilter: 'blur(28px) saturate(1.5)',
          borderRadius: '40px',
          padding: '48px 56px',
          border: '1px solid rgba(255,255,255,0.03)',
          boxShadow: '0 8px 48px rgba(0,0,0,0.4)',
          position: 'relative',
          zIndex: 1,
          animation: 'fadeInUp 0.5s ease'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '8px'
          }}>
            <h2 style={{
              fontSize: '22px',
              fontWeight: 700,
              color: '#f0f2fa',
              margin: 0
            }}>
              🎯 Add Sub-Events
            </h2>
            <span style={{
              padding: '4px 16px',
              borderRadius: '50px',
              background: 'rgba(108,92,231,0.15)',
              color: '#a29bfe',
              fontSize: '13px',
              fontWeight: 600
            }}>
              {subEvents.length} Sub-Event{subEvents.length !== 1 ? 's' : ''}
            </span>
          </div>
          <p style={{
            color: '#8a8fbf',
            fontSize: '14px',
            marginBottom: '24px'
          }}>
            Add sub-events to your main event (e.g., games, workshops, sessions)
          </p>

          {/* Sub-Event Form */}
          <div id="subevent-form" style={{
            background: 'rgba(255,255,255,0.02)',
            borderRadius: '20px',
            padding: '24px',
            border: '1px solid rgba(255,255,255,0.04)',
            marginBottom: '24px'
          }}>
            <h3 style={{
              fontSize: '16px',
              fontWeight: 600,
              color: '#f0f2fa',
              marginBottom: '16px'
            }}>
              {editingSubEventIndex !== null ? '✏️ Edit Sub-Event' : '➕ New Sub-Event'}
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div>
                <label style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  color: '#8a8fbf',
                  display: 'block',
                  marginBottom: '4px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Sub-Event Title <span style={{ color: '#ff6b6b' }}>*</span>
                </label>
                <input
                  type="text"
                  name="title"
                  value={subEventData.title}
                  onChange={handleSubEventChange}
                  placeholder="e.g., Game 1, Workshop A, Session 1"
                  style={{
                    width: '100%',
                    padding: '10px 16px',
                    background: 'rgba(255,255,255,0.04)',
                    border: '1.5px solid rgba(255,255,255,0.08)',
                    borderRadius: '12px',
                    fontSize: '14px',
                    color: '#ffffff',
                    transition: 'all 0.3s ease',
                    outline: 'none',
                    fontWeight: 500
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = '#6C5CE7';
                    e.currentTarget.style.boxShadow = '0 0 0 4px rgba(108,92,231,0.1)';
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                />
              </div>

              <div>
                <label style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  color: '#8a8fbf',
                  display: 'block',
                  marginBottom: '4px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Capacity <span style={{ color: '#ff6b6b' }}>*</span>
                </label>
                <input
                  type="number"
                  name="capacity"
                  value={subEventData.capacity}
                  onChange={handleSubEventChange}
                  placeholder="Max participants"
                  style={{
                    width: '100%',
                    padding: '10px 16px',
                    background: 'rgba(255,255,255,0.04)',
                    border: '1.5px solid rgba(255,255,255,0.08)',
                    borderRadius: '12px',
                    fontSize: '14px',
                    color: '#ffffff',
                    transition: 'all 0.3s ease',
                    outline: 'none',
                    fontWeight: 500
                  }}
                />
              </div>

              <div style={{ gridColumn: 'span 2' }}>
                <label style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  color: '#8a8fbf',
                  display: 'block',
                  marginBottom: '4px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Description
                </label>
                <textarea
                  name="description"
                  value={subEventData.description}
                  onChange={handleSubEventChange}
                  rows="2"
                  placeholder="Describe this sub-event"
                  style={{
                    width: '100%',
                    padding: '10px 16px',
                    background: 'rgba(255,255,255,0.04)',
                    border: '1.5px solid rgba(255,255,255,0.08)',
                    borderRadius: '12px',
                    fontSize: '14px',
                    color: '#ffffff',
                    transition: 'all 0.3s ease',
                    outline: 'none',
                    fontWeight: 500,
                    resize: 'vertical',
                    fontFamily: 'inherit'
                  }}
                />
              </div>

              <div>
                <label style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  color: '#8a8fbf',
                  display: 'block',
                  marginBottom: '4px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Start Time
                </label>
                <input
                  type="time"
                  name="start_time"
                  value={subEventData.start_time}
                  onChange={handleSubEventChange}
                  style={{
                    width: '100%',
                    padding: '10px 16px',
                    background: 'rgba(255,255,255,0.04)',
                    border: '1.5px solid rgba(255,255,255,0.08)',
                    borderRadius: '12px',
                    fontSize: '14px',
                    color: '#ffffff',
                    transition: 'all 0.3s ease',
                    outline: 'none',
                    fontWeight: 500
                  }}
                />
              </div>

              <div>
                <label style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  color: '#8a8fbf',
                  display: 'block',
                  marginBottom: '4px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  End Time
                </label>
                <input
                  type="time"
                  name="end_time"
                  value={subEventData.end_time}
                  onChange={handleSubEventChange}
                  style={{
                    width: '100%',
                    padding: '10px 16px',
                    background: 'rgba(255,255,255,0.04)',
                    border: '1.5px solid rgba(255,255,255,0.08)',
                    borderRadius: '12px',
                    fontSize: '14px',
                    color: '#ffffff',
                    transition: 'all 0.3s ease',
                    outline: 'none',
                    fontWeight: 500
                  }}
                />
              </div>

              <div>
                <label style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  color: '#8a8fbf',
                  display: 'block',
                  marginBottom: '4px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Venue
                </label>
                <input
                  type="text"
                  name="venue"
                  value={subEventData.venue}
                  onChange={handleSubEventChange}
                  placeholder="Room/Hall name"
                  style={{
                    width: '100%',
                    padding: '10px 16px',
                    background: 'rgba(255,255,255,0.04)',
                    border: '1.5px solid rgba(255,255,255,0.08)',
                    borderRadius: '12px',
                    fontSize: '14px',
                    color: '#ffffff',
                    transition: 'all 0.3s ease',
                    outline: 'none',
                    fontWeight: 500
                  }}
                />
              </div>

              <div>
                <label style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  color: '#8a8fbf',
                  display: 'block',
                  marginBottom: '4px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Speaker/Host
                </label>
                <input
                  type="text"
                  name="speaker"
                  value={subEventData.speaker}
                  onChange={handleSubEventChange}
                  placeholder="Name of speaker/host"
                  style={{
                    width: '100%',
                    padding: '10px 16px',
                    background: 'rgba(255,255,255,0.04)',
                    border: '1.5px solid rgba(255,255,255,0.08)',
                    borderRadius: '12px',
                    fontSize: '14px',
                    color: '#ffffff',
                    transition: 'all 0.3s ease',
                    outline: 'none',
                    fontWeight: 500
                  }}
                />
              </div>

              <div style={{ gridColumn: 'span 2', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <label style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '14px',
                  color: '#b3b8ff',
                  cursor: 'pointer'
                }}>
                  <input
                    type="checkbox"
                    name="is_limited"
                    checked={subEventData.is_limited}
                    onChange={handleSubEventChange}
                    style={{
                      width: '18px',
                      height: '18px',
                      accentColor: '#6C5CE7',
                      cursor: 'pointer'
                    }}
                  />
                  Limited Seats
                </label>
                {subEventData.is_limited && (
                  <input
                    type="number"
                    name="max_participants"
                    value={subEventData.max_participants}
                    onChange={handleSubEventChange}
                    placeholder="Max participants"
                    style={{
                      width: '180px',
                      padding: '10px 16px',
                      background: 'rgba(255,255,255,0.04)',
                      border: '1.5px solid rgba(255,255,255,0.08)',
                      borderRadius: '12px',
                      fontSize: '14px',
                      color: '#ffffff',
                      transition: 'all 0.3s ease',
                      outline: 'none',
                      fontWeight: 500
                    }}
                  />
                )}
              </div>
            </div>

            <div style={{
              display: 'flex',
              gap: '12px',
              marginTop: '16px',
              paddingTop: '16px',
              borderTop: '1px solid rgba(255,255,255,0.04)'
            }}>
              <button
                onClick={addSubEvent}
                disabled={loading}
                style={{
                  padding: '10px 24px',
                  borderRadius: '12px',
                  border: 'none',
                  background: loading ? 'rgba(255,255,255,0.05)' : 'linear-gradient(135deg, #6C5CE7, #A29BFE)',
                  color: loading ? '#6a6f8a' : 'white',
                  fontWeight: 600,
                  fontSize: '14px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  transition: 'all 0.3s ease',
                  opacity: loading ? 0.5 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                {loading ? 'Adding...' : editingSubEventIndex !== null ? '✏️ Update Sub-Event' : '➕ Add Sub-Event'}
              </button>
              {editingSubEventIndex !== null && (
                <button
                  onClick={() => {
                    setEditingSubEventIndex(null);
                    setSubEventData({
                      title: '',
                      description: '',
                      capacity: '',
                      duration: '',
                      start_time: '',
                      end_time: '',
                      venue: '',
                      speaker: '',
                      max_participants: '',
                      is_limited: false
                    });
                  }}
                  style={{
                    padding: '10px 20px',
                    borderRadius: '12px',
                    border: '1.5px solid rgba(255,255,255,0.06)',
                    background: 'transparent',
                    color: '#b3b8ff',
                    fontWeight: 600,
                    fontSize: '14px',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease'
                  }}
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </div>

          {/* Sub-Events List */}
          {subEvents.length > 0 && (
            <div style={{
              background: 'rgba(255,255,255,0.02)',
              borderRadius: '20px',
              padding: '20px',
              border: '1px solid rgba(255,255,255,0.04)',
              marginBottom: '24px'
            }}>
              <h4 style={{
                fontSize: '14px',
                fontWeight: 600,
                color: '#f0f2fa',
                marginBottom: '12px'
              }}>
                📋 Added Sub-Events ({subEvents.length})
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {subEvents.map((subEvent, index) => (
                  <div key={index} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '12px 16px',
                    background: 'rgba(255,255,255,0.03)',
                    borderRadius: '12px',
                    border: '1px solid rgba(255,255,255,0.04)'
                  }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, color: '#f0f2fa', fontSize: '14px' }}>
                        {subEvent.title}
                      </div>
                      <div style={{ fontSize: '12px', color: '#8a8fbf' }}>
                        🎟️ Capacity: {subEvent.capacity}
                        {subEvent.start_time && ` • ⏰ ${subEvent.start_time}`}
                        {subEvent.venue && ` • 📍 ${subEvent.venue}`}
                        {subEvent.speaker && ` • 🎤 ${subEvent.speaker}`}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        onClick={() => editSubEvent(index)}
                        style={{
                          padding: '4px 12px',
                          borderRadius: '6px',
                          border: '1px solid rgba(255,255,255,0.06)',
                          background: 'transparent',
                          color: '#b3b8ff',
                          fontSize: '12px',
                          cursor: 'pointer'
                        }}
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => removeSubEvent(index)}
                        style={{
                          padding: '4px 12px',
                          borderRadius: '6px',
                          border: '1px solid rgba(255,107,107,0.2)',
                          background: 'transparent',
                          color: '#ff6b6b',
                          fontSize: '12px',
                          cursor: 'pointer'
                        }}
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginTop: '24px',
            paddingTop: '24px',
            borderTop: '1px solid rgba(255,255,255,0.04)'
          }}>
            <button
              onClick={goBack}
              style={{
                padding: '12px 32px',
                borderRadius: '14px',
                border: '1.5px solid rgba(255,255,255,0.06)',
                background: 'transparent',
                color: '#b3b8ff',
                fontWeight: 600,
                fontSize: '14px',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
            >
              ← Back to Event Details
            </button>
            <button
              onClick={goToSummary}
              disabled={!eventId}
              style={{
                padding: '12px 40px',
                borderRadius: '14px',
                border: 'none',
                background: !eventId ? 'rgba(255,255,255,0.05)' : 'linear-gradient(135deg, #6C5CE7, #A29BFE)',
                color: !eventId ? '#6a6f8a' : 'white',
                fontWeight: 700,
                fontSize: '15px',
                cursor: !eventId ? 'not-allowed' : 'pointer',
                transition: 'all 0.3s ease',
                boxShadow: !eventId ? 'none' : '0 4px 28px rgba(108,92,231,0.3)',
                opacity: !eventId ? 0.5 : 1,
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              {subEvents.length > 0 ? `Review ${subEvents.length} Sub-Events →` : 'Skip to Summary →'}
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: SUMMARY & PUBLISH */}
      {!showEventTypePopup && step === 3 && (
        <div style={{
          maxWidth: '900px',
          margin: '0 auto',
          background: 'rgba(18,22,45,0.55)',
          backdropFilter: 'blur(28px) saturate(1.5)',
          WebkitBackdropFilter: 'blur(28px) saturate(1.5)',
          borderRadius: '40px',
          padding: '48px 56px',
          border: '1px solid rgba(255,255,255,0.03)',
          boxShadow: '0 8px 48px rgba(0,0,0,0.4)',
          position: 'relative',
          zIndex: 1,
          animation: 'fadeInUp 0.5s ease'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '8px'
          }}>
            <h2 style={{
              fontSize: '22px',
              fontWeight: 700,
              color: '#f0f2fa',
              margin: 0
            }}>
              📋 Event Summary
            </h2>
            <span style={{
              padding: '4px 16px',
              borderRadius: '50px',
              background: 'rgba(55,239,196,0.12)',
              color: '#55efc4',
              fontSize: '13px',
              fontWeight: 600
            }}>
              Ready to Publish
            </span>
          </div>
          <p style={{
            color: '#8a8fbf',
            fontSize: '14px',
            marginBottom: '24px'
          }}>
            Review your event and sub-events before publishing
          </p>

          {/* Main Event Summary */}
          <div style={{
            background: 'rgba(255,255,255,0.03)',
            borderRadius: '16px',
            padding: '20px',
            border: '1px solid rgba(255,255,255,0.04)',
            marginBottom: '20px'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              marginBottom: '12px'
            }}>
              <span style={{ fontSize: '20px' }}>🎯</span>
              <h3 style={{
                fontSize: '18px',
                fontWeight: 700,
                color: '#f0f2fa',
                margin: 0
              }}>
                {formData.title}
              </h3>
              <span style={{
                padding: '2px 12px',
                borderRadius: '50px',
                fontSize: '11px',
                fontWeight: 600,
                background: 'rgba(108,92,231,0.15)',
                color: '#a29bfe'
              }}>
                Main Event
              </span>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '12px'
            }}>
              <div>
                <div style={{ fontSize: '11px', color: '#8a8fbf', textTransform: 'uppercase', fontWeight: 600 }}>
                  Category
                </div>
                <div style={{ color: '#f0f2fa', fontWeight: 500, textTransform: 'capitalize' }}>
                  {getFinalCategory()}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: '#8a8fbf', textTransform: 'uppercase', fontWeight: 600 }}>
                  Date
                </div>
                <div style={{ color: '#f0f2fa', fontWeight: 500 }}>
                  {formData.event_date}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: '#8a8fbf', textTransform: 'uppercase', fontWeight: 600 }}>
                  Time
                </div>
                <div style={{ color: '#f0f2fa', fontWeight: 500 }}>
                  {formData.event_time || 'TBD'}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: '#8a8fbf', textTransform: 'uppercase', fontWeight: 600 }}>
                  Venue
                </div>
                <div style={{ color: '#f0f2fa', fontWeight: 500 }}>
                  {formData.venue || 'TBD'}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: '#8a8fbf', textTransform: 'uppercase', fontWeight: 600 }}>
                  Capacity
                </div>
                <div style={{ color: '#f0f2fa', fontWeight: 500 }}>
                  {formData.capacity}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: '#8a8fbf', textTransform: 'uppercase', fontWeight: 600 }}>
                  Created By
                </div>
                <div style={{ color: '#f0f2fa', fontWeight: 500 }}>
                  {isSubAdmin ? '🛡️ Sub Admin' : '🏛️ Management'}
                </div>
              </div>
              {formData.is_paid && (
                <div>
                  <div style={{ fontSize: '11px', color: '#8a8fbf', textTransform: 'uppercase', fontWeight: 600 }}>
                    Event Type
                  </div>
                  <div style={{ color: '#55efc4', fontWeight: 500 }}>
                    💰 Paid Event
                  </div>
                </div>
              )}
              {!formData.is_paid && (
                <div>
                  <div style={{ fontSize: '11px', color: '#8a8fbf', textTransform: 'uppercase', fontWeight: 600 }}>
                    Event Type
                  </div>
                  <div style={{ color: '#a29bfe', fontWeight: 500 }}>
                    🆓 Free Event
                  </div>
                </div>
              )}
              {!formData.is_paid && formData.max_free_tickets > 1 && (
                <div>
                  <div style={{ fontSize: '11px', color: '#8a8fbf', textTransform: 'uppercase', fontWeight: 600 }}>
                    Max Free Tickets
                  </div>
                  <div style={{ color: '#fdcb6e', fontWeight: 500 }}>
                    {formData.max_free_tickets} per user
                  </div>
                </div>
              )}
            </div>

            {formData.description && (
              <div style={{
                marginTop: '12px',
                paddingTop: '12px',
                borderTop: '1px solid rgba(255,255,255,0.04)'
              }}>
                <div style={{ fontSize: '11px', color: '#8a8fbf', textTransform: 'uppercase', fontWeight: 600, marginBottom: '4px' }}>
                  Description
                </div>
                <div style={{ color: '#b3b8ff', fontSize: '14px' }}>
                  {formData.description.length > 100 ? formData.description.substring(0, 100) + '...' : formData.description}
                </div>
              </div>
            )}
          </div>

          {/* Sub-Events Summary */}
          {subEvents.length > 0 && (
            <div style={{
              background: 'rgba(255,255,255,0.03)',
              borderRadius: '16px',
              padding: '20px',
              border: '1px solid rgba(255,255,255,0.04)',
              marginBottom: '20px'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                marginBottom: '12px'
              }}>
                <span style={{ fontSize: '20px' }}>🎯</span>
                <h3 style={{
                  fontSize: '16px',
                  fontWeight: 700,
                  color: '#f0f2fa',
                  margin: 0
                }}>
                  Sub-Events ({subEvents.length})
                </h3>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {subEvents.map((subEvent, index) => (
                  <div key={index} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 14px',
                    background: 'rgba(255,255,255,0.02)',
                    borderRadius: '8px',
                    border: '1px solid rgba(255,255,255,0.03)'
                  }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, color: '#f0f2fa', fontSize: '14px' }}>
                        #{index + 1} {subEvent.title}
                      </div>
                      <div style={{ fontSize: '12px', color: '#8a8fbf' }}>
                        {subEvent.start_time && `⏰ ${subEvent.start_time}`}
                        {subEvent.venue && ` • 📍 ${subEvent.venue}`}
                        {subEvent.speaker && ` • 🎤 ${subEvent.speaker}`}
                        <span style={{ marginLeft: '8px' }}>🎟️ {subEvent.capacity}</span>
                      </div>
                    </div>
                    <span style={{
                      padding: '2px 10px',
                      borderRadius: '50px',
                      fontSize: '10px',
                      fontWeight: 600,
                      background: 'rgba(55,239,196,0.08)',
                      color: '#55efc4'
                    }}>
                      ✅ Ready
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Navigation */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginTop: '24px',
            paddingTop: '24px',
            borderTop: '1px solid rgba(255,255,255,0.04)'
          }}>
            <button
              onClick={goBack}
              style={{
                padding: '12px 32px',
                borderRadius: '14px',
                border: '1.5px solid rgba(255,255,255,0.06)',
                background: 'transparent',
                color: '#b3b8ff',
                fontWeight: 600,
                fontSize: '14px',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
            >
              ← Back
            </button>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={publishAll}
                disabled={loading}
                style={{
                  padding: '12px 40px',
                  borderRadius: '14px',
                  border: 'none',
                  background: loading ? 'rgba(255,255,255,0.05)' : 'linear-gradient(135deg, #55efc4, #00B894)',
                  color: loading ? '#6a6f8a' : 'white',
                  fontWeight: 700,
                  fontSize: '15px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  transition: 'all 0.3s ease',
                  boxShadow: loading ? 'none' : '0 4px 28px rgba(0,184,148,0.3)',
                  opacity: loading ? 0.5 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                {loading ? 'Publishing...' : '🚀 Publish Event'}
              </button>
            </div>
          </div>
        </div>
      )}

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
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes scaleIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        ::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        ::-webkit-scrollbar-track {
          background: rgba(255,255,255,0.02);
          borderRadius: 10px;
        }
        ::-webkit-scrollbar-thumb {
          background: rgba(108,92,231,0.3);
          borderRadius: 10px;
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