// frontend/src/api.js - Centralized API Configuration

const API_BASE_URL = 'http://localhost/techevents_demo/backend/api';

// ============================================
// AUTH API
// ============================================

export const signup = async (formData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/auth/signup.php`, {
            method: 'POST',
            body: formData
        });
        return await response.json();
    } catch (error) {
        return { status: 'error', message: 'Connection failed' };
    }
};

export const login = async (data) => {
    try {
        const response = await fetch(`${API_BASE_URL}/auth/login.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        return await response.json();
    } catch (error) {
        return { status: 'error', message: 'Connection failed' };
    }
};

// ============================================
// OTP API
// ============================================

export const sendMobileOtp = async (mobile) => {
    try {
        const response = await fetch(`${API_BASE_URL}/otp/send_mobile_otp.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mobile })
        });
        return await response.json();
    } catch (error) {
        return { status: 'error', message: 'Connection failed' };
    }
};

export const verifyMobileOtp = async (mobile, otp) => {
    try {
        const response = await fetch(`${API_BASE_URL}/otp/verify_mobile_otp.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mobile, otp })
        });
        return await response.json();
    } catch (error) {
        return { status: 'error', message: 'Connection failed' };
    }
};