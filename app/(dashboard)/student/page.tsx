'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { StatsCard } from '@/components/dashboard/StatsCard';
import { StatusBadge } from '@/components/applications/StatusBadge';
import { formatDateTime, timeAgo } from '@/lib/utils';
import {
  Briefcase, FileText, Calendar, Trophy,
  ArrowRight, Building2, Clock
} from 'lucide-react';
import Link from 'next/link';
import { Application, Interview } from '@/lib/types';

import { getOrCreateStudentProfile } from '@/lib/supabase/student';

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const supabase = createClient();

  const [stats, setStats]             = useState({ applications: 0, interviews: 0, shortlisted: 0, placed: false });
  const [recentApps, setRecentApps]   = useState<Application[]>([]);
  const [upcomingInts, setUpcomingInts] = useState<Interview[]>([]);
  const [openJobs, setOpenJobs]       = useState(0);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [placement, setPlacement]     = useState<{ company: string; title: string } | null>(null);
  const [loading, setLoading]         = useState(true);

  const fetchDashboardData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
 
    // Get student record
    const student = await getOrCreateStudentProfile(supabase, user);

    if (!student) { setLoading(false); return; }

    // Fetch all data in parallel for speed
    const [appsRes, interviewsRes, openJobsRes, notificationsRes] = await Promise.all([
      supabase
        .from('applications')
        .select('*, jobs(title, companies(name))')
        .eq('student_id', student.id)
        .order('applied_at', { ascending: false })
        .limit(5),
      supabase
        .from('interviews')
        .select('*, applications(jobs(title, companies(name)))')
        .gte('scheduled_at', new Date().toISOString())
        .order('scheduled_at', { ascending: true })
        .limit(3),
      supabase.from('jobs').select('id', { count: 'exact' }).eq('status', 'open'),
      supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(5),
    ]);

    const apps = (appsRes.data ?? []) as unknown as Application[];
    const shortlisted = apps.filter((a: Application) => ['shortlisted', 'selected', 'offer'].includes(a.status)).length;

    let placementDetails = null;
    if (student.is_placed || apps.some(a => ['selected', 'offer'].includes(a.status))) {
      const { data: placementData } = await supabase
        .from('applications')
        .select('jobs(title, companies(name))')
        .eq('student_id', student.id)
        .in('status', ['selected', 'offer'])
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (placementData && placementData.jobs) {
        placementDetails = {
          company: (placementData.jobs as any).companies?.name || 'Company',
          title: (placementData.jobs as any).title || 'Job Position',
        };
      }
    }

    setStats({
      applications: apps.length,
      interviews:   interviewsRes.data?.length ?? 0,
      shortlisted,
      placed:       student.is_placed || placementDetails !== null,
    });
    setRecentApps(apps);
    setUpcomingInts((interviewsRes.data ?? []) as unknown as Interview[]);
    setOpenJobs(openJobsRes.count ?? 0);
    setNotifications(notificationsRes.data ?? []);
    setPlacement(placementDetails);
    setLoading(false);
  }, [user, supabase]);

  useEffect(() => {
    if (user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchDashboardData();
    }
  }, [user, fetchDashboardData]);

  const handleMarkAllRead = async () => {
    if (!user) return;
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', user.id)
      .eq('is_read', false);

    if (!error) {
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="h-32 rounded-xl bg-muted" />)}
        </div>
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="h-64 rounded-xl bg-muted" />
          <div className="h-64 rounded-xl bg-muted" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="p-6 rounded-xl animated-gradient text-white relative overflow-hidden">
        <div className="absolute right-4 top-1/2 -translate-y-1/2 w-32 h-32 bg-white/10 rounded-full" />
        <div className="absolute right-16 top-2 w-16 h-16 bg-white/5 rounded-full" />
        <div className="relative">
          <p className="text-white/70 text-sm mb-1">Good to see you back 👋</p>
          <h1 className="text-2xl font-bold mb-3">Your Placement Journey</h1>
          <div className="flex flex-wrap gap-4">
            <Link href="/student/jobs" className="flex items-center gap-2 bg-white/20 hover:bg-white/30 transition-colors px-4 py-2 rounded-lg text-sm font-medium backdrop-blur-sm">
              <Briefcase className="w-4 h-4" />
              {openJobs} Open Jobs
              <ArrowRight className="w-3 h-3" />
            </Link>
            {placement ? (
              <div className="flex items-center gap-2 bg-emerald-400/20 border border-emerald-400/30 px-4 py-2 rounded-lg text-sm font-medium">
                <Trophy className="w-4 h-4 text-emerald-300" />
                <span>Placed: <strong className="text-yellow-300">{placement.title}</strong> at <strong>{placement.company}</strong> 🎉</span>
              </div>
            ) : stats.placed && !placement ? (
              <div className="flex items-center gap-2 bg-yellow-400/20 border border-yellow-400/30 px-4 py-2 rounded-lg text-sm font-medium">
                <Trophy className="w-4 h-4 text-yellow-300" />
                <span>Placed! 🎉</span>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total Applications"
          value={stats.applications}
          description="Jobs applied to"
          icon={FileText}
          iconColor="text-blue-500"
          iconBg="bg-blue-500/10"
        />
        <StatsCard
          title="Shortlisted"
          value={stats.shortlisted}
          description="Awaiting interviews"
          icon={Trophy}
          iconColor="text-yellow-500"
          iconBg="bg-yellow-500/10"
        />
        <StatsCard
          title="Interviews"
          value={stats.interviews}
          description="Upcoming scheduled"
          icon={Calendar}
          iconColor="text-purple-500"
          iconBg="bg-purple-500/10"
        />
        <StatsCard
          title="Open Jobs"
          value={openJobs}
          description="Available right now"
          icon={Briefcase}
          iconColor="text-emerald-500"
          iconBg="bg-emerald-500/10"
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent Applications */}
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">Recent Applications</h2>
            <Link href="/student/applications" className="text-xs text-primary hover:underline flex items-center gap-1">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {recentApps.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No applications yet</p>
              <Link href="/student/jobs" className="text-xs text-primary mt-2 inline-block hover:underline">
                Browse jobs →
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {recentApps.map((app: Application) => (
                <div key={app.id} className="flex items-center justify-between gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <Building2 className="w-4 h-4 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{app.jobs?.title ?? 'Job'}</p>
                      <p className="text-xs text-muted-foreground truncate">{app.jobs?.companies?.name}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <StatusBadge status={app.status} />
                    <span className="text-xs text-muted-foreground">{timeAgo(app.applied_at)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Interviews */}
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">Upcoming Interviews</h2>
            <Link href="/student/interviews" className="text-xs text-primary hover:underline flex items-center gap-1">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {upcomingInts.length === 0 ? (
            <div className="text-center py-8">
              <Calendar className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No upcoming interviews</p>
              <p className="text-xs text-muted-foreground mt-1">Keep applying to get shortlisted!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingInts.map((interview: Interview) => (
                <div key={interview.id} className="p-3 rounded-lg border border-border bg-muted/30">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium">{interview.applications?.jobs?.title ?? 'Interview'}</p>
                      <p className="text-xs text-muted-foreground">{interview.applications?.jobs?.companies?.name}</p>
                    </div>
                    <StatusBadge status={interview.interview_type} />
                  </div>
                  <div className="flex items-center gap-1.5 mt-2 text-xs text-muted-foreground">
                    <Clock className="w-3 h-3" />
                    {formatDateTime(interview.scheduled_at)}
                  </div>
                  {interview.meeting_link && (
                    <a
                      href={interview.meeting_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 text-xs text-primary hover:underline inline-flex items-center gap-1"
                    >
                      Join Meeting <ArrowRight className="w-3 h-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Notifications Feed */}
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">Recent Alerts</h2>
            {notifications.some(n => !n.is_read) && (
              <button 
                onClick={handleMarkAllRead} 
                className="text-xs text-primary hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <div className="text-center py-8">
              <Clock className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No recent alerts</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
              {notifications.map((notif: any) => (
                <div 
                  key={notif.id} 
                  className={`p-3 rounded-lg border transition-colors ${
                    notif.is_read 
                      ? 'border-border bg-muted/10 opacity-70' 
                      : 'border-primary/20 bg-primary/5'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className={`text-sm font-semibold ${notif.is_read ? 'text-foreground/80' : 'text-foreground'}`}>
                        {notif.title}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{notif.message}</p>
                    </div>
                    {!notif.is_read && (
                      <span className="w-2 h-2 rounded-full bg-primary shrink-0 mt-1.5" />
                    )}
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-2">
                    {timeAgo(notif.created_at)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
