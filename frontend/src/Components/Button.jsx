import React from 'react';

const Button = ({
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  onClick,
  className = '',
  ...props
}) => {
  const baseStyles = `
    inline-flex items-center justify-center
    font-semibold transition-all duration-200
    focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2
    disabled:opacity-50 disabled:cursor-not-allowed
    rounded-[8px]
  `;

  const variants = {
    primary: `
      bg-[#1677ff] text-white
      hover:bg-[#4096ff]
      active:bg-[#0958d9]
      focus-visible:ring-[#1677ff]
    `,
    secondary: `
      bg-[#8B5CF6] text-white
      hover:bg-[#A78BFA]
      active:bg-[#7C3AED]
      focus-visible:ring-[#8B5CF6]
    `,
    outline: `
      bg-transparent text-[#1677ff]
      border-2 border-[#1677ff]
      hover:bg-[#e6f4ff]
      active:bg-[#e6f4ff]
      focus-visible:ring-[#1677ff]
    `,
    danger: `
      bg-[#DC2626] text-white
      hover:bg-[#DC2626]/90
      active:bg-[#DC2626]/80
      focus-visible:ring-[#DC2626]
    `,
    ghost: `
      bg-transparent text-[#6B7280]
      hover:bg-[#F9FAFB]
      active:bg-[#E5E7EB]
      focus-visible:ring-[#1677ff]
    `,
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2.5 text-base',
    lg: 'px-6 py-3 text-lg',
  };

  const widthClass = fullWidth ? 'w-full' : '';

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`
        ${baseStyles}
        ${variants[variant]}
        ${sizes[size]}
        ${widthClass}
        ${className}
      `}
      {...props}
    >
      {loading ? (
        <>
          <svg
            className="animate-spin -ml-1 mr-2 h-4 w-4 text-current inline-block"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
          Loading...
        </>
      ) : (
        children
      )}
    </button>
  );
};

export default Button;