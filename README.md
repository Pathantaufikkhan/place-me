# PlaceMe — Campus Placement Portal

> MCA Final Year Group Project | Next.js + TypeScript + Supabase

A comprehensive, full-stack campus placement management system that connects **students**, **companies**, and **administrators** through a modern, role-based web platform.

---

## 🚀 Features

### 👨‍🎓 Student Portal
- Register/Login with secure authentication
- Create and edit profile (CGPA, skills, department, social links)
- Upload PDF resume to cloud storage
- Browse and filter job listings
- Apply to jobs with eligibility check (CGPA-based)
- Track application status in real-time (Applied → Shortlisted → Selected → Offer)
- View upcoming interview schedules with meeting links

### 🏢 Company Portal
- Register/Login as a company
- Post job openings with salary, CGPA requirements, skills
- View and filter applicants
- Shortlist/reject/select candidates
- Schedule multi-round interviews (Technical, HR, GD, Aptitude)
- Update interview results

### 🛡️ Admin Portal
- Full overview dashboard with placement statistics
- Manage all students (search, filter, mark as placed)
- Add/edit/delete companies
- Review and update all applications
- Schedule interviews for any shortlisted student
- Analytics dashboard with charts:
  - Placement by department (Bar chart)
  - Application status distribution (Pie chart)
  - Monthly applications trend (Line chart)
  - Top recruiting companies (Horizontal bar)

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Database | Supabase (PostgreSQL) |
| Authentication | Supabase Auth (JWT) |
| File Storage | Supabase Storage |
| Charts | Recharts |
| Forms | React Hook Form + Zod |
| Icons | Lucide React |
| Theme | next-themes (Dark/Light) |
| Deployment | Vercel |

---

## 📁 Project Structure

```
pmc/
├── app/
│   ├── (auth)/           # Login & Register pages
│   ├── (dashboard)/      # All role-based dashboard pages
│   │   ├── student/      # Student: Dashboard, Jobs, Applications, Interviews, Profile
│   │   ├── admin/        # Admin: Dashboard, Students, Companies, Applications, Interviews, Analytics
│   │   └── company/      # Company: Dashboard, Jobs, Applicants, Interviews
│   ├── api/              # REST API routes
│   └── page.tsx          # Landing page
├── components/           # Reusable UI components
├── lib/                  # Types, utils, Supabase clients, constants
├── hooks/                # useAuth hook
├── providers/            # ThemeProvider
├── supabase/             # schema.sql, seed.sql
├── SETUP.md              # Local setup guide
└── DEPLOYMENT.md         # Vercel deployment guide
```

---

## ⚡ Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
copy .env.local.example .env.local
# Edit .env.local with your Supabase credentials

# 3. Set up database
# Run supabase/schema.sql in Supabase SQL Editor

# 4. Start development server
npm run dev
```

👉 **Full instructions in [SETUP.md](./SETUP.md)**

---

## 🗄️ Database Schema

| Table | Purpose |
|-------|---------|
| `profiles` | Extended user info for all roles |
| `students` | Student academic and contact data |
| `companies` | Company and HR contact info |
| `jobs` | Job postings by companies |
| `applications` | Student applications with status |
| `interviews` | Interview rounds and scheduling |
| `notifications` | In-app notifications |

---

## 🌐 Deployment

See **[DEPLOYMENT.md](./DEPLOYMENT.md)** for Vercel deployment instructions.

---

## 👥 Group Project Members

| Name | Roll Number | Contribution |
|------|-------------|--------------|
| Member 1 | | Frontend (Student Module) |
| Member 2 | | Backend (Database & API) |
| Member 3 | | Admin Module |
| Member 4 | | Company Module + Analytics |

> Update the table above with your actual team members.

---

## 📄 License

This project is developed for MCA academic purposes at [Your College Name].

Built with ❤️ using Next.js and Supabase.
