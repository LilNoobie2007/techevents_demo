import React, { useState } from 'react';
import { requestResetOtp, resetPassword } from '../api';

const ResetPassword = () => {
    const [step, setStep] = useState(1);
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [message, setMessage] = useState('');

    const handleRequestOtp = async (e) => {
        e.preventDefault();
        setMessage('Sending code...');
        const data = await requestResetOtp(email);
        setMessage(data.message);
        if (data.status === 'success') setStep(2);
    };

    const handleReset = async (e) => {
        e.preventDefault();
        const data = await resetPassword(email, otp, newPassword);
        setMessage(data.message);
        if (data.status === 'success') setStep(3);
    };

    return (
        <div style={{ maxWidth: '400px', margin: 'auto' }}>
            <h2>Reset Password</h2>
            {message && <p><b>{message}</b></p>}

            {step === 1 && (
                <form onSubmit={handleRequestOtp} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <input type="email" placeholder="Enter your email" value={email} onChange={e => setEmail(e.target.value)} required />
                    <button type="submit">Send Reset Code</button>
                </form>
            )}

            {step === 2 && (
                <form onSubmit={handleReset} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <input type="text" placeholder="6-digit OTP" value={otp} onChange={e => setOtp(e.target.value)} required />
                    <input type="password" placeholder="New Password" value={newPassword} onChange={e => setNewPassword(e.target.value)} required />
                    <button type="submit">Reset Password</button>
                </form>
            )}

            {step === 3 && (
                <p>Password reset! You can now go back and log in.</p>
            )}
        </div>
    );
};

export default ResetPassword;