'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { StatusBadge } from '@/components/applications/StatusBadge';
import { formatDate, timeAgo, formatSalary } from '@/lib/utils';
import { FileText, Building2, MapPin, Calendar, Search } from 'lucide-react';
import { Application } from '@/lib/types';

import { getOrCreateStudentProfile } from '@/lib/supabase/student';

export default function StudentApplicationsPage() {
  const { user } = useAuth();
  const supabase = createClient();

  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading]           = useState(true);
  const [search, setSearch]             = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const fetchApplications = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const student = await getOrCreateStudentProfile(supabase, user);

    if (!student) { setLoading(false); return; }

    const { data } = await supabase
      .from('applications')
      .select(`
        *,
        jobs (
          title, location, salary_min, salary_max, job_type, deadline,
          companies ( name, industry )
        )
      `)
      .eq('student_id', student.id)
      .order('applied_at', { ascending: false });

    setApplications((data ?? []) as unknown as Application[]);
    setLoading(false);
  }, [user, supabase]);

  useEffect(() => {
    if (user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchApplications();
    }
  }, [user, fetchApplications]);

  const filtered = applications.filter((app) => {
    const matchesSearch =
      !search ||
      app.jobs?.title?.toLowerCase().includes(search.toLowerCase()) ||
      app.jobs?.companies?.name?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = !filterStatus || app.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const statusCounts = {
    applied:     applications.filter((a) => a.status === 'applied').length,
    shortlisted: applications.filter((a) => a.status === 'shortlisted').length,
    selected:    applications.filter((a) => a.status === 'selected').length,
    rejected:    applications.filter((a) => a.status === 'rejected').length,
    offer:       applications.filter((a) => a.status === 'offer').length,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">My Applications</h1>
        <p className="text-muted-foreground text-sm mt-1">{applications.length} total applications</p>
      </div>

      {/* Summary Pills */}
      <div className="flex flex-wrap gap-2">
        {Object.entries(statusCounts).map(([status, count]) => (
          <button
            key={status}
            onClick={() => setFilterStatus(filterStatus === status ? '' : status)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
              filterStatus === status
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border text-muted-foreground hover:border-primary'
            }`}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}: {count}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          id="app-search"
          placeholder="Search by job title or company..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      {/* Applications List */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16">
          <FileText className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
          <h3 className="font-semibold mb-1">No applications found</h3>
          <p className="text-muted-foreground text-sm">
            {applications.length === 0
              ? 'You haven\'t applied to any jobs yet.'
              : 'No applications match your current filter.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((app) => (
            <div key={app.id} className="p-4 rounded-xl border border-border bg-card hover:border-primary/30 transition-colors">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                {/* Job info */}
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold truncate">{app.jobs?.title}</h3>
                    <p className="text-sm text-muted-foreground">
                      {app.jobs?.companies?.name}
                      {app.jobs?.companies?.industry && ` · ${app.jobs.companies.industry}`}
                    </p>
                  </div>
                </div>
                {/* Status */}
                <StatusBadge status={app.status} />
              </div>

              {/* Meta info row */}
              <div className="flex flex-wrap items-center gap-4 mt-3 text-xs text-muted-foreground">
                {app.jobs?.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {app.jobs.location}
                  </span>
                )}
                {(app.jobs?.salary_min || app.jobs?.salary_max) && (
                  <span>{formatSalary(app.jobs.salary_min, app.jobs.salary_max)}</span>
                )}
                <span className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  Applied {timeAgo(app.applied_at)}
                </span>
                {app.jobs?.deadline && (
                  <span className="text-orange-500">
                    Deadline: {formatDate(app.jobs.deadline)}
                  </span>
                )}
              </div>

              {/* Status timeline */}
              <div className="relative flex items-center justify-between mt-5 px-2">
                {/* Connecting Line background */}
                <div className="absolute left-4 right-4 top-1.5 h-0.5 bg-muted z-0 rounded-full" />
                
                {/* Connecting Line active progress */}
                <div 
                  className={`absolute left-4 top-1.5 h-0.5 z-0 rounded-full transition-all duration-500 ${
                    app.status === 'rejected' ? 'bg-red-500/40' : 'bg-primary'
                  }`}
                  style={{
                    width: `calc(${
                      app.status === 'rejected' ? '100%' :
                      app.status === 'applied' ? '0%' :
                      app.status === 'shortlisted' ? '33.33%' :
                      app.status === 'selected' ? '66.66%' : '100%'
                    } - 32px)`
                  }}
                />

                {['applied', 'shortlisted', 'selected', 'offer'].map((s, idx) => {
                  const statuses = ['applied', 'shortlisted', 'selected', 'offer', 'rejected'];
                  const currentIdx = statuses.indexOf(app.status);
                  const stepIdx    = statuses.indexOf(s);
                  const isRejected = app.status === 'rejected';
                  const isActive   = !isRejected && stepIdx <= currentIdx;

                  return (
                    <div key={s} className="relative z-10 flex flex-col items-center w-12 sm:w-16">
                      <div className={`w-3.5 h-3.5 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                        isRejected 
                          ? 'bg-red-950/20 border-red-500/60 text-red-500'
                          : isActive 
                            ? 'bg-primary border-primary ring-4 ring-primary/20' 
                            : 'bg-card border-muted-foreground/30'
                      }`}>
                        {isActive && <div className="w-1.5 h-1.5 rounded-full bg-primary-foreground" />}
                        {isRejected && <div className="w-1.5 h-1.5 rounded-full bg-red-500" />}
                      </div>
                      <span className={`text-[10px] sm:text-xs mt-2 transition-colors text-center whitespace-nowrap ${
                        isRejected 
                          ? 'text-red-400/90 font-medium'
                          : isActive 
                            ? 'text-foreground font-semibold' 
                            : 'text-muted-foreground'
                      }`}>
                        {s.charAt(0).toUpperCase() + s.slice(1)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
