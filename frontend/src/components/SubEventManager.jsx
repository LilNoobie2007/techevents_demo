import { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE_URL = 'http://localhost/techevents_demo/backend/api';

export default function SubEventManager({ eventId, onClose }) {
  const [subEvents, setSubEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    capacity: ''
  });
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => {
    fetchSubEvents();
  }, [eventId]);

  const fetchSubEvents = async () => {
    setLoading(true);
    try {
      const response = await axios.post(`${API_BASE_URL}/events/get_sub_events.php`, {
        parent_event_id: eventId
      });
      if (response.data.status === 'success') {
        setSubEvents(response.data.sub_events || []);
      }
    } catch (error) {
      console.error('Error fetching sub-events:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubEvent = async (e) => {
    e.preventDefault();
    setMessage('');

    if (!formData.title || !formData.capacity) {
      setMessage('❌ Title and Capacity are required');
      return;
    }

    try {
      const formDataToSend = new FormData();
      formDataToSend.append('parent_event_id', eventId);
      formDataToSend.append('title', formData.title);
      formDataToSend.append('description', formData.description);
      formDataToSend.append('capacity', formData.capacity);
      formDataToSend.append('user_id', user.id);
      formDataToSend.append('user_type', user.user_type || 'management');

      const response = await axios.post(
        `${API_BASE_URL}/events/create_sub_event.php`,
        formDataToSend,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );

      if (response.data.status === 'success') {
        setMessage('✅ Sub-event created successfully!');
        setFormData({ title: '', description: '', capacity: '' });
        setShowForm(false);
        fetchSubEvents();
      } else {
        setMessage('❌ ' + response.data.message);
      }
    } catch (error) {
      console.error('Error:', error);
      setMessage('❌ Failed to create sub-event');
    }
  };

  return (
    <div style={{
      background: 'var(--bg-card)',
      borderRadius: '16px',
      padding: '24px',
      border: '1px solid var(--border-color)'
    }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '16px'
      }}>
        <h3 style={{ color: 'var(--text-primary)', margin: 0 }}>
          🎯 Sub-Events
        </h3>
        <button
          onClick={() => setShowForm(!showForm)}
          style={{
            padding: '8px 16px',
            borderRadius: '8px',
            border: 'none',
            background: 'var(--primary-gradient)',
            color: 'white',
            fontWeight: 600,
            cursor: 'pointer'
          }}
        >
          ➕ Add Sub-Event
        </button>
      </div>

      {message && (
        <div style={{
          padding: '10px 16px',
          borderRadius: '8px',
          marginBottom: '12px',
          background: message.includes('✅') ? 'rgba(0,184,148,0.08)' : 'rgba(255,107,107,0.08)',
          color: message.includes('✅') ? '#00B894' : '#FF6B6B'
        }}>
          {message}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleCreateSubEvent} style={{
          background: 'var(--bg-hover)',
          borderRadius: '12px',
          padding: '16px',
          marginBottom: '16px'
        }}>
          <div style={{ marginBottom: '12px' }}>
            <label style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
              Sub-Event Title *
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid var(--border-color)',
                background: 'var(--bg-input)',
                color: 'var(--text-primary)'
              }}
              required
            />
          </div>
          <div style={{ marginBottom: '12px' }}>
            <label style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid var(--border-color)',
                background: 'var(--bg-input)',
                color: 'var(--text-primary)',
                minHeight: '60px',
                resize: 'vertical'
              }}
            />
          </div>
          <div style={{ marginBottom: '12px' }}>
            <label style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
              Capacity *
            </label>
            <input
              type="number"
              value={formData.capacity}
              onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid var(--border-color)',
                background: 'var(--bg-input)',
                color: 'var(--text-primary)'
              }}
              required
            />
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="submit"
              style={{
                padding: '8px 20px',
                borderRadius: '8px',
                border: 'none',
                background: 'var(--primary-gradient)',
                color: 'white',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Create Sub-Event
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              style={{
                padding: '8px 20px',
                borderRadius: '8px',
                border: '1px solid var(--border-color)',
                background: 'transparent',
                color: 'var(--text-muted)',
                cursor: 'pointer'
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '20px' }}>Loading...</div>
      ) : subEvents.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>
          No sub-events created yet
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {subEvents.map((subEvent) => (
            <div key={subEvent.id} style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '12px 16px',
              background: 'var(--bg-hover)',
              borderRadius: '8px',
              border: '1px solid var(--border-color)'
            }}>
              <div>
                <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                  {subEvent.title}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  🎟️ {subEvent.booked_seats || 0}/{subEvent.capacity}
                </div>
              </div>
              <span style={{
                padding: '2px 12px',
                borderRadius: '50px',
                fontSize: '11px',
                background: 'rgba(108,92,231,0.1)',
                color: '#6C5CE7'
              }}>
                {subEvent.status || 'Active'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}