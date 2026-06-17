'use client';

import { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Sidebar } from '@/components/layout/Sidebar';
import { Header } from '@/components/layout/Header';
import { ReactNode } from 'react';
import { useAuth } from '@/hooks/useAuth';

// Maps route paths to human-readable page titles for the header
const PAGE_TITLES: Record<string, string> = {
  '/student':              'Dashboard',
  '/student/jobs':         'Browse Jobs',
  '/student/applications': 'My Applications',
  '/student/interviews':   'Interview Schedule',
  '/student/profile':      'My Profile',
  '/admin':                'Admin Dashboard',
  '/admin/students':       'Manage Students',
  '/admin/companies':      'Manage Companies',
  '/admin/applications':   'All Applications',
  '/admin/interviews':     'Interview Management',
  '/admin/analytics':      'Analytics & Reports',
  '/company':              'Company Dashboard',
  '/company/jobs':         'Job Postings',
  '/company/applicants':   'Applicants',
  '/company/interviews':   'Interview Management',
};

/**
 * Dashboard layout wrapping all authenticated dashboard pages.
 * Provides the Sidebar (collapsible on mobile) and Header.
 */
export default function DashboardLayout({ children }: { children: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile, loading } = useAuth();

  const pageTitle = PAGE_TITLES[pathname] ?? 'PlaceMe';

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.push('/login');
      return;
    }

    if (profile) {
      const isStudentRoute = pathname.startsWith('/student');
      const isAdminRoute = pathname.startsWith('/admin');
      const isCompanyRoute = pathname.startsWith('/company');

      if (isAdminRoute && profile.role !== 'admin') {
        router.push(profile.role === 'company' ? '/company' : '/student');
      } else if (isStudentRoute && profile.role !== 'student') {
        router.push(profile.role === 'admin' ? '/admin' : '/company');
      } else if (isCompanyRoute && profile.role !== 'company') {
        router.push(profile.role === 'admin' ? '/admin' : '/student');
      }
    }
  }, [user, profile, loading, pathname, router]);

  if (loading || !user || !profile) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground animate-pulse font-medium">Securing session...</p>
        </div>
      </div>
    );
  }

  // Double check that user has correct role for the path before rendering to prevent visual flashes
  const isStudentRoute = pathname.startsWith('/student');
  const isAdminRoute = pathname.startsWith('/admin');
  const isCompanyRoute = pathname.startsWith('/company');
  const isAuthorized =
    (isAdminRoute && profile.role === 'admin') ||
    (isStudentRoute && profile.role === 'student') ||
    (isCompanyRoute && profile.role === 'company') ||
    (!isAdminRoute && !isStudentRoute && !isCompanyRoute);

  if (!isAuthorized) {
    return null;
  }

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar (fixed on desktop, slide-in on mobile) */}
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Main content area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top header */}
        <Header
          onMenuClick={() => setSidebarOpen(true)}
          pageTitle={pageTitle}
        />

        {/* Page content with scroll */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-6 animate-fade-in">
          {children}
        </main>
      </div>
    </div>
  );
}
