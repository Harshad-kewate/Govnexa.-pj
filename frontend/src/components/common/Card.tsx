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
      className={`bg-[#FFFCF3] rounded-xl border-2 border-[#222222] shadow-[3px_3px_0px_#222222] transition-all ${className}`}
    >
      {(title || action) && (
        <div
          className={`px-5 py-3.5 border-b-2 border-[#222222] flex flex-wrap items-center justify-between gap-3 ${headerClassName}`}
        >
          <div>
            {title && (
              <h3 className="text-sm font-black text-[#171717] leading-tight">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="text-xs text-[#525252] mt-0.5">{subtitle}</p>
            )}
          </div>
          {action && <div className="flex items-center gap-2">{action}</div>}
        </div>
      )}
      <div className={`p-5 ${bodyClassName || 'flex-1'}`}>{children}</div>
    </div>
  );
};
