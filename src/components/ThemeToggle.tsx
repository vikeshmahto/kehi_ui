'use client'

import { Moon, Sun } from 'lucide-react'
import { useTheme } from './ThemeProvider'
import { useEffect, useState } from 'react'

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [isChanging, setIsChanging] = useState(false)

  // Avoid hydration mismatch
  useEffect(() => {
    setMounted(true)
  }, [])

  const handleToggle = () => {
    setIsChanging(true)
    toggleTheme()

    // Reset animation state after transition
    setTimeout(() => setIsChanging(false), 300)
  }

  if (!mounted) {
    return (
      <button className="p-2 rounded-lg bg-gray-100 dark:bg-gray-800 animate-pulse">
        <span className="w-5 h-5 block" />
      </button>
    )
  }

  return (
    <button
      onClick={handleToggle}
      disabled={isChanging}
      className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 transition-all duration-300 border border-gray-200 dark:border-gray-700 disabled:opacity-50 flex items-center justify-center"
      aria-label={`Toggle Theme (Current: ${theme})`}
      title={`Current theme: ${theme}`}
    >
      <div
        className={`flex items-center justify-center transition-transform duration-300 ${isChanging ? 'rotate-180 scale-90' : 'rotate-0 scale-100'}`}
      >
        {theme === 'dark' ? (
          <Moon className="w-5 h-5 text-indigo-500" />
        ) : (
          <Sun className="w-5 h-5 text-yellow-500" />
        )}
      </div>
    </button>
  )
}
