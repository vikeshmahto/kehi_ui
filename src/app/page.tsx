'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Phone,
  Settings,
  Calendar,
  BarChart3,
  Users,
  ArrowRight,
  Building2,
  Loader2,
} from 'lucide-react'
import Link from 'next/link'
import { ThemeToggle } from '@/components/ThemeToggle'

export default function HomePage() {
  const router = useRouter()
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)

  // Auto-login: Redirect to dashboard if already authenticated
  useEffect(() => {
    const checkAuth = () => {
      if (typeof window !== 'undefined') {
        try {
          const token = localStorage.getItem('auth_token')
          const role = localStorage.getItem('user_role')

          console.log('[HomePage] Auth check:', { hasToken: !!token, role })

          if (token) {
            // User is logged in, redirect to appropriate dashboard
            console.log(
              '[HomePage] Redirecting authenticated user to dashboard'
            )
            if (role === 'owner') {
              router.push('/dashboard/owner-page')
            } else if (role === 'staff') {
              router.push('/dashboard/staff-dashboard')
            } else {
              router.push('/dashboard')
            }
            return
          }
        } catch (error) {
          console.error('[HomePage] Error checking auth:', error)
        }
      }
      setIsCheckingAuth(false)
    }

    checkAuth()
  }, [router])

  // Show loading spinner while checking authentication
  if (isCheckingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center transition-colors duration-300">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col transition-colors duration-300">
      {/* Theme Toggle - Scrolls with content */}
      <div 
        className="absolute z-50" 
        style={{ 
          top: 'calc(env(safe-area-inset-top, 0px) + 1rem)',
          right: 'calc(env(safe-area-inset-right, 0px) + 1rem)'
        }}
      >
        <ThemeToggle />
      </div>

      {/* Hero Section */}
      <header className="relative pt-safe px-4 sm:px-6 lg:px-8 py-16 sm:py-24 md:py-32 lg:py-40 mt-20 sm:mt-0 text-center overflow-hidden">
        {/* Background Decorative Elements */}
        <div className="absolute inset-0 -z-10 opacity-30 dark:opacity-20 pointer-events-none overflow-hidden">
          <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-blue-400 dark:bg-blue-600 blur-[120px] rounded-full animate-pulse" />
          <div
            className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-purple-400 dark:bg-purple-600 blur-[120px] rounded-full animate-pulse"
            style={{ animationDelay: '1s' }}
          />
        </div>

        <div className="max-w-5xl mx-auto relative">
          {/* Logo */}
          <div className="inline-flex items-center justify-center w-28 h-28 sm:w-36 sm:h-36 md:w-44 md:h-44 lg:w-52 lg:h-52 mb-6 sm:mb-8">
            <img
              src="/logo kehi.png"
              alt="KEHi Logo"
              className="w-full h-full object-contain"
            />
          </div>

          {/* Main Heading */}
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl xl:text-8xl font-black mb-4 sm:mb-6 tracking-tight uppercase text-transparent bg-clip-text bg-gradient-to-r from-[#151DBC] via-[#C040D0] to-[#FF4888] leading-tight">
            AI Secretary
          </h1>

          {/* Subtitle */}
          <p className="text-base sm:text-lg md:text-xl lg:text-2xl text-slate-600 dark:text-slate-400 mb-8 sm:mb-10 lg:mb-12 max-w-3xl mx-auto font-medium leading-relaxed italic px-4">
            Configure and manage your AI-powered virtual receptionist with
            premium automation intelligence
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 justify-center items-stretch sm:items-center px-4">
            <Link
              href="/signup"
              className="inline-flex items-center justify-center gap-2 sm:gap-3 px-6 sm:px-8 md:px-10 py-4 sm:py-5 bg-slate-950 dark:bg-white text-white dark:text-slate-950 rounded-2xl sm:rounded-[2rem] font-black text-sm sm:text-base md:text-lg shadow-xl shadow-blue-500/20 hover:shadow-2xl hover:scale-105 active:scale-95 transition-all group"
            >
              <span className="whitespace-nowrap">
                Initialize Business Flow
              </span>
              <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-1 transition-transform flex-shrink-0" />
            </Link>

            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 sm:gap-3 px-6 sm:px-8 md:px-10 py-4 sm:py-5 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-2 border-slate-200 dark:border-slate-800 text-slate-950 dark:text-white rounded-2xl sm:rounded-[2rem] font-black text-sm sm:text-base md:text-lg hover:bg-white dark:hover:bg-slate-800 hover:scale-105 active:scale-95 transition-all"
            >
              <span className="whitespace-nowrap">Member Sign In</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Features Section */}
      <section className="flex-1 px-4 sm:px-6 lg:px-8 py-16 sm:py-20 md:py-24 lg:py-32 relative">
        <div className="max-w-7xl mx-auto">
          {/* Section Header */}
          <div className="text-center mb-12 sm:mb-16 md:mb-20">
            <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-slate-950 dark:text-white mb-4 sm:mb-6 uppercase tracking-tight px-4">
              Operational Command Panel
            </h2>
            <div className="h-1.5 w-16 sm:w-20 md:w-24 bg-gradient-to-r from-blue-600 to-purple-600 mx-auto rounded-full mb-4 sm:mb-6" />
            <p className="text-sm sm:text-base md:text-lg lg:text-xl text-slate-600 dark:text-slate-400 max-w-3xl mx-auto font-medium leading-relaxed italic px-4">
              Advanced node-based configuration for your autonomous voice
              intelligence
            </p>
          </div>

          {/* Feature Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 md:gap-8">
            {/* Feature Cards */}
            {[
              {
                icon: Building2,
                title: 'Identity Layer',
                desc: 'Secure repository for business metadata, credentials, and brand aesthetics.',
                colors: {
                  bg: 'bg-blue-500/5 dark:bg-blue-500/10',
                  border: 'border-blue-500/10',
                  icon: 'text-blue-600 dark:text-blue-500',
                  glow: 'bg-blue-500/5 group-hover:bg-blue-500/10',
                },
              },
              {
                icon: Phone,
                title: 'Voice Processor',
                desc: 'Real-time customization of linguistic patterns, tone markers, and sonic personas.',
                colors: {
                  bg: 'bg-purple-500/5 dark:bg-purple-500/10',
                  border: 'border-purple-500/10',
                  icon: 'text-purple-600 dark:text-purple-500',
                  glow: 'bg-purple-500/5 group-hover:bg-purple-500/10',
                },
              },
              {
                icon: Settings,
                title: 'Logic Protocols',
                desc: 'Define operational workflows and deterministic service management rules.',
                colors: {
                  bg: 'bg-green-500/5 dark:bg-green-500/10',
                  border: 'border-green-500/10',
                  icon: 'text-green-600 dark:text-green-500',
                  glow: 'bg-green-500/5 group-hover:bg-green-500/10',
                },
              },
              {
                icon: Calendar,
                title: 'Temporal Engine',
                desc: 'Dynamic scheduling algorithms for availability, holidays, and micro-breaks.',
                colors: {
                  bg: 'bg-orange-500/5 dark:bg-orange-500/10',
                  border: 'border-orange-500/10',
                  icon: 'text-orange-600 dark:text-orange-500',
                  glow: 'bg-orange-500/5 group-hover:bg-orange-500/10',
                },
              },
              {
                icon: BarChart3,
                title: 'Telemetry Data',
                desc: 'Insightful real-time analytics and behavioral logging for every interaction.',
                colors: {
                  bg: 'bg-pink-500/5 dark:bg-pink-500/10',
                  border: 'border-pink-500/10',
                  icon: 'text-pink-600 dark:text-pink-500',
                  glow: 'bg-pink-500/5 group-hover:bg-pink-500/10',
                },
              },
              {
                icon: Users,
                title: 'Swarm Orchestration',
                desc: 'Manage multi-location node clusters with unified intelligence control.',
                colors: {
                  bg: 'bg-indigo-500/5 dark:bg-indigo-500/10',
                  border: 'border-indigo-500/10',
                  icon: 'text-indigo-600 dark:text-indigo-500',
                  glow: 'bg-indigo-500/5 group-hover:bg-indigo-500/10',
                },
              },
            ].map((f, i) => (
              <div
                key={i}
                className="group bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl sm:rounded-3xl md:rounded-[2.5rem] p-6 sm:p-8 md:p-10 shadow-sm hover:shadow-xl border border-slate-200/50 dark:border-slate-800 hover:border-blue-500/30 transition-all duration-300 relative overflow-hidden"
              >
                {/* Icon Container */}
                <div
                  className={`inline-flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-xl sm:rounded-[1.5rem] ${f.colors.bg} mb-6 sm:mb-8 border ${f.colors.border} group-hover:scale-110 transition-transform duration-500`}
                >
                  <f.icon
                    className={`w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 ${f.colors.icon}`}
                  />
                </div>

                {/* Title */}
                <h3 className="text-lg sm:text-xl md:text-2xl font-black text-slate-950 dark:text-white mb-3 sm:mb-4 uppercase tracking-tight">
                  {f.title}
                </h3>

                {/* Description */}
                <p className="text-xs sm:text-sm md:text-base text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                  {f.desc}
                </p>

                {/* Decorative Glow */}
                <div
                  className={`absolute -right-6 -bottom-6 w-32 h-32 ${f.colors.glow} rounded-full blur-2xl transition-colors duration-500`}
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="px-4 sm:px-6 lg:px-8 py-12 sm:py-16 md:py-20 lg:py-24">
        <div className="max-w-6xl mx-auto">
          <div className="bg-gradient-to-br from-slate-950 to-slate-900 dark:from-white dark:to-slate-50 rounded-2xl sm:rounded-3xl md:rounded-[3rem] p-8 sm:p-12 md:p-16 lg:p-20 xl:p-24 text-center relative overflow-hidden shadow-2xl">
            {/* Decorative Blobs */}
            <div className="absolute top-0 right-0 w-48 sm:w-64 md:w-80 h-48 sm:h-64 md:h-80 bg-blue-600/20 dark:bg-blue-600/10 blur-[100px] -z-10" />
            <div className="absolute bottom-0 left-0 w-48 sm:w-64 md:w-80 h-48 sm:h-64 md:h-80 bg-purple-600/20 dark:bg-purple-600/10 blur-[100px] -z-10" />

            {/* Content */}
            <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-black mb-4 sm:mb-6 md:mb-8 text-white dark:text-slate-950 uppercase tracking-tighter leading-tight">
              Activate AI Node
            </h2>
            <p className="text-sm sm:text-base md:text-lg lg:text-xl text-blue-100 dark:text-slate-500 mb-8 sm:mb-10 md:mb-12 max-w-2xl mx-auto font-medium leading-relaxed italic px-4">
              Join the future of autonomous business communication
            </p>

            <Link
              href="/signup"
              className="inline-flex items-center gap-2 sm:gap-3 px-6 sm:px-8 md:px-10 py-4 sm:py-5 bg-white dark:bg-slate-950 text-slate-950 dark:text-white rounded-2xl sm:rounded-[2rem] font-black text-sm sm:text-base md:text-lg shadow-xl hover:scale-105 active:scale-95 transition-all group"
            >
              <span className="whitespace-nowrap">Initialize Account</span>
              <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-1 transition-transform flex-shrink-0" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-4 sm:px-8 py-8 sm:py-10 md:py-12 text-center">
        <div className="max-w-7xl mx-auto">
          <p className="text-[9px] sm:text-[10px] md:text-xs font-black uppercase tracking-[0.2em] sm:tracking-[0.3em] text-slate-400 dark:text-slate-600 flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4">
            <span className="hidden sm:block w-6 md:w-8 h-px bg-slate-200 dark:bg-slate-800" />
            <span>&copy; 2026 KEHi AI Intelligence Systems</span>
            <span className="hidden sm:block w-6 md:w-8 h-px bg-slate-200 dark:bg-slate-800" />
          </p>
        </div>
      </footer>
    </div>
  )
}
