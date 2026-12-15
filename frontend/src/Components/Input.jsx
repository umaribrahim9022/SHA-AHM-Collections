import React, { useState } from 'react';

const Input = ({
    label,
    type = 'text',
    name,
    value,
    onChange,
    onBlur,
    onKeyDown,
    error,
    placeholder,
    required = false,
    disabled = false,
    className = '',
    icon: Icon,
    iconPosition = 'left',
    min,
    ...props
}) => {
    const [showPassword, setShowPassword] = useState(false);
    const isPassword = type === 'password';
    const isNumber = type === 'number';
    const inputType = isPassword && showPassword ? 'text' : type;

    const baseStyles = `
    w-full px-4 py-2.5 text-base
    bg-[#FFFFFF]
    border-2 border-[#E5E7EB]
    rounded-[8px]
    transition-all duration-200
    focus:outline-none focus:border-[#1677ff]
    focus:ring-2 focus:ring-[#1677ff]/20
    disabled:opacity-60 disabled:cursor-not-allowed
    placeholder:text-[#9CA3AF]
    text-[#111827]
  `;

    const errorStyles = error
        ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/20'
        : '';

    const iconPadding = Icon ? (iconPosition === 'left' ? 'pl-11' : 'pr-11') : '';

    // 1. Prevent typing the minus (-) key when type="number"
    const handleKeyDown = (e) => {
        if (isNumber && (e.key === '-' || e.key === 'e')) {
            e.preventDefault();
        }
        if (onKeyDown) onKeyDown(e);
    };

    // 2. Prevent pasting negative numbers or non-negative values
    const handleChange = (e) => {
        if (isNumber && e.target.value < 0) {
            e.target.value = 0;
        }
        if (onChange) onChange(e);
    };

    return (
        <div className={`w-full ${className}`}>
            {label && (
                <label
                    htmlFor={name}
                    className="block text-sm font-semibold text-[#111827] mb-1.5"
                >
                    {label}
                    {required && <span className="text-[#DC2626] ml-1">*</span>}
                </label>
            )}
            <div className="relative">
                {Icon && iconPosition === 'left' && (
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280]">
                        <Icon size={20} />
                    </div>
                )}

                <input
                    id={name}
                    name={name}
                    type={inputType}
                    value={value}
                    onChange={handleChange}
                    onKeyDown={handleKeyDown}
                    // Prevent value change on mouse wheel scroll
                    onWheel={(e) => isNumber && e.target.blur()}
                    onBlur={onBlur}
                    placeholder={placeholder}
                    disabled={disabled}
                    min={isNumber ? (min ?? 0) : min}
                    className={`
        ${baseStyles}
        ${errorStyles}
        ${iconPadding}
    `}
                    {...props}
                />

                {isPassword && (
                    <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#111827] transition-colors"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                        {showPassword ? (
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                        ) : (
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                            </svg>
                        )}
                    </button>
                )}

                {Icon && iconPosition === 'right' && !isPassword && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280]">
                        <Icon size={20} />
                    </div>
                )}
            </div>

            {error && (
                <p
                    id={`${name}-error`}
                    className="mt-1.5 text-sm text-[#DC2626]"
                    role="alert"
                >
                    {error}
                </p>
            )}
        </div>
    );
};

export default Input;