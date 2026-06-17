import { Job } from '@/lib/types';
import { formatSalary, formatDate, getStatusColor, getStatusLabel } from '@/lib/utils';
import { MapPin, Calendar, Briefcase, GraduationCap, Building2, Users } from 'lucide-react';

interface JobCardProps {
  job:        Job;
  onApply?:   (jobId: string) => void;
  hasApplied?: boolean;
  isEligible?: boolean;
  eligibilityMessage?: string | null;
}

/**
 * Card displaying a single job posting.
 * Shows company info, salary, location, CGPA requirement, and apply button.
 */
export function JobCard({ 
  job, 
  onApply, 
  hasApplied = false, 
  isEligible = true,
  eligibilityMessage = null 
}: JobCardProps) {
  const company = job.companies;

  return (
    <div className="p-5 rounded-xl border border-border bg-card card-hover flex flex-col gap-4">
      {/* Header row: company logo placeholder + name + job type badge */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {/* Company logo placeholder */}
          <div className="w-11 h-11 rounded-xl bg-muted flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5 text-muted-foreground" />
          </div>
          <div className="min-w-0">
            <h3 className="font-semibold text-foreground truncate">{job.title}</h3>
            <p className="text-sm text-muted-foreground truncate">{company?.name ?? 'Company'}</p>
          </div>
        </div>
        {/* Job type badge */}
        <span className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full ${getStatusColor(job.job_type)}`}>
          {getStatusLabel(job.job_type)}
        </span>
      </div>

      {/* Details row */}
      <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
        {job.location && (
          <div className="flex items-center gap-1.5">
            <MapPin className="w-3 h-3 shrink-0" />
            <span className="truncate">{job.location}</span>
          </div>
        )}
        {job.deadline && (
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3 h-3 shrink-0" />
            <span>Deadline: {formatDate(job.deadline)}</span>
          </div>
        )}
        {job.min_cgpa > 0 && (
          <div className="flex items-center gap-1.5">
            <GraduationCap className="w-3 h-3 shrink-0" />
            <span>Min CGPA: {job.min_cgpa}</span>
          </div>
        )}
        <div className="flex items-center gap-1.5">
          <Briefcase className="w-3 h-3 shrink-0" />
          <span>{formatSalary(job.salary_min, job.salary_max)}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Users className="w-3 h-3 shrink-0" />
          <span>
            {job.status === 'closed'
              ? `All ${(job as any).openings ?? 1} openings filled`
              : `${(job as any).openings ?? 1} openings (${(job as any).applications?.filter((a: any) => ['selected', 'offer'].includes(a.status)).length ?? 0} filled)`}
          </span>
        </div>
      </div>

      {/* Skills */}
      {job.skills_required.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {job.skills_required.slice(0, 4).map((skill) => (
            <span key={skill} className="text-xs bg-muted px-2 py-0.5 rounded-md font-medium">
              {skill}
            </span>
          ))}
          {job.skills_required.length > 4 && (
            <span className="text-xs text-muted-foreground">+{job.skills_required.length - 4} more</span>
          )}
        </div>
      )}

      {/* Apply button */}
      {onApply && (
        <button
          id={`apply-job-${job.id}`}
          onClick={() => onApply(job.id)}
          disabled={hasApplied || !isEligible || job.status === 'closed'}
          className={`w-full py-2 rounded-lg text-sm font-semibold transition-all ${
            hasApplied
              ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 cursor-not-allowed'
              : job.status === 'closed'
              ? 'bg-red-100 text-red-700 dark:bg-red-950/30 dark:text-red-400 cursor-not-allowed'
              : !isEligible
              ? 'bg-muted text-muted-foreground cursor-not-allowed'
              : 'bg-primary text-primary-foreground hover:opacity-90'
          }`}
        >
          {job.status === 'closed'
            ? 'Fulfilled / Closed'
            : hasApplied 
            ? '✓ Applied' 
            : !isEligible 
            ? eligibilityMessage || 'Not Eligible' 
            : 'Apply Now'}
        </button>
      )}
    </div>
  );
}
