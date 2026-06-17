// ============================================================
// TypeScript Interfaces for the Placement Management System
// These types match the Supabase database schema exactly
// ============================================================

// Role type for users
export type UserRole = 'student' | 'admin' | 'company';

// Application status progression
export type ApplicationStatus = 'applied' | 'shortlisted' | 'rejected' | 'selected' | 'offer';

// Job types
export type JobType = 'full-time' | 'internship' | 'part-time';

// Job status
export type JobStatus = 'open' | 'closed';

// Interview types
export type InterviewType = 'technical' | 'hr' | 'group_discussion' | 'aptitude';

// Interview result
export type InterviewResult = 'pending' | 'passed' | 'failed';

// Notification types
export type NotificationType = 'application' | 'interview' | 'offer' | 'system' | 'shortlist';

// ============================================================
// DATABASE TABLE INTERFACES
// ============================================================

/**
 * Profile - extends Supabase auth.users
 * Every user (student, admin, company) has one profile
 */
export interface Profile {
  id: string;
  role: UserRole;
  full_name: string | null;
  email: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Student - detailed student information
 */
export interface Student {
  id: string;
  profile_id: string;
  roll_number: string | null;
  department: string | null;
  cgpa: number | null;
  skills: string[];
  resume_url: string | null;
  graduation_year: number | null;
  phone: string | null;
  address: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  is_placed: boolean;
  created_at: string;
  updated_at: string;
  // Joined fields (from queries with profile join)
  profiles?: Profile;
}

/**
 * Company - company information
 */
export interface Company {
  id: string;
  profile_id: string | null;
  name: string;
  logo_url: string | null;
  website: string | null;
  industry: string | null;
  description: string | null;
  hr_name: string | null;
  hr_email: string | null;
  hr_phone: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  // Joined fields
  profiles?: Profile;
}

/**
 * Job - a job posting by a company
 */
export interface Job {
  id: string;
  company_id: string;
  title: string;
  description: string | null;
  requirements: string | null;
  salary_min: number | null;
  salary_max: number | null;
  location: string | null;
  job_type: JobType;
  min_cgpa: number;
  skills_required: string[];
  deadline: string | null;
  status: JobStatus;
  created_at: string;
  updated_at: string;
  // Joined fields
  companies?: Company;
}

/**
 * Application - a student's application to a job
 */
export interface Application {
  id: string;
  student_id: string;
  job_id: string;
  status: ApplicationStatus;
  cover_letter: string | null;
  applied_at: string;
  updated_at: string;
  // Joined fields
  students?: Student;
  jobs?: Job & { companies?: Company };
}

/**
 * Interview - an interview round for a shortlisted student
 */
export interface Interview {
  id: string;
  application_id: string;
  round_number: number;
  interview_type: InterviewType;
  scheduled_at: string | null;
  location: string | null;
  meeting_link: string | null;
  result: InterviewResult;
  notes: string | null;
  created_at: string;
  updated_at: string;
  // Joined fields
  applications?: Application;
}

/**
 * Notification - in-app notification
 */
export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string | null;
  is_read: boolean;
  type: NotificationType;
  created_at: string;
}

// ============================================================
// FORM TYPES (for React Hook Form)
// ============================================================

export interface StudentProfileFormData {
  full_name: string;
  phone: string;
  department: string;
  roll_number: string;
  cgpa: number;
  graduation_year: number;
  skills: string[];
  linkedin_url: string;
  github_url: string;
  address: string;
}

export interface JobPostFormData {
  title: string;
  description: string;
  requirements: string;
  salary_min: number;
  salary_max: number;
  location: string;
  job_type: JobType;
  min_cgpa: number;
  skills_required: string[];
  deadline: string;
}

export interface LoginFormData {
  email: string;
  password: string;
}

export interface RegisterStudentFormData {
  full_name: string;
  email: string;
  password: string;
  roll_number: string;
  department: string;
}

export interface RegisterCompanyFormData {
  company_name: string;
  hr_name: string;
  email: string;
  password: string;
  industry: string;
  website: string;
}

export interface InterviewScheduleFormData {
  application_id: string;
  round_number: number;
  interview_type: InterviewType;
  scheduled_at: string;
  location: string;
  meeting_link: string;
  notes: string;
}

// ============================================================
// ANALYTICS TYPES (for charts)
// ============================================================

export interface PlacementStat {
  department: string;
  total: number;
  placed: number;
  rate: number;
}

export interface MonthlyPlacement {
  month: string;
  placements: number;
  applications: number;
}

export interface CompanyRecruitment {
  company: string;
  hired: number;
  applications: number;
}

export interface DashboardStats {
  totalStudents: number;
  placedStudents: number;
  totalCompanies: number;
  openJobs: number;
  totalApplications: number;
  pendingApplications: number;
  scheduledInterviews: number;
  placementRate: number;
}
