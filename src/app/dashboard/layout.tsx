'use client';


import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Sidebar from '@/components/layout/Sidebar';
import DashboardHeader from '@/components/layout/DashboardHeader';
import { Loader2 } from 'lucide-react';
import { getStoredUserRole } from '@/lib/role';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);

  // Check authentication on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('auth_token');
      const businessInfo = localStorage.getItem('business_info');
      const role = getStoredUserRole();

      if (!token || !businessInfo || !role) {
        // Not authenticated, redirect to login
        router.push('/login');
        return;
      }

      setIsAuthenticated(true);
      setUserRole(role);

      // ── Post-Reset Setup Guard ──────────────────────────────────────────────
      // Check the session flag (set by master-reset page or login handler).
      // IMPORTANT: never re-write localStorage here — that creates a redirect loop.
      const postResetFlag = localStorage.getItem('post_reset') === 'true';
      let setupRequiredFromDB = false;
      try {
        const biz = JSON.parse(businessInfo);
        // Only trust the DB flag if the session flag is already set,
        // OR if the DB flag is true AND post_reset is not already cleared.
        setupRequiredFromDB = biz.setup_required === true && postResetFlag;
      } catch (_) { }

      const needsSetup = postResetFlag || setupRequiredFromDB;

      if (needsSetup && pathname !== '/dashboard/profile') {
        router.push('/dashboard/profile');
        return;
      }

      // Role-based dashboard redirects (only when setup is complete)
      if (!needsSetup && pathname === '/dashboard') {
        if (role === 'owner') {
          router.push('/dashboard/owner-page');
        } else if (role === 'staff') {
          router.push('/dashboard/staff-dashboard');
        }
      }

      // Store role in cookie for middleware
      document.cookie = `user_role=${role}; path=/; max-age=86400`;
      document.cookie = `auth_token=${token}; path=/; max-age=86400`;

    }
  }, [router, pathname]);

  // Show loading while checking auth
  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-purple-50/30 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // If not authenticated, show nothing (will redirect)
  if (!isAuthenticated) {
    return null;
  }

  // Optionally, restrict dashboard entirely by role here
  // Example: Only allow agent/staff/owner
  if (userRole && !['owner', 'agent', 'staff'].includes(userRole)) {
    if (typeof window !== 'undefined') {
      router.push('/login');
    }
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-500">
      <Sidebar />
      <div className="lg:ml-64 relative min-h-screen flex flex-col">
        <DashboardHeader />
        <main className="p-4 md:p-8 flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}
