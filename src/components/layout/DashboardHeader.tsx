'use client'

import { useState, useEffect, useRef } from 'react'
import {
  Bell,
  Search,
  ChevronDown,
  User,
  Settings,
  LogOut,
  Building2,
  HelpCircle,
} from 'lucide-react'
import { useRouter } from 'next/navigation'

import { ThemeToggle } from '@/components/ThemeToggle'
import { getStoredUserRole } from '@/lib/role'

export default function DashboardHeader() {
  const router = useRouter()
  const [initials, setInitials] = useState('U')
  const [businessName, setBusinessName] = useState('')
  const [userRole, setUserRole] = useState<string | null>(null)
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Load business info.
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedInfo = localStorage.getItem('business_info')
      if (storedInfo) {
        try {
          const business = JSON.parse(storedInfo)
          setBusinessName(business.name || '')

          // Generate initials from business name
          const name = business.name || ''
          const words = name.split(' ').filter(Boolean)
          if (words.length >= 2) {
            setInitials((words[0][0] + words[1][0]).toUpperCase())
          } else if (words.length === 1) {
            setInitials(words[0].substring(0, 2).toUpperCase())
          }
        } catch (e) {
          console.error('Failed to parse business info')
        }
      }
      const role = getStoredUserRole()
      setUserRole(role)
    }
  }, [])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token')
      localStorage.removeItem('business_info')
      // Clear cookies as well (logic from layout/sidebar)
      document.cookie = 'user_role=; path=/; max-age=0'
      document.cookie = 'auth_token=; path=/; max-age=0'
      router.push('/login')
    }
  }

  return (
    <header className="bg-white/70 dark:bg-slate-950/70 backdrop-blur-xl border-b border-slate-200/60 dark:border-slate-800/60 px-4 sm:px-6 py-4 sticky top-0 z-40 transition-all duration-300">
      <div className="flex items-center justify-between gap-6">
        {/* Search - Desktop */}
        <div className="hidden md:flex items-center flex-1 max-w-lg">
          <div className="relative w-full group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
            <input
              type="text"
              placeholder="Search anything..."
              className="w-full pl-12 pr-4 py-2.5 bg-slate-100/50 dark:bg-slate-900/50 border border-transparent focus:border-blue-500/50 focus:bg-white dark:focus:bg-slate-900 rounded-2xl outline-none transition-all dark:text-white font-medium placeholder:text-slate-400 dark:placeholder:text-slate-600 shadow-inner"
            />
          </div>
        </div>

        {/* Right Side */}
        <div className="flex items-center gap-2 ml-auto">
          {/* Theme Toggle */}
          <ThemeToggle />

          {/* Notifications */}
          {/* <button className="relative p-2.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-2xl transition-all">
            <Bell className="w-6 h-6" />
            <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white dark:border-slate-950" />
          </button> */}

          <div className="w-px h-6 bg-slate-200 dark:bg-slate-800 mx-1 hidden sm:block" />

          {/* Profile Dropdown Container */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="flex items-center gap-3 p-1 rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-900 transition-all duration-300 group"
            >
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white font-black shadow-lg shadow-blue-500/20 ring-2 ring-white dark:ring-slate-900 group-hover:scale-105 transition-transform">
                {initials}
              </div>
              <div className="hidden lg:block text-left">
                <p className="text-sm font-black text-slate-900 dark:text-white leading-tight truncate max-w-[120px]">
                  {businessName || 'Business'}
                </p>
                <p className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest">
                  {userRole === 'owner' || userRole === 'admin'
                    ? 'Super Admin'
                    : userRole === 'agent'
                      ? 'Admin'
                      : userRole === 'staff'
                        ? 'Agent Panel'
                        : 'User'}
                </p>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 transition-transform duration-300 ${isDropdownOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {/* Dropdown Menu */}
            {isDropdownOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200/60 dark:border-slate-800/60 rounded-3xl shadow-2xl shadow-blue-500/10 py-3 z-50 animate-in fade-in zoom-in-95 duration-200">
                <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800/50 mb-2">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                    Signed in as
                  </p>
                  <p className="text-sm font-black text-slate-900 dark:text-white truncate">
                    {businessName || 'Business Account'}
                  </p>
                </div>

                <div className="px-2 space-y-1">
                  <button
                    onClick={() => {
                      router.push('/dashboard/profile')
                      setIsDropdownOpen(false)
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:hover:text-blue-400 transition-all transition-transform active:scale-95 group"
                  >
                    <Building2 className="w-5 h-5 group-hover:scale-110 transition-transform" />
                    Business Profile
                  </button>
                </div>

                <div className="mt-2 px-2 pt-2 border-t border-slate-100 dark:border-slate-800/50">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center justify-center gap-3 px-3 py-3 rounded-2xl text-sm font-black text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/20 hover:bg-red-100 dark:hover:bg-red-950/40 border border-red-100 dark:border-red-900/30 transition-all active:scale-95 group"
                  >
                    <LogOut className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    LOGOUT
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
