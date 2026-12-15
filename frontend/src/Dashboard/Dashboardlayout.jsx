import React from 'react';
import Sidebar from './Sidebar';
import Header from './Header';
import { Outlet, useLocation } from 'react-router-dom';

const routeTitles = {
  '/dashboard': 'Overview',
  '/dashboard/create-products': 'Create Products',
  '/dashboard/all-orders': 'All Orders',
  '/dashboard/create-category': 'Create Category',
  '/dashboard/promo-codes': 'Promo Codes',
  '/dashboard/all-admins': 'Admins',
};

const DashboardLayout = () => {
  const { pathname } = useLocation();
  const title = routeTitles[pathname] ?? 'Dashboard';

  return (
    <div className="flex min-h-screen bg-[#F9FAFB]">
      <Sidebar />

      <div className="flex-1 min-w-0">
        <Header title={title} />
        <main className="p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
