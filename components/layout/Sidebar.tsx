'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { STUDENT_NAV, ADMIN_NAV, COMPANY_NAV, APP_NAME } from '@/lib/constants';
import { GraduationCap, X, LogOut, LayoutDashboard, Briefcase, FileText, Calendar, User, GraduationCap as GradIcon, Building2, BarChart3, Users, Shield } from 'lucide-react';
import { cn, getInitials } from '@/lib/utils';

// Map icon string names to Lucide components
const ICON_MAP: Record<string, React.ElementType> = {
  LayoutDashboard, Briefcase, FileText, Calendar,
  User, GraduationCap: GradIcon, Building2, BarChart3, Users, Shield,
};

interface SidebarProps {
  isOpen:    boolean;
  onClose:   () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { profile, signOut } = useAuth();

  // Pick nav items based on user role
  const navItems = profile?.role === 'admin'
    ? ADMIN_NAV
    : profile?.role === 'company'
    ? COMPANY_NAV
    : STUDENT_NAV;

  const roleColor = {
    student: 'bg-blue-500/10 text-blue-500',
    admin:   'bg-emerald-500/10 text-emerald-500',
    company: 'bg-purple-500/10 text-purple-500',
  }[profile?.role ?? 'student'];

  const roleLabel = {
    student: 'Student',
    admin:   'Administrator',
    company: 'Company',
  }[profile?.role ?? 'student'];

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar panel */}
      <aside
        className={cn(
          'fixed top-0 left-0 h-full w-64 z-40 flex flex-col',
          'bg-sidebar border-r border-sidebar-border',
          'transition-transform duration-300 ease-in-out',
          isOpen ? 'translate-x-0' : '-translate-x-full',
          'lg:translate-x-0 lg:static lg:z-auto'
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-sidebar-border">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg animated-gradient flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-lg gradient-text">{APP_NAME}</span>
          </div>
          {/* Close button - mobile only */}
          <button
            onClick={onClose}
            className="lg:hidden p-1 rounded-lg hover:bg-sidebar-accent text-sidebar-foreground/60"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = ICON_MAP[item.icon] ?? LayoutDashboard;
            const isActive = item.href === '/student' || item.href === '/admin' || item.href === '/company'
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(item.href + '/');

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group',
                  isActive
                    ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow-sm'
                    : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                )}
              >
                <Icon className={cn('w-4 h-4 shrink-0', isActive ? 'text-white' : 'text-sidebar-foreground/50 group-hover:text-sidebar-accent-foreground')} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* User info + Logout */}
        <div className="p-4 border-t border-sidebar-border space-y-3">
          {/* Role badge */}
          <div className={cn('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold', roleColor)}>
            <Shield className="w-3 h-3" />
            {roleLabel}
          </div>

          {/* User card */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center text-primary text-sm font-bold shrink-0">
              {getInitials(profile?.full_name)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-sidebar-foreground truncate">{profile?.full_name ?? 'User'}</p>
              <p className="text-xs text-sidebar-foreground/50 truncate">{profile?.email ?? ''}</p>
            </div>
          </div>

          {/* Logout button */}
          <button
            id="sidebar-logout-btn"
            onClick={signOut}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-destructive transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
}
