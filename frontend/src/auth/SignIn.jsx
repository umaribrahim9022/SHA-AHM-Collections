import React, { useState } from 'react';
import { Mail, ArrowLeft, KeyRound } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import axios from 'axios';
import { toast } from 'sonner';
import Button from '../Components/Button';
import Input from '../Components/Input';
import { setCredentials } from '../Slice/AuthSlice.js';
import { API_BASE } from '../utils/apiClient';

const SignIn = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const [mode, setMode] = useState('login'); // 'login' | 'forgot-email' | 'forgot-reset'
    const [formData, setFormData] = useState({
        email: '',
        password: '',
    });
    const [resetData, setResetData] = useState({
        email: '',
        otp: '',
        newPassword: '',
        confirmPassword: '',
    });

    const [errors, setErrors] = useState({});
    const [resetError, setResetError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isResetting, setIsResetting] = useState(false);

    // Check the form and return true if everything looks good
    const validateForm = () => {
        const newErrors = {};

        if (!formData.email) {
            newErrors.email = 'Email is required';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            newErrors.email = 'Please enter a valid email address';
        }

        const pwdBytes = new TextEncoder().encode(formData.password).length;
        if (!formData.password) {
            newErrors.password = 'Password is required';
        } else if (formData.password.length > 64 || pwdBytes > 72) {
            newErrors.password = 'Password must not exceed 64 characters (72 bytes)';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));

        // remove the error for this field once the user starts fixing it
        if (errors[name]) {
            setErrors((prev) => ({ ...prev, [name]: '' }));
        }
    };

    const handleResetChange = (e) => {
        const { name, value } = e.target;
        setResetData((prev) => ({ ...prev, [name]: value }));
        if (resetError) setResetError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) return;

        setIsLoading(true);
        try {
            const payload = {
                email: formData.email,
                password: formData.password,
            };
            const response = await axios.post(
                `${API_BASE}/auth/login`,
                payload,
                { withCredentials: true }
            );

            if (response.data.success) {
                dispatch(setCredentials({
                    user: response.data.user,
                    accessToken: response.data.accessToken,
                    refreshToken: response.data.refreshToken,
                }));
                navigate('/');
            }
        } catch (error) {
            const message = error.response?.data?.message || 'Login failed. Please try again.';
            setErrors({ general: message });
        } finally {
            setIsLoading(false);
        }
    };

    const handleSendResetCode = async (e) => {
        if (e) e.preventDefault();
        const email = resetData.email.trim();
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            setResetError('Please enter a valid email address.');
            return;
        }

        setIsResetting(true);
        setResetError('');
        try {
            const res = await axios.post(
                `${API_BASE}/auth/forgot-password`,
                { email }
            );
            if (res.data?.success) {
                toast.success(res.data.message || 'Password reset code sent to your email.');
                setMode('forgot-reset');
            }
        } catch (error) {
            setResetError(error.response?.data?.message || 'Failed to send reset code.');
        } finally {
            setIsResetting(false);
        }
    };

    const handleResetPassword = async (e) => {
        e.preventDefault();
        const otp = resetData.otp.trim();
        if (!/^\d{6}$/.test(otp)) {
            setResetError('Please enter the 6-digit verification code.');
            return;
        }
        const resetPwdBytes = new TextEncoder().encode(resetData.newPassword).length;
        if (resetData.newPassword.length < 8) {
            setResetError('New password must be at least 8 characters.');
            return;
        }
        if (resetData.newPassword.length > 64 || resetPwdBytes > 72) {
            setResetError('New password must not exceed 64 characters (72 bytes).');
            return;
        }
        if (!/[A-Z]/.test(resetData.newPassword) || !/[a-z]/.test(resetData.newPassword) || !/[0-9]/.test(resetData.newPassword)) {
            setResetError('Password must include uppercase, lowercase, and a number.');
            return;
        }
        if (resetData.newPassword !== resetData.confirmPassword) {
            setResetError('Passwords do not match.');
            return;
        }

        setIsResetting(true);
        setResetError('');
        try {
            const res = await axios.post(
                `${API_BASE}/auth/reset-password`,
                {
                    email: resetData.email.trim(),
                    otp,
                    newPassword: resetData.newPassword,
                }
            );
            if (res.data?.success) {
                toast.success(res.data.message || 'Password reset successfully! Please sign in.');
                setFormData({ email: resetData.email.trim(), password: '' });
                setResetData({ email: '', otp: '', newPassword: '', confirmPassword: '' });
                setErrors({});
                setMode('login');
            }
        } catch (error) {
            setResetError(error.response?.data?.message || 'Failed to reset password.');
        } finally {
            setIsResetting(false);
        }
    };

    if (mode === 'forgot-email') {
        return (
            <form onSubmit={handleSendResetCode} className="space-y-5">
                <div className="text-center space-y-1">
                    <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-orange-50 text-orange-500 mb-1">
                        <KeyRound className="w-5 h-5" />
                    </div>
                    <h2 className="text-base font-bold text-gray-900">Forgot Password?</h2>
                    <p className="text-xs text-gray-500">
                        Enter your registered email and we&apos;ll send you a 6-digit reset code.
                    </p>
                </div>

                <Input
                    label="Email Address"
                    type="email"
                    name="email"
                    value={resetData.email}
                    onChange={handleResetChange}
                    placeholder="you@example.com"
                    required
                    icon={Mail}
                />

                {resetError && (
                    <div className="p-3 bg-[#FEF2F2] border border-[#DC2626]/20 rounded-[8px]">
                        <p className="text-sm text-[#DC2626]">{resetError}</p>
                    </div>
                )}

                <Button type="submit" variant="primary" size="lg" fullWidth loading={isResetting}>
                    Send Reset Code
                </Button>

                <button
                    type="button"
                    onClick={() => {
                        setResetError('');
                        setMode('login');
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-orange-500 transition-colors cursor-pointer"
                >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back to Sign In
                </button>
            </form>
        );
    }

    if (mode === 'forgot-reset') {
        return (
            <form onSubmit={handleResetPassword} className="space-y-4">
                <div className="text-center space-y-1">
                    <h2 className="text-base font-bold text-gray-900">Reset Password</h2>
                    <p className="text-xs text-gray-500">
                        Enter the 6-digit code sent to <span className="font-semibold text-gray-800">{resetData.email}</span>
                    </p>
                </div>

                <Input
                    label="6-Digit Verification Code"
                    type="text"
                    name="otp"
                    value={resetData.otp}
                    onChange={handleResetChange}
                    placeholder="123456"
                    maxLength={6}
                    required
                />

                <Input
                    label="New Password"
                    type="password"
                    name="newPassword"
                    value={resetData.newPassword}
                    onChange={handleResetChange}
                    placeholder="Minimum 6 characters"
                    required
                />

                <Input
                    label="Confirm New Password"
                    type="password"
                    name="confirmPassword"
                    value={resetData.confirmPassword}
                    onChange={handleResetChange}
                    placeholder="Confirm new password"
                    required
                />

                {resetError && (
                    <div className="p-3 bg-[#FEF2F2] border border-[#DC2626]/20 rounded-[8px]">
                        <p className="text-sm text-[#DC2626]">{resetError}</p>
                    </div>
                )}

                <Button type="submit" variant="primary" size="lg" fullWidth loading={isResetting}>
                    Reset Password
                </Button>

                <div className="flex items-center justify-between pt-1">
                    <button
                        type="button"
                        onClick={handleSendResetCode}
                        disabled={isResetting}
                        className="text-xs font-semibold text-orange-500 hover:text-orange-400 cursor-pointer disabled:opacity-50"
                    >
                        Resend Code
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setResetError('');
                            setMode('login');
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-orange-500 cursor-pointer"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        Back to Sign In
                    </button>
                </div>
            </form>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-5">
            <Input
                label="Email Address"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="you@example.com"
                required
                error={errors.email}
                icon={Mail}
            />

            <div>
                <Input
                    label="Password"
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Enter your password"
                    required
                    error={errors.password}
                />
                <div className="flex justify-end mt-1.5">
                    <button
                        type="button"
                        onClick={() => {
                            setResetData((prev) => ({ ...prev, email: formData.email }));
                            setResetError('');
                            setErrors({});
                            setMode('forgot-email');
                        }}
                        className="text-xs font-semibold text-orange-500 hover:text-orange-400 transition-colors cursor-pointer"
                    >
                        Forgot Password?
                    </button>
                </div>
            </div>

            {errors.general && (
                <div className="p-3 bg-[#FEF2F2] border border-[#DC2626]/20 rounded-[8px]">
                    <p className="text-sm text-[#DC2626]">{errors.general}</p>
                </div>
            )}

            <Button type="submit" variant="primary" size="lg" fullWidth loading={isLoading}>
                Sign In
            </Button>

            <div className="text-center">
                <p className="text-sm text-[#6B7280]">
                    Don't have an account?{' '}
                    <Link
                        to="/signup"
                        className="text-orange-500 font-semibold hover:text-orange-400 transition-colors"
                    >
                        Create one now
                    </Link>
                </p>
            </div>
        </form>
    );
};

export default SignIn;