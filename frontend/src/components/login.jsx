import { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import './App.css';
import ThemeToggle from './ThemeToggle';
import GoogleLoginButton from './GoogleLoginButton';

const API_BASE_URL = 'http://localhost/techevents_demo/backend/api';

export default function Login() {
  const [loginType, setLoginType] = useState('user');
  const [subAdminLoginType, setSubAdminLoginType] = useState(null); // 'new' or 'existing'
  const [orgCode, setOrgCode] = useState('');
  const [subAdminName, setSubAdminName] = useState('');
  const [subAdminRole, setSubAdminRole] = useState('');
  const [idCardFile, setIdCardFile] = useState(null);
  const [idCardPreview, setIdCardPreview] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  // Sub Admin OTP States
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpTimer, setOtpTimer] = useState(0);
  const [canSendOtp, setCanSendOtp] = useState(true);
  const [subAdminData, setSubAdminData] = useState(null);
  const [step, setStep] = useState(1);
  const [isExistingSubAdmin, setIsExistingSubAdmin] = useState(false);

  // Timer for OTP resend
  useEffect(() => {
    let interval;
    if (otpTimer > 0) {
      interval = setInterval(() => {
        setOtpTimer((prev) => prev - 1);
        setCanSendOtp(false);
      }, 1000);
    } else {
      setCanSendOtp(true);
    }
    return () => clearInterval(interval);
  }, [otpTimer]);

  // Reset states when switching login types
  useEffect(() => {
    setOtp('');
    setOtpSent(false);
    setOtpVerified(false);
    setOtpTimer(0);
    setCanSendOtp(true);
    setSubAdminData(null);
    setStep(1);
    setMessage('');
    setSubAdminLoginType(null);
    setIsExistingSubAdmin(false);
    if (loginType !== 'subadmin') {
      setOrgCode('');
      setSubAdminName('');
      setSubAdminRole('');
      setIdCardFile(null);
      setIdCardPreview(null);
    }
  }, [loginType]);

  const handleIdCardChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
      if (!validTypes.includes(file.type)) {
        setMessage('❌ Please upload a valid image or PDF file.');
        return;
      }
      
      if (file.size > 5 * 1024 * 1024) {
        setMessage('❌ File size must be less than 5MB.');
        return;
      }
      
      setIdCardFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setIdCardPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // ============================================
  // OPTION 1: NEW SUB ADMIN - Full Registration
  // ============================================
  const sendSubAdminOtp = async (e) => {
    e.preventDefault();
    
    console.log('📤 Sending Sub Admin OTP Request...');
    console.log('Email:', email);
    console.log('Organization Code:', orgCode);
    console.log('Name:', subAdminName);
    console.log('Role:', subAdminRole);
    console.log('ID Card:', idCardFile ? idCardFile.name : 'No file');
    
    if (!email) {
      setMessage('❌ Please enter your email address.');
      return;
    }

    if (!orgCode) {
      setMessage('❌ Please enter the organization code.');
      return;
    }

    if (!subAdminName) {
      setMessage('❌ Please enter your name.');
      return;
    }

    if (!subAdminRole) {
      setMessage('❌ Please enter your role.');
      return;
    }

    if (!idCardFile) {
      setMessage('❌ Please upload your ID card.');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const formData = new FormData();
      formData.append('email', email);
      formData.append('org_code', orgCode);
      formData.append('name', subAdminName);
      formData.append('role', subAdminRole);
      if (idCardFile) {
        formData.append('id_card', idCardFile);
      }

      console.log('📤 Sending to check_subadmin.php...');
      
      const checkResponse = await axios({
        method: 'post',
        url: `${API_BASE_URL}/auth/check_subadmin.php`,
        data: formData,
        headers: {
          'Accept': 'application/json'
        }
      });

      console.log('📥 Check Response:', checkResponse.data);

      if (checkResponse.data.status === 'error') {
        setMessage('❌ ' + checkResponse.data.message);
        setLoading(false);
        return;
      }

      setSubAdminData(checkResponse.data.subadmin);
      console.log('✅ Sub Admin Data:', checkResponse.data.subadmin);

      const otpResponse = await axios({
        method: 'post',
        url: `${API_BASE_URL}/auth/send_subadmin_otp.php`,
        data: {
          email: email,
          subadmin_id: checkResponse.data.subadmin.id
        },
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });

      console.log('📥 OTP Response:', otpResponse.data);

      if (otpResponse.data.status === 'success') {
        setOtpSent(true);
        setStep(2);
        setOtpTimer(60);
        setMessage('✅ OTP sent to your email! Please check your inbox/spam.');
        setOtp('');
      } else {
        setMessage('❌ ' + (otpResponse.data.message || 'Failed to send OTP'));
      }
    } catch (error) {
      console.error('❌ Send OTP Error:', error);
      if (error.response) {
        console.error('Response data:', error.response.data);
        setMessage('❌ ' + (error.response.data?.message || 'Server error occurred'));
      } else if (error.request) {
        setMessage('❌ No response from server. Please check your connection.');
      } else {
        setMessage('❌ Failed to send OTP. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // OPTION 2: EXISTING SUB ADMIN - Quick Login
  // ============================================
  const checkExistingSubAdmin = async (e) => {
    e.preventDefault();
    
    console.log('📤 Checking existing subadmin...');
    console.log('Email:', email);
    console.log('Org Code:', orgCode);
    
    if (!email) {
      setMessage('❌ Please enter your email address.');
      return;
    }

    if (!orgCode) {
      setMessage('❌ Please enter the organization code.');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      // Check if user is an existing sub admin
      const response = await axios({
        method: 'post',
        url: `${API_BASE_URL}/auth/check_existing_subadmin.php`,
        data: {
          email: email,
          org_code: orgCode
        },
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });

      console.log('📥 Check Response:', response.data);

      if (response.data.status === 'error') {
        setMessage('❌ ' + response.data.message);
        setLoading(false);
        return;
      }

      if (response.data.status === 'pending') {
        setMessage('⏳ ' + response.data.message);
        setLoading(false);
        return;
      }

      if (response.data.status === 'success') {
        setSubAdminData(response.data.subadmin);
        setIsExistingSubAdmin(true);
        
        // Send OTP for existing sub admin
        const otpResponse = await axios({
          method: 'post',
          url: `${API_BASE_URL}/auth/send_existing_subadmin_otp.php`,
          data: {
            email: email,
            subadmin_id: response.data.subadmin.id
          },
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          }
        });

        console.log('📥 OTP Response:', otpResponse.data);

        if (otpResponse.data.status === 'success') {
          setOtpSent(true);
          setStep(2);
          setOtpTimer(60);
          setMessage('✅ OTP sent to your email! Please check your inbox/spam.');
          setOtp('');
        } else {
          setMessage('❌ ' + (otpResponse.data.message || 'Failed to send OTP'));
        }
      }
    } catch (error) {
      console.error('❌ Check Existing Error:', error);
      if (error.response) {
        console.error('Response data:', error.response.data);
        setMessage('❌ ' + (error.response.data?.message || 'Server error occurred'));
      } else if (error.request) {
        setMessage('❌ No response from server. Please check your connection.');
      } else {
        setMessage('❌ Failed to check. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // VERIFY OTP - FIXED for sub admin
  // ============================================
  const verifySubAdminOtp = async () => {
    if (!otp || otp.length < 4) {
      setMessage('❌ Please enter the OTP sent to your email.');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      console.log('📤 Verifying OTP...');
      console.log('Email:', email);
      console.log('OTP:', otp);
      console.log('Subadmin ID:', subAdminData?.id);
      
      const response = await axios({
        method: 'post',
        url: `${API_BASE_URL}/auth/verify_subadmin_otp.php`,
        data: {
          email: email,
          otp: otp,
          subadmin_id: subAdminData?.id
        },
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });

      console.log('📥 Verify Response:', response.data);

      if (response.data.status === 'error') {
        setMessage('❌ ' + response.data.message);
        setLoading(false);
        return;
      }

      if (response.data.status === 'success') {
        setOtpVerified(true);
        setMessage('✅ OTP verified successfully!');
        
        // ✅ Check approval status
        console.log('📤 Checking approval status...');
        const approvalResponse = await axios({
          method: 'post',
          url: `${API_BASE_URL}/auth/check_subadmin_approval.php`,
          data: {
            subadmin_id: subAdminData?.id
          },
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          }
        });

        console.log('📥 Approval Response:', approvalResponse.data);

        if (approvalResponse.data.status === 'success') {
          if (approvalResponse.data.approved) {
            // ✅ FIX: Set correct user data for sub admin
            const userData = {
              id: subAdminData?.id,
              name: subAdminData?.name || subAdminData?.user_name || 'Sub Admin',
              email: subAdminData?.email,
              user_type: 'sub_admin',  // ← MUST be 'sub_admin'
              role: 'sub_admin',
              loginType: 'subadmin',
              isManagement: false,     // ← MUST be false
              organization_name: approvalResponse.data.subadmin?.organization_name || 'Organization',
              org_code: subAdminData?.org_code,
              sub_admin_role: subAdminData?.sub_admin_role || 'Sub Admin'
            };
            localStorage.setItem('user', JSON.stringify(userData));
            console.log('✅ Sub Admin User Data saved:', userData);
            setMessage('✅ Login successful! Redirecting...');
            setTimeout(() => {
              navigate('/management-dashboard');
            }, 1500);
          } else {
            // ✅ Account is pending approval
            setMessage('⏳ Your request is pending admin approval. The management will review your request and approve it. You will be notified once approved.');
            setStep(3);
            setOtpSent(false);
            setOtp('');
          }
        } else {
          setMessage('❌ ' + (approvalResponse.data.message || 'Failed to check approval status'));
        }
      }
    } catch (error) {
      console.error('❌ Verify OTP Error:', error);
      if (error.response) {
        console.error('Response data:', error.response.data);
        setMessage('❌ ' + (error.response.data?.message || 'Server error occurred'));
      } else if (error.request) {
        setMessage('❌ No response from server. Please check your connection.');
      } else {
        setMessage('❌ Failed to verify OTP. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // RESEND OTP
  // ============================================
  const resendOtp = async () => {
    if (!subAdminData?.id) {
      setMessage('❌ Please try again from the beginning.');
      return;
    }

    setOtpTimer(60);
    setMessage('');

    try {
      console.log('📤 Resending OTP...');
      
      // Use appropriate endpoint based on login type
      const endpoint = isExistingSubAdmin 
        ? `${API_BASE_URL}/auth/send_existing_subadmin_otp.php`
        : `${API_BASE_URL}/auth/resend_subadmin_otp.php`;
      
      const response = await axios({
        method: 'post',
        url: endpoint,
        data: {
          email: email,
          subadmin_id: subAdminData.id
        },
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });

      console.log('📥 Resend Response:', response.data);

      if (response.data.status === 'success') {
        setMessage('✅ New OTP sent to your email!');
        setOtp('');
      } else {
        setMessage('❌ ' + (response.data.message || 'Failed to resend OTP'));
      }
    } catch (error) {
      console.error('❌ Resend OTP Error:', error);
      setMessage('❌ Failed to resend OTP. Please try again.');
    }
  };

  // ============================================
  // GO BACK
  // ============================================
  const goBack = () => {
    setStep(1);
    setOtpSent(false);
    setOtp('');
    setOtpTimer(0);
    setMessage('');
    setSubAdminLoginType(null);
    setIsExistingSubAdmin(false);
  };

  // ============================================
  // USER & MANAGEMENT LOGIN
  // ============================================
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    
    try {
      let payload = {};
      let response;
      
      if (loginType === 'user') {
        payload = {
          email,
          password,
          login_type: 'user'
        };
        response = await axios.post(`${API_BASE_URL}/auth/login.php`, payload);
        
        if (response.data.status === 'success') {
          localStorage.setItem('user', JSON.stringify({
            ...response.data.user,
            loginType: 'user',
            role: 'user',
            user_type: 'user',
            isManagement: false
          }));
          navigate('/');
        } else {
          setMessage(response.data.message || 'Invalid credentials.');
        }
      } else if (loginType === 'management') {
        payload = {
          email,
          password,
          login_type: 'management'
        };
        response = await axios.post(`${API_BASE_URL}/auth/login.php`, payload);
        
        if (response.data.status === 'success') {
          localStorage.setItem('user', JSON.stringify({
            ...response.data.user,
            loginType: 'management',
            role: 'management',
            user_type: 'management',
            isManagement: true
          }));
          navigate('/management-dashboard');
        } else {
          setMessage(response.data.message || 'Invalid credentials.');
        }
      }
    } catch (error) {
      console.error('Login Error:', error);
      setMessage("Server connection failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--bg-body)',
      display: 'flex',
      flexDirection: 'column',
      fontFamily: 'var(--font-family)',
      transition: 'all 0.3s ease'
    }}>
      {/* Navigation */}
      <nav style={{
        background: 'var(--bg-nav)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '1px solid var(--border-color)',
        padding: '16px 48px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        position: 'sticky',
        top: 0,
        zIndex: 1000,
        flexWrap: 'wrap',
        gap: '16px',
        transition: 'all 0.3s ease'
      }}>
        <Link to="/" style={{
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
          textDecoration: 'none'
        }}>
          <div style={{
            width: '44px',
            height: '44px',
            background: 'var(--primary-gradient)',
            borderRadius: '14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '22px',
            color: 'white',
            fontWeight: 800,
            boxShadow: '0 4px 15px rgba(108, 92, 231, 0.3)'
          }}>🎓</div>
          <div>
            <div style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)' }}>Campus Vibe</div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500 }}>by Kevin Makwana</div>
          </div>
        </Link>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <ThemeToggle />
          <Link to="/signup" style={{
            padding: '10px 24px',
            borderRadius: '12px',
            fontWeight: 600,
            fontSize: '14px',
            textDecoration: 'none',
            color: 'white',
            background: 'var(--primary-gradient)',
            boxShadow: '0 4px 20px rgba(108, 92, 231, 0.3)',
            transition: 'all 0.3s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 8px 30px rgba(108, 92, 231, 0.4)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 4px 20px rgba(108, 92, 231, 0.3)';
          }}>
            Sign Up
          </Link>
        </div>
      </nav>

      {/* Login Form */}
      <div style={{
        flex: 1,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '40px 20px'
      }}>
        <div style={{
          background: 'var(--bg-card)',
          borderRadius: '32px',
          padding: '48px',
          maxWidth: '550px',
          width: '100%',
          boxShadow: 'var(--shadow-lg)',
          border: '1px solid var(--border-color)',
          animation: 'fadeInUp 0.5s ease',
          transition: 'all 0.3s ease'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '32px' }}>
            <div style={{
              width: '64px',
              height: '64px',
              background: 'var(--primary-gradient)',
              borderRadius: '20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '28px',
              margin: '0 auto 16px',
              boxShadow: '0 8px 30px rgba(108, 92, 231, 0.25)'
            }}>
              {loginType === 'user' && '👤'}
              {loginType === 'management' && '🏛️'}
              {loginType === 'subadmin' && '🛡️'}
            </div>
            <h1 style={{
              fontSize: '28px',
              fontWeight: 800,
              color: 'var(--text-primary)',
              marginBottom: '8px'
            }}>
              {loginType === 'user' && 'User Login'}
              {loginType === 'management' && 'Management Login'}
              {loginType === 'subadmin' && 'Sub Admin Login'}
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '15px' }}>
              {loginType === 'user' && 'Sign in to discover campus events'}
              {loginType === 'management' && 'Sign in to manage your organization'}
              {loginType === 'subadmin' && 'Sign in to manage events for your college'}
            </p>
          </div>

          {/* Login Type Tabs */}
          <div style={{
            display: 'flex',
            background: 'var(--bg-secondary)',
            borderRadius: '12px',
            padding: '4px',
            marginBottom: '24px',
            border: '1px solid var(--border-color)',
            transition: 'all 0.3s ease'
          }}>
            <button
              onClick={() => {
                setLoginType('user');
                setMessage('');
              }}
              style={{
                flex: 1,
                padding: '10px 8px',
                border: 'none',
                borderRadius: '10px',
                background: loginType === 'user' ? 'var(--primary-gradient)' : 'transparent',
                color: loginType === 'user' ? 'white' : 'var(--text-secondary)',
                fontWeight: 600,
                fontSize: '12px',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
            >
              👤 User
            </button>
            <button
              onClick={() => {
                setLoginType('management');
                setMessage('');
              }}
              style={{
                flex: 1,
                padding: '10px 8px',
                border: 'none',
                borderRadius: '10px',
                background: loginType === 'management' ? 'var(--primary-gradient)' : 'transparent',
                color: loginType === 'management' ? 'white' : 'var(--text-secondary)',
                fontWeight: 600,
                fontSize: '12px',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
            >
              🏛️ Management
            </button>
            <button
              onClick={() => {
                setLoginType('subadmin');
                setMessage('');
              }}
              style={{
                flex: 1,
                padding: '10px 8px',
                border: 'none',
                borderRadius: '10px',
                background: loginType === 'subadmin' ? 'var(--primary-gradient)' : 'transparent',
                color: loginType === 'subadmin' ? 'white' : 'var(--text-secondary)',
                fontWeight: 600,
                fontSize: '12px',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
            >
              🛡️ Sub Admin
            </button>
          </div>

          {message && (
            <div style={{
              padding: '14px',
              background: message.includes('❌') ? 'var(--danger-bg)' : 
                           message.includes('⏳') ? 'var(--warning-bg)' :
                           'var(--success-bg)',
              borderRadius: '12px',
              color: message.includes('❌') ? 'var(--danger)' : 
                     message.includes('⏳') ? 'var(--warning)' :
                     'var(--success)',
              textAlign: 'center',
              marginBottom: '20px',
              fontSize: '14px',
              fontWeight: 500
            }}>
              {message}
            </div>
          )}

          {/* Google Login - Only for User Type */}
          {loginType === 'user' && (
            <div style={{ marginBottom: '24px' }}>
              <GoogleLoginButton 
                onSuccess={(user) => {
                  console.log('Google login success:', user);
                  setMessage('✅ Google login successful!');
                }}
                onError={(error) => {
                  setMessage('❌ ' + error);
                }}
              />
            </div>
          )}

          {/* ============================================ */}
          {/* SUB ADMIN LOGIN */}
          {/* ============================================ */}
          {loginType === 'subadmin' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {/* Step 1: Choose Login Type */}
              {step === 1 && !subAdminLoginType && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  <p style={{ 
                    color: 'var(--text-muted)', 
                    textAlign: 'center',
                    fontSize: '14px',
                    marginBottom: '4px'
                  }}>
                    Choose how you want to login
                  </p>
                  
                  {/* New Sub Admin Button */}
                  <button
                    onClick={() => {
                      setSubAdminLoginType('new');
                      setMessage('');
                    }}
                    style={{
                      padding: '20px 24px',
                      borderRadius: '16px',
                      border: '2px solid var(--border-color)',
                      background: 'var(--bg-card)',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '16px',
                      textAlign: 'left'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = '#6C5CE7';
                      e.currentTarget.style.boxShadow = '0 4px 20px rgba(108,92,231,0.08)';
                      e.currentTarget.style.transform = 'translateY(-2px)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'var(--border-color)';
                      e.currentTarget.style.boxShadow = 'none';
                      e.currentTarget.style.transform = 'translateY(0)';
                    }}
                  >
                    <div style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '50%',
                      background: 'rgba(108,92,231,0.1)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '24px',
                      flexShrink: 0
                    }}>
                      ➕
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '16px' }}>
                        New Sub Admin
                      </div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
                        Register as a new sub admin • Fill full details • Upload ID card
                      </div>
                    </div>
                    <span style={{ marginLeft: 'auto', color: 'var(--text-muted)', fontSize: '20px' }}>→</span>
                  </button>

                  {/* Existing Sub Admin Button */}
                  <button
                    onClick={() => {
                      setSubAdminLoginType('existing');
                      setMessage('');
                    }}
                    style={{
                      padding: '20px 24px',
                      borderRadius: '16px',
                      border: '2px solid var(--border-color)',
                      background: 'var(--bg-card)',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '16px',
                      textAlign: 'left'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = '#00B894';
                      e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,184,148,0.08)';
                      e.currentTarget.style.transform = 'translateY(-2px)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'var(--border-color)';
                      e.currentTarget.style.boxShadow = 'none';
                      e.currentTarget.style.transform = 'translateY(0)';
                    }}
                  >
                    <div style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '50%',
                      background: 'rgba(0,184,148,0.1)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '24px',
                      flexShrink: 0
                    }}>
                      🔑
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '16px' }}>
                        Existing Sub Admin
                      </div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
                        Already registered • Quick login • Only OTP required
                      </div>
                    </div>
                    <span style={{ marginLeft: 'auto', color: 'var(--text-muted)', fontSize: '20px' }}>→</span>
                  </button>

                  <button
                    onClick={() => {
                      setSubAdminLoginType(null);
                      setStep(1);
                      setMessage('');
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-muted)',
                      fontSize: '13px',
                      cursor: 'pointer',
                      textDecoration: 'underline',
                      padding: '8px',
                      transition: 'color 0.3s ease'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.color = 'var(--primary)'}
                    onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                  >
                    ← Go back
                  </button>
                </div>
              )}

              {/* Step 1b: New Sub Admin Form */}
              {step === 1 && subAdminLoginType === 'new' && (
                <form onSubmit={sendSubAdminOtp} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  <div style={{
                    padding: '10px 16px',
                    background: 'rgba(108,92,231,0.06)',
                    borderRadius: '10px',
                    border: '1px solid rgba(108,92,231,0.1)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>📝 New Sub Admin Registration</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSubAdminLoginType(null);
                        setMessage('');
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-muted)',
                        fontSize: '12px',
                        cursor: 'pointer',
                        textDecoration: 'underline'
                      }}
                    >
                      Change
                    </button>
                  </div>

                  <div>
                    <label style={{
                      fontSize: '12px',
                      textTransform: 'uppercase',
                      letterSpacing: '1.5px',
                      color: 'var(--text-muted)',
                      fontWeight: 700,
                      display: 'block',
                      marginBottom: '8px'
                    }}>Organization Code <span style={{ color: '#FF6B6B' }}>*</span></label>
                    <input
                      type="text"
                      value={orgCode}
                      onChange={(e) => setOrgCode(e.target.value.toUpperCase())}
                      required
                      placeholder="Enter 6-digit organization code"
                      maxLength="10"
                      style={{
                        width: '100%',
                        padding: '16px 20px',
                        background: 'var(--bg-input)',
                        border: '2px solid var(--border-color)',
                        borderRadius: '14px',
                        fontSize: '15px',
                        color: 'var(--text-primary)',
                        transition: 'all 0.2s ease',
                        outline: 'none',
                        fontWeight: 500,
                        letterSpacing: '2px'
                      }}
                      onFocus={(e) => {
                        e.currentTarget.style.borderColor = 'var(--primary)';
                        e.currentTarget.style.boxShadow = '0 0 0 4px var(--input-focus)';
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.borderColor = 'var(--border-color)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    />
                    <div style={{
                      fontSize: '12px',
                      color: 'var(--text-muted)',
                      marginTop: '4px'
                    }}>
                      Enter the unique 6-digit code provided by your college
                    </div>
                  </div>

                  <div>
                    <label style={{
                      fontSize: '12px',
                      textTransform: 'uppercase',
                      letterSpacing: '1.5px',
                      color: 'var(--text-muted)',
                      fontWeight: 700,
                      display: 'block',
                      marginBottom: '8px'
                    }}>Sub Admin Name <span style={{ color: '#FF6B6B' }}>*</span></label>
                    <input
                      type="text"
                      value={subAdminName}
                      onChange={(e) => setSubAdminName(e.target.value)}
                      required
                      placeholder="Enter your full name"
                      style={{
                        width: '100%',
                        padding: '16px 20px',
                        background: 'var(--bg-input)',
                        border: '2px solid var(--border-color)',
                        borderRadius: '14px',
                        fontSize: '15px',
                        color: 'var(--text-primary)',
                        transition: 'all 0.2s ease',
                        outline: 'none',
                        fontWeight: 500
                      }}
                      onFocus={(e) => {
                        e.currentTarget.style.borderColor = 'var(--primary)';
                        e.currentTarget.style.boxShadow = '0 0 0 4px var(--input-focus)';
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.borderColor = 'var(--border-color)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    />
                  </div>

                  <div>
                    <label style={{
                      fontSize: '12px',
                      textTransform: 'uppercase',
                      letterSpacing: '1.5px',
                      color: 'var(--text-muted)',
                      fontWeight: 700,
                      display: 'block',
                      marginBottom: '8px'
                    }}>Sub Admin Role <span style={{ color: '#FF6B6B' }}>*</span></label>
                    <input
                      type="text"
                      value={subAdminRole}
                      onChange={(e) => setSubAdminRole(e.target.value)}
                      required
                      placeholder="e.g., Event Manager, Club Head, Faculty"
                      style={{
                        width: '100%',
                        padding: '16px 20px',
                        background: 'var(--bg-input)',
                        border: '2px solid var(--border-color)',
                        borderRadius: '14px',
                        fontSize: '15px',
                        color: 'var(--text-primary)',
                        transition: 'all 0.2s ease',
                        outline: 'none',
                        fontWeight: 500
                      }}
                      onFocus={(e) => {
                        e.currentTarget.style.borderColor = 'var(--primary)';
                        e.currentTarget.style.boxShadow = '0 0 0 4px var(--input-focus)';
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.borderColor = 'var(--border-color)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    />
                  </div>

                  {/* ID Card Upload */}
                  <div>
                    <label style={{
                      fontSize: '12px',
                      textTransform: 'uppercase',
                      letterSpacing: '1.5px',
                      color: 'var(--text-muted)',
                      fontWeight: 700,
                      display: 'block',
                      marginBottom: '8px'
                    }}>ID Card <span style={{ color: '#FF6B6B' }}>*</span></label>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '16px',
                      padding: '16px 20px',
                      background: 'var(--bg-input)',
                      border: `2px dashed ${idCardPreview ? 'var(--primary)' : 'var(--border-color)'}`,
                      borderRadius: '14px',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease'
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = 'var(--primary)';
                      e.currentTarget.style.background = 'var(--bg-hover)';
                    }}
                    onMouseLeave={(e) => {
                      if (!idCardPreview) {
                        e.currentTarget.style.borderColor = 'var(--border-color)';
                      }
                      e.currentTarget.style.background = 'var(--bg-input)';
                    }}>
                      {idCardPreview ? (
                        fileInputRef.current?.files[0]?.type?.startsWith('image/') ? (
                          <img src={idCardPreview} alt="ID Card" style={{
                            width: '60px',
                            height: '60px',
                            borderRadius: '8px',
                            objectFit: 'cover'
                          }} />
                        ) : (
                          <div style={{
                            width: '60px',
                            height: '60px',
                            borderRadius: '8px',
                            background: 'rgba(108, 92, 231, 0.08)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '28px'
                          }}>📄</div>
                        )
                      ) : (
                        <div style={{
                          width: '60px',
                          height: '60px',
                          borderRadius: '8px',
                          background: 'rgba(108, 92, 231, 0.08)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '28px'
                        }}>🪪</div>
                      )}
                      <div>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                          {idCardFile ? idCardFile.name : 'Upload ID Card'}
                        </div>
                        <div style={{ fontSize: '13px', color: idCardPreview ? '#00B894' : 'var(--text-muted)' }}>
                          {idCardFile ? '✅ Uploaded successfully' : 'Upload your ID card for verification'}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                          Supported: JPG, PNG, PDF (Max 5MB)
                        </div>
                      </div>
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*,.pdf"
                      onChange={handleIdCardChange}
                      required
                      style={{ display: 'none' }}
                    />
                  </div>

                  <div>
                    <label style={{
                      fontSize: '12px',
                      textTransform: 'uppercase',
                      letterSpacing: '1.5px',
                      color: 'var(--text-muted)',
                      fontWeight: 700,
                      display: 'block',
                      marginBottom: '8px'
                    }}>Email Address <span style={{ color: '#FF6B6B' }}>*</span></label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="your@email.com"
                      style={{
                        width: '100%',
                        padding: '16px 20px',
                        background: 'var(--bg-input)',
                        border: '2px solid var(--border-color)',
                        borderRadius: '14px',
                        fontSize: '15px',
                        color: 'var(--text-primary)',
                        transition: 'all 0.2s ease',
                        outline: 'none',
                        fontWeight: 500
                      }}
                      onFocus={(e) => {
                        e.currentTarget.style.borderColor = 'var(--primary)';
                        e.currentTarget.style.boxShadow = '0 0 0 4px var(--input-focus)';
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.borderColor = 'var(--border-color)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    style={{
                      padding: '18px',
                      borderRadius: '14px',
                      border: 'none',
                      background: loading ? 'var(--border-color)' : 'var(--primary-gradient)',
                      color: loading ? 'var(--text-muted)' : 'white',
                      fontWeight: 700,
                      fontSize: '16px',
                      cursor: loading ? 'not-allowed' : 'pointer',
                      transition: 'all 0.3s ease',
                      boxShadow: loading ? 'none' : '0 4px 20px rgba(108, 92, 231, 0.3)',
                      opacity: loading ? 0.6 : 1,
                      marginTop: '8px'
                    }}
                    onMouseEnter={(e) => {
                      if (!loading) {
                        e.currentTarget.style.transform = 'translateY(-2px)';
                        e.currentTarget.style.boxShadow = '0 8px 30px rgba(108, 92, 231, 0.4)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!loading) {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = '0 4px 20px rgba(108, 92, 231, 0.3)';
                      }
                    }}
                  >
                    {loading ? 'Sending OTP...' : 'Send OTP →'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSubAdminLoginType(null);
                      setMessage('');
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-muted)',
                      fontSize: '13px',
                      cursor: 'pointer',
                      textDecoration: 'underline',
                      padding: '8px',
                      transition: 'color 0.3s ease'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.color = 'var(--primary)'}
                    onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                  >
                    ← Choose different option
                  </button>
                </form>
              )}

              {/* Step 1c: Existing Sub Admin Form */}
              {step === 1 && subAdminLoginType === 'existing' && (
                <form onSubmit={checkExistingSubAdmin} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  <div style={{
                    padding: '10px 16px',
                    background: 'rgba(0,184,148,0.06)',
                    borderRadius: '10px',
                    border: '1px solid rgba(0,184,148,0.1)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <span style={{ fontSize: '13px', color: '#00B894', fontWeight: 600 }}>🔑 Existing Sub Admin Login</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSubAdminLoginType(null);
                        setMessage('');
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-muted)',
                        fontSize: '12px',
                        cursor: 'pointer',
                        textDecoration: 'underline'
                      }}
                    >
                      Change
                    </button>
                  </div>

                  <div>
                    <label style={{
                      fontSize: '12px',
                      textTransform: 'uppercase',
                      letterSpacing: '1.5px',
                      color: 'var(--text-muted)',
                      fontWeight: 700,
                      display: 'block',
                      marginBottom: '8px'
                    }}>Organization Code <span style={{ color: '#FF6B6B' }}>*</span></label>
                    <input
                      type="text"
                      value={orgCode}
                      onChange={(e) => setOrgCode(e.target.value.toUpperCase())}
                      required
                      placeholder="Enter 6-digit organization code"
                      maxLength="10"
                      style={{
                        width: '100%',
                        padding: '16px 20px',
                        background: 'var(--bg-input)',
                        border: '2px solid var(--border-color)',
                        borderRadius: '14px',
                        fontSize: '15px',
                        color: 'var(--text-primary)',
                        transition: 'all 0.2s ease',
                        outline: 'none',
                        fontWeight: 500,
                        letterSpacing: '2px'
                      }}
                      onFocus={(e) => {
                        e.currentTarget.style.borderColor = 'var(--primary)';
                        e.currentTarget.style.boxShadow = '0 0 0 4px var(--input-focus)';
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.borderColor = 'var(--border-color)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    />
                    <div style={{
                      fontSize: '12px',
                      color: 'var(--text-muted)',
                      marginTop: '4px'
                    }}>
                      Enter the unique 6-digit code provided by your college
                    </div>
                  </div>

                  <div>
                    <label style={{
                      fontSize: '12px',
                      textTransform: 'uppercase',
                      letterSpacing: '1.5px',
                      color: 'var(--text-muted)',
                      fontWeight: 700,
                      display: 'block',
                      marginBottom: '8px'
                    }}>Email Address <span style={{ color: '#FF6B6B' }}>*</span></label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="your@email.com"
                      style={{
                        width: '100%',
                        padding: '16px 20px',
                        background: 'var(--bg-input)',
                        border: '2px solid var(--border-color)',
                        borderRadius: '14px',
                        fontSize: '15px',
                        color: 'var(--text-primary)',
                        transition: 'all 0.2s ease',
                        outline: 'none',
                        fontWeight: 500
                      }}
                      onFocus={(e) => {
                        e.currentTarget.style.borderColor = 'var(--primary)';
                        e.currentTarget.style.boxShadow = '0 0 0 4px var(--input-focus)';
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.borderColor = 'var(--border-color)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    style={{
                      padding: '18px',
                      borderRadius: '14px',
                      border: 'none',
                      background: loading ? 'var(--border-color)' : 'linear-gradient(135deg, #00B894, #55EFC4)',
                      color: loading ? 'var(--text-muted)' : 'white',
                      fontWeight: 700,
                      fontSize: '16px',
                      cursor: loading ? 'not-allowed' : 'pointer',
                      transition: 'all 0.3s ease',
                      boxShadow: loading ? 'none' : '0 4px 20px rgba(0,184,148,0.3)',
                      opacity: loading ? 0.6 : 1,
                      marginTop: '8px'
                    }}
                    onMouseEnter={(e) => {
                      if (!loading) {
                        e.currentTarget.style.transform = 'translateY(-2px)';
                        e.currentTarget.style.boxShadow = '0 8px 30px rgba(0,184,148,0.4)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!loading) {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,184,148,0.3)';
                      }
                    }}
                  >
                    {loading ? 'Checking...' : 'Send OTP →'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSubAdminLoginType(null);
                      setMessage('');
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-muted)',
                      fontSize: '13px',
                      cursor: 'pointer',
                      textDecoration: 'underline',
                      padding: '8px',
                      transition: 'color 0.3s ease'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.color = 'var(--primary)'}
                    onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                  >
                    ← Choose different option
                  </button>
                </form>
              )}

              {/* Step 2: Enter OTP */}
              {step === 2 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  <div style={{
                    padding: '12px 16px',
                    background: 'rgba(0, 184, 148, 0.04)',
                    borderRadius: '12px',
                    border: '1px solid rgba(0, 184, 148, 0.06)',
                    marginBottom: '4px'
                  }}>
                    <div style={{ fontSize: '13px', color: '#00B894', fontWeight: 600 }}>
                      ✅ OTP Sent to {email}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                      Enter the 6-digit code sent to your email
                    </div>
                  </div>

                  <div>
                    <label style={{
                      fontSize: '12px',
                      textTransform: 'uppercase',
                      letterSpacing: '1.5px',
                      color: 'var(--text-muted)',
                      fontWeight: 700,
                      display: 'block',
                      marginBottom: '8px',
                      textAlign: 'center'
                    }}>Enter OTP</label>
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                      <input
                        type="text"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                        placeholder="Enter 6-digit OTP"
                        maxLength="6"
                        style={{
                          flex: 1,
                          padding: '16px 20px',
                          background: 'var(--bg-input)',
                          border: '2px solid var(--border-color)',
                          borderRadius: '14px',
                          fontSize: '18px',
                          color: 'var(--text-primary)',
                          transition: 'all 0.2s ease',
                          outline: 'none',
                          fontWeight: 500,
                          letterSpacing: '4px',
                          textAlign: 'center'
                        }}
                        onFocus={(e) => {
                          e.currentTarget.style.borderColor = 'var(--primary)';
                          e.currentTarget.style.boxShadow = '0 0 0 4px var(--input-focus)';
                        }}
                        onBlur={(e) => {
                          e.currentTarget.style.borderColor = 'var(--border-color)';
                          e.currentTarget.style.boxShadow = 'none';
                        }}
                      />
                      <button
                        type="button"
                        onClick={resendOtp}
                        disabled={!canSendOtp || loading}
                        style={{
                          padding: '14px 20px',
                          borderRadius: '12px',
                          border: '2px solid var(--border-color)',
                          background: 'transparent',
                          color: canSendOtp ? 'var(--primary)' : 'var(--text-muted)',
                          fontWeight: 600,
                          fontSize: '13px',
                          cursor: canSendOtp ? 'pointer' : 'not-allowed',
                          whiteSpace: 'nowrap',
                          transition: 'all 0.3s ease'
                        }}
                      >
                        {otpTimer > 0 ? `${otpTimer}s` : 'Resend'}
                      </button>
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '6px' }}>
                      {otpTimer > 0 ? `Resend available in ${otpTimer}s` : 'Didn\'t receive OTP? Click Resend'}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={verifySubAdminOtp}
                    disabled={loading || otp.length < 4}
                    style={{
                      padding: '18px',
                      borderRadius: '14px',
                      border: 'none',
                      background: (loading || otp.length < 4) ? 'var(--border-color)' : 'var(--primary-gradient)',
                      color: (loading || otp.length < 4) ? 'var(--text-muted)' : 'white',
                      fontWeight: 700,
                      fontSize: '16px',
                      cursor: (loading || otp.length < 4) ? 'not-allowed' : 'pointer',
                      transition: 'all 0.3s ease',
                      boxShadow: (loading || otp.length < 4) ? 'none' : '0 4px 20px rgba(108, 92, 231, 0.3)',
                      opacity: (loading || otp.length < 4) ? 0.6 : 1,
                      marginTop: '8px'
                    }}
                    onMouseEnter={(e) => {
                      if (!loading && otp.length >= 4) {
                        e.currentTarget.style.transform = 'translateY(-2px)';
                        e.currentTarget.style.boxShadow = '0 8px 30px rgba(108, 92, 231, 0.4)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!loading && otp.length >= 4) {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = '0 4px 20px rgba(108, 92, 231, 0.3)';
                      }
                    }}
                  >
                    {loading ? 'Verifying...' : 'Verify OTP →'}
                  </button>

                  <button
                    type="button"
                    onClick={goBack}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-muted)',
                      fontSize: '13px',
                      cursor: 'pointer',
                      textDecoration: 'underline',
                      padding: '8px',
                      transition: 'color 0.3s ease'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.color = 'var(--primary)'}
                    onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                  >
                    ← Go back
                  </button>
                </div>
              )}

              {/* Step 3: Pending Approval */}
              {step === 3 && (
                <div style={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  alignItems: 'center', 
                  gap: '16px',
                  padding: '20px 0'
                }}>
                  <div style={{ fontSize: '64px' }}>⏳</div>
                  <h2 style={{ 
                    fontSize: '24px', 
                    fontWeight: 700, 
                    color: 'var(--text-primary)',
                    textAlign: 'center'
                  }}>
                    Waiting for Approval
                  </h2>
                  <p style={{ 
                    color: 'var(--text-muted)', 
                    textAlign: 'center',
                    fontSize: '15px',
                    lineHeight: '1.6'
                  }}>
                    Your request has been submitted successfully.<br/>
                    The management will review your request and approve it.<br/>
                    You will be notified once approved.
                  </p>
                  <div style={{
                    background: 'var(--bg-hover)',
                    padding: '16px',
                    borderRadius: '12px',
                    width: '100%',
                    border: '1px solid var(--border-color)'
                  }}>
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                      📧 {email}
                    </div>
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>
                      🔑 {orgCode}
                    </div>
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>
                      👤 {subAdminName}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setStep(1);
                      setSubAdminLoginType(null);
                      setOtpSent(false);
                      setOtp('');
                      setMessage('');
                    }}
                    style={{
                      padding: '12px 32px',
                      borderRadius: '12px',
                      border: '2px solid var(--border-color)',
                      background: 'transparent',
                      color: 'var(--primary)',
                      fontWeight: 600,
                      fontSize: '14px',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'var(--bg-hover)';
                      e.currentTarget.style.borderColor = 'var(--primary)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.borderColor = 'var(--border-color)';
                    }}
                  >
                    ← Go Back
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ============================================ */}
          {/* USER & MANAGEMENT LOGIN */}
          {/* ============================================ */}
          {(loginType === 'user' || loginType === 'management') && (
            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div>
                <label style={{
                  fontSize: '12px',
                  textTransform: 'uppercase',
                  letterSpacing: '1.5px',
                  color: 'var(--text-muted)',
                  fontWeight: 700,
                  display: 'block',
                  marginBottom: '8px'
                }}>Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="your@email.com"
                  style={{
                    width: '100%',
                    padding: '16px 20px',
                    background: 'var(--bg-input)',
                    border: '2px solid var(--border-color)',
                    borderRadius: '14px',
                    fontSize: '15px',
                    color: 'var(--text-primary)',
                    transition: 'all 0.2s ease',
                    outline: 'none',
                    fontWeight: 500
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = 'var(--primary)';
                    e.currentTarget.style.boxShadow = '0 0 0 4px var(--input-focus)';
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = 'var(--border-color)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                />
              </div>

              <div>
                <label style={{
                  fontSize: '12px',
                  textTransform: 'uppercase',
                  letterSpacing: '1.5px',
                  color: 'var(--text-muted)',
                  fontWeight: 700,
                  display: 'block',
                  marginBottom: '8px'
                }}>Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="••••••••"
                    style={{
                      width: '100%',
                      padding: '16px 20px',
                      background: 'var(--bg-input)',
                      border: '2px solid var(--border-color)',
                      borderRadius: '14px',
                      fontSize: '15px',
                      color: 'var(--text-primary)',
                      transition: 'all 0.2s ease',
                      outline: 'none',
                      fontWeight: 500,
                      paddingRight: '48px'
                    }}
                    onFocus={(e) => {
                      e.currentTarget.style.borderColor = 'var(--primary)';
                      e.currentTarget.style.boxShadow = '0 0 0 4px var(--input-focus)';
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.borderColor = 'var(--border-color)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '16px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      fontSize: '18px',
                      padding: '4px'
                    }}
                  >
                    {showPassword ? '👁️' : '👁️‍🗨️'}
                  </button>
                </div>
              </div>

              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: '4px'
              }}>
                <label style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '14px',
                  color: 'var(--text-muted)',
                  cursor: 'pointer'
                }}>
                  <input type="checkbox" style={{ accentColor: 'var(--primary)' }} />
                  Remember me
                </label>
                <Link to="/forgot-password" style={{
                  fontSize: '14px',
                  color: 'var(--primary)',
                  textDecoration: 'none',
                  fontWeight: 600,
                  transition: 'color 0.2s ease'
                }}
                onMouseEnter={(e) => e.currentTarget.style.color = 'var(--primary-dark)'}
                onMouseLeave={(e) => e.currentTarget.style.color = 'var(--primary)'}>
                  Forgot password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  padding: '18px',
                  borderRadius: '14px',
                  border: 'none',
                  background: loading ? 'var(--border-color)' : 'var(--primary-gradient)',
                  color: loading ? 'var(--text-muted)' : 'white',
                  fontWeight: 700,
                  fontSize: '16px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  transition: 'all 0.3s ease',
                  boxShadow: loading ? 'none' : '0 4px 20px rgba(108, 92, 231, 0.3)',
                  opacity: loading ? 0.6 : 1,
                  marginTop: '8px'
                }}
                onMouseEnter={(e) => {
                  if (!loading) {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 8px 30px rgba(108, 92, 231, 0.4)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!loading) {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 4px 20px rgba(108, 92, 231, 0.3)';
                  }
                }}
              >
                {loading ? 'Signing in...' : 'Sign In →'}
              </button>
            </form>
          )}

          {/* Sign Up Link */}
          <p style={{
            textAlign: 'center',
            marginTop: '24px',
            color: 'var(--text-muted)',
            fontSize: '14px'
          }}>
            Don't have an account?{' '}
            <Link to="/signup" style={{
              color: 'var(--primary)',
              textDecoration: 'none',
              fontWeight: 600,
              transition: 'color 0.2s ease'
            }}
            onMouseEnter={(e) => e.currentTarget.style.color = 'var(--primary-dark)'}
            onMouseLeave={(e) => e.currentTarget.style.color = 'var(--primary)'}>
              Create one
            </Link>
          </p>
        </div>
      </div>

      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}