import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const API_BASE_URL = 'http://localhost/techevents_demo/backend/api';

export default function GoogleLoginButton({ onSuccess, onError }) {
  const [loading, setLoading] = useState(false);
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const [buttonRendered, setButtonRendered] = useState(false);
  const navigate = useNavigate();
  const buttonContainerRef = useRef(null);
  const scriptLoadedRef = useRef(false);

  // 🔴 REPLACE WITH YOUR ACTUAL GOOGLE CLIENT ID
  const GOOGLE_CLIENT_ID = '640242344387-ck7vre0odvvvleei15cq4s5797i9cu5e.apps.googleusercontent.com';

  // Parse JWT token
  const parseJwt = (token) => {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      return JSON.parse(jsonPayload);
    } catch (error) {
      console.error('Error parsing JWT:', error);
      return null;
    }
  };

  // Handle credential response
  const handleCredentialResponse = useCallback(async (response) => {
    try {
      setLoading(true);
      
      console.log('🔑 Google Response:', response);
      
      const payload = parseJwt(response.credential);
      if (!payload) {
        throw new Error('Failed to parse Google token');
      }

      console.log('👤 Google Payload:', payload);

      // Send to backend
      const res = await axios.post(`${API_BASE_URL}/auth/google_login.php`, {
        google_id: payload.sub,
        email: payload.email,
        name: payload.name,
        profile_picture: payload.picture
      });

      console.log('📥 Google Login Response:', res.data);

      if (res.data.status === 'success') {
        const userData = {
          id: res.data.user.id,
          name: res.data.user.name,
          email: res.data.user.email,
          mobile: res.data.user.mobile || '',
          profile_photo: res.data.user.profile_photo || '',
          loginType: 'user',
          role: 'user',
          user_type: 'user',
          isManagement: false
        };
        
        localStorage.setItem('user', JSON.stringify(userData));

        if (onSuccess) onSuccess(res.data.user);
        
        navigate('/');
      } else {
        if (onError) onError(res.data.message || 'Login failed');
      }
    } catch (error) {
      console.error('❌ Google Login Error:', error);
      if (error.response) {
        console.error('Response data:', error.response.data);
        if (onError) onError(error.response.data?.message || 'Google login failed');
      } else if (error.request) {
        if (onError) onError('No response from server. Please try again.');
      } else {
        if (onError) onError('Google login failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }, [navigate, onSuccess, onError]);

  // Render Google button with custom styling
  const renderGoogleButton = useCallback(() => {
    if (!window.google || !window.google.accounts || !buttonContainerRef.current) {
      return false;
    }

    try {
      // Clear container
      buttonContainerRef.current.innerHTML = '';
      
      // Initialize Google
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleCredentialResponse,
        auto_select: false,
        cancel_on_tap_outside: true,
        context: 'signin',
        ux_mode: 'popup',
      });

      // Render the button with custom styling
      window.google.accounts.id.renderButton(
        buttonContainerRef.current,
        {
          theme: 'outline',
          size: 'large',
          width: '100%',
          text: 'signin_with',
          shape: 'rectangular',
          logo_alignment: 'left',
          type: 'standard',
        }
      );
      
      // Add custom style to the rendered button
      const googleButton = buttonContainerRef.current.querySelector('div[role="button"]');
      if (googleButton) {
        googleButton.style.width = '100%';
        googleButton.style.borderRadius = '14px';
        googleButton.style.border = '2px solid rgba(108, 92, 231, 0.15)';
        googleButton.style.background = 'rgba(255, 255, 255, 0.04)';
        googleButton.style.transition = 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
        googleButton.style.height = '52px';
        googleButton.style.display = 'flex';
        googleButton.style.alignItems = 'center';
        googleButton.style.justifyContent = 'center';
        googleButton.style.backdropFilter = 'blur(8px)';
        googleButton.style.WebkitBackdropFilter = 'blur(8px)';
        googleButton.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.02)';
        googleButton.style.fontFamily = "'Inter', -apple-system, sans-serif";
        googleButton.style.fontWeight = '600';
        googleButton.style.color = 'var(--text-primary)';
        
        // Add hover effect
        googleButton.addEventListener('mouseenter', () => {
          googleButton.style.borderColor = 'rgba(108, 92, 231, 0.4)';
          googleButton.style.background = 'rgba(108, 92, 231, 0.06)';
          googleButton.style.boxShadow = '0 8px 25px rgba(108, 92, 231, 0.08)';
          googleButton.style.transform = 'translateY(-2px)';
        });
        
        googleButton.addEventListener('mouseleave', () => {
          googleButton.style.borderColor = 'rgba(108, 92, 231, 0.15)';
          googleButton.style.background = 'rgba(255, 255, 255, 0.04)';
          googleButton.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.02)';
          googleButton.style.transform = 'translateY(0)';
        });

        // Add click feedback
        googleButton.addEventListener('mousedown', () => {
          googleButton.style.transform = 'scale(0.98)';
        });
        
        googleButton.addEventListener('mouseup', () => {
          googleButton.style.transform = 'scale(1)';
        });
      }
      
      setButtonRendered(true);
      return true;
    } catch (error) {
      console.error('Error rendering Google button:', error);
      return false;
    }
  }, [GOOGLE_CLIENT_ID, handleCredentialResponse]);

  // Load Google script
  useEffect(() => {
    const loadScript = () => {
      // If already loaded
      if (window.google && window.google.accounts) {
        setScriptLoaded(true);
        scriptLoadedRef.current = true;
        setTimeout(() => renderGoogleButton(), 100);
        return;
      }

      // Check if script already exists
      const existingScript = document.querySelector('script[src*="accounts.google.com/gsi/client"]');
      if (existingScript) {
        const checkLoaded = setInterval(() => {
          if (window.google && window.google.accounts) {
            clearInterval(checkLoaded);
            setScriptLoaded(true);
            scriptLoadedRef.current = true;
            setTimeout(() => renderGoogleButton(), 100);
          }
        }, 100);
        return;
      }

      // Load script
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = () => {
        console.log('✅ Google script loaded');
        setScriptLoaded(true);
        scriptLoadedRef.current = true;
        setTimeout(() => renderGoogleButton(), 200);
      };
      script.onerror = () => {
        console.error('❌ Failed to load Google script');
        setScriptLoaded(false);
      };
      document.head.appendChild(script);
    };

    loadScript();

    return () => {
      if (buttonContainerRef.current) {
        buttonContainerRef.current.innerHTML = '';
      }
      setButtonRendered(false);
    };
  }, [renderGoogleButton]);

  // Retry rendering
  const handleRetry = () => {
    setButtonRendered(false);
    renderGoogleButton();
  };

  // Custom Fallback Button with improved styling
  const FallbackButton = () => (
    <button
      onClick={handleRetry}
      style={{
        width: '100%',
        padding: '14px 20px',
        borderRadius: '14px',
        border: '2px solid rgba(108, 92, 231, 0.15)',
        background: 'rgba(255, 255, 255, 0.04)',
        color: 'var(--text-primary)',
        fontWeight: 600,
        fontSize: '15px',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '12px',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        fontFamily: "'Inter', -apple-system, sans-serif",
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        height: '52px',
        boxShadow: '0 2px 10px rgba(0, 0, 0, 0.02)',
        willChange: 'transform, border-color, background'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = 'rgba(108, 92, 231, 0.4)';
        e.currentTarget.style.background = 'rgba(108, 92, 231, 0.06)';
        e.currentTarget.style.boxShadow = '0 8px 25px rgba(108, 92, 231, 0.08)';
        e.currentTarget.style.transform = 'translateY(-2px)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = 'rgba(108, 92, 231, 0.15)';
        e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
        e.currentTarget.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.02)';
        e.currentTarget.style.transform = 'translateY(0)';
      }}
      onMouseDown={(e) => {
        e.currentTarget.style.transform = 'scale(0.98)';
      }}
      onMouseUp={(e) => {
        e.currentTarget.style.transform = 'scale(1)';
      }}
    >
      <svg width="22" height="22" viewBox="0 0 48 48" style={{ flexShrink: 0 }}>
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
        <path fill="none" d="M0 0h48v48H0z"/>
      </svg>
      <span>Sign in with Google</span>
      <span style={{ marginLeft: 'auto', fontSize: '14px', opacity: 0.3 }}>→</span>
    </button>
  );

  return (
    <div style={{ width: '100%' }}>
      {/* Google Button Container */}
      <div 
        ref={buttonContainerRef}
        id="google-button-container"
        style={{ 
          width: '100%',
          minHeight: '52px',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center'
        }}
      />

      {/* Fallback Button - Show if Google button fails to render */}
      {!buttonRendered && scriptLoaded && !loading && (
        <FallbackButton />
      )}

      {/* Script Loading State */}
      {!scriptLoaded && !loading && (
        <div style={{ 
          width: '100%',
          padding: '14px 20px',
          borderRadius: '14px',
          border: '2px solid rgba(108, 92, 231, 0.08)',
          background: 'rgba(255, 255, 255, 0.02)',
          color: 'var(--text-muted)',
          fontWeight: 500,
          fontSize: '15px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          fontFamily: "'Inter', -apple-system, sans-serif",
          height: '52px',
          backdropFilter: 'blur(4px)',
          WebkitBackdropFilter: 'blur(4px)',
          transition: 'all 0.3s ease'
        }}>
          <span style={{
            display: 'inline-block',
            width: '20px',
            height: '20px',
            border: '2px solid rgba(108, 92, 231, 0.1)',
            borderTop: '2px solid #6C5CE7',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite'
          }}></span>
          Loading Google Sign-In...
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div style={{ 
          width: '100%',
          padding: '14px 20px',
          borderRadius: '14px',
          border: '2px solid rgba(108, 92, 231, 0.08)',
          background: 'rgba(255, 255, 255, 0.02)',
          color: 'var(--text-muted)',
          fontWeight: 500,
          fontSize: '15px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          fontFamily: "'Inter', -apple-system, sans-serif",
          height: '52px',
          backdropFilter: 'blur(4px)',
          WebkitBackdropFilter: 'blur(4px)',
          transition: 'all 0.3s ease'
        }}>
          <span style={{
            display: 'inline-block',
            width: '20px',
            height: '20px',
            border: '2px solid rgba(108, 92, 231, 0.1)',
            borderTop: '2px solid #6C5CE7',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite'
          }}></span>
          Signing in...
        </div>
      )}

      {/* Divider with gradient */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
        margin: '20px 0',
        width: '100%'
      }}>
        <div style={{
          flex: 1,
          height: '1px',
          background: 'linear-gradient(90deg, transparent, var(--border-color))'
        }} />
        <span style={{
          color: 'var(--text-muted)',
          fontSize: '11px',
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: '1.5px',
          whiteSpace: 'nowrap',
          opacity: 0.6
        }}>
          or continue with email
        </span>
        <div style={{
          flex: 1,
          height: '1px',
          background: 'linear-gradient(90deg, var(--border-color), transparent)'
        }} />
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