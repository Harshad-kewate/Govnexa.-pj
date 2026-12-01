import React, { useEffect } from 'react';
import { AlertTriangle, HelpCircle } from 'lucide-react';

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose?: () => void;
  onCancel?: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  confirmText?: string;
  cancelLabel?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning' | 'primary';
  isLoading?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  onClose,
  onCancel,
  onConfirm,
  title,
  message,
  confirmLabel,
  confirmText,
  cancelLabel,
  cancelText,
  variant = 'primary',
  isLoading = false,
}) => {
  const handleClose = () => {
    if (onCancel) onCancel();
    else if (onClose) onClose();
  };

  const finalConfirmLabel = confirmText || confirmLabel || 'Confirm Action';
  const finalCancelLabel = cancelText || cancelLabel || 'Cancel';

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel, onClose]);

  if (!isOpen) return null;

  const variantBtn = {
    danger: 'bg-[#E9542F] hover:bg-[#D44420] text-white border-2 border-[#222222]',
    warning: 'bg-[#E9542F]/25 hover:bg-[#E9542F] hover:text-white text-[#171717] border-2 border-[#222222]',
    primary: 'bg-[#FFD92F] hover:bg-[#F5CC18] text-[#171717] border-2 border-[#222222]',
  };

  const iconVariant = {
    danger: <AlertTriangle className="w-6 h-6 text-[#E9542F]" />,
    warning: <AlertTriangle className="w-6 h-6 text-[#E9542F]" />,
    primary: <HelpCircle className="w-6 h-6 text-[#171717]" />,
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#FFFCF3] rounded-xl border-2 border-[#222222] shadow-[5px_5px_0px_#222222] max-w-md w-full p-6">
        <div className="flex items-start gap-4">
          <div className="p-2.5 rounded-xl bg-[#FFF3D6] border-2 border-[#222222] shrink-0">
            {iconVariant[variant]}
          </div>
          <div className="flex-1">
            <h3 className="text-base font-black text-[#171717] leading-tight">
              {title}
            </h3>
            <p className="text-xs text-[#525252] mt-2 leading-relaxed">
              {message}
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5 pt-4 border-t-2 border-[#222222]">
          <button
            type="button"
            onClick={handleClose}
            disabled={isLoading}
            className="px-4 py-2 text-xs font-bold text-[#171717] bg-[#F5EBDD] hover:bg-[#FFF3D6] border-2 border-[#222222] rounded-lg transition-colors cursor-pointer"
          >
            {finalCancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={`px-4 py-2 text-xs font-bold rounded-lg shadow-[2px_2px_0px_#222222] transition-colors cursor-pointer disabled:opacity-50 ${variantBtn[variant]}`}
          >
            {isLoading ? 'Processing...' : finalConfirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
