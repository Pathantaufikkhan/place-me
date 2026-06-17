# PlaceMe — Setup Guide

Complete step-by-step setup instructions for MCA students running this project locally.

---

## Prerequisites

Make sure the following are installed on your machine:

| Tool | Version | Download |
|------|---------|----------|
| Node.js | v18+ (v20 recommended) | https://nodejs.org |
| npm | v9+ (comes with Node.js) | - |
| Git | Any | https://git-scm.com |

Verify with:
```bash
node --version
npm --version
git --version
```

---

## Step 1 — Clone / Open the Project

If you received this as a zip, extract it. Otherwise:

```bash
git clone <your-repo-url>
cd pmc
```

---

## Step 2 — Install Dependencies

```bash
npm install
```

This installs all packages listed in `package.json` including Next.js, Supabase, Recharts, etc.

---

## Step 3 — Create a Supabase Project

1. Go to **https://supabase.com** and sign up (free tier is enough)
2. Click **"New Project"**
3. Fill in:
   - **Organization**: Your name or team
   - **Project Name**: `placeme-mca` (or any name)
   - **Database Password**: Create a strong password (save it!)
   - **Region**: Asia South (Mumbai) — closest to India
4. Click **"Create new project"** — wait ~2 minutes for setup

---

## Step 4 — Get Your Supabase Keys

1. In your Supabase project dashboard, click **"Settings"** (gear icon, left sidebar)
2. Click **"API"** in the settings menu
3. Copy the following values:

| Key | Where to Find |
|-----|---------------|
| `NEXT_PUBLIC_SUPABASE_URL` | "Project URL" box |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | "anon" / "public" key |
| `SUPABASE_SERVICE_ROLE_KEY` | "service_role" key *(keep this secret!)* |

---

## Step 5 — Configure Environment Variables

Create a `.env.local` file in the project root:

```bash
# Copy the example file
copy .env.local.example .env.local
```

Then open `.env.local` and replace the placeholder values:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
```

> ⚠️ **Never commit `.env.local` to Git!** It's already in `.gitignore`.

---

## Step 6 — Set Up the Database Schema

1. In your Supabase dashboard, click **"SQL Editor"** (left sidebar)
2. Click **"New Query"**
3. Open the file `supabase/schema.sql` from this project
4. Copy ALL the contents and paste into the SQL Editor
5. Click **"Run"** (or press Ctrl+Enter)

You should see: `Success. No rows returned.`

> This creates all 7 tables: `profiles`, `students`, `companies`, `jobs`, `applications`, `interviews`, `notifications` — along with RLS policies and the auto-profile trigger.

---

## Step 7 — Set Up Storage Buckets (for Resume Upload)

1. In Supabase dashboard, click **"Storage"** (left sidebar)
2. Click **"New Bucket"**
   - Name: `resumes`
   - Public: **OFF** (private, only authenticated users can upload)
   - Click **"Save"**
3. Create another bucket:
   - Name: `avatars`
   - Public: **ON**
   - Click **"Save"**

Then add storage policies:
1. Go to **Storage → resumes → Policies**
2. Click **"New Policy"** → "For full customization"
3. Add:
   ```sql
   -- Allow students to upload their own resume
   CREATE POLICY "Students can upload own resume"
   ON storage.objects FOR INSERT
   WITH CHECK (bucket_id = 'resumes' AND auth.uid()::text = (storage.foldername(name))[1]);

   -- Allow authenticated users to view resumes
   CREATE POLICY "Authenticated users can read resumes"
   ON storage.objects FOR SELECT
   USING (bucket_id = 'resumes' AND auth.role() = 'authenticated');

   -- Allow students to update their own resume
   CREATE POLICY "Students can update own resume"
   ON storage.objects FOR UPDATE
   USING (bucket_id = 'resumes' AND auth.uid()::text = (storage.foldername(name))[1]);
   ```

---

## Step 8 — Create an Admin User

The admin user must be created manually:

1. Go to **Supabase → Authentication → Users**
2. Click **"Invite user"** or **"Create user"**
   - Email: `admin@placeme.edu.in` (or any email)
   - Password: `admin1234` (change this!)
3. Copy the UUID shown for this user
4. Go to **SQL Editor** and run:
   ```sql
   -- Replace <admin-uuid> with the actual UUID from step above
   INSERT INTO public.profiles (id, role, full_name, email)
   VALUES ('<admin-uuid>', 'admin', 'Dr. Rajesh Kumar', 'admin@placeme.edu.in')
   ON CONFLICT (id) DO UPDATE SET role = 'admin';
   ```

---

## Step 9 — Load Sample Data (Optional, for Demo)

1. Open `supabase/seed.sql`
2. Copy the company INSERT statements
3. Run in SQL Editor to add sample companies for demo

---

## Step 10 — Run the Development Server

```bash
npm run dev
```

The app will start at **http://localhost:3000**

Open your browser and navigate to `http://localhost:3000`

---

## Project Structure Quick Reference

```
pmc/
├── app/                    ← Next.js App Router pages
│   ├── (auth)/             ← Login, Register pages
│   ├── (dashboard)/        ← All dashboard pages
│   │   ├── student/        ← Student portal
│   │   ├── admin/          ← Admin portal
│   │   └── company/        ← Company portal
│   ├── api/                ← API route handlers
│   └── page.tsx            ← Landing page
├── components/             ← Reusable React components
├── lib/                    ← Utilities, types, Supabase clients
├── hooks/                  ← Custom React hooks
├── providers/              ← Context providers (Auth, Theme)
├── supabase/               ← SQL schema and seed files
├── .env.local              ← Your environment variables (not in Git)
└── SETUP.md                ← This file
```

---

## Registering Users

### As a Student:
- Go to `http://localhost:3000/register`
- Select **"Student"** tab
- Fill in name, email, roll number, department, password
- Click **"Create Student Account"**

### As a Company:
- Go to `http://localhost:3000/register`
- Select **"Company"** tab
- Fill in company name, HR name, email, industry, password
- Click **"Register Company"**

### As Admin:
- Use the admin account created in Step 8
- Go to `http://localhost:3000/login`
- Select **"Admin"** tab and sign in

---

## Demo Credentials (after running seed.sql)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@placeme.edu.in | admin1234 |
| Student | student@demo.com | demo1234 |
| Company | company@demo.com | demo1234 |

> Note: Create these users via Supabase Auth dashboard and then insert matching profile rows using SQL.

---

## Common Issues

### "supabase is not defined" error
→ Check that `.env.local` exists and has the correct SUPABASE_URL and ANON_KEY

### "relation does not exist" error
→ Run `supabase/schema.sql` in the Supabase SQL Editor (Step 6)

### Login redirects to same page
→ Make sure the profile row exists in the `profiles` table for that user

### Resume upload fails
→ Make sure the `resumes` storage bucket exists and has upload policies (Step 7)

### Dark mode doesn't work
→ Clear your browser cache and localStorage, then refresh

---

## Technologies Used

| Technology | Purpose |
|-----------|---------|
| Next.js 14 (App Router) | React framework with server components |
| TypeScript | Type safety throughout the codebase |
| Tailwind CSS | Utility-first CSS styling |
| Supabase | PostgreSQL database, Auth, and Storage |
| Recharts | Charts and data visualization |
| React Hook Form + Zod | Form handling and validation |
| lucide-react | Icon library |
| next-themes | Dark/light mode switching |
| date-fns | Date formatting utilities |
