'use client';

import { Menu, Bell } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { useAuth } from '@/hooks/useAuth';
import { getInitials } from '@/lib/utils';

interface HeaderProps {
  onMenuClick:  () => void;   // Opens mobile sidebar
  pageTitle:    string;
}

/**
 * Top header bar for dashboard pages.
 * Shows page title, mobile menu button, notifications, theme toggle, and avatar.
 */
export function Header({ onMenuClick, pageTitle }: HeaderProps) {
  const { profile } = useAuth();

  return (
    <header className="sticky top-0 z-20 h-16 border-b border-border bg-background/80 backdrop-blur-md flex items-center px-4 md:px-6 gap-4">
      {/* Mobile hamburger menu */}
      <button
        id="mobile-menu-btn"
        onClick={onMenuClick}
        className="lg:hidden p-2 rounded-lg hover:bg-muted transition-colors"
        aria-label="Open sidebar menu"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Page title */}
      <h2 className="font-semibold text-foreground flex-1 truncate">{pageTitle}</h2>

      {/* Right side controls */}
      <div className="flex items-center gap-2">
        {/* Notification bell (decorative for now) */}
        <button
          id="notifications-btn"
          className="relative p-2 rounded-lg hover:bg-muted transition-colors"
          aria-label="Notifications"
        >
          <Bell className="w-4 h-4" />
          {/* Notification dot */}
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
        </button>

        {/* Theme toggle */}
        <ThemeToggle />

        {/* User avatar */}
        <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center text-primary text-sm font-bold cursor-pointer hover:ring-2 hover:ring-primary/30 transition-all">
          {getInitials(profile?.full_name)}
        </div>
      </div>
    </header>
  );
}
