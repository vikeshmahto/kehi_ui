'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'

type Theme = 'dark' | 'light'

interface ThemeProviderProps {
  children: React.ReactNode
  defaultTheme?: Theme
}

interface ThemeContextType {
  theme: Theme
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'dark',
  setTheme: () => null,
  toggleTheme: () => null,
})

function getInitialTheme(): Theme {
  // Only run on client side
  if (typeof window === 'undefined') return 'dark'

  try {
    // First priority: user's saved preference
    const stored = localStorage.getItem('theme') as Theme
    if (stored && ['light', 'dark'].includes(stored)) {
      return stored
    }

    // Second priority: system preference
    if (
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: light)').matches
    ) {
      return 'light'
    }

    // Default: dark
    return 'dark'
  } catch (error) {
    console.warn('Failed to get initial theme:', error)
    return 'dark'
  }
}

export function ThemeProvider({
  children,
  defaultTheme = 'dark',
}: ThemeProviderProps) {
  // Initialize with undefined to prevent hydration mismatch
  const [theme, setTheme] = useState<Theme | undefined>(undefined)
  const [mounted, setMounted] = useState(false)

  // Initialize theme on mount
  useEffect(() => {
    const initialTheme = getInitialTheme()
    setTheme(initialTheme)
    setMounted(true)

    // Apply theme immediately to prevent flash
    const root = window.document.documentElement
    root.classList.remove('light', 'dark')
    root.classList.add(initialTheme)
  }, [])

  // Update DOM when theme changes
  useEffect(() => {
    if (!mounted || !theme) return

    const root = window.document.documentElement

    // Remove all theme classes first
    root.classList.remove('light', 'dark')

    // Apply theme class
    root.classList.add(theme)

    // Save to localStorage (catch errors for mobile)
    try {
      localStorage.setItem('theme', theme)
    } catch (error) {
      console.warn('Failed to save theme to localStorage')
    }
  }, [theme, mounted])

  const toggleTheme = () => {
    setTheme((prev) => {
      const newTheme = prev === 'light' ? 'dark' : 'light'

      // Immediately apply to DOM to prevent flicker
      const root = window.document.documentElement
      root.classList.remove('light', 'dark')
      root.classList.add(newTheme)

      // Save immediately
      try {
        localStorage.setItem('theme', newTheme)
      } catch (error) {
        console.warn('Failed to save theme')
      }

      return newTheme
    })
  }

  // Use fallback theme during hydration
  const currentTheme = theme || defaultTheme

  return (
    <ThemeContext.Provider
      value={{
        theme: currentTheme,
        setTheme: setTheme as (theme: Theme) => void,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  )
}

export const useTheme = () => {
  const context = useContext(ThemeContext)
  if (context === undefined)
    throw new Error('useTheme must be used within a ThemeProvider')
  return context
}
