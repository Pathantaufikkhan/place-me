'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { StatusBadge } from '@/components/applications/StatusBadge';
import { timeAgo, getInitials } from '@/lib/utils';
import { Users, Search, Download } from 'lucide-react';
import { APPLICATION_STATUSES } from '@/lib/constants';
import { Application, Job } from '@/lib/types';
import { getOrCreateCompanyProfile } from '@/lib/supabase/company';

export default function CompanyApplicantsPage() {
  const { user } = useAuth();
  const supabase = createClient();

  const [applications, setApplications] = useState<Application[]>([]);
  const [jobs, setJobs]                 = useState<Pick<Job, 'id' | 'title'>[]>([]);
  const [loading, setLoading]           = useState(true);
  const [search, setSearch]             = useState('');
  const [filterJob, setFilterJob]       = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const comp = await getOrCreateCompanyProfile(supabase, user);
    if (!comp) { setLoading(false); return; }

    const { data: jobsData } = await supabase.from('jobs').select('id, title').eq('company_id', comp.id);
    setJobs(jobsData ?? []);

    const jobIds = jobsData?.map((j: { id: string }) => j.id) ?? [];
    if (jobIds.length === 0) { setLoading(false); return; }

    const { data } = await supabase
      .from('applications')
      .select('*, students(cgpa, resume_url, skills, profiles(full_name, email)), jobs(title)')
      .in('job_id', jobIds)
      .order('applied_at', { ascending: false });

    setApplications(data ?? []);
    setLoading(false);
  }, [user, supabase]);

  useEffect(() => {
    if (user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      loadData();
    }
  }, [user, loadData]);

  const updateStatus = async (appId: string, status: string) => {
    try {
      const res = await fetch('/api/applications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: appId, status }),
      });
      if (!res.ok) {
        const err = await res.json();
        alert('Failed to update status: ' + (err.error || 'Unknown error'));
      } else {
        loadData();
      }
    } catch (err) {
      console.error(err);
      alert('A network error occurred. Please try again.');
    }
  };

  const filtered = applications.filter((app) => {
    const name = app.students?.profiles?.full_name?.toLowerCase() ?? '';
    const matchSearch = !search || name.includes(search.toLowerCase());
    const matchJob    = !filterJob    || app.job_id === filterJob;
    const matchStatus = !filterStatus || app.status === filterStatus;
    return matchSearch && matchJob && matchStatus;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Applicants</h1>
        <p className="text-muted-foreground text-sm mt-1">
          {applications.length} total · {applications.filter(a => a.status === 'applied').length} new
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input id="applicant-search" placeholder="Search by student name..."
            value={search} onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
        </div>
        <select value={filterJob} onChange={(e) => setFilterJob(e.target.value)}
          className="px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring">
          <option value="">All Jobs</option>
          {jobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
        </select>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}
          className="px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring">
          <option value="">All Statuses</option>
          {APPLICATION_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <div className="space-y-2">{[...Array(5)].map((_,i)=><div key={i} className="h-16 rounded-xl bg-muted animate-pulse"/>)}</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16">
          <Users className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
          <p className="text-muted-foreground text-sm">No applicants found</p>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Applicant</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Applied For</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">CGPA</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Skills</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Resume</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Applied</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Status</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((app) => (
                  <tr key={app.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold shrink-0">
                          {getInitials(app.students?.profiles?.full_name)}
                        </div>
                        <div>
                          <p className="font-medium text-xs">{app.students?.profiles?.full_name}</p>
                          <p className="text-xs text-muted-foreground">{app.students?.profiles?.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{app.jobs?.title}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-semibold ${(app.students?.cgpa ?? 0) >= 7.5 ? 'text-emerald-500' : 'text-yellow-500'}`}>
                        {app.students?.cgpa ?? '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1 max-w-[140px]">
                        {(app.students?.skills ?? []).slice(0, 2).map((s: string) => (
                          <span key={s} className="text-xs bg-muted px-1.5 py-0.5 rounded">{s}</span>
                        ))}
                        {(app.students?.skills ?? []).length > 2 && <span className="text-xs text-muted-foreground">+{(app.students?.skills ?? []).length - 2}</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {app.students?.resume_url ? (
                        <a href={app.students.resume_url} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-1 text-primary text-xs hover:underline">
                          <Download className="w-3 h-3" /> PDF
                        </a>
                      ) : <span className="text-xs text-muted-foreground">—</span>}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">{timeAgo(app.applied_at)}</td>
                    <td className="px-4 py-3"><StatusBadge status={app.status} /></td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        {app.status === 'applied' && (
                          <>
                            <button id={`shortlist-${app.id}`} onClick={() => updateStatus(app.id, 'shortlisted')}
                              className="px-2 py-1 rounded-md bg-yellow-100 text-yellow-700 text-xs font-medium hover:bg-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400">
                              Shortlist
                            </button>
                            <button id={`reject-app-${app.id}`} onClick={() => updateStatus(app.id, 'rejected')}
                              className="px-2 py-1 rounded-md bg-red-100 text-red-700 text-xs font-medium hover:bg-red-200 dark:bg-red-900/30 dark:text-red-400">
                              Reject
                            </button>
                          </>
                        )}
                        {app.status === 'shortlisted' && (
                          <button id={`select-${app.id}`} onClick={() => updateStatus(app.id, 'selected')}
                            className="px-2 py-1 rounded-md bg-green-100 text-green-700 text-xs font-medium hover:bg-green-200 dark:bg-green-900/30 dark:text-green-400">
                            Select
                          </button>
                        )}
                        {app.status === 'selected' && (
                          <button id={`offer-${app.id}`} onClick={() => updateStatus(app.id, 'offer')}
                            className="px-2 py-1 rounded-md bg-purple-100 text-purple-700 text-xs font-medium hover:bg-purple-200 dark:bg-purple-900/30 dark:text-purple-400">
                            Send Offer
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
