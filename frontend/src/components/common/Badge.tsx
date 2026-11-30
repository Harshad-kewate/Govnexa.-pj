import React from 'react';

interface BadgeProps {
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  children: React.ReactNode;
  size?: 'sm' | 'md';
  dot?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
  variant = 'neutral',
  children,
  size = 'md',
  dot = false,
}) => {
  const variantStyles = {
    primary: 'bg-[#EEF2FF] text-[#3730A3] border-[#C7D2FE]',
    success: 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]',
    warning: 'bg-[#FEFCE8] text-[#854D0E] border-[#FEF08A]',
    danger: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
    info: 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]',
    neutral: 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]',
  };

  const dotColors = {
    primary: 'bg-[#4568F5]',
    success: 'bg-[#13B8A6]',
    warning: 'bg-[#EAB308]',
    danger: 'bg-[#F06449]',
    info: 'bg-[#14B8A6]',
    neutral: 'bg-[#94A3B8]',
  };

  const sizeStyles = {
    sm: 'text-xs px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
  };

  return (
    <span
      className={`inline-flex items-center font-medium rounded-full border ${variantStyles[variant]} ${sizeStyles[size]}`}
    >
      {dot && (
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColors[variant]}`} />
      )}
      {children}
    </span>
  );
};
