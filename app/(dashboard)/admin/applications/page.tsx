'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { StatusBadge } from '@/components/applications/StatusBadge';
import { timeAgo, getInitials } from '@/lib/utils';
import { Search, FileText, Filter } from 'lucide-react';
import { APPLICATION_STATUSES } from '@/lib/constants';
import { Application } from '@/lib/types';

export default function AdminApplicationsPage() {
  const supabase = createClient();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading]           = useState(true);
  const [search, setSearch]             = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterCompany, setFilterCompany] = useState('');

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('applications')
      .select(`
        *,
        students ( roll_number, cgpa, profiles ( full_name, email ) ),
        jobs ( title, companies ( name ) )
      `)
      .order('applied_at', { ascending: false });
    setApplications(data ?? []);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchApplications();
  }, [fetchApplications]);

  const updateStatus = async (id: string, status: string) => {
    try {
      const res = await fetch('/api/applications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      });
      if (!res.ok) {
        const err = await res.json();
        alert('Failed to update status: ' + (err.error || 'Unknown error'));
      } else {
        fetchApplications();
      }
    } catch (err) {
      console.error(err);
      alert('A network error occurred. Please try again.');
    }
  };

  const companies = [...new Set(applications.map((a) => a.jobs?.companies?.name).filter(Boolean))];

  const filtered = applications.filter((app) => {
    const name    = app.students?.profiles?.full_name?.toLowerCase() ?? '';
    const title   = app.jobs?.title?.toLowerCase() ?? '';
    const company = app.jobs?.companies?.name ?? '';
    const matchSearch = !search || name.includes(search.toLowerCase()) || title.includes(search.toLowerCase());
    const matchStatus  = !filterStatus  || app.status === filterStatus;
    const matchCompany = !filterCompany || company === filterCompany;
    return matchSearch && matchStatus && matchCompany;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">All Applications</h1>
        <p className="text-muted-foreground text-sm mt-1">
          {applications.length} total · {applications.filter((a) => a.status === 'applied').length} pending review
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            id="app-admin-search"
            placeholder="Search by student name or job title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}
          className="px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring">
          <option value="">All Statuses</option>
          {APPLICATION_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select value={filterCompany} onChange={(e) => setFilterCompany(e.target.value)}
          className="px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring">
          <option value="">All Companies</option>
          {companies.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <p className="text-xs text-muted-foreground flex items-center gap-1">
        <Filter className="w-3 h-3" /> Showing {filtered.length} of {applications.length} applications
      </p>

      {/* Table */}
      {loading ? (
        <div className="space-y-2">
          {[...Array(6)].map((_, i) => <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />)}
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Student</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Job / Company</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">CGPA</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Applied</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Status</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Update Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center">
                      <FileText className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                      <p className="text-muted-foreground text-sm">No applications found</p>
                    </td>
                  </tr>
                ) : filtered.map((app) => (
                  <tr key={app.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold shrink-0">
                          {getInitials(app.students?.profiles?.full_name)}
                        </div>
                        <div>
                          <p className="font-medium text-xs">{app.students?.profiles?.full_name}</p>
                          <p className="text-xs text-muted-foreground">{app.students?.roll_number}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-xs">{app.jobs?.title}</p>
                      <p className="text-xs text-muted-foreground">{app.jobs?.companies?.name}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-semibold ${
                        (app.students?.cgpa ?? 0) >= 7.5 ? 'text-emerald-500' : 'text-yellow-500'
                      }`}>
                        {app.students?.cgpa ?? '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                      {timeAgo(app.applied_at)}
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={app.status} /></td>
                    <td className="px-4 py-3">
                      <select
                        id={`status-select-${app.id}`}
                        value={app.status}
                        onChange={(e) => updateStatus(app.id, e.target.value)}
                        className="px-2 py-1 rounded-md border border-input bg-background text-xs focus:outline-none focus:ring-1 focus:ring-ring"
                      >
                        {APPLICATION_STATUSES.map((s) => (
                          <option key={s.value} value={s.value}>{s.label}</option>
                        ))}
                      </select>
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
