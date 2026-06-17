-- ============================================================
-- PLACEMENT MANAGEMENT SYSTEM - DATABASE SCHEMA
-- Run this entire file in your Supabase SQL Editor
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- TABLE: profiles
-- Extends Supabase auth.users with role and basic info
-- ============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id         UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  role       TEXT NOT NULL CHECK (role IN ('student', 'admin', 'company')),
  full_name  TEXT,
  email      TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TABLE: students
-- Student-specific profile information
-- ============================================================
CREATE TABLE IF NOT EXISTS public.students (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id       UUID REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
  roll_number      TEXT UNIQUE,
  department       TEXT,
  cgpa             DECIMAL(4, 2) CHECK (cgpa >= 0 AND cgpa <= 10),
  skills           TEXT[] DEFAULT '{}',
  resume_url       TEXT,
  graduation_year  INT,
  phone            TEXT,
  address          TEXT,
  linkedin_url     TEXT,
  github_url       TEXT,
  is_placed        BOOLEAN DEFAULT FALSE,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TABLE: companies
-- Company profile information
-- ============================================================
CREATE TABLE IF NOT EXISTS public.companies (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id  UUID REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
  name        TEXT NOT NULL,
  logo_url    TEXT,
  website     TEXT,
  industry    TEXT,
  description TEXT,
  hr_name     TEXT,
  hr_email    TEXT,
  hr_phone    TEXT,
  is_active   BOOLEAN DEFAULT TRUE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TABLE: jobs
-- Job postings by companies
-- ============================================================
CREATE TABLE IF NOT EXISTS public.jobs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id      UUID REFERENCES public.companies(id) ON DELETE CASCADE,
  title           TEXT NOT NULL,
  description     TEXT,
  requirements    TEXT,
  salary_min      INT,
  salary_max      INT,
  location        TEXT,
  job_type        TEXT CHECK (job_type IN ('full-time', 'internship', 'part-time')) DEFAULT 'full-time',
  min_cgpa        DECIMAL(4, 2) DEFAULT 0,
  skills_required TEXT[] DEFAULT '{}',
  deadline        DATE,
  openings        INT DEFAULT 1,
  status          TEXT CHECK (status IN ('open', 'closed')) DEFAULT 'open',
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TABLE: applications
-- Student applications for jobs
-- ============================================================
CREATE TABLE IF NOT EXISTS public.applications (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id   UUID REFERENCES public.students(id) ON DELETE CASCADE,
  job_id       UUID REFERENCES public.jobs(id) ON DELETE CASCADE,
  status       TEXT CHECK (status IN ('applied', 'shortlisted', 'rejected', 'selected', 'offer')) DEFAULT 'applied',
  cover_letter TEXT,
  applied_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(student_id, job_id) -- Prevent duplicate applications
);

-- ============================================================
-- TABLE: interviews
-- Interview rounds for shortlisted students
-- ============================================================
CREATE TABLE IF NOT EXISTS public.interviews (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id   UUID REFERENCES public.applications(id) ON DELETE CASCADE,
  round_number     INT DEFAULT 1,
  interview_type   TEXT CHECK (interview_type IN ('technical', 'hr', 'group_discussion', 'aptitude')) DEFAULT 'technical',
  scheduled_at     TIMESTAMPTZ,
  location         TEXT,
  meeting_link     TEXT,
  result           TEXT CHECK (result IN ('pending', 'passed', 'failed')) DEFAULT 'pending',
  notes            TEXT,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TABLE: notifications
-- In-app notifications for all users
-- ============================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  message    TEXT,
  is_read    BOOLEAN DEFAULT FALSE,
  type       TEXT CHECK (type IN ('application', 'interview', 'offer', 'system', 'shortlist')) DEFAULT 'system',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- These ensure users can only access their own data
-- ============================================================

-- Enable RLS on all tables
ALTER TABLE public.profiles      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companies     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interviews    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Profiles: Users can read all profiles but only update their own
CREATE POLICY "Profiles are viewable by everyone" ON public.profiles FOR SELECT USING (TRUE);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Students: Students can manage their own record, admins and companies can view
CREATE POLICY "Students viewable by authenticated users" ON public.students FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Students can update own record" ON public.students FOR UPDATE USING (
  profile_id = auth.uid()
);
CREATE POLICY "Students can insert own record" ON public.students FOR INSERT WITH CHECK (
  profile_id = auth.uid()
);
CREATE POLICY "Admins can manage all students" ON public.students FOR ALL USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Companies: Companies can manage their own record, everyone can view
CREATE POLICY "Companies viewable by authenticated users" ON public.companies FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Companies can update own record" ON public.companies FOR UPDATE USING (profile_id = auth.uid());
CREATE POLICY "Companies can insert own record" ON public.companies FOR INSERT WITH CHECK (profile_id = auth.uid());
CREATE POLICY "Admins can manage companies" ON public.companies FOR ALL USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Jobs: Everyone authenticated can view open jobs; companies manage their own
CREATE POLICY "Open jobs viewable by all" ON public.jobs FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Companies can manage own jobs" ON public.jobs FOR ALL USING (
  company_id IN (SELECT id FROM public.companies WHERE profile_id = auth.uid())
);
CREATE POLICY "Admins can manage all jobs" ON public.jobs FOR ALL USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Applications: Students see own applications; companies see applications to their jobs
CREATE POLICY "Students see own applications" ON public.applications FOR SELECT USING (
  student_id IN (SELECT id FROM public.students WHERE profile_id = auth.uid())
);
CREATE POLICY "Students can apply" ON public.applications FOR INSERT WITH CHECK (
  student_id IN (SELECT id FROM public.students WHERE profile_id = auth.uid())
);
CREATE POLICY "Companies see applications to their jobs" ON public.applications FOR SELECT USING (
  job_id IN (SELECT id FROM public.jobs WHERE company_id IN (SELECT id FROM public.companies WHERE profile_id = auth.uid()))
);
CREATE POLICY "Companies can update application status" ON public.applications FOR UPDATE USING (
  job_id IN (SELECT id FROM public.jobs WHERE company_id IN (SELECT id FROM public.companies WHERE profile_id = auth.uid()))
);
CREATE POLICY "Admins can manage all applications" ON public.applications FOR ALL USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Interviews: Participants can view their interviews
CREATE POLICY "Students see own interviews" ON public.interviews FOR SELECT USING (
  application_id IN (
    SELECT id FROM public.applications WHERE student_id IN (
      SELECT id FROM public.students WHERE profile_id = auth.uid()
    )
  )
);
CREATE POLICY "Admins and companies can manage interviews" ON public.interviews FOR ALL USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'company'))
);

-- Notifications: Users see only their own notifications
CREATE POLICY "Users see own notifications" ON public.notifications FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users can mark own notifications read" ON public.notifications FOR UPDATE USING (user_id = auth.uid());
CREATE POLICY "System can insert notifications" ON public.notifications FOR INSERT WITH CHECK (TRUE);

-- ============================================================
-- FUNCTION: Handle new user registration
-- Auto-creates a profile row when a new user signs up
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_role TEXT;
BEGIN
  v_role := COALESCE(NEW.raw_user_meta_data->>'role', 'student');

  -- Insert into profiles
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    v_role
  );

  -- Automatically insert into students or companies based on role
  IF v_role = 'student' THEN
    INSERT INTO public.students (profile_id, roll_number, department)
    VALUES (
      NEW.id,
      NULLIF(COALESCE(NEW.raw_user_meta_data->>'roll_number', ''), ''),
      COALESCE(NEW.raw_user_meta_data->>'department', '')
    );
  ELSIF v_role = 'company' THEN
    INSERT INTO public.companies (profile_id, name, hr_name, hr_email, industry, website)
    VALUES (
      NEW.id,
      COALESCE(NEW.raw_user_meta_data->>'company_name', 'Company Name'),
      COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
      NEW.email,
      COALESCE(NEW.raw_user_meta_data->>'industry', ''),
      COALESCE(NEW.raw_user_meta_data->>'website', '')
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger the function on new user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- STORAGE BUCKET SETUP
-- Run this separately or via the Supabase Dashboard
-- ============================================================
-- INSERT INTO storage.buckets (id, name, public) VALUES ('resumes', 'resumes', false);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true);

-- Storage Policies (uncomment and run after creating buckets)
-- CREATE POLICY "Students can upload own resume" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'resumes' AND auth.uid()::text = (storage.foldername(name))[1]);
-- CREATE POLICY "Authenticated users can read resumes" ON storage.objects FOR SELECT USING (bucket_id = 'resumes' AND auth.role() = 'authenticated');
-- CREATE POLICY "Anyone can view avatars" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
-- CREATE POLICY "Users can upload own avatar" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
