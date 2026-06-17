import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

import { getOrCreateStudentProfile } from '@/lib/supabase/student';

/** GET /api/applications — Fetch applications (filtered by student or company) */
export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const studentId = searchParams.get('student_id');
  const jobId     = searchParams.get('job_id');

  let query = supabase
    .from('applications')
    .select('*, students(profiles(full_name)), jobs(title, companies(name))')
    .order('applied_at', { ascending: false });

  if (studentId) query = query.eq('student_id', studentId);
  if (jobId)     query = query.eq('job_id',     jobId);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ applications: data });
}

/** POST /api/applications — Apply for a job */
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { job_id, cover_letter } = await request.json();
  if (!job_id) return NextResponse.json({ error: 'job_id is required' }, { status: 400 });

  // Get student record
  const student = await getOrCreateStudentProfile(supabase, user);
  if (!student) return NextResponse.json({ error: 'Student profile not found' }, { status: 404 });

  // Fetch target job details
  const { data: targetJob, error: jobErr } = await supabase
    .from('jobs')
    .select('*')
    .eq('id', job_id)
    .maybeSingle();

  if (jobErr || !targetJob) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 });
  }

  // Fetch student's existing accepted/offer applications
  const { data: activeApps, error: activeErr } = await supabase
    .from('applications')
    .select('*, jobs(*)')
    .eq('student_id', student.id)
    .in('status', ['selected', 'offer']);

  if (activeErr) {
    return NextResponse.json({ error: 'Failed to check placement status' }, { status: 500 });
  }

  if (activeApps && activeApps.length > 0) {
    // 1. Check if they have reached the dual-placement limit (2 active jobs)
    if (activeApps.length >= 2) {
      return NextResponse.json({
        error: 'You have reached the maximum placement limit of 2 active jobs.'
      }, { status: 400 });
    }

    // 2. Check if any existing job is Full-Time or Onsite (Any Location)
    const hasFullTimeOrOnsite = activeApps.some((app: any) => {
      const j = app.jobs;
      const isFullTime = j?.job_type === 'full-time';
      const isRemote = j?.location?.toLowerCase().includes('remote');
      return isFullTime || !isRemote;
    });

    if (hasFullTimeOrOnsite) {
      return NextResponse.json({
        error: 'You have secured a Full-Time or Onsite job. Under placement rules, you cannot apply for a second job.'
      }, { status: 400 });
    }

    // 3. Student has exactly 1 active placement, which is either Part-Time or Remote
    const activeJob = activeApps[0].jobs;
    const activeIsPartTime = activeJob?.job_type === 'part-time';
    const activeIsRemote = activeJob?.location?.toLowerCase().includes('remote');

    const targetIsPartTime = targetJob.job_type === 'part-time';
    const targetIsRemote = targetJob.location?.toLowerCase().includes('remote');

    if (activeIsPartTime && !targetIsRemote) {
      return NextResponse.json({
        error: 'Since you are doing a Part-Time job, you are only allowed to apply for Remote jobs.'
      }, { status: 400 });
    }

    if (activeIsRemote && !targetIsPartTime) {
      return NextResponse.json({
        error: 'Since you are doing a Remote job, you are only allowed to apply for Part-Time jobs.'
      }, { status: 400 });
    }
  }

  const { data, error } = await supabase.from('applications').insert({
    student_id:   student.id,
    job_id,
    cover_letter: cover_letter ?? null,
    status:       'applied',
  }).select().single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ application: data }, { status: 201 });
}

/** HTML template for application status changes */
function buildSelectionEmailHTML(
  studentName: string,
  jobTitle: string,
  companyName: string,
  status: 'selected' | 'offer' | 'shortlisted' | 'rejected',
  salaryText: string = ''
): string {
  let headerColor = 'linear-gradient(135deg,#10b981,#059669)'; // Green for success
  let headerText = '🎉 Congratulations!';
  let subText = 'You have been selected!';
  let mainBody = '';

  if (status === 'selected') {
    mainBody = `
      <p style="color:#94a3b8;font-size:15px;margin:0 0 12px;">Dear <strong style="color:#e2e8f0;">${studentName}</strong>,</p>
      <p style="color:#94a3b8;font-size:14px;margin:0 0 20px;line-height:1.6;">
        We are thrilled to inform you that you have been <strong>selected</strong> for the position of <strong>${jobTitle}</strong> at <strong>${companyName}</strong>!
      </p>
      ${salaryText}
      <p style="color:#94a3b8;font-size:14px;margin:0 0 24px;line-height:1.6;">
        Your hard work and dedication have paid off. The placement unit and the company HR will get in touch with you shortly regarding the onboarding process and employment details.
      </p>
    `;
  } else if (status === 'offer') {
    headerColor = 'linear-gradient(135deg,#3b82f6,#2563eb)'; // Blue for offer
    headerText = '✉️ Job Offer Received!';
    subText = 'A formal offer has been extended';
    mainBody = `
      <p style="color:#94a3b8;font-size:15px;margin:0 0 12px;">Dear <strong style="color:#e2e8f0;">${studentName}</strong>,</p>
      <p style="color:#94a3b8;font-size:14px;margin:0 0 20px;line-height:1.6;">
        We are pleased to let you know that <strong>${companyName}</strong> has extended a formal <strong>job offer</strong> for the <strong>${jobTitle}</strong> position.
      </p>
      ${salaryText}
      <p style="color:#94a3b8;font-size:14px;margin:0 0 24px;line-height:1.6;">
        Please log into the student portal to review the offer details, salary package, and submit your response (accept/decline).
      </p>
    `;
  } else if (status === 'shortlisted') {
    headerColor = 'linear-gradient(135deg,#8b5cf6,#6d28d9)'; // Purple for shortlist
    headerText = '📋 Shortlisted!';
    subText = 'Next steps in the recruitment process';
    mainBody = `
      <p style="color:#94a3b8;font-size:15px;margin:0 0 12px;">Dear <strong style="color:#e2e8f0;">${studentName}</strong>,</p>
      <p style="color:#94a3b8;font-size:14px;margin:0 0 20px;line-height:1.6;">
        Your application for the <strong>${jobTitle}</strong> position at <strong>${companyName}</strong> has been **shortlisted**!
      </p>
      <p style="color:#94a3b8;font-size:14px;margin:0 0 24px;line-height:1.6;">
        The company will contact you shortly to schedule interview rounds or online assessments. Please keep an eye on your portal dashboard for updates.
      </p>
    `;
  } else {
    headerColor = 'linear-gradient(135deg,#64748b,#475569)'; // Gray for rejection
    headerText = 'Application Update';
    subText = 'Status update for your application';
    mainBody = `
      <p style="color:#94a3b8;font-size:15px;margin:0 0 12px;">Dear <strong style="color:#e2e8f0;">${studentName}</strong>,</p>
      <p style="color:#94a3b8;font-size:14px;margin:0 0 20px;line-height:1.6;">
        Thank you for your interest in the <strong>${jobTitle}</strong> position at <strong>${companyName}</strong> and for taking the time to apply.
      </p>
      <p style="color:#94a3b8;font-size:14px;margin:0 0 24px;line-height:1.6;">
        Unfortunately, the company has decided to proceed with other candidates whose profiles more closely match their requirements at this time. We wish you all the best in your placement journey!
      </p>
    `;
  }

  const isAccepted = status === 'selected' || status === 'offer' || status === 'shortlisted';

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>${headerText}</title>
</head>
<body style="margin:0;padding:0;background-color:#0f172a;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="100%" style="max-width:520px;background:#1e293b;border-radius:16px;overflow:hidden;border:1px solid #334155;">
          <!-- Header -->
          <tr>
            <td style="background:${headerColor};padding:32px 40px;text-align:center;">
              <div style="font-size:26px;font-weight:800;color:#fff;letter-spacing:-0.5px;">
                ${headerText}
              </div>
              <div style="color:#e2e8f0;font-size:14px;margin-top:6px;">${subText}</div>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:40px;">
              ${mainBody}

              <!-- CTA Button -->
              <div style="text-align:center;margin-bottom:12px;">
                <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/student/applications" 
                   style="display:inline-block;background:${isAccepted ? '#10b981' : '#475569'};color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600;font-size:14px;box-shadow:0 4px 6px -1px rgba(0,0,0,0.1);">
                  View Applications
                </a>
              </div>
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

/** Handles dispatching dashboard and email alerts upon status update */
async function handleStatusUpdateNotifications(supabase: any, id: string, status: 'selected' | 'offer' | 'shortlisted' | 'rejected') {
  try {
    const { data: appDetails } = await supabase
      .from('applications')
      .select(`
        id,
        student_id,
        students (
          profile_id,
          profiles (
            email,
            full_name
          )
        ),
        jobs (
          id,
          title,
          salary_min,
          openings,
          companies (
            name
          )
        )
      `)
      .eq('id', id)
      .single();

    if (!appDetails) return;

    const student = appDetails.students as any;
    const profile = student?.profiles as any;
    const job = appDetails.jobs as any;
    const company = job?.companies as any;

    if (profile && profile.email) {
      let title = 'Application Update';
      let message = `Your application for ${job?.title} at ${company?.name} has been updated to ${status}.`;
      let emailSubject = `Application Update: ${job?.title} at ${company?.name}`;
      let emailHtml = '';
      let salaryText = '';

      // If selection/offer status is chosen, calculate the salary & hike percentage details
      if (status === 'offer' || status === 'selected') {
        const salaryMin = job?.salary_min || 0;

        // Fetch other accepted offers/placements for this student (excluding current app)
        const { data: otherOffers } = await supabase
          .from('applications')
          .select('id, jobs ( salary_min )')
          .eq('student_id', appDetails.student_id)
          .in('status', ['selected', 'offer'])
          .neq('id', id);

        const prevSalaries = otherOffers?.map((o: any) => o.jobs?.salary_min || 0).filter(Boolean) || [];
        const maxPrevSalary = prevSalaries.length > 0 ? Math.max(...prevSalaries) : 0;

        let hikeText = 'Initial placement offer';
        if (maxPrevSalary > 0 && salaryMin > maxPrevSalary) {
          const hikePercent = ((salaryMin - maxPrevSalary) / maxPrevSalary) * 100;
          hikeText = `${hikePercent.toFixed(1)}% hike over your previous offer (${maxPrevSalary} LPA)`;
        } else if (maxPrevSalary > 0) {
          hikeText = `Same or lower than your previous offer (${maxPrevSalary} LPA)`;
        }

        salaryText = `
          <div style="background:#0f172a;border-left:4px solid #10b981;padding:16px;margin:20px 0;border-radius:0 8px 8px 0;border-top:1px solid #334155;border-right:1px solid #334155;border-bottom:1px solid #334155;">
            <p style="margin:0 0 6px;color:#94a3b8;font-size:11px;text-transform:uppercase;letter-spacing:1px;font-weight:600;">Offer Compensation Details</p>
            <p style="margin:0;color:#e2e8f0;font-size:16px;font-weight:bold;">Minimum Salary: <span style="color:#10b981;">${salaryMin} LPA</span></p>
            <p style="margin:6px 0 0;color:#64748b;font-size:12px;">Hike Status: <span style="color:#3b82f6;font-weight:600;">${hikeText}</span></p>
          </div>
        `;
        
        // Append details to in-app notification message
        message = `Congratulations! You have been ${status === 'selected' ? 'selected' : 'given an offer'} for ${job?.title} at ${company?.name}. Minimum Salary: ${salaryMin} LPA (${hikeText}).`;

        // Automatically mark student as placed in students table
        await supabase
          .from('students')
          .update({ is_placed: true })
          .eq('id', appDetails.student_id);

        // Check if job openings are fulfilled
        try {
          const { count: filledCount } = await supabase
            .from('applications')
            .select('id', { count: 'exact', head: true })
            .eq('job_id', job?.id)
            .in('status', ['selected', 'offer']);

          const totalOpenings = job?.openings || 1;
          if (filledCount !== null && filledCount >= totalOpenings) {
            // Auto-close the job posting
            await supabase
              .from('jobs')
              .update({ status: 'closed', updated_at: new Date().toISOString() })
              .eq('id', job?.id);

            // Fetch other pending applications (applied, shortlisted) for this job
            const { data: pendingApps } = await supabase
              .from('applications')
              .select('*, students(profile_id, profiles(email, full_name))')
              .eq('job_id', job?.id)
              .in('status', ['applied', 'shortlisted']);

            if (pendingApps && pendingApps.length > 0) {
              for (const pendingApp of pendingApps) {
                // Reject pending applications
                await supabase
                  .from('applications')
                  .update({ status: 'rejected', updated_at: new Date().toISOString() })
                  .eq('id', pendingApp.id);

                const p = (pendingApp.students as any)?.profiles;
                if (p) {
                  // Notify in-app
                  await supabase.from('notifications').insert({
                    user_id: p.id,
                    title: 'Job Position Closed (Filled)',
                    message: `The position for ${job?.title} at ${company?.name} has been filled. The posting is now closed.`,
                    type: 'application',
                  });

                  // Notify via email
                  try {
                    const transporter = nodemailer.createTransport({
                      host:   process.env.SMTP_HOST   || 'smtp.gmail.com',
                      port:   Number(process.env.SMTP_PORT || 587),
                      secure: process.env.SMTP_SECURE === 'true',
                      auth: {
                        user: process.env.SMTP_USER,
                        pass: process.env.SMTP_PASS,
                      },
                    });
                    
                    await transporter.sendMail({
                      from:    `"PlaceMe Campus Portal" <${process.env.SMTP_USER}>`,
                      to:      p.email,
                      subject: `Job Closed: ${job?.title} at ${company?.name}`,
                      html:    `<p>Dear ${p.full_name || 'Student'},</p><p>Thank you for applying for the <strong>${job?.title}</strong> position at <strong>${company?.name}</strong>.</p><p>We wanted to let you know that the job opening has been fully filled by other candidates and the posting is now closed.</p><p>We wish you all the best in your remaining placement drives!</p><br/>— PlaceMe Team`,
                      text:    `Hello ${p.full_name || 'Student'},\n\nThank you for applying for the ${job?.title} position at ${company?.name}. We wanted to let you know that the job opening has been fully filled by other candidates and the posting is now closed.\n\nWe wish you all the best in your remaining placement drives!\n\n— PlaceMe Team`,
                    });
                  } catch (emailErr) {
                    console.error('Failed to send closure email:', emailErr);
                  }
                }
              }
            }
          }
        } catch (fillErr) {
          console.error('Fulfillment check failed:', fillErr);
        }
      }

      if (status === 'selected') {
        title = '🎉 Selected for Job!';
        emailSubject = `🎉 Congratulations! You are selected for ${job?.title} at ${company?.name}`;
        emailHtml = buildSelectionEmailHTML(profile.full_name || 'Student', job?.title, company?.name, 'selected', salaryText);
      } else if (status === 'offer') {
        title = '✉️ Job Offer Received!';
        emailSubject = `✉️ Job Offer: ${job?.title} at ${company?.name}`;
        emailHtml = buildSelectionEmailHTML(profile.full_name || 'Student', job?.title, company?.name, 'offer', salaryText);
      } else if (status === 'shortlisted') {
        title = '📋 Shortlisted for Job!';
        emailSubject = `📋 Shortlisted: ${job?.title} at ${company?.name}`;
        emailHtml = buildSelectionEmailHTML(profile.full_name || 'Student', job?.title, company?.name, 'shortlisted');
      } else if (status === 'rejected') {
        title = 'Application Status Update';
        emailSubject = `Application Update: ${job?.title} at ${company?.name}`;
        emailHtml = buildSelectionEmailHTML(profile.full_name || 'Student', job?.title, company?.name, 'rejected');
      }

      // Insert dashboard in-app notification
      let notifType = 'application';
      if (status === 'shortlisted') notifType = 'shortlist';
      if (status === 'offer' || status === 'selected') notifType = 'offer';

      await supabase.from('notifications').insert({
        user_id: student.profile_id,
        title,
        message,
        type: notifType,
      });

      // Send Gmail alert
      if (emailHtml) {
        try {
          const transporter = nodemailer.createTransport({
            host:   process.env.SMTP_HOST   || 'smtp.gmail.com',
            port:   Number(process.env.SMTP_PORT || 587),
            secure: process.env.SMTP_SECURE === 'true',
            auth: {
              user: process.env.SMTP_USER,
              pass: process.env.SMTP_PASS,
            },
          });

          await transporter.sendMail({
            from:    `"PlaceMe Campus Portal" <${process.env.SMTP_USER}>`,
            to:      profile.email,
            subject: emailSubject,
            html:    emailHtml,
            text:    message + `\n\nLog in to the portal to view details: http://localhost:3000/student/applications\n\n— PlaceMe Team`,
          });
        } catch (emailErr) {
          console.error('Failed to send status email:', emailErr);
        }
      }
    }
  } catch (err) {
    console.error('Error in status notifications logic:', err);
  }
}

/** PATCH /api/applications — Update application status */
export async function PATCH(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id, status } = await request.json();
  if (!id || !status) return NextResponse.json({ error: 'id and status are required' }, { status: 400 });

  const { data, error } = await supabase
    .from('applications')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  // Fire notifications in background
  handleStatusUpdateNotifications(supabase, id, status).catch((err) => {
    console.error('Background notification dispatch failed:', err);
  });

  return NextResponse.json({ application: data });
}
