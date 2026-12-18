import React, { useState } from 'react';
import { Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import Button from '../Components/Button';
import Input from '../Components/Input';
import { API_BASE } from '../utils/apiClient';

const SignUp = ({ onShowOTP }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  // Check the form and return true if everything looks good
  const validateForm = () => {
    const newErrors = {};

    if (!formData.name) {
      newErrors.name = 'Name is required';
    } else if (formData.name.trim().length > 100) {
      newErrors.name = 'Name must not exceed 100 characters';
    }

    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (formData.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    const pwdBytes = new TextEncoder().encode(formData.password).length;
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    } else if (formData.password.length > 64 || pwdBytes > 72) {
      newErrors.password = 'Password must not exceed 64 characters (72 bytes)';
    } else if (!/[A-Z]/.test(formData.password) || !/[a-z]/.test(formData.password) || !/[0-9]/.test(formData.password)) {
      newErrors.password = 'Must include uppercase, lowercase, and a number';
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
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

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    setIsLoading(true);
    const payload = {
      name: formData.name,
      email: formData.email,
      password: formData.password,
    };

    try {
      const response = await axios.post(
        `${API_BASE}/auth/register`,
        payload,
        { withCredentials: true }
      );

      if (response.data.success) {
        onShowOTP(formData.email);
      }
    } catch (error) {
      const message = error.response?.data?.message || 'Registration failed. Please try again.';
      setErrors({ general: message });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Input
        label="Full Name"
        type="text"
        name="name"
        value={formData.name}
        onChange={handleChange}
        placeholder="Jane Doe"
        maxLength={100}
        required
        error={errors.name}
      />

      <Input
        label="Email Address"
        type="email"
        name="email"
        value={formData.email}
        onChange={handleChange}
        placeholder="you@example.com"
        maxLength={254}
        required
        error={errors.email}
        icon={Mail}
      />

      <Input
        label="Password"
        type="password"
        name="password"
        value={formData.password}
        onChange={handleChange}
        placeholder="8-64 chars (A-Z, a-z, 0-9)"
        maxLength={64}
        required
        error={errors.password}
      />

      <Input
        label="Confirm Password"
        type="password"
        name="confirmPassword"
        value={formData.confirmPassword}
        onChange={handleChange}
        placeholder="Confirm your password"
        maxLength={64}
        required
        error={errors.confirmPassword}
      />

      {errors.general && (
        <div className="p-3 bg-[#FEF2F2] border border-[#DC2626]/20 rounded-[8px]">
          <p className="text-sm text-[#DC2626]">{errors.general}</p>
        </div>
      )}

      <Button type="submit" variant="primary" size="lg" fullWidth loading={isLoading}>
        Create Account
      </Button>

      <div className="text-center">
        <p className="text-sm text-[#6B7280]">
          Already have an account?{' '}
          <Link
            to="/login"
            className="text-orange-500 font-semibold hover:text-orange-400 transition-colors"
          >
            Sign in here
          </Link>
        </p>
      </div>
    </form>
  );
};

export default SignUp;