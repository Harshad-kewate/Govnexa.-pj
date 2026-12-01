import React from 'react';

export const LoadingSpinner: React.FC<{ message?: string }> = ({
  message = 'Loading...',
}) => {
  return (
    <div className="flex flex-col items-center justify-center p-12 space-y-3">
      <div className="w-8 h-8 border-4 border-[#F5EBDD] border-t-[#FFD92F] border-r-[#222222] rounded-full animate-spin" />
      <span className="text-xs font-bold text-[#171717]">{message}</span>
    </div>
  );
};
