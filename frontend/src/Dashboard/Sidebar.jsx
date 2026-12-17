import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Layers,
  Users,
  Store,
  Tag,
  Megaphone,
  ShoppingBag,
  Mail,
  X
} from 'lucide-react';

const navItems = [
  { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, end: true },
  { label: 'Products & Inventory', to: '/dashboard/create-products', icon: Package },
  { label: 'Categories', to: '/dashboard/create-category', icon: Layers },
  { label: 'Customer Orders', to: '/dashboard/all-orders', icon: ShoppingCart },
  { label: 'Abandoned Carts', to: '/dashboard/abandoned-carts', icon: ShoppingBag },
  { label: 'Promo Codes', to: '/dashboard/promo-codes', icon: Tag },
  { label: 'Popup Manager', to: '/dashboard/popup-manager', icon: Megaphone },
  { label: 'Users & Customers', to: '/dashboard/all-admins', icon: Users },
  { label: 'Newsletter Broadcast', to: '/dashboard/newsletter', icon: Mail },
];

const Sidebar = ({ isOpen = false, onClose }) => {
  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/40 z-40 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 shrink-0 h-[100dvh] lg:h-screen lg:sticky lg:top-0 border-r border-[#E5E7EB] bg-white flex flex-col transition-transform duration-300 lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 flex items-center justify-between px-6 border-b border-[#E5E7EB] shrink-0">
          <div>
            <span className="text-base font-black tracking-tight text-gray-900 block" style={{ fontFamily: "'Playfair Display', serif" }}>
              ShaAhm Admin
            </span>
            <span className="text-[10px] text-orange-600 font-bold uppercase tracking-wider block">
              Collections Dashboard
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="lg:hidden p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => onClose?.()}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-bold transition-colors ${
                    isActive
                      ? 'bg-orange-50 text-orange-600'
                      : 'text-[#6B7280] hover:bg-[#F9FAFB] hover:text-[#111827]'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#E5E7EB] shrink-0">
          <NavLink
            to="/"
            onClick={() => onClose?.()}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-bold text-[#6B7280] hover:bg-orange-50 hover:text-orange-600 transition-colors"
          >
            <Store className="w-4 h-4" />
            Back to Store
          </NavLink>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
