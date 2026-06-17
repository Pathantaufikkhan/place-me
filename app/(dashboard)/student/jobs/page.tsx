'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Job } from '@/lib/types';
import { JobCard } from '@/components/jobs/JobCard';
import { Search, Filter, Briefcase } from 'lucide-react';
import { JOB_TYPES } from '@/lib/constants';

import { getOrCreateStudentProfile } from '@/lib/supabase/student';

export default function StudentJobsPage() {
  const { user } = useAuth();
  const supabase = createClient();

  const [jobs, setJobs]               = useState<Job[]>([]);
  const [appliedIds, setAppliedIds]   = useState<Set<string>>(new Set());
  const [activePlacements, setActivePlacements] = useState<any[]>([]);
  const [studentId, setStudentId]     = useState<string | null>(null);
  const [cgpa, setCgpa]               = useState<number | null>(null);
  const [loading, setLoading]         = useState(true);
  const [applying, setApplying]       = useState<string | null>(null);
  const [toast, setToast]             = useState('');

  // Filter state
  const [search, setSearch]           = useState('');
  const [filterType, setFilterType]   = useState('');
  const [filterMinSalary, setFilterMinSalary] = useState('');

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    // Get student data
    const student = await getOrCreateStudentProfile(supabase, user);

    if (student) {
      setStudentId(student.id);
      // Keep null if CGPA not set — we treat null as "don't block" (eligible by default)
      setCgpa(student.cgpa ?? null);

      // Get already applied job IDs and active placements in parallel
      const [appsRes, activeAppsRes] = await Promise.all([
        supabase
          .from('applications')
          .select('job_id')
          .eq('student_id', student.id),
        supabase
          .from('applications')
          .select('*, jobs(*)')
          .eq('student_id', student.id)
          .in('status', ['selected', 'offer'])
      ]);

      setAppliedIds(new Set(appsRes.data?.map((a: { job_id: string }) => a.job_id) ?? []));
      setActivePlacements(activeAppsRes.data ?? []);
    } else {
      setToast('⚠️ Student profile not found. Please complete your profile first.');
      setTimeout(() => setToast(''), 5000);
    }

    // Fetch open and closed jobs with company info and applications for openings count
    const { data: jobsData } = await supabase
      .from('jobs')
      .select('*, companies(name, industry, logo_url), applications(id, status)')
      .order('created_at', { ascending: false });

    setJobs(jobsData ?? []);
    setLoading(false);
  }, [user, supabase]);

  // Check placement eligibility rules
  const getEligibility = (job: Job) => {
    // 1. Check CGPA eligibility first
    if (cgpa !== null && cgpa < (job.min_cgpa ?? 0)) {
      return { isEligible: false, message: `Ineligible (CGPA < ${job.min_cgpa})` };
    }

    // 2. Check placement rules
    if (activePlacements && activePlacements.length > 0) {
      if (activePlacements.length >= 2) {
        return { isEligible: false, message: 'Placement Limit Reached (2)' };
      }

      const hasFullTimeOrOnsite = activePlacements.some((app: any) => {
        const j = app.jobs;
        const isFullTime = j?.job_type === 'full-time';
        const isRemote = j?.location?.toLowerCase().includes('remote');
        return isFullTime || !isRemote;
      });

      if (hasFullTimeOrOnsite) {
        return { isEligible: false, message: 'Locked: Secured Onsite/FT Job' };
      }

      const activeJob = activePlacements[0].jobs;
      const activeIsPartTime = activeJob?.job_type === 'part-time';
      const activeIsRemote = activeJob?.location?.toLowerCase().includes('remote');

      const targetIsPartTime = job.job_type === 'part-time';
      const targetIsRemote = job.location?.toLowerCase().includes('remote');

      if (activeIsPartTime && !targetIsRemote) {
        return { isEligible: false, message: 'Only Remote Jobs Allowed' };
      }

      if (activeIsRemote && !targetIsPartTime) {
        return { isEligible: false, message: 'Only Part-Time Jobs Allowed' };
      }
    }

    return { isEligible: true, message: null };
  };

  useEffect(() => {
    if (user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      loadData();
    }
  }, [user, loadData]);

  // Apply for a job — routed through API to avoid RLS issues
  const handleApply = async (jobId: string) => {
    if (!studentId) {
      setToast('⚠️ Student profile not loaded. Please refresh and try again.');
      setTimeout(() => setToast(''), 4000);
      return;
    }
    setApplying(jobId);
    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_id: jobId }),
      });
      const json = await res.json();

      if (!res.ok) {
        setToast('Failed to apply: ' + (json.error ?? 'Unknown error'));
      } else {
        setAppliedIds((prev) => new Set([...prev, jobId]));
        setToast('Applied successfully! 🎉');
      }
      setTimeout(() => setToast(''), 3000);
    } catch {
      setToast('Network error. Please try again.');
      setTimeout(() => setToast(''), 3000);
    } finally {
      setApplying(null);
    }
  };

  // Filter jobs based on search and filters
  const filteredJobs = jobs.filter((job) => {
    const matchesSearch =
      !search ||
      job.title.toLowerCase().includes(search.toLowerCase()) ||
      job.companies?.name?.toLowerCase().includes(search.toLowerCase()) ||
      job.location?.toLowerCase().includes(search.toLowerCase());

    const matchesType   = !filterType || job.job_type === filterType;
    const matchesSalary = !filterMinSalary || (job.salary_min ?? 0) >= Number(filterMinSalary);

    return matchesSearch && matchesType && matchesSalary;
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold">Browse Jobs</h1>
        <p className="text-muted-foreground text-sm mt-1">{jobs.length} open positions available</p>
      </div>

      {/* Toast notification */}
      {toast && (
        <div className="fixed top-20 right-4 z-50 bg-primary text-primary-foreground px-4 py-3 rounded-lg shadow-lg text-sm font-medium animate-fade-in">
          {toast}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            id="job-search-input"
            placeholder="Search by title, company, location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <select
          id="job-type-filter"
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">All Types</option>
          {JOB_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        <select
          id="salary-filter"
          value={filterMinSalary}
          onChange={(e) => setFilterMinSalary(e.target.value)}
          className="px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">Any Salary</option>
          <option value="300000">₹3L+</option>
          <option value="500000">₹5L+</option>
          <option value="700000">₹7L+</option>
          <option value="1000000">₹10L+</option>
        </select>
      </div>

      {/* Results count */}
      <p className="text-sm text-muted-foreground flex items-center gap-2">
        <Filter className="w-4 h-4" />
        Showing {filteredJobs.length} of {jobs.length} jobs
      </p>

      {/* Job Grid */}
      {loading ? (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-52 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="text-center py-16">
          <Briefcase className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
          <h3 className="font-semibold mb-2">No jobs found</h3>
          <p className="text-muted-foreground text-sm">Try adjusting your filters or check back later.</p>
          <button onClick={() => { setSearch(''); setFilterType(''); setFilterMinSalary(''); }}
            className="mt-4 text-sm text-primary hover:underline">
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredJobs.map((job) => {
            const eligibility = getEligibility(job);
            return (
              <div key={job.id} className={applying === job.id ? 'opacity-60 pointer-events-none' : ''}>
                <JobCard
                  job={job}
                  hasApplied={appliedIds.has(job.id)}
                  isEligible={eligibility.isEligible}
                  eligibilityMessage={eligibility.message}
                  onApply={handleApply}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
