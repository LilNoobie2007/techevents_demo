import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import './App.css';
import ThemeToggle from './ThemeToggle';

export default function Help() {
  const [activeFAQ, setActiveFAQ] = useState(null);
  const navigate = useNavigate();

  const faqs = [
    {
      id: 1,
      question: 'How do I register for an event?',
      answer: 'Browse events on the home page, click "Register" on any event card, fill in your name and email, and confirm your registration. You will receive a QR code ticket.'
    },
    {
      id: 2,
      question: 'Where can I find my tickets?',
      answer: 'Click on "My Tickets" in the navigation menu or from your profile dropdown. You can also find them in your profile page.'
    },
    {
      id: 3,
      question: 'How do I cancel a registration?',
      answer: 'Currently, cancellations are not available. Please contact event organizers directly for any changes.'
    },
    {
      id: 4,
      question: 'What if I don\'t receive the OTP?',
      answer: 'Check your spam folder. If still not received, click "Resend OTP" on the signup page. Make sure you entered the correct email address.'
    },
    {
      id: 5,
      question: 'How do I change my password?',
      answer: 'Go to Settings from your profile dropdown, scroll to "Change Password" section, enter your current and new password.'
    },
    {
      id: 6,
      question: 'What should I do if I forget my password?',
      answer: 'Click "Forgot Password" on the login page. Enter your email and we\'ll send you a reset link.'
    }
  ];

  const toggleFAQ = (id) => {
    setActiveFAQ(activeFAQ === id ? null : id);
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--bg-body)',
      fontFamily: 'var(--font-family)',
      transition: 'all 0.3s ease'
    }}>
      <nav className="sleek-nav">
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '14px', textDecoration: 'none' }}>
          <div className="brand-logo">🎓</div>
          <div>
            <div style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.5px' }}>
              Campus Vibe
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500 }}>by Kevin Makwana</div>
          </div>
        </Link>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <ThemeToggle />
          <Link to="/" className="secondary-btn" style={{ padding: '8px 16px', fontSize: '13px' }}>
            🏠 Home
          </Link>
          <Link to="/profile" className="secondary-btn" style={{ padding: '8px 16px', fontSize: '13px' }}>
            👤 Profile
          </Link>
        </div>
      </nav>

      <div style={{ padding: '40px 20px', maxWidth: '800px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <div style={{ fontSize: '64px', marginBottom: '16px' }}>❓</div>
          <h1 style={{ fontSize: '28px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
            Help & Support
          </h1>
          <p style={{ color: 'var(--text-muted)' }}>Find answers to common questions or contact our support team</p>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '16px',
          marginBottom: '40px'
        }}>
          <div style={{
            background: 'var(--card-bg)',
            borderRadius: '16px',
            padding: '24px',
            textAlign: 'center',
            border: '1px solid var(--border-color)',
            transition: 'all 0.3s ease',
            cursor: 'pointer',
            boxShadow: 'var(--shadow-sm)'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-4px)';
            e.currentTarget.style.boxShadow = 'var(--shadow-md)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
          }}
          onClick={() => window.location.href = 'mailto:makwanakevin25@gmail.com'}
          >
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>📧</div>
            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Email Support</div>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Get help via email</div>
          </div>

          <div style={{
            background: 'var(--card-bg)',
            borderRadius: '16px',
            padding: '24px',
            textAlign: 'center',
            border: '1px solid var(--border-color)',
            transition: 'all 0.3s ease',
            cursor: 'pointer',
            boxShadow: 'var(--shadow-sm)'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-4px)';
            e.currentTarget.style.boxShadow = 'var(--shadow-md)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
          }}
          >
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>📖</div>
            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>FAQ</div>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Frequently asked questions</div>
          </div>

          <div style={{
            background: 'var(--card-bg)',
            borderRadius: '16px',
            padding: '24px',
            textAlign: 'center',
            border: '1px solid var(--border-color)',
            transition: 'all 0.3s ease',
            cursor: 'pointer',
            boxShadow: 'var(--shadow-sm)'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-4px)';
            e.currentTarget.style.boxShadow = 'var(--shadow-md)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
          }}
          >
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>🐛</div>
            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Report Issue</div>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Report a bug or problem</div>
          </div>
        </div>

        <div style={{
          background: 'var(--card-bg)',
          borderRadius: '24px',
          padding: '32px',
          boxShadow: 'var(--shadow-sm)',
          border: '1px solid var(--border-color)'
        }}>
          <h2 style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '24px' }}>
            📋 Frequently Asked Questions
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {faqs.map((faq) => (
              <div key={faq.id} style={{
                border: '1px solid var(--border-color)',
                borderRadius: '12px',
                overflow: 'hidden',
                transition: 'all 0.3s ease'
              }}>
                <button
                  onClick={() => toggleFAQ(faq.id)}
                  style={{
                    width: '100%',
                    padding: '16px 20px',
                    border: 'none',
                    background: activeFAQ === faq.id ? 'var(--bg-hover)' : 'transparent',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease',
                    fontSize: '15px',
                    fontWeight: 500,
                    color: 'var(--text-primary)',
                    textAlign: 'left'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'var(--bg-hover)';
                  }}
                  onMouseLeave={(e) => {
                    if (activeFAQ !== faq.id) {
                      e.currentTarget.style.background = 'transparent';
                    }
                  }}
                >
                  <span>{faq.question}</span>
                  <span style={{ fontSize: '20px', color: 'var(--primary)' }}>
                    {activeFAQ === faq.id ? '−' : '+'}
                  </span>
                </button>
                {activeFAQ === faq.id && (
                  <div style={{
                    padding: '0 20px 16px 20px',
                    color: 'var(--text-secondary)',
                    fontSize: '14px',
                    lineHeight: '1.6',
                    animation: 'fadeIn 0.3s ease'
                  }}>
                    {faq.answer}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div style={{
          marginTop: '24px',
          background: 'linear-gradient(135deg, #6C5CE7, #A29BFE)',
          borderRadius: '24px',
          padding: '32px',
          textAlign: 'center',
          color: 'white'
        }}>
          <div style={{ fontSize: '32px', marginBottom: '12px' }}>💬</div>
          <h2 style={{ color: 'white', fontSize: '20px', fontWeight: 700, marginBottom: '8px' }}>
            Still Need Help?
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.8)', marginBottom: '20px' }}>
            Our support team is here to assist you
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <a
              href="mailto:makwanakevin25@gmail.com"
              style={{
                padding: '12px 32px',
                borderRadius: '12px',
                border: 'none',
                background: 'white',
                color: '#6C5CE7',
                fontWeight: 700,
                fontSize: '14px',
                textDecoration: 'none',
                transition: 'all 0.3s ease',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 8px 30px rgba(0,0,0,0.15)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              📧 Email Us
            </a>
            <a
              href="#"
              style={{
                padding: '12px 32px',
                borderRadius: '12px',
                border: '2px solid rgba(255,255,255,0.3)',
                background: 'transparent',
                color: 'white',
                fontWeight: 600,
                fontSize: '14px',
                textDecoration: 'none',
                transition: 'all 0.3s ease',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.5)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.3)';
              }}
            >
              📞 Live Chat (Coming Soon)
            </a>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}