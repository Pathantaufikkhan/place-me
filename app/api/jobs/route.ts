import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

/** GET /api/jobs — Fetch all open jobs with company info */
export async function GET(request: Request) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);

  const status   = searchParams.get('status')   ?? 'open';
  const company  = searchParams.get('company_id');
  const limit    = Number(searchParams.get('limit') ?? 50);

  let query = supabase
    .from('jobs')
    .select('*, companies(name, industry, logo_url)')
    .eq('status', status)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (company) query = query.eq('company_id', company);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ jobs: data });
}

/** HTML email template for job matching alert */
function buildJobMatchEmailHTML(
  studentName: string,
  jobTitle: string,
  companyName: string,
  location: string,
  minCgpa: number,
  skills: string[]
): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>New Job Match for You!</title>
</head>
<body style="margin:0;padding:0;background-color:#0f172a;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="100%" style="max-width:520px;background:#1e293b;border-radius:16px;overflow:hidden;border:1px solid #334155;">
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#10b981,#3b82f6);padding:32px 40px;text-align:center;">
              <div style="font-size:28px;font-weight:800;color:#fff;letter-spacing:-0.5px;">
                🎯 Job Match Alert!
              </div>
              <div style="color:#e0f2fe;font-size:14px;margin-top:6px;">PlaceMe Placement Assistant</div>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:40px;">
              <p style="color:#94a3b8;font-size:15px;margin:0 0 8px;">Hello <strong style="color:#e2e8f0;">${studentName}</strong>,</p>
              <p style="color:#94a3b8;font-size:14px;margin:0 0 24px;line-height:1.6;">
                We found a new job posting on PlaceMe that is a <strong>high match</strong> for your profile and skills!
              </p>

              <!-- Job Details Card -->
              <div style="background:#0f172a;border:1px solid #334155;border-radius:12px;padding:24px;margin-bottom:28px;">
                <h3 style="color:#e2e8f0;font-size:18px;margin:0 0 4px;font-weight:700;">${jobTitle}</h3>
                <p style="color:#10b981;font-size:14px;margin:0 0 16px;font-weight:600;">at ${companyName}</p>
                
                <table width="100%" style="border-collapse:collapse;font-size:13px;color:#94a3b8;">
                  <tr>
                    <td style="padding:4px 0;font-weight:600;color:#64748b;" width="35%">Location:</td>
                    <td style="padding:4px 0;color:#e2e8f0;">${location || 'Remote'}</td>
                  </tr>
                  <tr>
                    <td style="padding:4px 0;font-weight:600;color:#64748b;">Min CGPA Req:</td>
                    <td style="padding:4px 0;color:#e2e8f0;">${minCgpa ? minCgpa : 'No limit'}</td>
                  </tr>
                  <tr>
                    <td style="padding:4px 0;font-weight:600;color:#64748b;vertical-align:top;">Required Skills:</td>
                    <td style="padding:4px 0;color:#e2e8f0;">
                      ${skills.map(s => `<span style="display:inline-block;background:#1e293b;border:1px solid #475569;color:#3b82f6;border-radius:4px;padding:2px 6px;margin:2px;font-size:11px;">${s}</span>`).join('')}
                    </td>
                  </tr>
                </table>
              </div>

              <!-- CTA Button -->
              <div style="text-align:center;margin-bottom:24px;">
                <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/student/jobs" 
                   style="display:inline-block;background:#3b82f6;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600;font-size:14px;box-shadow:0 4px 6px -1px rgba(0,0,0,0.1);">
                  View and Apply Now
                </a>
              </div>

              <p style="color:#64748b;font-size:12px;text-align:center;margin:0;">
                You received this because your skills match the requirements of this job posting.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#0f172a;padding:20px 40px;text-align:center;border-top:1px solid #1e293b;">
              <p style="color:#475569;font-size:12px;margin:0;">
                PlaceMe — Campus Placement Portal
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/** Send in-app and email match notifications to students */
async function handleNewJobNotifications(supabase: any, job: any, companyName: string) {
  try {
    // 1. Fetch all students with profiles
    const { data: students, error: fetchErr } = await supabase
      .from('students')
      .select('id, profile_id, cgpa, skills, profiles:profile_id(email, full_name)');

    if (fetchErr || !students || students.length === 0) {
      console.error('Failed to fetch students for job alerts:', fetchErr);
      return;
    }

    // 2. Create in-app notifications for all students
    const inAppNotifications = students.map((s: any) => ({
      user_id: s.profile_id,
      title: '💼 New Job Posted!',
      message: `${companyName} has posted a new job: ${job.title}.`,
      type: 'system',
    }));

    const { error: notifyErr } = await supabase
      .from('notifications')
      .insert(inAppNotifications);

    if (notifyErr) {
      console.error('Failed to save in-app notifications:', notifyErr);
    }

    // 3. Filter high-matching students for Gmail alerts
    const jobSkills = (job.skills_required || []) as string[];
    const minCgpa = Number(job.min_cgpa || 0);

    const matchingStudents = students.filter((s: any) => {
      // Check CGPA
      if (s.cgpa !== null && s.cgpa !== undefined && s.cgpa < minCgpa) {
        return false;
      }

      // Check skill overlap (match at least 1 skill if skills are required)
      if (jobSkills.length > 0) {
        const studentSkills = (s.skills || []) as string[];
        const hasSkillOverlap = jobSkills.some(js => 
          studentSkills.some(ss => ss.toLowerCase() === js.toLowerCase())
        );
        if (!hasSkillOverlap) return false;
      }

      return true;
    });

    if (matchingStudents.length === 0) return;

    // Send emails using nodemailer SMTP
    const transporter = nodemailer.createTransport({
      host:   process.env.SMTP_HOST   || 'smtp.gmail.com',
      port:   Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    // Send email match notifications to matching students in the background
    await Promise.all(
      matchingStudents.map(async (s: any) => {
        try {
          const profile = s.profiles as any;
          if (!profile || !profile.email) return;

          const emailHtml = buildJobMatchEmailHTML(
            profile.full_name || 'Student',
            job.title,
            companyName,
            job.location || 'Remote',
            job.min_cgpa,
            job.skills_required || []
          );

          await transporter.sendMail({
            from:    `"PlaceMe Campus Portal" <${process.env.SMTP_USER}>`,
            to:      profile.email,
            subject: `🎯 New Job Match: ${job.title} at ${companyName}`,
            html:    emailHtml,
            text:    `Hello ${profile.full_name || 'Student'},\n\nWe found a new job posting on PlaceMe that matches your skills:\n\n${job.title} at ${companyName}\nLocation: ${job.location || 'Remote'}\nMin CGPA: ${job.min_cgpa}\nRequired Skills: ${(job.skills_required || []).join(', ')}\n\nApply now at: http://localhost:3000/student/jobs\n\n— PlaceMe Team`,
          });
        } catch (emailErr) {
          console.error(`Failed to send job match email to profile ${s.profile_id}:`, emailErr);
        }
      })
    );
  } catch (err) {
    console.error('Error handling new job notifications:', err);
  }
}

/** POST /api/jobs — Create a new job posting */
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();

  // Get company ID and name from user profile
  const { data: company } = await supabase
    .from('companies')
    .select('id, name')
    .eq('profile_id', user.id)
    .single();

  if (!company) return NextResponse.json({ error: 'Company not found' }, { status: 404 });

  const { data, error } = await supabase.from('jobs').insert({
    ...body,
    company_id: company.id,
    status:     'open',
  }).select().single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  // Fire notifications in the background (does not block POST response success)
  handleNewJobNotifications(supabase, data, company.name).catch((err) => {
    console.error('Background notification dispatch failed:', err);
  });

  return NextResponse.json({ job: data }, { status: 201 });
}
