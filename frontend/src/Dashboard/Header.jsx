import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { LogOut } from 'lucide-react';
import { clearCredentials } from '../Slice/AuthSlice.js';

const Header = ({ title }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
  const user = useSelector((state) => state.auth.user);

  const handleLogout = () => {
    dispatch(clearCredentials());
    navigate('/login');
  };

  return (
    <header className="h-16 border-b border-[#E5E7EB] bg-white flex items-center justify-between px-6">
      <h1 className="text-lg font-bold text-[#111827]">{title}</h1>

      <div className="flex items-center gap-4">
        {user?.name && (
          <span className="text-sm text-[#6B7280]">Hi, {user.name}</span>
        )}

        {isAuthenticated && (
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#6B7280] hover:text-[#DC2626] hover:bg-[#FEF2F2] rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Log out
          </button>
        )}
      </div>
    </header>
  );
};

export default Header;