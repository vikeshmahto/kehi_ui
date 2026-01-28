'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { canAccessRoute, getUserRole } from '@/lib/permissions';

interface RouteGuardProps {
  children: React.ReactNode;
}

/**
 * Higher-order component to protect routes based on user role
 * Wraps page components to ensure proper role-based access
 */
export default function RouteGuard({ children }: RouteGuardProps) {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Check authentication and permissions
    const checkAccess = () => {
      const role = getUserRole();
      const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;

      // Redirect to login if not authenticated
      if (!token) {
        router.push('/login');
        return;
      }

      // Check role-based route access
      if (role && !canAccessRoute(role, pathname)) {
        // Redirect to appropriate dashboard
        const defaultRoute = role === 'owner'
          ? '/dashboard/owner-page'
          : role === 'staff'
            ? '/dashboard/staff-dashboard'
            : '/dashboard';

        router.push(defaultRoute);
      }
    };

    checkAccess();
  }, [pathname, router]);

  return <>{children}</>;
}
