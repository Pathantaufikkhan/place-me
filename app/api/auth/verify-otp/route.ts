import { NextResponse } from 'next/server';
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

// Verifies the OTP, creates the Supabase user, and deletes the OTP record.
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, otp } = body;

    if (!email || !otp) {
      return NextResponse.json(
        { error: 'Email and OTP are required.' },
        { status: 400 }
      );
    }

    const supabase = getAdminClient();

    // ── Look up OTP record ───────────────────────────────────────────────────
    const { data: record, error: fetchError } = await supabase
      .from('email_otps')
      .select('*')
      .eq('email', email)
      .single();

    if (fetchError || !record) {
      return NextResponse.json(
        { error: 'No OTP found for this email. Please request a new code.' },
        { status: 404 }
      );
    }

    // ── Check expiry ─────────────────────────────────────────────────────────
    if (new Date() > new Date(record.expires_at)) {
      // Clean up expired record
      await supabase.from('email_otps').delete().eq('id', record.id);
      return NextResponse.json(
        { error: 'This OTP has expired. Please request a new one.' },
        { status: 410 }
      );
    }

    // ── Check OTP match ───────────────────────────────────────────────────────
    if (record.otp !== otp.trim()) {
      return NextResponse.json(
        { error: 'Incorrect OTP. Please check and try again.' },
        { status: 401 }
      );
    }

    // ── OTP is valid — create the Supabase Auth user ──────────────────────────
    const formData = record.form_data as {
      full_name:   string;
      email:       string;
      password:    string;
      roll_number: string;
      department:  string;
    };

    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email:             formData.email,
      password:          formData.password,
      email_confirm:     true, // Auto-confirm since we verified via OTP
      user_metadata: {
        full_name:   formData.full_name,
        role:        'student',
        roll_number: formData.roll_number,
        department:  formData.department,
      },
    });

    if (authError || !authData.user) {
      console.error('Auth user creation error:', authError);
      return NextResponse.json(
        { error: authError?.message || 'Failed to create account. Please try again.' },
        { status: 500 }
      );
    }

    // ── Delete the used OTP record ────────────────────────────────────────────
    await supabase.from('email_otps').delete().eq('id', record.id);

    // ── Sign in the newly created user to get a session ──────────────────────
    // The client will call signInWithPassword separately for session management
    return NextResponse.json(
      {
        success:  true,
        message:  'Account created successfully! Welcome to PlaceMe.',
        user_email: formData.email,
        password:   formData.password, // returned so client can sign in
      },
      { status: 201 }
    );

  } catch (err) {
    console.error('verify-otp error:', err);
    return NextResponse.json(
      { error: 'An unexpected error occurred. Please try again.' },
      { status: 500 }
    );
  }
}
