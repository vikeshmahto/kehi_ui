'use client';

import { useState, useEffect } from 'react';
import { Bell, Search } from 'lucide-react';

export default function DashboardHeader() {
  const [initials, setInitials] = useState('U');
  const [businessName, setBusinessName] = useState('');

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
    }

  }, []);

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="flex items-center justify-between">
        {/* Search - Desktop */}
        <div className="hidden md:flex items-center flex-1 max-w-md">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search..."
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
            />
          </div>
        </div>

        {/* Right Side */}
        <div className="flex items-center gap-4 ml-auto">
          {/* Notifications */}
          <button className="relative p-2 hover:bg-gray-100 rounded-xl transition-all">
            <Bell className="w-6 h-6 text-gray-600" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
          </button>

          {/* Profile */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-white font-semibold">
              {initials}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
