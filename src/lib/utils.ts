import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, parse, isValid } from 'date-fns';

/**
 * Merge Tailwind classes with clsx
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format phone number to E.164 format
 * @param phone - Phone number string
 * @returns Formatted phone number (+1234567890)
 */
export function formatPhoneNumber(phone: string): string {
  // Remove all non-digit characters
  const digits = phone.replace(/\D/g, '');

  // Add country code if not present
  if (digits.length === 10) {
    return `+1${digits}`; // Assuming US/Canada
  } else if (digits.length === 11 && digits.startsWith('1')) {
    return `+${digits}`;
  } else if (digits.startsWith('+')) {
    return phone;
  }

  return `+${digits}`;
}

/**
 * Format date to YYYY-MM-DD
 */
export function formatDate(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  if (!isValid(dateObj)) {
    throw new Error('Invalid date');
  }
  return format(dateObj, 'yyyy-MM-dd');
}

/**
 * Format time to HH:MM
 */
export function formatTime(time: Date | string): string {
  if (typeof time === 'string') {
    // If already in HH:MM format, return as is
    if (/^\d{2}:\d{2}$/.test(time)) {
      return time;
    }
    // Try to parse as date
    const parsed = new Date(time);
    if (isValid(parsed)) {
      return format(parsed, 'HH:mm');
    }
  } else if (isValid(time)) {
    return format(time, 'HH:mm');
  }

  throw new Error('Invalid time');
}

/**
 * Format appointment date/time for display
 */
export function formatAppointmentDateTime(scheduledTime: string): {
  date: string;
  time: string;
  dayOfWeek: string;
  fullDateTime: string;
} {
  const dt = new Date(scheduledTime);

  return {
    date: format(dt, 'MMM dd, yyyy'),
    time: format(dt, 'h:mm a'),
    dayOfWeek: format(dt, 'EEEE'),
    fullDateTime: format(dt, 'EEEE, MMMM dd, yyyy at h:mm a'),
  };
}

/**
 * Check if appointment is upcoming
 */
export function isUpcomingAppointment(scheduledTime: string): boolean {
  return new Date(scheduledTime) > new Date();
}

/**
 * Get status badge color
 */
export function getStatusColor(status: string): string {
  switch (status) {
    case 'scheduled':
    case 'confirmed':
      return 'bg-blue-100 text-blue-800';
    case 'completed':
      return 'bg-green-100 text-green-800';
    case 'cancelled':
      return 'bg-red-100 text-red-800';
    case 'no_show':
      return 'bg-gray-100 text-gray-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
}

/**
 * Validate email
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Shorten text with ellipsis
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
}

/**
 * Detect if running in Capacitor (mobile app)
 */
export function isCapacitor(): boolean {
  if (typeof window !== 'undefined') {
    return !!(window as any).Capacitor;
  }
  return false;
}

/**
 * Get platform (web, ios, android)
 */
export function getPlatform(): 'web' | 'ios' | 'android' {
  if (typeof window !== 'undefined' && (window as any).Capacitor) {
    const platform = (window as any).Capacitor.getPlatform();
    return platform === 'ios' || platform === 'android' ? platform : 'web';
  }
  return 'web';
}
