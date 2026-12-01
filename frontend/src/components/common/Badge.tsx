import React from 'react';

interface BadgeProps {
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  children: React.ReactNode;
  size?: 'sm' | 'md';
  dot?: boolean;
  icon?: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({
  variant = 'neutral',
  children,
  size = 'md',
  dot = false,
  icon,
}) => {
  const variantStyles = {
    primary: 'bg-[#FFD92F] text-[#171717] border-[#222222]',
    success: 'bg-[#FFF3D6] text-[#171717] border-[#222222]',
    warning: 'bg-[#E9542F]/20 text-[#171717] border-[#222222]',
    danger: 'bg-[#E9542F] text-white border-[#222222]',
    info: 'bg-[#F5EBDD] text-[#171717] border-[#222222]',
    neutral: 'bg-[#FFFCF3] text-[#171717] border-[#222222]',
  };

  const dotColors = {
    primary: 'bg-[#222222]',
    success: 'bg-[#FFD92F]',
    warning: 'bg-[#E9542F]',
    danger: 'bg-white',
    info: 'bg-[#222222]',
    neutral: 'bg-[#525252]',
  };

  const sizeStyles = {
    sm: 'text-[11px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
  };

  return (
    <span
      className={`inline-flex items-center font-bold rounded-full border ${variantStyles[variant]} ${sizeStyles[size]}`}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      {dot && !icon && (
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColors[variant]}`} />
      )}
      <span>{children}</span>
    </span>
  );
};
