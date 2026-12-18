import React, { useState, useEffect, useRef } from 'react';
import Button from '../Components/Button';
import axios from 'axios';
import { toast } from 'sonner';
import { API_BASE } from '../utils/apiClient';


const OTPVerification = ({
  email,
  onVerify,
  onBack,
  onSuccess
}) => {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const inputRefs = useRef([]);

  useEffect(() => {
    // Focus first input on mount
    if (inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, []);

  const handleChange = (index, value) => {
    // Only allow digits
    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value.slice(0, 1);
    setOtp(newOtp);

    // Auto-advance to next input
    if (value && index < 5) {
      inputRefs.current[index + 1].focus();
    }

    // Clear error
    if (errors.otp) {
      setErrors({});
    }
  };

  const handleKeyDown = (index, e) => {
    // Move to previous input on backspace
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1].focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').slice(0, 6);
    if (/^\d{6}$/.test(pastedData)) {
      const digits = pastedData.split('');
      setOtp(digits);
      inputRefs.current[5].focus();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const otpValue = otp.join('');
    if (otpValue.length !== 6) {
      setErrors({ otp: 'Please enter all 6 digits' });
      return;
    }

    setIsLoading(true);
    try {
      const response = await axios.post(
        `${API_BASE}/auth/verify-otp`,
        { email, otp: otpValue },
        { withCredentials: true }
      );

      if (response.data?.success || response.status === 200) {
        toast.success(response.data?.message || 'Email verified! Welcome to Sha Ahm Collections.');
        if (onSuccess) onSuccess(response.data?.message);
        if (onVerify) {
          onVerify(otpValue, response.data?.user, {
            accessToken: response.data?.accessToken,
            refreshToken: response.data?.refreshToken,
          });
        }
      }
    } catch (error) {
      const status = error.response?.status;
      const serverMsg = error.response?.data?.message;
      let errorMessage = serverMsg || error.message || 'OTP verification failed. Please try again.';

      if (status === 404 && !serverMsg) {
        errorMessage = 'No OTP found for this email. Please register again.';
      } else if (status === 400 && serverMsg?.toLowerCase().includes('expired')) {
        errorMessage = 'OTP has expired. Please resend or register again to receive a new OTP.';
      }

      setErrors({ otp: errorMessage });
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setIsLoading(true);
    try {
      const response = await axios.post(
        `${API_BASE}/auth/resend-otp`,
        { email },
        { withCredentials: true }
      );
      setOtp(['', '', '', '', '', '']);
      setErrors({});
      if (inputRefs.current[0]) inputRefs.current[0].focus();
      toast.success(response.data?.message || 'A new OTP has been sent to your email.');
    } catch (error) {
      const serverMsg = error.response?.data?.message || 'Failed to resend OTP. Please try again.';
      setErrors({ otp: serverMsg });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="text-center mb-8">
        <h2 className="text-xl font-bold text-[#111827]">Verify Your Email</h2>
        <p className="text-sm text-[#6B7280] mt-1">
          We've sent a 6-digit verification code to
        </p>
        <p className="text-sm font-semibold text-[#111827] mt-1">
          {email}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="flex justify-center gap-2">
          {otp.map((digit, index) => (
            <input
              key={index}
              ref={(el) => (inputRefs.current[index] = el)}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              onPaste={handlePaste}
              className={`
                w-12 h-14 text-center text-xl font-semibold
                bg-white
                border-2 ${errors.otp ? 'border-[#DC2626]' : 'border-[#E5E7EB]'}
                rounded-[8px]
                transition-all duration-200
                focus:outline-none focus:border-[#1677ff]
                focus:ring-2 focus:ring-[#1677ff]/20
                text-[#111827]
              `}
              aria-label={`Digit ${index + 1}`}
            />
          ))}
        </div>

        {errors.otp && (
          <div className="p-3 bg-[#FEF2F2] border border-[#DC2626]/20 rounded-[8px]">
            <p className="text-sm text-[#DC2626] text-center">{errors.otp}</p>
          </div>
        )}

        <div className="space-y-3">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={isLoading}
          >
            Verify Email
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            fullWidth
            onClick={onBack}
            disabled={isLoading}
          >
            ← Back
          </Button>
        </div>

        <div className="text-center">
          <p className="text-xs text-[#6B7280]">
            Didn't receive the code?{' '}
            <button
              type="button"
              onClick={handleResendOTP}
              disabled={isLoading}
              className="text-[#1677ff] font-semibold hover:text-[#4096ff] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Resend OTP
            </button>
          </p>
        </div>
      </form>
    </div>
  );
};

export default OTPVerification;