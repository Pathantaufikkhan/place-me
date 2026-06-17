'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { StatusBadge } from '@/components/applications/StatusBadge';
import { INTERVIEW_TYPES } from '@/lib/constants';
import { formatDateTime, getInitials } from '@/lib/utils';
import { Calendar, Plus, X, Loader2 } from 'lucide-react';
import { Interview, Application } from '@/lib/types';
import { getOrCreateCompanyProfile } from '@/lib/supabase/company';

export default function CompanyInterviewsPage() {
  const { user } = useAuth();
  const supabase = createClient();

  const [interviews, setInterviews]   = useState<Interview[]>([]);
  const [shortlisted, setShortlisted] = useState<Application[]>([]);
  const [loading, setLoading]         = useState(true);
  const [showModal, setShowModal]     = useState(false);
  const [saving, setSaving]           = useState(false);
  const [form, setForm]               = useState({
    application_id: '', round_number: 1, interview_type: 'technical',
    scheduled_at: '', location: '', meeting_link: '', notes: '',
  });

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const comp = await getOrCreateCompanyProfile(supabase, user);
    if (!comp) { setLoading(false); return; }

    const { data: jobsData } = await supabase.from('jobs').select('id').eq('company_id', comp.id);
    const jobIds = jobsData?.map((j: { id: string }) => j.id) ?? [];
    if (jobIds.length === 0) { setLoading(false); return; }

    const appRes = await supabase.from('applications').select('id').in('job_id', jobIds);
    const appIds = appRes.data?.map((a: { id: string }) => a.id) ?? [];

    const [interviewsRes, shortlistedRes] = await Promise.all([
      supabase.from('interviews')
        .select('*, applications(jobs(title), students(profiles(full_name)))')
        .in('application_id', appIds)
        .order('scheduled_at', { ascending: false }),
      supabase.from('applications')
        .select('id, students(profiles(full_name)), jobs(title)')
        .in('job_id', jobIds)
        .in('status', ['shortlisted', 'selected']),
    ]);

    setInterviews(interviewsRes.data ?? []);
    setShortlisted(shortlistedRes.data ?? []);
    setLoading(false);
  }, [user, supabase]);

  useEffect(() => {
    if (user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      loadData();
    }
  }, [user, loadData]);

  const handleSave = async () => {
    if (!form.application_id || !form.scheduled_at) return;
    setSaving(true);
    try {
      const res = await fetch('/api/interviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      if (!res.ok) {
        const err = await res.json();
        alert('Failed to schedule interview: ' + (err.error || 'Unknown error'));
      } else {
        setShowModal(false);
        setForm({
          application_id: '',
          round_number: 1,
          interview_type: 'technical',
          scheduled_at: '',
          location: '',
          meeting_link: '',
          notes: '',
        });
        loadData();
      }
    } catch (err) {
      console.error(err);
      alert('A network error occurred. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const updateResult = async (id: string, result: string) => {
    await supabase.from('interviews').update({ result }).eq('id', id);
    loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Interview Management</h1>
          <p className="text-muted-foreground text-sm mt-1">{interviews.length} scheduled · {shortlisted.length} shortlisted candidates</p>
        </div>
        <button id="company-schedule-btn" onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2.5 rounded-lg text-sm font-semibold hover:opacity-90">
          <Plus className="w-4 h-4" /> Schedule
        </button>
      </div>

      {loading ? (
        <div className="space-y-2">{[...Array(4)].map((_,i)=><div key={i} className="h-16 rounded-xl bg-muted animate-pulse"/>)}</div>
      ) : interviews.length === 0 ? (
        <div className="text-center py-16">
          <Calendar className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
          <h3 className="font-semibold mb-1">No interviews yet</h3>
          <p className="text-muted-foreground text-sm">Shortlist applicants and schedule interviews.</p>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Candidate</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Job</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Round / Type</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Scheduled</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {interviews.map((iv) => (
                  <tr key={iv.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold shrink-0">
                          {getInitials(iv.applications?.students?.profiles?.full_name)}
                        </div>
                        <p className="font-medium text-xs">{iv.applications?.students?.profiles?.full_name}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{iv.applications?.jobs?.title}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-medium">R{iv.round_number}</span>
                        <StatusBadge status={iv.interview_type} />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                      {iv.scheduled_at ? formatDateTime(iv.scheduled_at) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <select value={iv.result} onChange={(e) => updateResult(iv.id, e.target.value)}
                        className="px-2 py-1 rounded-md border border-input bg-background text-xs focus:outline-none focus:ring-1 focus:ring-ring">
                        <option value="pending">Pending</option>
                        <option value="passed">Passed</option>
                        <option value="failed">Failed</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Schedule Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-background rounded-2xl border border-border shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h2 className="font-bold text-lg">Schedule Interview</h2>
              <button onClick={() => setShowModal(false)} className="p-1.5 rounded-lg hover:bg-muted"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">Candidate (Shortlisted) *</label>
                <select value={form.application_id} onChange={(e) => setForm({...form, application_id: e.target.value})}
                  className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring">
                  <option value="">Select candidate...</option>
                  {shortlisted.map((app: Application) => (
                    <option key={app.id} value={app.id}>
                      {app.students?.profiles?.full_name} → {app.jobs?.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5">Round</label>
                  <input type="number" min={1} max={5} value={form.round_number}
                    onChange={(e) => setForm({...form, round_number: Number(e.target.value)})}
                    className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Type</label>
                  <select value={form.interview_type} onChange={(e) => setForm({...form, interview_type: e.target.value})}
                    className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring">
                    {INTERVIEW_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">Date & Time *</label>
                <input type="datetime-local" value={form.scheduled_at}
                  onChange={(e) => setForm({...form, scheduled_at: e.target.value})}
                  className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">Location / Meeting Link</label>
                <input value={form.location} onChange={(e) => setForm({...form, location: e.target.value})}
                  placeholder="Office / Online"
                  className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">Google Meet / Zoom Link</label>
                <input value={form.meeting_link} onChange={(e) => setForm({...form, meeting_link: e.target.value})}
                  placeholder="https://meet.google.com/..."
                  className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
              </div>
            </div>
            <div className="p-6 border-t border-border flex gap-3 justify-end">
              <button onClick={() => setShowModal(false)} className="px-5 py-2.5 rounded-lg border border-border text-sm font-medium hover:bg-muted">Cancel</button>
              <button id="company-save-interview" onClick={handleSave}
                disabled={saving || !form.application_id || !form.scheduled_at}
                className="px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 disabled:opacity-60 flex items-center gap-2">
                {saving ? <><Loader2 className="w-4 h-4 animate-spin" />Saving...</> : 'Schedule'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
