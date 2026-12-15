import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Home, ArrowLeft, Sparkles, Sun, Moon } from 'lucide-react';

const AuthLayout = ({ children, title, subtitle }) => {
  const [isDark, setIsDark] = useState(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('shaahm-theme') === 'dark';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem('shaahm-theme', isDark ? 'dark' : 'light');
  }, [isDark]);
  return (
    <div className="relative min-h-screen flex items-center justify-center bg-gradient-to-br from-[#fbf5e9] via-white to-[#fdf2f5] dark:from-[#2f0c18] dark:via-[#1a060d] dark:to-[#120409] p-4 sm:p-6 overflow-hidden">
      {/* Ambient decorative orbs */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-80 h-80 rounded-full bg-orange-300/25 dark:bg-[#e0a458]/12 blur-3xl animate-pulse-glow" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-red-500/15 dark:bg-rose-600/15 blur-3xl animate-pulse-glow" />

      {/* Top Home Button */}
      <Link
        to="/"
        className="fixed top-4 left-4 sm:top-6 sm:left-6 z-20 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/90 dark:bg-[#240913]/90 backdrop-blur-md border border-orange-200/80 dark:border-[#e0a458]/25 text-xs font-bold text-gray-800 dark:text-[#f5f0e8] shadow-md hover:border-orange-500 dark:hover:border-[#e0a458] hover:-translate-y-0.5 transition-all"
      >
        <ArrowLeft className="w-3.5 h-3.5 text-orange-500 dark:text-[#e0a458]" />
        <Home className="w-3.5 h-3.5 text-orange-500 dark:text-[#e0a458]" />
        <span>Back to Home</span>
      </Link>

      {/* Top Dark/Light Mode Toggle */}
      <button
        type="button"
        onClick={() => setIsDark((prev) => !prev)}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        className="fixed top-4 right-4 sm:top-6 sm:right-6 z-20 p-2.5 rounded-full bg-white/90 dark:bg-[#240913]/90 backdrop-blur-md border border-orange-200/80 dark:border-[#e0a458]/25 text-gray-800 dark:text-[#f5f0e8] shadow-md hover:border-orange-500 dark:hover:border-[#e0a458] hover:-translate-y-0.5 transition-all cursor-pointer"
      >
        {isDark ? <Sun className="w-4 h-4 text-[#e0a458]" /> : <Moon className="w-4 h-4" />}
      </button>

      <div className="relative z-10 w-full max-w-md pt-12 sm:pt-0">
        <div className="bg-white/95 dark:bg-[#240913]/95 backdrop-blur-xl rounded-3xl border border-orange-200/70 dark:border-[#e0a458]/25 shadow-2xl p-7 sm:p-8 animate-fade-up">
          {/* Brand Logo & Title */}
          <div className="text-center mb-7">
            <Link to="/" className="inline-flex flex-col items-center group">
              <div className="relative mb-3">
                <div className="absolute -inset-1 rounded-full bg-gradient-to-tr from-orange-400 to-red-500 opacity-30 blur-sm group-hover:opacity-50 transition-opacity" />
                <img
                  src="/logo.jpg"
                  alt="Sha Ahm Collections"
                  className="relative w-16 h-16 rounded-full object-cover border-2 border-orange-300 dark:border-orange-500/50 shadow-md"
                />
              </div>
              <span
                className="text-xl font-bold tracking-wide text-gray-900 leading-none"
                style={{ fontFamily: "'Cinzel', serif" }}
              >
                Sha Ahm{' '}
                <span className="hero-script-3d text-2xl pl-0.5">Collections</span>
              </span>
            </Link>

            <div className="mt-4 pt-4 border-t border-gray-100 dark:border-white/10">
              <h1 className="text-2xl font-bold text-gray-900 flex items-center justify-center gap-1.5">
                <Sparkles className="w-4 h-4 text-orange-500" />
                {title || 'Welcome'}
              </h1>
              {subtitle && (
                <p className="text-xs sm:text-sm text-gray-500 mt-1">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;