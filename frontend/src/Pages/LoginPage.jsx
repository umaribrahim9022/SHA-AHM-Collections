import React from 'react';
import AuthLayout from '../auth/Layout/AuthLayout';
import SignIn from '../auth/SignIn';

const LoginPage = () => {
  return (
    <AuthLayout title="Welcome" subtitle="Sign in to your account to continue">
      <SignIn />
    </AuthLayout>
  );
};

export default LoginPage;