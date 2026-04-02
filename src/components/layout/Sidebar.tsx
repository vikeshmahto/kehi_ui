'use client'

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
  ChevronDown,
  ChevronRight,
  AlertTriangle,
  HelpCircle,
} from 'lucide-react'
import { useTheme } from '@/components/ThemeProvider'

interface NavItem {
  name: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  iconColor?: string
  isModal?: 'master-reset'
}

interface NavGroup {
  groupName: string
  icon: React.ComponentType<{ className?: string }>
  items: NavItem[]
}

const navigationByRole: Record<string, NavGroup[]> = {
  owner: [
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
        {
          name: 'Billing & Invoices',
          href: '/dashboard/owner-billing',
          icon: CreditCard,
        },
        // { name: 'Messages', href: '/dashboard/messages', icon: Inbox },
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
        // { name: 'Messages', href: '/dashboard/messages', icon: Inbox },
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
        // {
        //   name: 'Knowledge Base',
        //   href: '/dashboard/knowledge',
        //   icon: BookOpen,
        // },
        { name: ' Forms', href: '/dashboard/forms', icon: FileText },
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
        { name: 'Services', href: '/dashboard/services', icon: BookOpen },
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
        {
          name: 'Security',
          href: '/dashboard/security',
          icon: Shield,
          iconColor: 'text-blue-500',
        },
        {
          name: 'Master Reset',
          href: '/dashboard/master-reset',
          icon: AlertTriangle,
          iconColor: 'text-red-500',
        },
      ],
    },
  ],
  staff: [
    {
      groupName: 'CORE',
      icon: LayoutDashboard,
      items: [
        { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
        {
          name: 'Appointments',
          href: '/dashboard/appointments',
          icon: CalendarCheck,
        },
        { name: 'Call Logs', href: '/dashboard/calls', icon: PhoneCall },
      ],
    },
    {
      groupName: 'LEADS',
      icon: Users,
      items: [
        { name: 'Lead Qualifier', href: '/dashboard/leads', icon: Users },
        {
          name: 'Appointment Setter',
          href: '/dashboard/appointment-setter',
          icon: PhoneCall,
        },
        { name: 'DNC List', href: '/dashboard/dnc', icon: ShieldX },
      ],
    },
    {
      groupName: 'COMMUNICATION',
      icon: Inbox,
      items: [
        // { name: 'Messages', href: '/dashboard/messages', icon: Inbox },
        {
          name: 'Templates',
          href: '/dashboard/templates',
          icon: MessageSquare,
        },
        { name: 'Waitlist', href: '/dashboard/waitlist', icon: Clock },
      ],
    },
  ],
}

export default function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { theme } = useTheme()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [businessName, setBusinessName] = useState('My Business')
  const [businessEmail, setBusinessEmail] = useState('')
  const [userRole, setUserRole] = useState<string | null>(null)
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(
    {}
  )

  // Load business info and user role from localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedInfo = localStorage.getItem('business_info')
      if (storedInfo) {
        try {
          const business = JSON.parse(storedInfo)
          setBusinessName(business.name || 'My Business')
          setBusinessEmail(business.email || '')
        } catch (e) {
          console.error('Failed to parse business info')
        }
      }
      const role = getStoredUserRole()
      setUserRole(role)

      // Auto-expand group containing the active pathname
      const groups = navigationByRole[role || 'agent'] || []
      const activeGroup = groups.find((g) =>
        g.items.some((item) => {
          const normalizedPathname = pathname.replace(/\/$/, '') || '/'
          const normalizedHref = item.href.replace(/\/$/, '') || '/'
          return normalizedPathname === normalizedHref
        })
      )

      if (activeGroup) {
        setExpandedGroups((prev) => ({
          ...prev,
          [activeGroup.groupName]: true,
        }))
      }
    }
  }, [pathname])

  const toggleGroup = (groupName: string) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [groupName]: !prev[groupName],
    }))
  }

  // Logout handler
  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token')
      localStorage.removeItem('business_info')
      router.push('/login')
    }
  }

  const navGroups =
    userRole && navigationByRole[userRole]
      ? navigationByRole[userRole]
      : navigationByRole['agent']

  return (
    <>
      <button
        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        className={`lg:hidden fixed z-50 p-2 rounded-xl shadow-lg transition-colors duration-300 ${
          theme === 'dark'
            ? 'bg-slate-900 border border-slate-800'
            : 'bg-white border border-slate-200'
        }`}
        style={{ 
          top: 'calc(env(safe-area-inset-top, 0px) + 1rem)',
          left: 'calc(env(safe-area-inset-left, 0px) + 1rem)'
        }}
      >
        {mobileMenuOpen ? (
          <X
            className={`w-6 h-6 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}
          />
        ) : (
          <Menu
            className={`w-6 h-6 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}
          />
        )}
      </button>

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 border-r transition-all duration-300 ease-in-out lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        } ${
          theme === 'dark'
            ? 'bg-slate-950 border-slate-800 shadow-[20px_0_40px_-15px_rgba(0,0,0,0.5)]'
            : 'bg-white border-slate-200 shadow-xl'
        }`}
      >
        <div className="flex flex-col h-full">
          <div
            className={`flex flex-col items-center justify-center gap-0 lg:py-3 pt-16 pb-3 border-b ${
              theme === 'dark' ? 'border-slate-800/50' : 'border-slate-100'
            }`}
          >
            <div className="w-24 h-24 rounded-2xl flex items-center justify-center overflow-hidden flex-shrink-0">
              <img
                src="/logo kehi.png"
                alt="KEHi Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="text-center -mt-8">
              <p className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-[0.2em]">
                {userRole === 'owner' || userRole === 'admin'
                  ? 'Super Admin'
                  : userRole === 'agent'
                    ? 'Admin Panel'
                    : userRole === 'staff'
                      ? 'Agent Panel'
                      : 'User'}
              </p>
            </div>
          </div>

          <nav className="flex-1 px-4 py-6 space-y-6 overflow-y-auto scrollbar-hide">
            {navGroups.map((group) => (
              <div key={group.groupName} className="space-y-1">
                <button
                  onClick={() => toggleGroup(group.groupName)}
                  className={`flex items-center justify-between w-full px-4 py-2 mb-1 rounded-xl transition-all duration-300 group/header ${
                    theme === 'dark'
                      ? 'hover:bg-slate-900/40'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <group.icon
                      className={`w-3.5 h-3.5 transition-colors duration-300 ${
                        expandedGroups[group.groupName]
                          ? 'text-blue-500'
                          : theme === 'dark'
                            ? 'text-slate-500'
                            : 'text-slate-400'
                      }`}
                    />
                    <span
                      className={`text-[10px] font-black tracking-widest uppercase transition-colors duration-300 ${
                        expandedGroups[group.groupName]
                          ? 'text-blue-500'
                          : theme === 'dark'
                            ? 'text-slate-500 group-hover/header:text-slate-400'
                            : 'text-slate-400 group-hover/header:text-slate-500'
                      }`}
                    >
                      {group.groupName}
                    </span>
                  </div>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-500 ease-in-out ${
                      expandedGroups[group.groupName]
                        ? 'rotate-0 text-blue-500'
                        : '-rotate-90 text-slate-500'
                    }`}
                  />
                </button>

                <div
                  className={`grid transition-all duration-500 ease-in-out ${
                    expandedGroups[group.groupName]
                      ? 'grid-rows-[1fr] opacity-100'
                      : 'grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="space-y-1 py-1">
                      {group.items.map((item, index) => {
                        const normalizedPathname =
                          pathname.replace(/\/$/, '') || '/'
                        const normalizedHref =
                          item.href.replace(/\/$/, '') || '/'
                        const isActive = normalizedPathname === normalizedHref
                        const Icon = item.icon

                        return (
                          <Link
                            key={item.name}
                            href={item.href}
                            onClick={(e) => {
                              setMobileMenuOpen(false)
                            }}
                            style={{
                              transitionDelay: `${index * 40}ms`,
                            }}
                            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold transition-all duration-500 transform ${
                              expandedGroups[group.groupName]
                                ? 'translate-x-0'
                                : '-translate-x-2'
                            } ${
                              isActive
                                ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
                                : theme === 'dark'
                                  ? 'text-slate-400 hover:bg-slate-900/50 hover:text-white'
                                  : 'text-slate-600 hover:bg-slate-50 hover:text-blue-600'
                            }`}
                          >
                            <Icon
                              className={`w-4 h-4 transition-transform duration-300 ${isActive ? 'text-white' : item.iconColor || (theme === 'dark' ? 'text-slate-500' : 'text-slate-400')} ${isActive ? 'scale-110' : 'group-hover:scale-110'}`}
                            />
                            {item.name}
                          </Link>
                        )
                      })}
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {/* Direct Help Center Link - inside scrollable area */}
            <div className="pt-2">
              <Link
                href="/dashboard/help"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold transition-all duration-300 ${
                  pathname.replace(/\/$/, '') === '/dashboard/help'
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
                    : theme === 'dark'
                      ? 'text-slate-400 hover:bg-slate-900/50 hover:text-white'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-blue-600'
                }`}
              >
                <HelpCircle
                  className={`w-4 h-4 ${
                    pathname.replace(/\/$/, '') === '/dashboard/help'
                      ? 'text-white'
                      : theme === 'dark'
                        ? 'text-slate-500'
                        : 'text-slate-400'
                  }`}
                />
                Help Center
              </Link>
            </div>
          </nav>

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
}
