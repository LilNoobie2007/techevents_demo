import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAdminEvents, deleteEvent, getAttendees } from '../api';

const AdminDashboard = () => {
    const [events, setEvents] = useState([]);
    const [selectedAttendees, setSelectedAttendees] = useState(null);
    const navigate = useNavigate();
    
    const adminUser = JSON.parse(localStorage.getItem('adminUser'));

    useEffect(() => {
        if (!adminUser) {
            navigate('/login');
        } else {
            fetchMyEvents();
        }
    }, []);

    const fetchMyEvents = async () => {
        const data = await getAdminEvents(adminUser.id);
        if (data.status === 'success') setEvents(data.events);
    };

    const handleDelete = async (eventId) => {
        if(window.confirm("Are you sure you want to delete this event?")) {
            const data = await deleteEvent(eventId, adminUser.id);
            if(data.status === 'success') fetchMyEvents();
            else alert(data.message);
        }
    };

    const viewAttendees = async (eventId) => {
        const data = await getAttendees(eventId);
        if (data.status === 'success') setSelectedAttendees(data.attendees);
        else alert(data.message);
    };

    if (!adminUser) return null;

    return (
        <div>
            <h2>Welcome, {adminUser.name}! (Admin Panel)</h2>
            <button onClick={() => { localStorage.removeItem('adminUser'); navigate('/login'); }}>Logout</button>
            
            <hr />
            <h3>My Created Events</h3>
            <div style={{ display: 'flex', gap: '20px' }}>
                {/* Event List */}
                <div style={{ flex: 1 }}>
                    {events.map(event => (
                        <div key={event.id} style={{ border: '1px solid black', padding: '10px', marginBottom: '10px' }}>
                            <h4>{event.title}</h4>
                            <p>{event.event_date} - Seats: {event.booked_seats}/{event.capacity}</p>
                            <button onClick={() => viewAttendees(event.id)}>View Attendees</button>
                            <button onClick={() => handleDelete(event.id)} style={{ marginLeft: '10px', color: 'red' }}>Delete Event</button>
                        </div>
                    ))}
                </div>

                {/* Attendees List Panel */}
                {selectedAttendees && (
                    <div style={{ flex: 1, borderLeft: '1px solid #ccc', paddingLeft: '20px' }}>
                        <h3>Attendee List</h3>
                        <ul>
                            {selectedAttendees.map((user, idx) => (
                                <li key={idx}>
                                    {user.name} ({user.email}) - {user.is_scanned ? '✅ Scanned' : '⏳ Pending'}
                                </li>
                            ))}
                        </ul>
                        <button onClick={() => setSelectedAttendees(null)}>Close List</button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdminDashboard;