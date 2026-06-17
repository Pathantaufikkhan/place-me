'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { StatsCard } from '@/components/dashboard/StatsCard';
import { StatusBadge } from '@/components/applications/StatusBadge';
import { timeAgo, getInitials } from '@/lib/utils';
import { Users, Briefcase, Calendar, CheckCircle2, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { Company, Application } from '@/lib/types';
import { getOrCreateCompanyProfile } from '@/lib/supabase/company';

export default function CompanyDashboardPage() {
  const { user } = useAuth();
  const supabase = createClient();

  const [company, setCompany]       = useState<Company | null>(null);
  const [stats, setStats]           = useState({ totalJobs: 0, totalApplicants: 0, shortlisted: 0, interviews: 0 });
  const [recentApps, setRecentApps] = useState<Application[]>([]);
  const [loading, setLoading]       = useState(true);

  const fetchData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const comp = await getOrCreateCompanyProfile(supabase, user);

    if (!comp) { setLoading(false); return; }
    setCompany(comp as unknown as Company);

    const { data: jobs } = await supabase.from('jobs').select('id').eq('company_id', comp.id);
    const jobIds = jobs?.map((j: { id: string }) => j.id) ?? [];

    if (jobIds.length === 0) { setLoading(false); return; }

    const [appsRes, shortRes, interviewRes, recentRes] = await Promise.all([
      supabase.from('applications').select('id', { count: 'exact', head: true }).in('job_id', jobIds),
      supabase.from('applications').select('id', { count: 'exact', head: true }).in('job_id', jobIds).in('status', ['shortlisted','selected']),
      supabase.from('interviews').select('id', { count: 'exact', head: true })
        .in('application_id', (await supabase.from('applications').select('id').in('job_id', jobIds)).data?.map((a: { id: string }) => a.id) ?? []),
      supabase.from('applications')
        .select('*, students(cgpa, profiles(full_name, email)), jobs(title)')
        .in('job_id', jobIds)
        .order('applied_at', { ascending: false })
        .limit(5),
    ]);

    setStats({
      totalJobs:       jobs?.length ?? 0,
      totalApplicants: appsRes.count ?? 0,
      shortlisted:     shortRes.count ?? 0,
      interviews:      interviewRes.count ?? 0,
    });
    setRecentApps(recentRes.data ?? []);
    setLoading(false);
  }, [user, supabase]);

  useEffect(() => {
    if (user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchData();
    }
  }, [user, fetchData]);

  if (loading) return <div className="space-y-4 animate-pulse">{[...Array(4)].map((_,i)=><div key={i} className="h-32 rounded-xl bg-muted"/>)}</div>;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-6 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-600 text-white relative overflow-hidden">
        <div className="absolute right-6 top-1/2 -translate-y-1/2 w-24 h-24 bg-white/10 rounded-full" />
        <p className="text-white/70 text-sm">Welcome back</p>
        <h1 className="text-2xl font-bold mb-1">{company?.name ?? 'Company'}</h1>
        <p className="text-white/70 text-sm">{company?.industry}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard title="Job Postings"   value={stats.totalJobs}       icon={Briefcase}    iconColor="text-indigo-500" iconBg="bg-indigo-500/10" />
        <StatsCard title="Total Applicants" value={stats.totalApplicants} icon={Users}       iconColor="text-blue-500"   iconBg="bg-blue-500/10"   />
        <StatsCard title="Shortlisted"    value={stats.shortlisted}     icon={CheckCircle2} iconColor="text-emerald-500"iconBg="bg-emerald-500/10"/>
        <StatsCard title="Interviews"     value={stats.interviews}      icon={Calendar}     iconColor="text-orange-500" iconBg="bg-orange-500/10" />
      </div>

      {/* Quick links */}
      <div className="grid sm:grid-cols-3 gap-3">
        {[
          { label: 'Post a New Job',   href: '/company/jobs',       icon: Briefcase },
          { label: 'View Applicants',  href: '/company/applicants', icon: Users     },
          { label: 'Manage Interviews',href: '/company/interviews', icon: Calendar  },
        ].map((a) => (
          <Link key={a.href} href={a.href}
            className="flex items-center gap-3 p-4 rounded-xl border border-border bg-card hover:border-primary/30 transition-all group">
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
              <a.icon className="w-5 h-5 text-primary" />
            </div>
            <span className="text-sm font-medium flex-1">{a.label}</span>
            <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
          </Link>
        ))}
      </div>

      {/* Recent Applicants */}
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold">Recent Applicants</h2>
          <Link href="/company/applicants" className="text-xs text-primary hover:underline flex items-center gap-1">
            View all <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        {recentApps.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground text-sm">No applicants yet. Post a job to get started!</div>
        ) : (
          <div className="space-y-2">
            {recentApps.map((app: Application) => (
              <div key={app.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold">
                    {getInitials(app.students?.profiles?.full_name)}
                  </div>
                  <div>
                    <p className="text-sm font-medium">{app.students?.profiles?.full_name}</p>
                    <p className="text-xs text-muted-foreground">CGPA: {app.students?.cgpa ?? '—'} · {app.jobs?.title}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={app.status} />
                  <span className="text-xs text-muted-foreground hidden sm:block">{timeAgo(app.applied_at)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
