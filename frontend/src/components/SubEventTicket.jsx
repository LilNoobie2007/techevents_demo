import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';

export default function SubEventTicket({ ticket, subEvents, onRegister }) {
  const [selectedSubEvent, setSelectedSubEvent] = useState(null);
  const [showQR, setShowQR] = useState(false);
  const [registering, setRegistering] = useState(false);

  const handleRegister = async (subEventId) => {
    setRegistering(true);
    await onRegister(subEventId);
    setRegistering(false);
  };

  return (
    <div style={{
      background: 'var(--bg-card)',
      borderRadius: '16px',
      padding: '20px',
      border: '1px solid var(--border-color)'
    }}>
      {/* Main Event Ticket */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '16px',
        paddingBottom: '16px',
        borderBottom: '2px solid var(--border-color)'
      }}>
        <div>
          <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '18px' }}>
            {ticket.event_title}
          </div>
          <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            🎟️ Ticket #{ticket.id}
          </div>
        </div>
        <div>
          {ticket.is_scanned ? (
            <span style={{
              padding: '4px 16px',
              borderRadius: '50px',
              background: 'rgba(0,184,148,0.1)',
              color: '#00B894',
              fontSize: '12px',
              fontWeight: 600
            }}>
              ✅ Checked In
            </span>
          ) : (
            <span style={{
              padding: '4px 16px',
              borderRadius: '50px',
              background: 'rgba(253,203,110,0.1)',
              color: '#FDCB6E',
              fontSize: '12px',
              fontWeight: 600
            }}>
              ⏳ Pending
            </span>
          )}
        </div>
      </div>

      {/* Sub-Events List */}
      <div style={{ marginBottom: '12px' }}>
        <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
          🎯 Sub-Events
        </div>
        {subEvents.length === 0 ? (
          <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            No sub-events registered
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {subEvents.map((subEvent) => (
              <div key={subEvent.id} style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '12px',
                background: 'var(--bg-hover)',
                borderRadius: '8px',
                border: '1px solid var(--border-color)'
              }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 500, color: 'var(--text-primary)', fontSize: '14px' }}>
                    {subEvent.sub_event_title}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    {subEvent.is_scanned ? '✅ Scanned' : '⏳ Not Scanned'}
                  </div>
                </div>
                {subEvent.is_scanned ? (
                  <span style={{
                    padding: '2px 12px',
                    borderRadius: '50px',
                    background: 'rgba(0,184,148,0.1)',
                    color: '#00B894',
                    fontSize: '11px',
                    fontWeight: 600
                  }}>
                    ✅ Used
                  </span>
                ) : (
                  <button
                    onClick={() => setSelectedSubEvent(subEvent.id)}
                    style={{
                      padding: '4px 16px',
                      borderRadius: '6px',
                      border: 'none',
                      background: 'var(--primary-gradient)',
                      color: 'white',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    View QR
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* QR Code Modal */}
      {selectedSubEvent && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.8)',
          backdropFilter: 'blur(10px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}
        onClick={() => setSelectedSubEvent(null)}>
          <div style={{
            background: 'white',
            borderRadius: '16px',
            padding: '32px',
            maxWidth: '400px',
            width: '100%',
            textAlign: 'center'
          }}
          onClick={(e) => e.stopPropagation()}>
            <div style={{ marginBottom: '16px' }}>
              <QRCodeSVG
                value={`SUB-EVENT-${subEvents.find(s => s.id === selectedSubEvent)?.qr_code}`}
                size={200}
                style={{ margin: '0 auto' }}
              />
            </div>
            <div style={{ fontWeight: 600, color: '#1A1A2E' }}>
              {subEvents.find(s => s.id === selectedSubEvent)?.sub_event_title}
            </div>
            <div style={{ fontSize: '13px', color: '#8A8AA8', marginTop: '4px' }}>
              Show this QR at the sub-event entry
            </div>
            <button
              onClick={() => setSelectedSubEvent(null)}
              style={{
                marginTop: '16px',
                padding: '8px 32px',
                borderRadius: '8px',
                border: 'none',
                background: '#6C5CE7',
                color: 'white',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}