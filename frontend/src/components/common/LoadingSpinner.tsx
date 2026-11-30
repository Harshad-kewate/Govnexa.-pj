import React from 'react';

export const LoadingSpinner: React.FC<{ message?: string }> = ({
  message = 'Loading grievance intelligence data...',
}) => {
  return (
    <div className="flex flex-col items-center justify-center p-12 space-y-3">
      <div className="w-9 h-9 border-3 border-[#EEF2FF] border-t-[#3730A3] rounded-full animate-spin" />
      <span className="text-xs font-semibold text-[#7B8798]">{message}</span>
    </div>
  );
};
