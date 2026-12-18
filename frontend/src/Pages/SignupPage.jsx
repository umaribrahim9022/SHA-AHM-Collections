import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import AuthLayout from '../auth/Layout/AuthLayout';
import Signup from '../auth/SignUp'
import OTPVerification from '../auth/OTPVerification';
import { setCredentials } from '../Slice/AuthSlice.js';

const SignupPage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [showOTP, setShowOTP] = useState(false);
  const [email, setEmail] = useState('');

  const handleShowOTP = (userEmail) => {
    setEmail(userEmail);
    setShowOTP(true);
  };

  const handleVerifyOTP = (otpCode, user, tokens = {}) => {
    if (user) {
      dispatch(setCredentials({ user, ...tokens }));
    }
    navigate('/', { replace: true });
  };

  const handleOTPSuccess = (message) => {
    console.log('OTP Success:', message);
  };

  const handleBack = () => {
    setShowOTP(false);
    setEmail('');
  };

  const handleSwitchToLogin = () => {
    navigate('/login');
  };

  return (
    <AuthLayout
      title={showOTP ? 'Verify Your Email' : 'Create Account'}
      subtitle={showOTP ? undefined : 'Start your shopping journey with us'}
    >
      {showOTP ? (
        <OTPVerification
          email={email}
          onVerify={handleVerifyOTP}
          onBack={handleBack}
          onSuccess={handleOTPSuccess}
        />
      ) : (
        <Signup
          onSignup={handleShowOTP}
          onSwitchToLogin={handleSwitchToLogin}
          onShowOTP={handleShowOTP}
        />
      )}
    </AuthLayout>
  );
};

export default SignupPage;