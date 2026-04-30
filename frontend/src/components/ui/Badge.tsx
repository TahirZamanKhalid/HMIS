import React from 'react';
import { cn } from '../../lib/utils';

type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'purple';
type BadgeSize = 'sm' | 'md';

interface BadgeProps {
  variant?: BadgeVariant;
  size?: BadgeSize;
  children: React.ReactNode;
  className?: string;
  dot?: boolean;
}

const variantClasses: Record<BadgeVariant, string> = {
  success: 'bg-green-100 text-green-800',
  warning: 'bg-yellow-100 text-yellow-800',
  danger: 'bg-red-100 text-red-800',
  info: 'bg-blue-100 text-blue-800',
  neutral: 'bg-gray-100 text-gray-700',
  purple: 'bg-purple-100 text-purple-800',
};

const dotClasses: Record<BadgeVariant, string> = {
  success: 'bg-green-500',
  warning: 'bg-yellow-500',
  danger: 'bg-red-500',
  info: 'bg-blue-500',
  neutral: 'bg-gray-400',
  purple: 'bg-purple-500',
};

const sizeClasses: Record<BadgeSize, string> = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-2.5 py-1 text-xs',
};

export const Badge: React.FC<BadgeProps> = ({
  variant = 'neutral',
  size = 'md',
  children,
  className,
  dot,
}) => {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 font-medium rounded-full',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
    >
      {dot && (
        <span className={cn('h-1.5 w-1.5 rounded-full', dotClasses[variant])} />
      )}
      {children}
    </span>
  );
};

// Convenience helpers
export function statusBadge(status: string): React.ReactElement {
  const map: Record<string, BadgeVariant> = {
    active: 'success',
    paid: 'success',
    completed: 'success',
    approved: 'success',
    available: 'success',
    dispensed: 'success',
    pending: 'warning',
    waiting: 'warning',
    scheduled: 'info',
    processing: 'info',
    in_consultation: 'info',
    sample_collected: 'info',
    under_review: 'info',
    submitted: 'info',
    cancelled: 'danger',
    rejected: 'danger',
    critical: 'danger',
    maintenance: 'danger',
    inactive: 'neutral',
    no_show: 'neutral',
    discharged: 'neutral',
    draft: 'neutral',
    partial: 'warning',
    occupied: 'danger',
    reserved: 'purple',
    partially_dispensed: 'warning',
    absconded: 'danger',
    transferred: 'purple',
    refunded: 'purple',
    emergency: 'danger',
    urgent: 'warning',
    routine: 'info',
    stat: 'danger',
    elective: 'info',
    maternity: 'purple',
    walk_in: 'info',
  };
  const variant = map[status.toLowerCase()] || 'neutral';
  const label = status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  return <Badge variant={variant} dot>{label}</Badge>;
}
