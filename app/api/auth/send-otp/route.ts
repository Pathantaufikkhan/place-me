import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { createClient as createSupabaseAdmin } from '@supabase/supabase-js';
import ws from 'ws';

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
      realtime: {
        transport: ws as any,
      },
    }
  );
}

// ── Generate a 6-digit numeric OTP ──────────────────────────────────────────
function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// ── Nodemailer transporter (Gmail / SMTP) ────────────────────────────────────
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

// ── Styled HTML email template ────────────────────────────────────────────────
function buildEmailHTML(otp: string, name: string): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Your PlaceMe OTP</title>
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
            <td style="padding:40px;">
              <p style="color:#94a3b8;font-size:15px;margin:0 0 8px;">Hello, <strong style="color:#e2e8f0;">${name}</strong> 👋</p>
              <p style="color:#94a3b8;font-size:14px;margin:0 0 28px;line-height:1.6;">
                Welcome to PlaceMe! Please use the verification code below to complete your student registration.
              </p>

              <!-- OTP Box -->
              <div style="background:#0f172a;border:2px solid #6366f1;border-radius:12px;padding:28px;text-align:center;margin-bottom:28px;">
                <p style="color:#64748b;font-size:12px;text-transform:uppercase;letter-spacing:2px;margin:0 0 12px;">Your Verification Code</p>
                <div style="font-size:42px;font-weight:900;letter-spacing:14px;color:#818cf8;font-family:'Courier New',monospace;">${otp}</div>
              </div>

              <p style="color:#64748b;font-size:13px;text-align:center;margin:0;">
                ⏱ This code expires in <strong style="color:#94a3b8;">10 minutes</strong>.<br/>
                If you didn't request this, please ignore this email.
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

// ── POST /api/auth/send-otp ──────────────────────────────────────────────────
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, formData } = body;

    if (!email || !formData) {
      return NextResponse.json(
        { error: 'Email and form data are required.' },
        { status: 400 }
      );
    }

    // Basic email format check
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: 'Invalid email address.' }, { status: 400 });
    }

    const otp        = generateOTP();
    const expiresAt  = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // +10 min

    // ── Store OTP in Supabase (upsert by email) ────────────────────────────
    const supabase = getAdminClient();

    // Delete any existing OTP for this email first
    await supabase.from('email_otps').delete().eq('email', email);

    const { error: dbError } = await supabase.from('email_otps').insert({
      email,
      otp,
      form_data:  formData,
      expires_at: expiresAt,
    });

    if (dbError) {
      console.error('DB error storing OTP:', dbError);
      return NextResponse.json(
        { error: 'Failed to create verification code. Please try again.' },
        { status: 500 }
      );
    }

    // ── Send email via Nodemailer ──────────────────────────────────────────
    const transporter = createTransporter();
    const name        = formData.full_name || 'Student';

    await transporter.sendMail({
      from:    `"PlaceMe Campus Portal" <${process.env.SMTP_USER}>`,
      to:      email,
      subject: `${otp} — Your PlaceMe Verification Code`,
      html:    buildEmailHTML(otp, name),
      text:    `Hello ${name},\n\nYour PlaceMe registration OTP is: ${otp}\n\nThis code expires in 10 minutes.\n\nIf you didn't request this, ignore this email.\n\n— PlaceMe Team`,
    });

    return NextResponse.json(
      { success: true, message: 'OTP sent successfully.' },
      { status: 200 }
    );

  } catch (err) {
    console.error('send-otp error:', err);
    return NextResponse.json(
      { error: 'Failed to send OTP. Check server SMTP configuration.' },
      { status: 500 }
    );
  }
}
