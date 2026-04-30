import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '../../lib/utils';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  change?: number;
  changeLabel?: string;
  color?: 'blue' | 'green' | 'yellow' | 'red' | 'purple' | 'indigo';
  className?: string;
}

const colorMap = {
  blue: 'bg-blue-50 text-blue-600',
  green: 'bg-green-50 text-green-600',
  yellow: 'bg-yellow-50 text-yellow-600',
  red: 'bg-red-50 text-red-600',
  purple: 'bg-purple-50 text-purple-600',
  indigo: 'bg-indigo-50 text-indigo-600',
};

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  icon,
  change,
  changeLabel,
  color = 'blue',
  className,
}) => {
  const isPositive = change !== undefined && change > 0;
  const isNegative = change !== undefined && change < 0;
  const isNeutral = change !== undefined && change === 0;

  return (
    <div
      className={cn(
        'bg-white rounded-xl border border-gray-200 shadow-sm p-5 flex items-start gap-4',
        className
      )}
    >
      <div className={cn('p-3 rounded-xl shrink-0', colorMap[color])}>{icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-500 truncate">{label}</p>
        <p className="mt-1 text-2xl font-bold text-gray-900">{value}</p>
        {change !== undefined && (
          <div className="mt-1.5 flex items-center gap-1 text-xs">
            {isPositive && <TrendingUp className="h-3.5 w-3.5 text-green-500" />}
            {isNegative && <TrendingDown className="h-3.5 w-3.5 text-red-500" />}
            {isNeutral && <Minus className="h-3.5 w-3.5 text-gray-400" />}
            <span
              className={cn(
                'font-medium',
                isPositive && 'text-green-600',
                isNegative && 'text-red-600',
                isNeutral && 'text-gray-500'
              )}
            >
              {isPositive && '+'}
              {change}%
            </span>
            {changeLabel && <span className="text-gray-400">{changeLabel}</span>}
          </div>
        )}
      </div>
    </div>
  );
};
