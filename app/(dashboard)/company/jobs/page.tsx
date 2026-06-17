'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { JOB_TYPES, SKILLS_LIST } from '@/lib/constants';
import { formatDate, formatSalary, getStatusColor, getStatusLabel } from '@/lib/utils';
import { Plus, Edit2, Briefcase, X, Loader2, ToggleLeft, ToggleRight } from 'lucide-react';
import { Job } from '@/lib/types';
import { getOrCreateCompanyProfile } from '@/lib/supabase/company';

interface JobForm {
  title: string; description: string; requirements: string;
  salary_min: number; salary_max: number; location: string;
  job_type: string; min_cgpa: number; deadline: string;
  skills_required: string[];
  openings: number;
}

interface JobWithApplications extends Job {
  applications?: { id: string }[];
}

const emptyJob: JobForm = {
  title: '', description: '', requirements: '',
  salary_min: '' as any, salary_max: '' as any, location: '',
  job_type: 'full-time', min_cgpa: '' as any, deadline: '',
  skills_required: [],
  openings: 1,
};

export default function CompanyJobsPage() {
  const { user } = useAuth();
  const supabase = createClient();

  const [jobs, setJobs]           = useState<JobWithApplications[]>([]);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [loading, setLoading]     = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing]     = useState<JobWithApplications | null>(null);
  const [form, setForm]           = useState<JobForm>(emptyJob);
  const [saving, setSaving]       = useState(false);
  const [skillInput, setSkillInput] = useState('');

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const comp = await getOrCreateCompanyProfile(supabase, user);
    if (!comp) { setLoading(false); return; }
    setCompanyId(comp.id);

    const { data } = await supabase
      .from('jobs')
      .select('*, applications(id)')
      .eq('company_id', comp.id)
      .order('created_at', { ascending: false });
    setJobs((data ?? []) as unknown as JobWithApplications[]);
    setLoading(false);
  }, [user, supabase]);

  useEffect(() => {
    if (user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      loadData();
    }
  }, [user, loadData]);

  const openAdd = () => { setEditing(null); setForm(emptyJob); setShowModal(true); };
  const openEdit = (job: Job) => {
    setEditing(job);
    setForm({
      title: job.title, description: job.description ?? '',
      requirements: job.requirements ?? '',
      salary_min: job.salary_min ?? 0, salary_max: job.salary_max ?? 0,
      location: job.location ?? '', job_type: job.job_type,
      min_cgpa: job.min_cgpa ?? 0, deadline: job.deadline ?? '',
      skills_required: job.skills_required ?? [],
      openings: (job as any).openings ?? 1,
    });
    setShowModal(true);
  };

  const addSkill = (skill: string) => {
    if (!form.skills_required.includes(skill)) {
      setForm({ ...form, skills_required: [...form.skills_required, skill] });
    }
    setSkillInput('');
  };
  const removeSkill = (skill: string) => setForm({ ...form, skills_required: form.skills_required.filter(s => s !== skill) });

  const handleSave = async () => {
    if (!form.title) {
      alert('Job Title is required.');
      return;
    }
    if (!companyId) {
      alert('Error: Company profile not found. Please complete your company profile details first.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        salary_min: Number(form.salary_min) || 0,
        salary_max: Number(form.salary_max) || 0,
        min_cgpa: Number(form.min_cgpa) || 0,
        openings: Math.max(1, Number(form.openings) || 1),
        company_id: companyId,
        deadline: form.deadline ? form.deadline : null,
        updated_at: new Date().toISOString()
      };
      let error;
      if (editing) {
        const res = await supabase.from('jobs').update(payload).eq('id', editing.id);
        error = res.error;
      } else {
        const res = await supabase.from('jobs').insert({ ...payload, status: 'open' });
        error = res.error;
      }

      if (error) {
        alert('Failed to save job: ' + error.message);
        return;
      }

      setShowModal(false);
      loadData();
    } catch (err) {
      alert('An unexpected error occurred: ' + ((err as Error).message || err));
    } finally { setSaving(false); }
  };

  const toggleStatus = async (job: Job) => {
    const newStatus = job.status === 'open' ? 'closed' : 'open';
    await supabase.from('jobs').update({ status: newStatus }).eq('id', job.id);
    loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Job Postings</h1>
          <p className="text-muted-foreground text-sm mt-1">{jobs.length} total · {jobs.filter(j => j.status === 'open').length} open</p>
        </div>
        <button id="post-job-btn" onClick={openAdd}
          className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2.5 rounded-lg text-sm font-semibold hover:opacity-90">
          <Plus className="w-4 h-4" /> Post Job
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">{[...Array(3)].map((_,i)=><div key={i} className="h-28 rounded-xl bg-muted animate-pulse"/>)}</div>
      ) : jobs.length === 0 ? (
        <div className="text-center py-16">
          <Briefcase className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
          <h3 className="font-semibold mb-1">No jobs posted yet</h3>
          <button onClick={openAdd} className="text-sm text-primary hover:underline">Post your first job →</button>
        </div>
      ) : (
        <div className="space-y-4">
          {jobs.map((job) => (
            <div key={job.id} className="p-5 rounded-xl border border-border bg-card">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold">{job.title}</h3>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${getStatusColor(job.status)}`}>
                      {getStatusLabel(job.status)}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${getStatusColor(job.job_type)}`}>
                      {getStatusLabel(job.job_type)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-4 mt-2 text-xs text-muted-foreground">
                    {job.location && <span>📍 {job.location}</span>}
                    <span>💰 {formatSalary(job.salary_min, job.salary_max)}</span>
                    {job.min_cgpa > 0 && <span>🎓 Min CGPA: {job.min_cgpa}</span>}
                    {job.deadline && <span>⏰ Deadline: {formatDate(job.deadline)}</span>}
                    <span>👥 {(job as any).openings ?? 1} openings</span>
                    <span className="font-medium text-foreground">👥 {job.applications?.length ?? 0} applicants</span>
                  </div>
                  {job.skills_required?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {job.skills_required.slice(0,5).map((s: string) => (
                        <span key={s} className="text-xs bg-muted px-2 py-0.5 rounded-md">{s}</span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button onClick={() => toggleStatus(job)} title="Toggle open/closed"
                    className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground">
                    {job.status === 'open' ? <ToggleRight className="w-5 h-5 text-emerald-500" /> : <ToggleLeft className="w-5 h-5" />}
                  </button>
                  <button id={`edit-job-${job.id}`} onClick={() => openEdit(job)}
                    className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground">
                    <Edit2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Job Form Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-background rounded-2xl border border-border shadow-xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h2 className="font-bold text-lg">{editing ? 'Edit Job' : 'Post New Job'}</h2>
              <button onClick={() => setShowModal(false)} className="p-1.5 rounded-lg hover:bg-muted"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">Job Title *</label>
                <input value={form.title} onChange={(e) => setForm({...form, title: e.target.value})}
                  placeholder="Full Stack Developer, Data Analyst..."
                  className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5">Job Type</label>
                  <select value={form.job_type} onChange={(e) => setForm({...form, job_type: e.target.value})}
                    className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring">
                    {JOB_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Location</label>
                  <input value={form.location} onChange={(e) => setForm({...form, location: e.target.value})}
                    placeholder="Mumbai, Remote..."
                    className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Min Salary (₹)</label>
                  <input type="number" value={form.salary_min} onChange={(e) => setForm({...form, salary_min: e.target.value === '' ? '' as any : Number(e.target.value)})}
                    className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Max Salary (₹)</label>
                  <input type="number" value={form.salary_max} onChange={(e) => setForm({...form, salary_max: e.target.value === '' ? '' as any : Number(e.target.value)})}
                    className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Min CGPA</label>
                  <input type="number" step="0.1" min="0" max="10" value={form.min_cgpa} onChange={(e) => setForm({...form, min_cgpa: e.target.value === '' ? '' as any : Number(e.target.value)})}
                    className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Application Deadline</label>
                  <input type="date" value={form.deadline} onChange={(e) => setForm({...form, deadline: e.target.value})}
                    className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Openings *</label>
                  <input type="number" min="1" value={form.openings} onChange={(e) => setForm({...form, openings: e.target.value === '' ? '' as any : Number(e.target.value)})}
                    className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">Job Description</label>
                <textarea value={form.description} onChange={(e) => setForm({...form, description: e.target.value})}
                  rows={3} placeholder="Describe the role and responsibilities..."
                  className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">Requirements</label>
                <textarea value={form.requirements} onChange={(e) => setForm({...form, requirements: e.target.value})}
                  rows={2} placeholder="Qualifications, experience needed..."
                  className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none" />
              </div>
              {/* Skills */}
              <div>
                <label className="block text-sm font-medium mb-1.5">Required Skills</label>
                <div className="flex gap-2 mb-2">
                  <input value={skillInput} onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && skillInput && (e.preventDefault(), addSkill(skillInput))}
                    placeholder="Type a skill and press Enter..."
                    list="skills-list"
                    className="flex-1 px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
                  <datalist id="skills-list">{SKILLS_LIST.map(s => <option key={s} value={s} />)}</datalist>
                  <button type="button" onClick={() => skillInput && addSkill(skillInput)}
                    className="px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm hover:opacity-90">
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {form.skills_required.map(s => (
                    <span key={s} className="flex items-center gap-1 bg-primary/10 text-primary px-2.5 py-1 rounded-full text-xs font-medium">
                      {s}
                      <button type="button" onClick={() => removeSkill(s)}><X className="w-3 h-3" /></button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div className="p-6 border-t border-border flex gap-3 justify-end">
              <button onClick={() => setShowModal(false)} className="px-5 py-2.5 rounded-lg border border-border text-sm font-medium hover:bg-muted">Cancel</button>
              <button id="save-job-btn" onClick={handleSave} disabled={saving || !form.title}
                className="px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 disabled:opacity-60 flex items-center gap-2">
                {saving ? <><Loader2 className="w-4 h-4 animate-spin" />Saving...</> : editing ? 'Update Job' : 'Post Job'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
