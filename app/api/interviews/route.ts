import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

/** HTML email template for interview scheduling alert */
function buildInterviewEmailHTML(
  studentName: string,
  companyName: string,
  jobTitle: string,
  roundNumber: number,
  interviewType: string,
  scheduledAt: string,
  location: string,
  meetingLink: string,
  notes: string
): string {
  const formattedDate = new Date(scheduledAt).toLocaleString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short'
  });

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Interview Scheduled</title>
</head>
<body style="margin:0;padding:0;background-color:#0f172a;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="100%" style="max-width:520px;background:#1e293b;border-radius:16px;overflow:hidden;border:1px solid #334155;">
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#8b5cf6,#6366f1);padding:32px 40px;text-align:center;">
              <div style="font-size:28px;font-weight:800;color:#fff;letter-spacing:-0.5px;">
                📅 Interview Scheduled
              </div>
              <div style="color:#e0e7ff;font-size:14px;margin-top:6px;">PlaceMe Placement Assistant</div>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:40px;">
              <p style="color:#94a3b8;font-size:15px;margin:0 0 8px;">Hello <strong style="color:#e2e8f0;">${studentName}</strong> 👋</p>
              <p style="color:#94a3b8;font-size:14px;margin:0 0 24px;line-height:1.6;">
                Great news! <strong>${companyName}</strong> has scheduled an interview for your application to the <strong>${jobTitle}</strong> position.
              </p>

              <!-- Interview Details Card -->
              <div style="background:#0f172a;border:1px solid #334155;border-radius:12px;padding:24px;margin-bottom:28px;">
                <table width="100%" style="border-collapse:collapse;font-size:13px;color:#94a3b8;">
                  <tr>
                    <td style="padding:6px 0;font-weight:600;color:#64748b;" width="35%">Round:</td>
                    <td style="padding:6px 0;color:#e2e8f0;font-weight:bold;">Round ${roundNumber} (${interviewType.toUpperCase()})</td>
                  </tr>
                  <tr>
                    <td style="padding:6px 0;font-weight:600;color:#64748b;">Date & Time:</td>
                    <td style="padding:6px 0;color:#e2e8f0;">${formattedDate}</td>
                  </tr>
                  <tr>
                    <td style="padding:6px 0;font-weight:600;color:#64748b;">Location:</td>
                    <td style="padding:6px 0;color:#e2e8f0;">${location || 'Online'}</td>
                  </tr>
                  ${meetingLink ? `
                  <tr>
                    <td style="padding:6px 0;font-weight:600;color:#64748b;">Meeting Link:</td>
                    <td style="padding:6px 0;"><a href="${meetingLink}" style="color:#3b82f6;text-decoration:underline;">Join Interview</a></td>
                  </tr>` : ''}
                  ${notes ? `
                  <tr>
                    <td style="padding:6px 0;font-weight:600;color:#64748b;vertical-align:top;">Notes from HR:</td>
                    <td style="padding:6px 0;color:#94a3b8;line-height:1.4;">${notes}</td>
                  </tr>` : ''}
                </table>
              </div>

              <!-- CTA Button -->
              <div style="text-align:center;margin-bottom:24px;">
                <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/student/interviews" 
                   style="display:inline-block;background:#6366f1;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600;font-size:14px;box-shadow:0 4px 6px -1px rgba(0,0,0,0.1);">
                  View Dashboard
                </a>
              </div>

              <p style="color:#64748b;font-size:12px;text-align:center;margin:0;">
                Please make sure to log in early and verify your technical setup before the interview time. Good luck!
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

/** POST /api/interviews — Schedule a student interview and notify them */
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const {
    application_id,
    round_number,
    interview_type,
    scheduled_at,
    location,
    meeting_link,
    notes
  } = body;

  if (!application_id || !scheduled_at) {
    return NextResponse.json({ error: 'application_id and scheduled_at are required' }, { status: 400 });
  }

  // 1. Insert the interview record
  const { data: interview, error: insertError } = await supabase
    .from('interviews')
    .insert({
      application_id,
      round_number: Number(round_number),
      interview_type,
      scheduled_at,
      location,
      meeting_link,
      notes,
      result: 'pending',
    })
    .select()
    .single();

  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 400 });
  }

  // 2. Fetch full student, company and job details to send email and notification
  const { data: appDetails } = await supabase
    .from('applications')
    .select(`
      id,
      students (
        profile_id,
        profiles (
          email,
          full_name
        )
      ),
      jobs (
        title,
        companies (
          name
        )
      )
    `)
    .eq('id', application_id)
    .single();

  if (appDetails) {
    const student = appDetails.students as any;
    const profile = student?.profiles as any;
    const job = appDetails.jobs as any;
    const company = job?.companies as any;

    if (profile && profile.email) {
      // 3. Create in-app notification for the student
      await supabase.from('notifications').insert({
        user_id: student.profile_id,
        title: '📅 Interview Scheduled!',
        message: `${company?.name || 'Company'} has scheduled a Round ${round_number} (${interview_type}) interview for ${job?.title || 'position'}.`,
        type: 'interview',
      });

      // 4. Send Gmail notification via nodemailer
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

        const emailHtml = buildInterviewEmailHTML(
          profile.full_name || 'Student',
          company?.name || 'Company',
          job?.title || 'Job',
          Number(round_number),
          interview_type,
          scheduled_at,
          location,
          meeting_link,
          notes
        );

        await transporter.sendMail({
          from:    `"PlaceMe Campus Portal" <${process.env.SMTP_USER}>`,
          to:      profile.email,
          subject: `📅 Interview Scheduled: ${company?.name || 'Company'} - ${job?.title || 'Job'}`,
          html:    emailHtml,
          text:    `Hello ${profile.full_name || 'Student'},\n\nYour interview has been scheduled by ${company?.name || 'Company'} for the ${job?.title || 'Job'} position.\n\nRound: Round ${round_number} (${interview_type})\nDate & Time: ${new Date(scheduled_at).toLocaleString()}\nLocation: ${location || 'Online'}\nMeeting Link: ${meeting_link || 'None'}\nNotes: ${notes || 'None'}\n\nGood luck!\n\n— PlaceMe Team`,
        });
      } catch (emailErr) {
        console.error('Failed to send interview email:', emailErr);
      }
    }
  }

  return NextResponse.json({ interview }, { status: 201 });
}
