'use client';

import { useState, useEffect } from 'react';
import { Bell, Search } from 'lucide-react';

import { ThemeToggle } from '@/components/ThemeToggle';
import { getStoredUserRole } from '@/lib/role';

export default function DashboardHeader() {
  const [initials, setInitials] = useState('U');
  const [businessName, setBusinessName] = useState('');
  const [userRole, setUserRole] = useState<string | null>(null);

  // Load business info
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedInfo = localStorage.getItem('business_info');
      if (storedInfo) {
        try {
          const business = JSON.parse(storedInfo);
          setBusinessName(business.name || '');

          // Generate initials from business name
          const name = business.name || '';
          const words = name.split(' ').filter(Boolean);
          if (words.length >= 2) {
            setInitials((words[0][0] + words[1][0]).toUpperCase());
          } else if (words.length === 1) {
            setInitials(words[0].substring(0, 2).toUpperCase());
          }
        } catch (e) {
          console.error('Failed to parse business info');
        }
      }
      const role = getStoredUserRole();
      setUserRole(role);
    }

  }, []);

  return (
    <header className="bg-white/70 dark:bg-slate-950/70 backdrop-blur-xl border-b border-slate-200/60 dark:border-slate-800/60 px-6 py-4 sticky top-0 z-40 transition-all duration-300">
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
          <button className="relative p-2.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-2xl transition-all">
            <Bell className="w-6 h-6" />
            <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white dark:border-slate-950" />
          </button>

          <div className="w-px h-6 bg-slate-200 dark:bg-slate-800 mx-1 hidden sm:block" />

          {/* Profile */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white font-black shadow-lg shadow-blue-500/20 ring-2 ring-white dark:ring-slate-900">
              {initials}
            </div>
            <div className="hidden lg:block">
              <p className="text-sm font-black text-slate-900 dark:text-white leading-tight truncate max-w-[120px]">{businessName || 'Business'}</p>
              <p className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest">
                {userRole === 'owner' || userRole === 'admin' ? 'Super Admin' : userRole === 'agent' ? 'Admin' : userRole === 'staff' ? 'Agent Panel' : 'User'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
