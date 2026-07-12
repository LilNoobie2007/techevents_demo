import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function ManagementTools() {
  const navigate = useNavigate();
  
  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--bg-body)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'column',
      padding: '40px'
    }}>
      <div style={{
        background: 'var(--bg-card)',
        borderRadius: '20px',
        padding: '60px',
        textAlign: 'center',
        maxWidth: '500px',
        border: '1px solid var(--border-color)'
      }}>
        <div style={{ fontSize: '64px', marginBottom: '16px' }}>🛠️</div>
        <h2 style={{ color: 'var(--text-primary)', marginBottom: '8px' }}>Management Tools</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>
          Access management tools like QR Scanner, Certificates, and Bulk Email.
        </p>
        <button
          onClick={() => navigate('/management-dashboard')}
          style={{
            padding: '12px 32px',
            borderRadius: '10px',
            border: 'none',
            background: 'linear-gradient(135deg, #6C5CE7, #A29BFE)',
            color: 'white',
            fontWeight: 600,
            fontSize: '14px',
            cursor: 'pointer',
            transition: 'all 0.3s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 8px 25px rgba(108,92,231,0.3)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = 'none';
          }}
        >
          ← Back to Dashboard
        </button>
      </div>
    </div>
  );
}