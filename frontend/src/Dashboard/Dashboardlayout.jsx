import React, { useState } from 'react';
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
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full overflow-x-clip bg-[#F9FAFB]">
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      <div className="flex-1 min-w-0 flex flex-col">
        <Header title={title} onMenuClick={() => setIsSidebarOpen(true)} />
        <main className="p-4 sm:p-6 min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
