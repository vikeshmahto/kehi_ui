'use client'
'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { getStoredUserRole } from '@/lib/role'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { getStoredUserRole } from '@/lib/role'
import {
  LayoutDashboard,
  Building2,
  Phone,
  Settings,
  Calendar,
  PhoneCall,
  CalendarCheck,
  BarChart3,
  LogOut,
  Menu,
  X,
  Users,
  ShieldX,
  Shield,
  MessageSquare,
  Clock,
  Inbox,
  MapPin,
  Link2,
  PhoneForwarded,
  BookOpen,
  CreditCard,
  Network,
  FileText,
  FileCheck,
  ListTodo,
  Tag,
  Voicemail,
  CalendarDays,
  UserMinus,
  RefreshCw,
  Send,
  Mic,
} from 'lucide-react'
import { useTheme } from '@/components/ThemeProvider'
  Mic,
} from 'lucide-react'
import { useTheme } from '@/components/ThemeProvider'
  Mic,
  ChevronDown,
  ChevronRight,
} from 'lucide-react'
import { useTheme } from '@/components/ThemeProvider'

interface NavItem {
  name: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  name: string
  href: string
  icon: React.ComponentType<{ className?: string }>
}

interface NavGroup {
  groupName: string
  icon: React.ComponentType<{ className?: string }>
  items: NavItem[]
}

const navigationByRole: Record<string, NavGroup[]> = {
  owner: [
    {
      name: 'Owner Dashboard',
      href: '/dashboard/owner-page',
      icon: LayoutDashboard,
    },
    {
      name: 'All Businesses',
      href: '/dashboard/owner-businesses',
      icon: Building2,
    },
    {
      name: 'Owner Dashboard',
      href: '/dashboard/owner-page',
      icon: LayoutDashboard,
    },
    {
      name: 'All Businesses',
      href: '/dashboard/owner-businesses',
      icon: Building2,
    },
    // { name: 'Add Agent/Business', href: '/dashboard/owner-add-agent', icon: Users },
    {
      name: 'Appointments',
      href: '/dashboard/owner-appointments',
      icon: CalendarCheck,
    },
    {
      name: 'Appointments',
      href: '/dashboard/owner-appointments',
      icon: CalendarCheck,
    },
    { name: 'Call Logs', href: '/dashboard/owner-calls', icon: PhoneCall },
    // { name: 'DNC List', href: '/dashboard/dnc', icon: ShieldX },
    { name: 'Messages', href: '/dashboard/messages', icon: Inbox },
    // { name: 'Templates', href: '/dashboard/templates', icon: MessageSquare },
    { name: 'Locations', href: '/dashboard/locations', icon: MapPin },
    { name: 'Integrations', href: '/dashboard/integrations', icon: Link2 },
    {
      name: 'Call Handling',
      href: '/dashboard/transfers',
      icon: PhoneForwarded,
    },
    {
      name: 'Call Handling',
      href: '/dashboard/transfers',
      icon: PhoneForwarded,
    },
    // { name: 'Waitlist', href: '/dashboard/waitlist', icon: Clock },
    {
      groupName: 'ACTIVITY',
      icon: BarChart3,
      items: [
        {
          name: 'Owner Dashboard',
          href: '/dashboard/owner-page',
          icon: LayoutDashboard,
        },
        { name: 'Call Logs', href: '/dashboard/owner-calls', icon: PhoneCall },
      ],
    },
    {
      groupName: 'SCHEDULING',
      icon: Calendar,
      items: [
        {
          name: 'Appointments',
          href: '/dashboard/owner-appointments',
          icon: CalendarCheck,
        },
      ],
    },
    {
      groupName: 'MANAGEMENT',
      icon: Shield,
      items: [
        {
          name: 'All Businesses',
          href: '/dashboard/owner-businesses',
          icon: Building2,
        },
        { name: 'Messages', href: '/dashboard/messages', icon: Inbox },
        { name: 'Locations', href: '/dashboard/locations', icon: MapPin },
        { name: 'Integrations', href: '/dashboard/integrations', icon: Link2 },
        {
          name: 'Call Handling',
          href: '/dashboard/transfers',
          icon: PhoneForwarded,
        },
        {
          name: 'AI Configuration',
          href: '/dashboard/ai-config',
          icon: Settings,
        },
      ],
    },
  ],
  agent: [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Staff Management', href: '/dashboard/staff', icon: Users },
    {
      name: 'Appointment Qualifier',
      href: '/dashboard/appointment-qualifier',
      icon: Users,
    },
    {
      name: 'Appointment Lead',
      href: '/dashboard/appointment-lead',
      icon: PhoneCall,
    },
    {
      name: 'Appointment Qualifier',
      href: '/dashboard/appointment-qualifier',
      icon: Users,
    },
    {
      name: 'Appointment Lead',
      href: '/dashboard/appointment-lead',
      icon: PhoneCall,
    },
    { name: 'DNC List', href: '/dashboard/dnc', icon: ShieldX },
    { name: 'Messages', href: '/dashboard/messages', icon: Inbox },
    { name: 'Templates', href: '/dashboard/templates', icon: MessageSquare },
    // { name: 'Flow Logic', href: '/dashboard/flows', icon: Network },
    { name: 'Waitlist', href: '/dashboard/waitlist', icon: Clock },
    { name: 'Business Profile', href: '/dashboard/profile', icon: Building2 },
    { name: 'Knowledge Base', href: '/dashboard/knowledge', icon: BookOpen },
    { name: 'Credits & Billing', href: '/dashboard/credits', icon: CreditCard },
    { name: 'Locations', href: '/dashboard/locations', icon: MapPin },
    { name: 'Integrations', href: '/dashboard/integrations', icon: Link2 },
    {
      name: 'Appointments',
      href: '/dashboard/appointments',
      icon: CalendarCheck,
    },
    {
      name: 'Appointments',
      href: '/dashboard/appointments',
      icon: CalendarCheck,
    },
    { name: 'Call Logs', href: '/dashboard/calls', icon: PhoneCall },
    { name: 'Link Tracking', href: '/dashboard/link-tracking', icon: Link2 },
    { name: 'Analytics', href: '/dashboard/analytics', icon: BarChart3 },
    { name: 'HIPAA Compliance', href: '/dashboard/hipaa', icon: Shield },
    { name: 'Departments', href: '/dashboard/departments', icon: Building2 },
    { name: 'Escalations', href: '/dashboard/escalations', icon: ShieldX },
    { name: 'Intake Forms', href: '/dashboard/forms', icon: FileText },
    { name: 'Consent', href: '/dashboard/consent', icon: FileCheck },
    { name: 'Tasks', href: '/dashboard/tasks', icon: ListTodo },
    { name: 'Tags', href: '/dashboard/tags', icon: Tag },
    { name: 'Voicemails', href: '/dashboard/voicemails', icon: Voicemail },
    { name: 'Holidays', href: '/dashboard/holidays', icon: CalendarDays },
    {
      name: 'Deduplication',
      href: '/dashboard/deduplication',
      icon: UserMinus,
    },
    {
      name: 'Deduplication',
      href: '/dashboard/deduplication',
      icon: UserMinus,
    },
    { name: 'Retry Automation', href: '/dashboard/retry', icon: RefreshCw },
    { name: 'Compliance', href: '/dashboard/compliance', icon: Shield },
    { name: 'Follow-Up', href: '/dashboard/followup', icon: Send },
    { name: 'Voice Persona', href: '/dashboard/voice', icon: Mic },
    {
      groupName: 'ACTIVITY',
      icon: BarChart3,
      items: [
        { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
        { name: 'Analytics', href: '/dashboard/analytics', icon: BarChart3 },
        { name: 'Call Logs', href: '/dashboard/calls', icon: PhoneCall },
      ],
    },
    {
      groupName: 'SCHEDULING',
      icon: Calendar,
      items: [
        {
          name: 'Appointments',
          href: '/dashboard/appointments',
          icon: CalendarCheck,
        },
        { name: 'AI Receptionist', href: '/dashboard/receptionist', icon: Mic },
        {
          name: 'Appointment Qualifier',
          href: '/dashboard/appointment-qualifier',
          icon: Users,
        },
        {
          name: 'Appointment Lead',
          href: '/dashboard/appointment-lead',
          icon: PhoneCall,
        },
        { name: 'Waitlist', href: '/dashboard/waitlist', icon: Clock },
        { name: 'DNC List', href: '/dashboard/dnc', icon: ShieldX },
      ],
    },
    {
      groupName: 'OPERATIONS',
      icon: Settings,
      items: [
        { name: 'Messages', href: '/dashboard/messages', icon: Inbox },
        {
          name: 'Templates',
          href: '/dashboard/templates',
          icon: MessageSquare,
        },
        { name: 'Voicemails', href: '/dashboard/voicemails', icon: Voicemail },
        { name: 'Follow-Up', href: '/dashboard/followup', icon: Send },
        { name: 'Tasks', href: '/dashboard/tasks', icon: ListTodo },
        { name: 'Tags', href: '/dashboard/tags', icon: Tag },
      ],
    },
    {
      groupName: 'AI & FORMS',
      icon: Mic,
      items: [
        {
          name: 'Knowledge Base',
          href: '/dashboard/knowledge',
          icon: BookOpen,
        },
        { name: 'Intake Forms', href: '/dashboard/forms', icon: FileText },
        { name: 'Consent', href: '/dashboard/consent', icon: FileCheck },
        { name: 'Voice Persona', href: '/dashboard/voice', icon: Mic },
        {
          name: 'AI Configuration',
          href: '/dashboard/ai-config',
          icon: Settings,
        },
        {
          name: 'Deduplication',
          href: '/dashboard/deduplication',
          icon: UserMinus,
        },
        { name: 'Retry Automation', href: '/dashboard/retry', icon: RefreshCw },
      ],
    },
    {
      groupName: 'AGENCY SETUP',
      icon: Building2,
      items: [
        {
          name: 'Business Profile',
          href: '/dashboard/profile',
          icon: Building2,
        },
        { name: 'Staff Management', href: '/dashboard/staff', icon: Users },
        { name: 'Locations', href: '/dashboard/locations', icon: MapPin },
        { name: 'Integrations', href: '/dashboard/integrations', icon: Link2 },
        {
          name: 'Departments',
          href: '/dashboard/departments',
          icon: Building2,
        },
        { name: 'Escalations', href: '/dashboard/escalations', icon: ShieldX },
        {
          name: 'Credits & Billing',
          href: '/dashboard/credits',
          icon: CreditCard,
        },
        { name: 'HIPAA Compliance', href: '/dashboard/hipaa', icon: Shield },
        { name: 'Compliance', href: '/dashboard/compliance', icon: Shield },
        {
          name: 'Link Tracking',
          href: '/dashboard/link-tracking',
          icon: Link2,
        },
        { name: 'Holidays', href: '/dashboard/holidays', icon: CalendarDays },
      ],
    },
  ],
  staff: [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    {
      name: 'Appointments',
      href: '/dashboard/appointments',
      icon: CalendarCheck,
    },
    {
      name: 'Appointments',
      href: '/dashboard/appointments',
      icon: CalendarCheck,
    },
    { name: 'Call Logs', href: '/dashboard/calls', icon: PhoneCall },
    { name: 'Lead Qualifier', href: '/dashboard/leads', icon: Users },
    {
      name: 'Appointment Setter',
      href: '/dashboard/appointment-setter',
      icon: PhoneCall,
    },
    {
      name: 'Appointment Setter',
      href: '/dashboard/appointment-setter',
      icon: PhoneCall,
    },
    { name: 'DNC List', href: '/dashboard/dnc', icon: ShieldX },
    { name: 'Messages', href: '/dashboard/messages', icon: Inbox },
    { name: 'Templates', href: '/dashboard/templates', icon: MessageSquare },
    { name: 'Waitlist', href: '/dashboard/waitlist', icon: Clock },
    // Staff cannot access AI config, business settings, billing, staff management
  ],
}
}

export default function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { theme } = useTheme()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [businessName, setBusinessName] = useState('My Business')
  const [businessEmail, setBusinessEmail] = useState('')
  const [userRole, setUserRole] = useState<string | null>(null)
  const pathname = usePathname()
  const router = useRouter()
  const { theme } = useTheme()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [businessName, setBusinessName] = useState('My Business')
  const [businessEmail, setBusinessEmail] = useState('')
  const [userRole, setUserRole] = useState<string | null>(null)

  // Load business info and user role from localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedInfo = localStorage.getItem('business_info')
      const storedInfo = localStorage.getItem('business_info')
      if (storedInfo) {
        try {
          const business = JSON.parse(storedInfo)
          setBusinessName(business.name || 'My Business')
          setBusinessEmail(business.email || '')
          const business = JSON.parse(storedInfo)
          setBusinessName(business.name || 'My Business')
          setBusinessEmail(business.email || '')
        } catch (e) {
          console.error('Failed to parse business info')
        }
      }
      setUserRole(getStoredUserRole())
      setUserRole(getStoredUserRole())
    }
  }, [])
  }, [])

  // Logout handler
  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      // Clear all auth data
      localStorage.removeItem('auth_token')
      localStorage.removeItem('business_info')
      localStorage.removeItem('auth_token')
      localStorage.removeItem('business_info')

      // Redirect to login
      router.push('/login')
      router.push('/login')
    }
  }
  }

  // Determine navigation items by role
  const navItems =
    userRole && navigationByRole[userRole]
      ? navigationByRole[userRole]
      : navigationByRole['agent']
  const navItems =
    userRole && navigationByRole[userRole]
      ? navigationByRole[userRole]
      : navigationByRole['agent']

  return (
    <>
      <button
        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        className={`lg:hidden fixed top-4 left-4 z-50 p-2 rounded-xl shadow-lg transition-colors duration-300 ${mobileMenuOpen ? 'hidden' : ''} ${
          theme === 'dark'
            ? 'bg-slate-900 border border-slate-800'
            : 'bg-white border border-slate-200'
        }`}
        className={`lg:hidden fixed top-4 left-4 z-50 p-2 rounded-xl shadow-lg transition-colors duration-300 ${mobileMenuOpen ? 'hidden' : ''} ${
          theme === 'dark'
            ? 'bg-slate-900 border border-slate-800'
            : 'bg-white border border-slate-200'
        }`}
      >
        <Menu
          className={`w-6 h-6 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}
        />
        <Menu
          className={`w-6 h-6 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}
        />
      </button>

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 border-r transition-all duration-300 ease-in-out lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        } ${
          theme === 'dark'
        className={`fixed inset-y-0 left-0 z-40 w-64 border-r transition-all duration-300 ease-in-out lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        } ${
          theme === 'dark'
            ? 'bg-slate-950 border-slate-800 shadow-[20px_0_40px_-15px_rgba(0,0,0,0.5)]'
            : 'bg-white border-slate-200 shadow-xl'
        }`}
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Mobile close button row */}
          <div
            className={`flex items-center justify-between px-4 py-3 lg:hidden border-b ${theme === 'dark' ? 'border-slate-800/30' : 'border-slate-100'}`}
          >
            <span
              className={`text-sm font-bold tracking-widest uppercase ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}
            >
              Menu
            </span>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className={`p-1.5 rounded-lg transition-colors ${theme === 'dark' ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-700'}`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          {/* Mobile close button row */}
          <div
            className={`flex items-center justify-between px-4 py-3 lg:hidden border-b ${theme === 'dark' ? 'border-slate-800/30' : 'border-slate-100'}`}
          >
            <span
              className={`text-sm font-bold tracking-widest uppercase ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}
            >
              Menu
            </span>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className={`p-1.5 rounded-lg transition-colors ${theme === 'dark' ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-700'}`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          {/* Logo */}
          <div
            className={`flex items-center gap-3 px-6 pt-6 pb-4 lg:py-8 border-b ${
              theme === 'dark' ? 'border-slate-800/50' : 'border-slate-100'
            }`}
          >
            <div className="w-12 h-12 rounded-2xl overflow-hidden sm:12 shadow-lg ring-4 ring-blue-50 dark:ring-blue-900/10 flex-shrink-0 bg-white dark:bg-slate-950">
              <img
                src="/KEHi, Logo.png"
                alt="KEHi Logo"
                className="w-full h-full object-contain"
              />
          <div
            className={`flex items-center gap-3 px-6 pt-6 pb-4 lg:py-8 border-b ${
              theme === 'dark' ? 'border-slate-800/50' : 'border-slate-100'
            }`}
          >
            <div className="w-12 h-12 rounded-2xl overflow-hidden sm:12 shadow-lg ring-4 ring-blue-50 dark:ring-blue-900/10 flex-shrink-0 bg-white dark:bg-slate-950">
              <img
                src="/KEHi, Logo.png"
                alt="KEHi Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h1
                className={`text-xl font-black tracking-tight ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}
              >
                KEHi AI
              </h1>
              <p className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-[0.2em]">
                Agent Panel
              </p>
              <h1
                className={`text-xl font-black tracking-tight ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}
              >
                KEHi AI
              </h1>
              <p className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-[0.2em]">
                Agent Panel
              </p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto scrollbar-hide">
            {navItems.map((item) => {
              // Normalize paths to handle trailing slashes
              const normalizedPathname = pathname.replace(/\/$/, '') || '/'
              const normalizedHref = item.href.replace(/\/$/, '') || '/'
              const isActive = normalizedPathname === normalizedHref
              const normalizedPathname = pathname.replace(/\/$/, '') || '/'
              const normalizedHref = item.href.replace(/\/$/, '') || '/'
              const isActive = normalizedPathname === normalizedHref

              const Icon = item.icon
              const Icon = item.icon
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition-all duration-300 ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-xl shadow-blue-500/30'
                      : theme === 'dark'
                        ? 'text-slate-400 hover:bg-slate-900 hover:text-white'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-blue-600'
                  }`}
                  className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition-all duration-300 ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-xl shadow-blue-500/30'
                      : theme === 'dark'
                        ? 'text-slate-400 hover:bg-slate-900 hover:text-white'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-blue-600'
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 ${isActive ? 'text-white' : theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}
                  />
                  <Icon
                    className={`w-5 h-5 ${isActive ? 'text-white' : theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}
                  />
                  {item.name}
                </Link>
              )
              )
            })}
          </nav>

          {/* User Profile & Logout */}
          <div
            className={`px-4 py-6 border-t space-y-4 ${
              theme === 'dark' ? 'border-slate-800/50' : 'border-slate-100'
            }`}
          >
            <div
              className={`px-4 py-3 rounded-2xl border ${
                theme === 'dark'
                  ? 'bg-slate-900/50 border-slate-800/50'
                  : 'bg-slate-50 border-slate-100'
              }`}
            >
              <p
                className={`text-sm font-black truncate ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}
              >
                {businessName}
              </p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest truncate">
                {businessEmail}
              </p>
          <div
            className={`px-4 py-6 border-t space-y-4 ${
              theme === 'dark' ? 'border-slate-800/50' : 'border-slate-100'
            }`}
          >
            <div
              className={`px-4 py-3 rounded-2xl border ${
                theme === 'dark'
                  ? 'bg-slate-900/50 border-slate-800/50'
                  : 'bg-slate-50 border-slate-100'
              }`}
            >
              <p
                className={`text-sm font-black truncate ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}
              >
                {businessName}
              </p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest truncate">
                {businessEmail}
              </p>
            </div>
            <button
              onClick={handleLogout}
              className={`flex items-center justify-center gap-3 w-full px-4 py-3 rounded-2xl text-sm font-black transition-all border ${
                theme === 'dark'
                  ? 'text-red-400 bg-red-950/20 border-red-900/30 hover:bg-red-950/40'
                  : 'text-red-600 bg-red-50 border-red-100 hover:bg-red-100'
              }`}
              className={`flex items-center justify-center gap-3 w-full px-4 py-3 rounded-2xl text-sm font-black transition-all border ${
                theme === 'dark'
                  ? 'text-red-400 bg-red-950/20 border-red-900/30 hover:bg-red-950/40'
                  : 'text-red-600 bg-red-50 border-red-100 hover:bg-red-100'
              }`}
            >
              <LogOut className="w-5 h-5" />
              LOGOUT
            </button>
          </div>
        </div>
      </aside>

      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
    </>
  )
  )
}
