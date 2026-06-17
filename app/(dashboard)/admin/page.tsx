'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { StatsCard } from '@/components/dashboard/StatsCard';
import { StatusBadge } from '@/components/applications/StatusBadge';
import { timeAgo, calcPlacementRate } from '@/lib/utils';
import {
  Users, Building2, Briefcase, FileText,
  TrendingUp, CheckCircle2, Clock, ArrowRight,
  GraduationCap
} from 'lucide-react';
import Link from 'next/link';
import { Application } from '@/lib/types';

export default function AdminDashboardPage() {
  const supabase = createClient();

  const [stats, setStats]           = useState({
    totalStudents: 0, placedStudents: 0,
    totalCompanies: 0, openJobs: 0,
    totalApplications: 0, pendingApplications: 0,
  });
  const [recentApps, setRecentApps] = useState<Application[]>([]);
  const [loading, setLoading]       = useState(true);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);

    const [studentsRes, placedRes, companiesRes, jobsRes, appsRes, pendingRes, recentAppsRes] =
      await Promise.all([
        supabase.from('students').select('id', { count: 'exact', head: true }),
        supabase.from('students').select('id', { count: 'exact', head: true }).eq('is_placed', true),
        supabase.from('companies').select('id', { count: 'exact', head: true }),
        supabase.from('jobs').select('id', { count: 'exact', head: true }).eq('status', 'open'),
        supabase.from('applications').select('id', { count: 'exact', head: true }),
        supabase.from('applications').select('id', { count: 'exact', head: true }).eq('status', 'applied'),
        supabase.from('applications')
          .select('*, students(profiles(full_name)), jobs(title, companies(name))')
          .order('applied_at', { ascending: false })
          .limit(6),
      ]);

    setStats({
      totalStudents:      studentsRes.count ?? 0,
      placedStudents:     placedRes.count ?? 0,
      totalCompanies:     companiesRes.count ?? 0,
      openJobs:           jobsRes.count ?? 0,
      totalApplications:  appsRes.count ?? 0,
      pendingApplications: pendingRes.count ?? 0,
    });
    setRecentApps(recentAppsRes.data ?? []);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchDashboard();
  }, [fetchDashboard]);

  // Update application status
  const updateStatus = async (appId: string, status: string) => {
    await supabase.from('applications').update({ status }).eq('id', appId);
    fetchDashboard();
  };

  const placementRate = calcPlacementRate(stats.placedStudents, stats.totalStudents);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <div key={i} className="h-32 rounded-xl bg-muted" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="p-6 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white relative overflow-hidden">
        <div className="absolute right-6 top-1/2 -translate-y-1/2 w-28 h-28 bg-white/10 rounded-full" />
        <p className="text-white/80 text-sm mb-1">Admin Control Center</p>
        <h1 className="text-2xl font-bold mb-1">Placement Overview</h1>
        <p className="text-white/70 text-sm">
          {stats.placedStudents} of {stats.totalStudents} students placed — {placementRate}% placement rate
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatsCard title="Total Students"      value={stats.totalStudents}      icon={GraduationCap} iconColor="text-blue-500"    iconBg="bg-blue-500/10"    description="Registered students" />
        <StatsCard title="Placed Students"     value={stats.placedStudents}     icon={CheckCircle2}  iconColor="text-emerald-500" iconBg="bg-emerald-500/10" description={`${placementRate}% placement rate`} />
        <StatsCard title="Partner Companies"   value={stats.totalCompanies}     icon={Building2}     iconColor="text-purple-500"  iconBg="bg-purple-500/10"  description="Active recruiters" />
        <StatsCard title="Open Jobs"           value={stats.openJobs}           icon={Briefcase}     iconColor="text-orange-500"  iconBg="bg-orange-500/10"  description="Live job postings" />
        <StatsCard title="Total Applications"  value={stats.totalApplications}  icon={FileText}      iconColor="text-pink-500"    iconBg="bg-pink-500/10"    description="All applications" />
        <StatsCard title="Pending Review"      value={stats.pendingApplications} icon={Clock}        iconColor="text-yellow-500"  iconBg="bg-yellow-500/10"  description="Awaiting action" />
      </div>

      {/* Quick Actions */}
      <div className="grid sm:grid-cols-3 gap-3">
        {[
          { label: 'Manage Students',   href: '/admin/students',     icon: Users,    color: 'bg-blue-500'   },
          { label: 'Add Company',       href: '/admin/companies',    icon: Building2,color: 'bg-purple-500' },
          { label: 'View Analytics',    href: '/admin/analytics',    icon: TrendingUp,color:'bg-emerald-500'},
        ].map((action) => (
          <Link
            key={action.href}
            href={action.href}
            className="flex items-center gap-3 p-4 rounded-xl border border-border bg-card hover:border-primary/30 hover:shadow-sm transition-all group"
          >
            <div className={`w-9 h-9 rounded-lg ${action.color}/10 flex items-center justify-center`}>
              <action.icon className={`w-5 h-5 ${action.color.replace('bg-', 'text-')}`} />
            </div>
            <span className="text-sm font-medium flex-1">{action.label}</span>
            <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition-all" />
          </Link>
        ))}
      </div>

      {/* Recent Applications */}
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-semibold">Recent Applications</h2>
          <Link href="/admin/applications" className="text-xs text-primary hover:underline flex items-center gap-1">
            View all <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left pb-3 text-muted-foreground font-medium">Student</th>
                <th className="text-left pb-3 text-muted-foreground font-medium">Job / Company</th>
                <th className="text-left pb-3 text-muted-foreground font-medium">Applied</th>
                <th className="text-left pb-3 text-muted-foreground font-medium">Status</th>
                <th className="text-left pb-3 text-muted-foreground font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {recentApps.map((app) => (
                <tr key={app.id} className="hover:bg-muted/30 transition-colors">
                  <td className="py-3 pr-4">
                    <p className="font-medium">{app.students?.profiles?.full_name ?? 'Student'}</p>
                  </td>
                  <td className="py-3 pr-4">
                    <p className="font-medium truncate max-w-[160px]">{app.jobs?.title}</p>
                    <p className="text-xs text-muted-foreground">{app.jobs?.companies?.name}</p>
                  </td>
                  <td className="py-3 pr-4 text-muted-foreground text-xs whitespace-nowrap">
                    {timeAgo(app.applied_at)}
                  </td>
                  <td className="py-3 pr-4"><StatusBadge status={app.status} /></td>
                  <td className="py-3">
                    <div className="flex gap-1.5">
                      {app.status === 'applied' && (
                        <>
                          <button
                            id={`shortlist-${app.id}`}
                            onClick={() => updateStatus(app.id, 'shortlisted')}
                            className="px-2.5 py-1 rounded-md bg-yellow-100 text-yellow-700 text-xs font-medium hover:bg-yellow-200 transition-colors dark:bg-yellow-900/30 dark:text-yellow-400"
                          >
                            Shortlist
                          </button>
                          <button
                            id={`reject-${app.id}`}
                            onClick={() => updateStatus(app.id, 'rejected')}
                            className="px-2.5 py-1 rounded-md bg-red-100 text-red-700 text-xs font-medium hover:bg-red-200 transition-colors dark:bg-red-900/30 dark:text-red-400"
                          >
                            Reject
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
