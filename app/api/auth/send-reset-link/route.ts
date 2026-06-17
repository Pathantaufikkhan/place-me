import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { createClient as createSupabaseAdmin } from '@supabase/supabase-js';

// Service-role client — bypasses RLS (safe: server-side only)
function getAdminClient() {
  return createSupabaseAdmin(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}

// Nodemailer transporter (Gmail / SMTP)
function createTransporter() {
  return nodemailer.createTransport({
    host:   process.env.SMTP_HOST   || 'smtp.gmail.com',
    port:   Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true', // true for port 465, false for 587
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

// Styled HTML email template
function buildResetEmailHTML(link: string): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Reset Your PlaceMe Password</title>
</head>
<body style="margin:0;padding:0;background-color:#0f172a;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="100%" style="max-width:520px;background:#1e293b;border-radius:16px;overflow:hidden;border:1px solid #334155;">
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#6366f1,#8b5cf6);padding:32px 40px;text-align:center;">
              <div style="font-size:28px;font-weight:800;color:#fff;letter-spacing:-0.5px;">
                🎓 PlaceMe
              </div>
              <div style="color:#e0e7ff;font-size:14px;margin-top:6px;">Campus Placement Portal</div>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:40px;text-align:center;">
              <p style="color:#e2e8f0;font-size:16px;margin:0 0 16px;font-weight:600;">Password Reset Request</p>
              <p style="color:#94a3b8;font-size:14px;margin:0 0 28px;line-height:1.6;">
                We received a request to reset your password. Click the button below to set a new password.
              </p>

              <a href="${link}" style="display:inline-block;background:#6366f1;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;padding:12px 24px;border-radius:8px;margin-bottom:28px;">
                Reset Password
              </a>

              <p style="color:#64748b;font-size:13px;text-align:center;margin:0;">
                If you didn't request this, you can safely ignore this email.<br/>
                Your password will not change until you create a new one.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#0f172a;padding:20px 40px;text-align:center;border-top:1px solid #1e293b;">
              <p style="color:#475569;font-size:12px;margin:0;">
                PlaceMe — MCA Final Year Project &nbsp;|&nbsp; Do not reply to this email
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

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, origin } = body;

    if (!email || !origin) {
      return NextResponse.json({ error: 'Email and origin are required.' }, { status: 400 });
    }

    const supabase = getAdminClient();

    // Generate recovery link
    // We send them to /reset-password directly because admin.generateLink generates a hash-based link (#access_token=...)
    // and the Supabase browser client on /reset-password will automatically parse the hash and set the session!
    const { data, error } = await supabase.auth.admin.generateLink({
      type: 'recovery',
      email,
      options: {
        redirectTo: `${origin}/reset-password`,
      },
    });

    if (error) {
      console.error('generateLink error:', error);
      return NextResponse.json({ error: error.message || 'Failed to generate reset link. Make sure the email is registered.' }, { status: 400 });
    }

    const otp = data.properties.email_otp;
    const customResetLink = `${origin}/reset-password?email=${encodeURIComponent(email)}&token=${otp}`;

    // Send email via Nodemailer (may fail for fake emails)
    try {
      const transporter = createTransporter();
      await transporter.sendMail({
        from:    `"PlaceMe Campus Portal" <${process.env.SMTP_USER}>`,
        to:      'pathant018@gmail.com', // Overridden for admin testing
        subject: `Reset Your PlaceMe Password`,
        html:    buildResetEmailHTML(customResetLink),
        text:    `Hello,\n\nWe received a request to reset your password. Please visit this link to set a new password:\n\n${customResetLink}\n\nIf you didn't request this, ignore this email.\n\n— PlaceMe Team`,
      });
    } catch (mailError) {
      console.warn('Failed to send email (expected for fake emails):', mailError);
    }

    return NextResponse.json({ success: true, message: 'Recovery link generated.', resetLink: customResetLink }, { status: 200 });
  } catch (err) {
    console.error('send-reset-link error:', err);
    return NextResponse.json({ error: 'Failed to send reset link. Check server SMTP configuration.' }, { status: 500 });
  }
}
