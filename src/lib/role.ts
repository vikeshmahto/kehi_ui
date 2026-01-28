// Utility to get user role from localStorage (set at login)
export function getStoredUserRole(): string | null {
  if (typeof window === 'undefined') return null;
  const role = localStorage.getItem('user_role');
  return role || null;
}
