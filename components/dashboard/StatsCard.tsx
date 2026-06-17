import { cn } from '@/lib/utils';
import { LucideIcon, TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface StatsCardProps {
  title:        string;
  value:        string | number;
  description?: string;
  icon:         LucideIcon;
  iconColor?:   string;   // e.g. "text-blue-500"
  iconBg?:      string;   // e.g. "bg-blue-500/10"
  trend?:       { value: number; label: string };  // e.g. { value: 12, label: "vs last month" }
  className?:   string;
}

/**
 * Reusable statistics card for dashboards.
 * Shows an icon, title, value, optional description and trend indicator.
 */
export function StatsCard({
  title,
  value,
  description,
  icon: Icon,
  iconColor  = 'text-primary',
  iconBg     = 'bg-primary/10',
  trend,
  className,
}: StatsCardProps) {
  const trendIcon = trend
    ? trend.value > 0
      ? TrendingUp
      : trend.value < 0
      ? TrendingDown
      : Minus
    : null;

  const trendColor = trend
    ? trend.value > 0 ? 'text-emerald-500' : trend.value < 0 ? 'text-red-500' : 'text-muted-foreground'
    : '';

  return (
    <div className={cn(
      'p-6 rounded-xl border border-border bg-card card-hover',
      className
    )}>
      <div className="flex items-start justify-between mb-4">
        <p className="text-sm font-medium text-muted-foreground">{title}</p>
        <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center shrink-0', iconBg)}>
          <Icon className={cn('w-5 h-5', iconColor)} />
        </div>
      </div>

      <div className="text-2xl font-bold text-foreground mb-1">{value}</div>

      {description && (
        <p className="text-xs text-muted-foreground">{description}</p>
      )}

      {trend && trendIcon && (
        <div className={cn('flex items-center gap-1 mt-2 text-xs font-medium', trendColor)}>
          {(() => { const TrendIcon = trendIcon; return <TrendIcon className="w-3 h-3" />; })()}
          <span>{Math.abs(trend.value)}% {trend.label}</span>
        </div>
      )}
    </div>
  );
}
