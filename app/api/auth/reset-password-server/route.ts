import { NextResponse } from 'next/server';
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

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, token, newPassword } = body;

    if (!email || !token || !newPassword) {
      return NextResponse.json({ error: 'Missing required fields.' }, { status: 400 });
    }

    const supabase = getAdminClient();

    // 1. Verify the OTP to make sure the token is valid for this email
    const { data: verifyData, error: verifyError } = await supabase.auth.verifyOtp({
      email,
      token,
      type: 'recovery',
    });

    if (verifyError || !verifyData.user) {
      return NextResponse.json({ error: verifyError?.message || 'Invalid or expired token.' }, { status: 401 });
    }

    const userId = verifyData.user.id;

    // 2. Update the user's password directly using the Admin API
    const { error: updateError } = await supabase.auth.admin.updateUserById(userId, {
      password: newPassword,
    });

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 422 });
    }

    // Success!
    return NextResponse.json({ success: true, message: 'Password updated successfully.' }, { status: 200 });
  } catch (err: any) {
    console.error('Server-side password reset error:', err);
    return NextResponse.json({ error: 'An unexpected error occurred.' }, { status: 500 });
  }
}
