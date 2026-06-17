// ============================================================
// Application-wide constants
// ============================================================

// Navigation items for each role (used in Sidebar)
export const STUDENT_NAV = [
  { label: 'Dashboard',       href: '/student',              icon: 'LayoutDashboard' },
  { label: 'Browse Jobs',     href: '/student/jobs',         icon: 'Briefcase'       },
  { label: 'My Applications', href: '/student/applications', icon: 'FileText'        },
  { label: 'Interviews',      href: '/student/interviews',   icon: 'Calendar'        },
  { label: 'Profile',         href: '/student/profile',      icon: 'User'            },
];

export const ADMIN_NAV = [
  { label: 'Dashboard',    href: '/admin',              icon: 'LayoutDashboard' },
  { label: 'Students',     href: '/admin/students',     icon: 'GraduationCap'   },
  { label: 'Companies',    href: '/admin/companies',    icon: 'Building2'       },
  { label: 'Applications', href: '/admin/applications', icon: 'FileText'        },
  { label: 'Interviews',   href: '/admin/interviews',   icon: 'Calendar'        },
  { label: 'Analytics',    href: '/admin/analytics',    icon: 'BarChart3'       },
];

export const COMPANY_NAV = [
  { label: 'Dashboard',   href: '/company',             icon: 'LayoutDashboard' },
  { label: 'Job Postings', href: '/company/jobs',       icon: 'Briefcase'       },
  { label: 'Applicants',  href: '/company/applicants',  icon: 'Users'           },
  { label: 'Interviews',  href: '/company/interviews',  icon: 'Calendar'        },
];

// Department options for student registration
export const DEPARTMENTS = [
  'MCA',
  'MBA',
  'B.Tech - Computer Science',
  'B.Tech - Information Technology',
  'B.Tech - Electronics',
  'B.Sc - Computer Science',
  'BCA',
  'Other',
];

// Industry options for companies
export const INDUSTRIES = [
  'Information Technology',
  'Consulting & Technology',
  'Banking & Finance',
  'E-Commerce',
  'Healthcare & Pharma',
  'Manufacturing',
  'Telecommunications',
  'Education & EdTech',
  'Media & Entertainment',
  'Other',
];

// Common skills for multi-select
export const SKILLS_LIST = [
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#',
  'React', 'Next.js', 'Node.js', 'Express.js', 'Angular', 'Vue.js',
  'SQL', 'MySQL', 'PostgreSQL', 'MongoDB', 'Redis',
  'AWS', 'Azure', 'Google Cloud', 'Docker', 'Kubernetes',
  'Git', 'GitHub', 'CI/CD', 'Linux', 'REST APIs', 'GraphQL',
  'Machine Learning', 'Data Science', 'Deep Learning', 'NLP',
  'Figma', 'UI/UX Design', 'Adobe XD',
  'Project Management', 'Communication', 'Leadership', 'Teamwork',
];

// Graduation years
export const GRADUATION_YEARS = [2024, 2025, 2026, 2027, 2028];

// Application status options
export const APPLICATION_STATUSES = [
  { value: 'applied',     label: 'Applied'         },
  { value: 'shortlisted', label: 'Shortlisted'     },
  { value: 'rejected',    label: 'Rejected'        },
  { value: 'selected',    label: 'Selected'        },
  { value: 'offer',       label: 'Offer Received'  },
];

// Interview type options
export const INTERVIEW_TYPES = [
  { value: 'technical',        label: 'Technical Interview'  },
  { value: 'hr',               label: 'HR Interview'         },
  { value: 'group_discussion', label: 'Group Discussion'     },
  { value: 'aptitude',         label: 'Aptitude Test'        },
];

// Job type options
export const JOB_TYPES = [
  { value: 'full-time',  label: 'Full Time'   },
  { value: 'internship', label: 'Internship'  },
  { value: 'part-time',  label: 'Part Time'   },
];

// App metadata
export const APP_NAME = 'PlaceMe';
export const APP_TAGLINE = 'Campus Placement Portal';
export const APP_DESCRIPTION = 'A comprehensive placement management system for students, companies, and administrators.';
