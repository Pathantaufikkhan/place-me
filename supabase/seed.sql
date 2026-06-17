-- ============================================================
-- SEED DATA - Sample data for development and demo/viva
-- Run AFTER schema.sql
-- NOTE: These are sample UUIDs for testing only
-- ============================================================

-- ============================================================
-- Sample Admin (create via Supabase Auth Dashboard first, then run this)
-- ============================================================
-- After creating admin user in Auth, insert their profile manually:
-- INSERT INTO public.profiles (id, role, full_name, email)
-- VALUES ('<admin-auth-uuid>', 'admin', 'Dr. Rajesh Kumar', 'admin@placeme.edu.in');

-- ============================================================
-- Sample Company Data (insert after company users are created)
-- ============================================================
-- Example company entries with dummy data for demo purposes:

-- Insert sample companies (run after company auth users are created)
-- These use placeholder UUIDs - replace with actual profile IDs after auth setup

-- ============================================================
-- Sample Job Listings
-- ============================================================
-- The following SQL can be run directly with admin access

-- First insert some demo companies directly (bypassing auth for seed demo)
DO $$
DECLARE
  comp1_profile_id UUID := gen_random_uuid();
  comp2_profile_id UUID := gen_random_uuid();
  comp3_profile_id UUID := gen_random_uuid();
  comp1_id UUID;
  comp2_id UUID;
  comp3_id UUID;
BEGIN

  -- Insert demo profiles for companies (these bypass auth.users, for demo only)
  -- In production, companies must sign up via Auth

  -- ============================================================
  -- DEMO: Direct SQL inserts for viva demonstration
  -- ============================================================

  INSERT INTO public.companies (id, name, industry, description, hr_name, hr_email, website)
  VALUES
    (gen_random_uuid(), 'TCS (Tata Consultancy Services)', 'Information Technology', 'Leading global IT services company with operations in 46 countries.', 'Priya Sharma', 'hr@tcs.com', 'https://www.tcs.com'),
    (gen_random_uuid(), 'Infosys Technologies', 'Information Technology', 'Global leader in next-generation digital services and consulting.', 'Amit Verma', 'hr@infosys.com', 'https://www.infosys.com'),
    (gen_random_uuid(), 'Wipro Limited', 'Information Technology', 'Technology services and consulting company serving clients globally.', 'Sneha Patel', 'hr@wipro.com', 'https://www.wipro.com'),
    (gen_random_uuid(), 'HCL Technologies', 'Information Technology', 'Global technology company that helps enterprises reimagine their businesses.', 'Rahul Singh', 'hr@hcl.com', 'https://www.hcltech.com'),
    (gen_random_uuid(), 'Cognizant Technology', 'Information Technology', 'Multinational technology company that makes business transform.', 'Meera Nair', 'hr@cognizant.com', 'https://www.cognizant.com'),
    (gen_random_uuid(), 'Accenture India', 'Consulting & Technology', 'Global professional services company delivering digital transformation.', 'Vikram Khanna', 'hr@accenture.com', 'https://www.accenture.com')
  ON CONFLICT DO NOTHING;

END $$;

-- ============================================================
-- Sample Notifications (template - insert with real user IDs)
-- ============================================================
-- INSERT INTO public.notifications (user_id, title, message, type)
-- VALUES
--   ('<student-profile-id>', 'Application Shortlisted', 'Congratulations! Your application to TCS has been shortlisted.', 'shortlist'),
--   ('<student-profile-id>', 'Interview Scheduled', 'Your Technical Interview with Infosys is scheduled for Dec 15, 2024.', 'interview'),
--   ('<student-profile-id>', 'New Job Posted', 'Wipro has posted a new Full-Stack Developer position.', 'application');

-- ============================================================
-- Useful Queries for Analytics Demo
-- ============================================================

-- View all students with their application counts:
-- SELECT s.roll_number, p.full_name, s.department, s.cgpa, COUNT(a.id) as applications
-- FROM students s
-- JOIN profiles p ON s.profile_id = p.id
-- LEFT JOIN applications a ON a.student_id = s.id
-- GROUP BY s.id, p.full_name
-- ORDER BY applications DESC;

-- View placement statistics:
-- SELECT
--   COUNT(*) as total_students,
--   COUNT(CASE WHEN is_placed = true THEN 1 END) as placed_students,
--   ROUND(COUNT(CASE WHEN is_placed = true THEN 1 END) * 100.0 / COUNT(*), 2) as placement_rate
-- FROM students;

-- View top companies by applications:
-- SELECT c.name, COUNT(a.id) as total_applications
-- FROM companies c
-- JOIN jobs j ON j.company_id = c.id
-- JOIN applications a ON a.job_id = j.id
-- GROUP BY c.name
-- ORDER BY total_applications DESC
-- LIMIT 5;
