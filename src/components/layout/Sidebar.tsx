'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { getStoredUserRole } from '@/lib/role';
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
  Users
} from 'lucide-react';

interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}


const navigationByRole: Record<string, NavItem[]> = {
  owner: [
    { name: 'Owner Dashboard', href: '/dashboard/owner-page', icon: LayoutDashboard },
    { name: 'All Businesses', href: '/dashboard/owner-businesses', icon: Building2 },
    { name: 'Add Agent/Business', href: '/dashboard/owner-add-agent', icon: Users },
    { name: 'Appointments', href: '/dashboard/owner-appointments', icon: CalendarCheck },
    { name: 'Call Logs', href: '/dashboard/owner-calls', icon: PhoneCall },
    // { name: 'Billing', href: '/dashboard/owner-billing', icon: BarChart3 },
    // { name: 'Activity', href: '/dashboard/owner-activity', icon: BarChart3 },
  ],
  agent: [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Staff Management', href: '/dashboard/staff', icon: Users },
    { name: 'Appointment Qualifier', href: '/dashboard/appointment-qualifier', icon: Users },
    { name: 'Appointment Lead', href: '/dashboard/appointment-lead', icon: PhoneCall },
    { name: 'Business Profile', href: '/dashboard/profile', icon: Building2 },
    { name: 'Appointments', href: '/dashboard/appointments', icon: CalendarCheck },
    { name: 'Call Logs', href: '/dashboard/calls', icon: PhoneCall },
  ],
  staff: [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Appointments', href: '/dashboard/appointments', icon: CalendarCheck },
    { name: 'Call Logs', href: '/dashboard/calls', icon: PhoneCall },
    { name: 'Lead Qualifier', href: '/dashboard/leads', icon: Users },
    { name: 'Appointment Setter', href: '/dashboard/appointment-setter', icon: PhoneCall },
    // Staff cannot access AI config, business settings, billing, staff management
  ],
};

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [businessName, setBusinessName] = useState('My Business');
  const [businessEmail, setBusinessEmail] = useState('');
  const [userRole, setUserRole] = useState<string | null>(null);

  // Load business info and user role from localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedInfo = localStorage.getItem('business_info');
      if (storedInfo) {
        try {
          const business = JSON.parse(storedInfo);
          setBusinessName(business.name || 'My Business');
          setBusinessEmail(business.email || '');
        } catch (e) {
          console.error('Failed to parse business info');
        }
      }
      setUserRole(getStoredUserRole());
    }
  }, []);


  // Logout handler
  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      // Clear all auth data
      localStorage.removeItem('auth_token');
      localStorage.removeItem('business_info');

      // Redirect to login
      router.push('/login');
    }
  };

  // Determine navigation items by role
  const navItems = userRole && navigationByRole[userRole] ? navigationByRole[userRole] : navigationByRole['agent'];

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-white rounded-xl shadow-lg"
      >
        {mobileMenuOpen ? (
          <X className="w-6 h-6 text-gray-900" />
        ) : (
          <Menu className="w-6 h-6 text-gray-900" />
        )}
      </button>

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out lg:translate-x-0 ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center gap-3 px-6 py-6 border-b border-gray-200">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-gray-900">KEHi AI</h1>
              <p className="text-xs text-gray-500">Business Panel</p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${isActive
                    ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg'
                    : 'text-gray-700 hover:bg-gray-100'
                    }`}
                >
                  <Icon className="w-5 h-5" />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* User Profile & Logout */}
          <div className="px-3 py-4 border-t border-gray-200">
            <div className="px-3 py-2 mb-2">
              <p className="text-sm font-semibold text-gray-900 truncate">{businessName}</p>
              <p className="text-xs text-gray-500 truncate">{businessEmail}</p>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 transition-all"
            >
              <LogOut className="w-5 h-5" />
              Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
    </>
  );
}
