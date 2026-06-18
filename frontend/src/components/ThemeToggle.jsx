import { useEffect, useState } from 'react';

export default function ThemeToggle() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    // Check localStorage and system preference on initial load
    const savedTheme = localStorage.getItem('app-theme');
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    if (savedTheme === 'dark') {
      setIsDark(true);
      document.documentElement.setAttribute('data-theme', 'dark');
    } else if (savedTheme === 'light') {
      setIsDark(false);
      document.documentElement.removeAttribute('data-theme');
    } else if (systemPrefersDark) {
      setIsDark(true);
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      setIsDark(false);
      document.documentElement.removeAttribute('data-theme');
    }
  }, []);

  const toggleTheme = () => {
    if (isDark) {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('app-theme', 'light');
      setIsDark(false);
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('app-theme', 'dark');
      setIsDark(true);
    }
  };

  return (
    <div 
      onClick={toggleTheme}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        cursor: 'pointer',
        padding: '8px 16px',
        borderRadius: '50px',
        background: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(108,99,255,0.06)',
        border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(108,99,255,0.1)'}`,
        transition: 'all 0.3s ease',
        userSelect: 'none'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = isDark ? 'rgba(255,255,255,0.2)' : 'rgba(108,99,255,0.3)';
        e.currentTarget.style.transform = 'scale(1.02)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(108,99,255,0.1)';
        e.currentTarget.style.transform = 'scale(1)';
      }}
      title={`Switch to ${isDark ? 'Light' : 'Dark'} Mode`}
    >
      <span style={{
        fontSize: '16px',
        transition: 'transform 0.5s ease',
        transform: isDark ? 'rotate(360deg)' : 'rotate(0deg)'
      }}>
        {isDark ? '🌙' : '☀️'}
      </span>

      <div style={{
        position: 'relative',
        width: '40px',
        height: '22px',
        background: isDark ? 'rgba(108,99,255,0.3)' : 'rgba(108,99,255,0.15)',
        borderRadius: '50px',
        transition: 'all 0.3s ease'
      }}>
        <div style={{
          position: 'absolute',
          top: '2px',
          left: isDark ? '20px' : '2px',
          width: '18px',
          height: '18px',
          borderRadius: '50%',
          background: isDark 
            ? 'linear-gradient(135deg, #6C63FF, #8B83FF)' 
            : 'linear-gradient(135deg, #FFB347, #FF6B6B)',
          transition: 'all 0.4s cubic-bezier(0.68, -0.55, 0.265, 1.55)',
          boxShadow: isDark 
            ? '0 2px 8px rgba(108,99,255,0.4)' 
            : '0 2px 8px rgba(255,107,107,0.3)'
        }}>
          <div style={{
            position: 'absolute',
            top: '2px',
            left: '2px',
            right: '2px',
            bottom: '2px',
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.2)',
            opacity: 0.5
          }} />
        </div>
      </div>

      <span style={{
        fontSize: '12px',
        fontWeight: 600,
        color: isDark ? 'rgba(255,255,255,0.8)' : 'rgba(26,26,46,0.8)',
        transition: 'color 0.3s ease',
        minWidth: '38px',
        textAlign: 'center'
      }}>
        {isDark ? 'Dark' : 'Light'}
      </span>
    </div>
  );
}