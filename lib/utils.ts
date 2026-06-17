import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow } from 'date-fns';

/**
 * Merges Tailwind CSS class names, resolving conflicts intelligently.
 * Use this instead of template literals for conditional classes.
 *
 * Example: cn('px-4 py-2', isActive && 'bg-blue-500', 'text-white')
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formats a date string into a readable format.
 * Example: "2024-12-15T10:00:00Z" → "Dec 15, 2024"
 */
export function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return 'Not set';
  try {
    return format(new Date(dateString), 'MMM dd, yyyy');
  } catch {
    return 'Invalid date';
  }
}

/**
 * Formats a date string with time.
 * Example: "Dec 15, 2024 at 10:00 AM"
 */
export function formatDateTime(dateString: string | null | undefined): string {
  if (!dateString) return 'Not scheduled';
  try {
    return format(new Date(dateString), "MMM dd, yyyy 'at' hh:mm a");
  } catch {
    return 'Invalid date';
  }
}

/**
 * Returns how long ago a date was.
 * Example: "3 days ago"
 */
export function timeAgo(dateString: string): string {
  try {
    return formatDistanceToNow(new Date(dateString), { addSuffix: true });
  } catch {
    return 'Unknown time';
  }
}

/**
 * Formats salary range into a readable string.
 * Example: formatSalary(500000, 800000) → "₹5.0L – ₹8.0L"
 */
export function formatSalary(min: number | null, max: number | null): string {
  if (!min && !max) return 'Salary not disclosed';
  const formatLakh = (val: number) => `₹${(val / 100000).toFixed(1)}L`;
  if (min && max) return `${formatLakh(min)} – ${formatLakh(max)}`;
  if (min) return `From ${formatLakh(min)}`;
  if (max) return `Up to ${formatLakh(max)}`;
  return 'Salary not disclosed';
}

/**
 * Returns a Tailwind color class based on application status.
 * Used in StatusBadge component.
 */
export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    applied:      'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
    shortlisted:  'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
    rejected:     'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
    selected:     'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
    offer:        'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
    pending:      'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400',
    passed:       'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
    failed:       'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
    open:         'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
    closed:       'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400',
  };
  return colors[status] ?? 'bg-gray-100 text-gray-800';
}

/**
 * Returns a human-readable label for a status value.
 */
export function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    applied:           'Applied',
    shortlisted:       'Shortlisted',
    rejected:          'Rejected',
    selected:          'Selected',
    offer:             'Offer Received',
    pending:           'Pending',
    passed:            'Passed',
    failed:            'Failed',
    open:              'Open',
    closed:            'Closed',
    technical:         'Technical',
    hr:                'HR Interview',
    group_discussion:  'Group Discussion',
    aptitude:          'Aptitude Test',
    'full-time':       'Full Time',
    internship:        'Internship',
    'part-time':       'Part Time',
  };
  return labels[status] ?? status;
}

/**
 * Truncates a string to a max length, adding ellipsis.
 * Example: truncate("Hello World", 8) → "Hello Wo..."
 */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '...';
}

/**
 * Calculates a placement percentage from placed/total.
 * Returns 0 if total is 0 (avoids division by zero).
 */
export function calcPlacementRate(placed: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((placed / total) * 100);
}

/**
 * Gets initials from a full name for avatar display.
 * Example: "Rahul Kumar Sharma" → "RK"
 */
export function getInitials(name: string | null | undefined): string {
  if (!name) return 'U';
  return name
    .split(' ')
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
}
