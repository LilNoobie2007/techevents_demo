import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useParams } from 'react-router-dom';
import axios from 'axios';
import './App.css';
import ThemeToggle from './ThemeToggle';

const API_BASE_URL = 'http://localhost/techevents_demo/backend/api';

export default function EditEvent() {
  const { id } = useParams();
  const [eventData, setEventData] = useState({
    title: '',
    event_date: '',
    event_time: '',
    venue: '',
    venue_map_link: '',
    capacity: '',
    description: '',
    additional_details: ''
  });
  const [imageFile, setImageFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const isSubAdmin = user.user_type === 'sub_admin' || user.role === 'sub_admin';

  useEffect(() => {
    fetchEvent();
  }, [id]);

  const fetchEvent = async () => {
    try {
      const response = await axios.post(`${API_BASE_URL}/events/get_single.php`, {
        event_id: id,
        user_id: user.id
      });

      if (response.data.status === 'success') {
        const event = response.data.event;
        setEventData({
          title: event.title,
          event_date: event.event_date,
          event_time: event.event_time || '',
          venue: event.venue || '',
          venue_map_link: event.venue_map_link || '',
          capacity: event.capacity,
          description: event.description,
          additional_details: event.additional_details || ''
        });
      } else {
        setMessage('❌ Failed to load event');
      }
    } catch (error) {
      setMessage('❌ Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setEventData({ ...eventData, [e.target.name]: e.target.value });
  };

  // ============================================
  // SUBMIT FORM - UPDATED WITH user_type and org_code
  // ============================================
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const formData = new FormData();
      
      Object.keys(eventData).forEach(key => formData.append(key, eventData[key]));
      formData.append('event_id', id);
      formData.append('user_id', user.id);
      formData.append('user_type', user.user_type || 'management');
      formData.append('org_code', user.org_code || '');
      
      if (imageFile) formData.append('image_file', imageFile);

      const response = await axios.post(`${API_BASE_URL}/events/update.php`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (response.data.status === 'success') {
        setMessage('✅ Event updated successfully!');
        setTimeout(() => navigate('/management-dashboard'), 1500);
      } else {
        setMessage('❌ ' + response.data.message);
      }
    } catch (error) {
      console.error('Update error:', error);
      setMessage('❌ Failed to update event. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        background: 'var(--bg-body)',
        fontFamily: 'var(--font-family)'
      }}>
        <div style={{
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
      padding: '40px 20px',
      transition: 'all 0.3s ease'
    }}>
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        <Link to="/management-dashboard" style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          color: 'var(--primary)',
          textDecoration: 'none',
          fontWeight: 600,
          marginBottom: '20px'
        }}>
          ← Back to Dashboard
        </Link>

        <div style={{
          background: 'var(--card-bg)',
          borderRadius: '24px',
          padding: '40px',
          boxShadow: 'var(--shadow-sm)',
          border: '1px solid var(--border-color)'
        }}>
          <h1 style={{ fontSize: '28px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
            ✏️ Edit Event
          </h1>
          <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>
            {isSubAdmin ? '🛡️ Sub Admin - Update your event' : '🏛️ Management - Update your event'}
          </p>

          {message && (
            <div style={{
              padding: '14px',
              background: message.includes('✅') ? 'rgba(0,184,148,0.08)' : 'rgba(255,107,107,0.08)',
              borderRadius: '12px',
              color: message.includes('✅') ? '#00B894' : '#FF6B6B',
              textAlign: 'center',
              marginBottom: '20px'
            }}>
              {message}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div style={{ gridColumn: 'span 2' }}>
              <label className="minimal-label">Event Title</label>
              <input
                type="text"
                name="title"
                value={eventData.title}
                onChange={handleChange}
                required
                className="premium-input"
              />
            </div>

            <div>
              <label className="minimal-label">Date</label>
              <input
                type="date"
                name="event_date"
                value={eventData.event_date}
                onChange={handleChange}
                required
                className="premium-input"
              />
            </div>

            <div>
              <label className="minimal-label">Time</label>
              <input
                type="time"
                name="event_time"
                value={eventData.event_time}
                onChange={handleChange}
                className="premium-input"
              />
            </div>

            <div style={{ gridColumn: 'span 2' }}>
              <label className="minimal-label">Venue</label>
              <input
                type="text"
                name="venue"
                value={eventData.venue}
                onChange={handleChange}
                className="premium-input"
              />
            </div>

            <div style={{ gridColumn: 'span 2' }}>
              <label className="minimal-label">Venue Map Link</label>
              <input
                type="url"
                name="venue_map_link"
                value={eventData.venue_map_link}
                onChange={handleChange}
                className="premium-input"
              />
            </div>

            <div style={{ gridColumn: 'span 2' }}>
              <label className="minimal-label">Capacity</label>
              <input
                type="number"
                name="capacity"
                value={eventData.capacity}
                onChange={handleChange}
                required
                className="premium-input"
              />
            </div>

            <div style={{ gridColumn: 'span 2' }}>
              <label className="minimal-label">Event Image</label>
              <input
                type="file"
                onChange={(e) => setImageFile(e.target.files[0])}
                className="premium-input"
                accept="image/*"
                style={{ padding: '12px' }}
              />
            </div>

            <div style={{ gridColumn: 'span 2' }}>
              <label className="minimal-label">Description</label>
              <textarea
                name="description"
                value={eventData.description}
                onChange={handleChange}
                required
                className="premium-input"
                rows="4"
              />
            </div>

            <div style={{ gridColumn: 'span 2' }}>
              <label className="minimal-label">Additional Details</label>
              <textarea
                name="additional_details"
                value={eventData.additional_details}
                onChange={handleChange}
                className="premium-input"
                rows="3"
              />
            </div>

            {/* Show who created this event */}
            <div style={{ gridColumn: 'span 2' }}>
              <div style={{
                padding: '12px 16px',
                background: 'var(--bg-hover)',
                borderRadius: '10px',
                border: '1px solid var(--border-color)',
                fontSize: '13px',
                color: 'var(--text-muted)'
              }}>
                {isSubAdmin ? (
                  '🛡️ You are editing this event as a Sub Admin'
                ) : (
                  '🏛️ You are editing this event as Management'
                )}
              </div>
            </div>

            <div style={{ gridColumn: 'span 2', display: 'flex', gap: '12px' }}>
              <button type="submit" className="premium-submit-btn" disabled={saving}>
                {saving ? 'Saving...' : 'Update Event'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/management-dashboard')}
                className="secondary-btn"
              >
                Cancel
              </button>
            </div>
          </form>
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