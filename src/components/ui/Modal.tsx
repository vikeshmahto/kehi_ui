'use client';

import { ReactNode } from 'react';
import { X } from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
  showCloseButton?: boolean;
}

export default function Modal({
  isOpen,
  onClose,
  title,
  children,
  size = 'lg',
  showCloseButton = true,
}: ModalProps) {
  const { theme } = useTheme();

  if (!isOpen) return null;

  const sizeClasses = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
    '2xl': 'max-w-5xl',
    full: 'max-w-[95vw]',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div
        className={`
          relative w-full ${sizeClasses[size]}
          max-h-[95vh] sm:max-h-[90vh] overflow-hidden
          rounded-xl sm:rounded-2xl shadow-2xl
          animate-in zoom-in-95 duration-200
          ${theme === 'dark'
            ? 'bg-slate-900 border border-slate-700'
            : 'bg-white'
          }
        `}
      >
        {/* Header */}
        <div className={`
          flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4
          border-b ${theme === 'dark' ? 'border-slate-700' : 'border-gray-200'}
        `}>
          <h2 className={`text-lg sm:text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
            {title}
          </h2>
          {showCloseButton && (
            <button
              onClick={onClose}
              className={`
                p-1 rounded-lg transition-colors border border-slate-200 dark:border-slate-700 flex items-center justify-center
                ${theme === 'dark'
                  ? 'hover:bg-slate-800 text-slate-400 hover:text-white'
                  : 'hover:bg-gray-100 text-gray-500'
                }
              `}
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
        

        {/* Content */}
        <div className="overflow-y-auto max-h-[calc(95vh-60px)] sm:max-h-[calc(90vh-80px)] p-4 sm:p-6">
          {children}
        </div>
      </div>
    </div>
  );
}
