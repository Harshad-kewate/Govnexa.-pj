import React from 'react';

interface CardProps {
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  headerClassName?: string;
  bodyClassName?: string;
}

export const Card: React.FC<CardProps> = ({
  title,
  subtitle,
  action,
  children,
  className = '',
  headerClassName = '',
  bodyClassName = '',
}) => {
  return (
    <div
      className={`bg-white rounded-xl border border-[#E5E7F0] shadow-xs transition-shadow duration-200 ${className}`}
    >
      {(title || action) && (
        <div
          className={`px-5 py-4 border-b border-[#E5E7F0] flex flex-wrap items-center justify-between gap-3 ${headerClassName}`}
        >
          <div>
            {title && (
              <h3 className="text-base font-semibold text-[#17243A] leading-tight">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="text-xs text-[#7B8798] mt-0.5">{subtitle}</p>
            )}
          </div>
          {action && <div className="flex items-center gap-2">{action}</div>}
        </div>
      )}
      <div className={`p-5 ${bodyClassName}`}>{children}</div>
    </div>
  );
};
