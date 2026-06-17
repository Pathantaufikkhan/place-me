-- ============================================================
-- FIX: roll_number UNIQUE constraint in handle_new_user trigger
-- 
-- Problem: COALESCE(roll_number, '') inserts '' for every student
--          who doesn't provide a roll number. Since roll_number is
--          UNIQUE, only ONE student can have '' — all others fail.
--
-- Fix: NULLIF converts '' → NULL, which is excluded from UNIQUE
--      checks in PostgreSQL (multiple NULLs are allowed).
--
-- Run this in: Supabase Dashboard → SQL Editor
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
      -- NULLIF ensures '' becomes NULL → avoids UNIQUE constraint conflict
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
