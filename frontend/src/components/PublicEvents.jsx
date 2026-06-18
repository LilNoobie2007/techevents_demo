import React, { useEffect, useState } from 'react';
import { getAllEvents, registerForEvent } from '../api';

const PublicEvents = () => {
    const [events, setEvents] = useState([]);
    const [regForm, setRegForm] = useState({ eventId: null, name: '', email: '' });
    const [message, setMessage] = useState('');

    useEffect(() => {
        loadEvents();
    }, []);

    const loadEvents = async () => {
        const data = await getAllEvents();
        if (data.status === 'success') setEvents(data.events);
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        setMessage('Registering and generating QR code...');
        const data = await registerForEvent(regForm.eventId, regForm.name, regForm.email);
        
        if (data.status === 'success') {
            setMessage(`Success! Pass emailed to you. Ticket ID: #${data.ticket_id}`);
            loadEvents(); // Refresh seat counts
            setRegForm({ eventId: null, name: '', email: '' }); // Reset form
        } else {
            setMessage(`Error: ${data.message}`);
        }
    };

    return (
        <div>
            <h2>Upcoming Campus Events</h2>
            {message && <p><b>{message}</b></p>}
            
            <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
                {events.map(event => (
                    <div key={event.id} style={{ border: '1px solid #ccc', padding: '15px', width: '300px' }}>
                        <h3>{event.title}</h3>
                        <p>📍 {event.venue}</p>
                        <p>📅 {event.event_date} | ⏰ {event.event_time}</p>
                        <p>Seats: {event.booked_seats} / {event.capacity}</p>
                        
                        {regForm.eventId === event.id ? (
                            <form onSubmit={handleRegister}>
                                <input type="text" placeholder="Your Name" required 
                                    value={regForm.name} onChange={e => setRegForm({...regForm, name: e.target.value})} />
                                <br/><br/>
                                <input type="email" placeholder="Your Email" required 
                                    value={regForm.email} onChange={e => setRegForm({...regForm, email: e.target.value})} />
                                <br/><br/>
                                <button type="submit">Confirm Pass</button>
                                <button type="button" onClick={() => setRegForm({ eventId: null, name: '', email: '' })}>Cancel</button>
                            </form>
                        ) : (
                            <button onClick={() => setRegForm({ eventId: event.id, name: '', email: '' })}>
                                Register Now
                            </button>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default PublicEvents;