'use client'

import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from 'react'
import {
  X,
  CheckCircle,
  AlertCircle,
  AlertTriangle,
  Info,
  Crown,
  ArrowRight,
} from 'lucide-react'
import { useRouter } from 'next/navigation'

type ToastType = 'success' | 'error' | 'warning' | 'info' | 'upgrade'

interface ToastAction {
  label: string
  onClick: () => void
}

interface Toast {
  id: string
  type: ToastType
  message: string
  duration?: number
  action?: ToastAction
}

interface ToastContextType {
  showToast: (
    message: string,
    type?: ToastType,
    duration?: number,
    action?: ToastAction
  ) => void
  removeToast: (id: string) => void
}

const ToastContext = createContext<ToastContextType | undefined>(undefined)

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within ToastProvider')
  }
  return context
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const router = useRouter()

  const showToast = (
    message: string,
    type: ToastType = 'info',
    duration: number = 5000,
    action?: ToastAction
  ) => {
    const id = Math.random().toString(36).substring(7)
    const newToast: Toast = { id, message, type, duration, action }

    setToasts((prev) => [...prev, newToast])

    if (duration > 0) {
      setTimeout(() => {
        removeToast(id)
      }, duration)
    }
  }

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id))
  }

  // Global Event Listener for API-triggered toasts
  useEffect(() => {
    const handleGlobalToast = (event: Event) => {
      const customEvent = event as CustomEvent
      const { message, type, duration, action } = customEvent.detail

      // If action is a "navigate" type (string URL), wrap it
      let finalAction = action
      if (action && action.url) {
        finalAction = {
          label: action.label,
          onClick: () => router.push(action.url),
        }
      }

      showToast(message, type, duration, finalAction)
    }

    window.addEventListener('show-toast', handleGlobalToast)
    return () => window.removeEventListener('show-toast', handleGlobalToast)
  }, [router])

  const getToastStyles = (type: ToastType) => {
    switch (type) {
      case 'success':
        return 'bg-white dark:bg-slate-900 border-green-500/20 text-slate-800 dark:text-white shadow-green-500/10'
      case 'error':
        return 'bg-white dark:bg-slate-900 border-red-500/20 text-slate-800 dark:text-white shadow-red-500/10'
      case 'warning':
        return 'bg-white dark:bg-slate-900 border-amber-500/20 text-slate-800 dark:text-white shadow-amber-500/10'
      case 'upgrade':
        return 'bg-gradient-to-r from-slate-900 to-slate-800 dark:from-slate-800 dark:to-slate-900 border-purple-500/30 text-white shadow-purple-500/20 ring-1 ring-purple-500/20'
      case 'info':
      default:
        return 'bg-white dark:bg-slate-900 border-blue-500/20 text-slate-800 dark:text-white shadow-blue-500/10'
    }
  }

  const getToastIcon = (type: ToastType) => {
    const iconClass = 'w-6 h-6 flex-shrink-0'
    switch (type) {
      case 'success':
        return <CheckCircle className={`${iconClass} text-green-500`} />
      case 'error':
        return <AlertCircle className={`${iconClass} text-red-500`} />
      case 'warning':
        return <AlertTriangle className={`${iconClass} text-amber-500`} />
      case 'upgrade':
        return (
          <Crown
            className={`${iconClass} text-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.5)]`}
          />
        )
      case 'info':
      default:
        return <Info className={`${iconClass} text-blue-500`} />
    }
  }

  return (
    <ToastContext.Provider value={{ showToast, removeToast }}>
      {children}

      {/* Toast Container - Centered on Mobile, Top-Right on Desktop */}
      <div className="fixed top-6 left-1/2 -translate-x-1/2 sm:left-auto sm:right-6 sm:translate-x-0 z-[100] space-y-4 pointer-events-none w-full max-w-md px-4 sm:px-0">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`
              ${getToastStyles(toast.type)}
              pointer-events-auto
              w-full
              flex flex-col gap-3
              p-4
              rounded-2xl border shadow-xl backdrop-blur-xl
              animate-in slide-in-from-top-4 sm:slide-in-from-right-full fade-in duration-500 ease-out
              hover:scale-[1.02] transition-transform
            `}
            role="alert"
          >
            <div className="flex items-start gap-3">
              <div className="pt-0.5">{getToastIcon(toast.type)}</div>

              <div className="flex-1 space-y-1">
                <p
                  className={`text-sm font-bold ${toast.type === 'upgrade' ? 'text-white' : 'text-slate-900 dark:text-white'}`}
                >
                  {toast.type === 'upgrade'
                    ? 'Premium Feature'
                    : toast.type.charAt(0).toUpperCase() + toast.type.slice(1)}
                </p>
                <p
                  className={`text-sm font-medium leading-relaxed ${toast.type === 'upgrade' ? 'text-slate-300' : 'text-slate-600 dark:text-slate-300'}`}
                >
                  {toast.message}
                </p>
              </div>

              <button
                onClick={() => removeToast(toast.id)}
                className={`flex-shrink-0 p-1 rounded-lg transition-colors ${
                  toast.type === 'upgrade'
                    ? 'text-slate-400 hover:text-white hover:bg-white/10'
                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {toast.action && (
              <div className="pl-9">
                <button
                  onClick={() => {
                    toast.action?.onClick()
                    removeToast(toast.id)
                  }}
                  className={`
                    w-full flex items-center justify-center gap-2
                    py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all
                    ${
                      toast.type === 'upgrade'
                        ? 'bg-gradient-to-r from-yellow-400 to-amber-500 text-slate-900 hover:shadow-[0_0_15px_rgba(251,191,36,0.4)] hover:scale-[1.02]'
                        : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-white'
                    }
                  `}
                >
                  {toast.action.label}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Progress bar logic could go here if needed */}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
