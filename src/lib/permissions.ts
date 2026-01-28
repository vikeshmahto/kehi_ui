// Permission utilities for role-based access control

export type UserRole = 'owner' | 'agent' | 'staff';

export interface Permission {
  canView: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canCreate: boolean;
}

// Define permissions for each role and resource
const permissions: Record<UserRole, Record<string, Permission>> = {
  owner: {
    businesses: { canView: true, canEdit: true, canDelete: true, canCreate: true },
    agents: { canView: true, canEdit: true, canDelete: true, canCreate: true },
    staff: { canView: true, canEdit: false, canDelete: false, canCreate: false },
    billing: { canView: true, canEdit: true, canDelete: false, canCreate: true },
    appointments: { canView: true, canEdit: true, canDelete: true, canCreate: false },
    calls: { canView: true, canEdit: false, canDelete: false, canCreate: false },
    aiConfig: { canView: true, canEdit: true, canDelete: false, canCreate: false },
  },
  agent: {
    businesses: { canView: true, canEdit: true, canDelete: false, canCreate: false },
    agents: { canView: false, canEdit: false, canDelete: false, canCreate: false },
    staff: { canView: true, canEdit: true, canDelete: true, canCreate: true },
    billing: { canView: false, canEdit: false, canDelete: false, canCreate: false },
    appointments: { canView: true, canEdit: true, canDelete: true, canCreate: true },
    calls: { canView: true, canEdit: false, canDelete: false, canCreate: false },
    aiConfig: { canView: true, canEdit: true, canDelete: false, canCreate: false },
  },
  staff: {
    businesses: { canView: true, canEdit: false, canDelete: false, canCreate: false },
    agents: { canView: false, canEdit: false, canDelete: false, canCreate: false },
    staff: { canView: false, canEdit: false, canDelete: false, canCreate: false },
    billing: { canView: false, canEdit: false, canDelete: false, canCreate: false },
    appointments: { canView: true, canEdit: false, canDelete: false, canCreate: false },
    calls: { canView: true, canEdit: false, canDelete: false, canCreate: false },
    aiConfig: { canView: false, canEdit: false, canDelete: false, canCreate: false },
  },
};

/**
 * Check if a role has permission for a specific resource and action
 */
export function hasPermission(
  role: UserRole,
  resource: string,
  action: 'view' | 'edit' | 'delete' | 'create'
): boolean {
  const resourcePerms = permissions[role]?.[resource];
  if (!resourcePerms) return false;

  switch (action) {
    case 'view':
      return resourcePerms.canView;
    case 'edit':
      return resourcePerms.canEdit;
    case 'delete':
      return resourcePerms.canDelete;
    case 'create':
      return resourcePerms.canCreate;
    default:
      return false;
  }
}

/**
 * Get all permissions for a role and resource
 */
export function getPermissions(role: UserRole, resource: string): Permission | null {
  return permissions[role]?.[resource] || null;
}

/**
 * Check if user can access a specific route based on their role
 */
export function canAccessRoute(role: UserRole, pathname: string): boolean {
  const ownerRoutes = [
    '/dashboard/owner-page',
    '/dashboard/owner-businesses',
    '/dashboard/owner-appointments',
    '/dashboard/owner-calls',
    '/dashboard/owner-add-agent',
    '/dashboard/owner-billing',
  ];

  const staffRoutes = [
    '/dashboard/staff-dashboard',
  ];

  const restrictedForStaff = [
    '/dashboard/ai-configuration',
    '/dashboard/business-profile',
    '/dashboard/services',
    '/dashboard/schedule',
    '/dashboard/staff',
  ];

  // Owner can access owner-specific routes
  if (role === 'owner') {
    return ownerRoutes.some(route => pathname.startsWith(route));
  }

  // Staff can only access staff routes and read-only views
  if (role === 'staff') {
    if (restrictedForStaff.some(route => pathname.startsWith(route))) {
      return false;
    }
    return staffRoutes.some(route => pathname.startsWith(route)) ||
      pathname === '/dashboard/appointments';
  }

  // Agent can access everything except owner routes
  if (role === 'agent') {
    return !ownerRoutes.some(route => pathname.startsWith(route)) &&
      !staffRoutes.some(route => pathname.startsWith(route));
  }

  return false;
}

/**
 * Get user role from localStorage
 */
export function getUserRole(): UserRole | null {
  if (typeof window === 'undefined') return null;
  const role = localStorage.getItem('user_role');
  return (role as UserRole) || null;
}

/**
 * Check if current user is owner
 */
export function isOwner(): boolean {
  return getUserRole() === 'owner';
}

/**
 * Check if current user is agent
 */
export function isAgent(): boolean {
  return getUserRole() === 'agent';
}

/**
 * Check if current user is staff
 */
export function isStaff(): boolean {
  return getUserRole() === 'staff';
}
