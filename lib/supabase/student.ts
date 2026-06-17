import { SupabaseClient, User } from '@supabase/supabase-js';

/**
 * Retrieves a student's detail profile or creates a new one if it doesn't exist.
 * This acts as a robust client-side and server-side fallback trigger if the
 * database trigger fails or was not configured.
 */
export async function getOrCreateStudentProfile(supabase: SupabaseClient, user: User) {
  // 1. Try to fetch existing student profile first
  const { data: student } = await supabase
    .from('students')
    .select('*')
    .eq('profile_id', user.id)
    .maybeSingle();

  // Record already exists (created by DB trigger on signup) — return it
  if (student) return student;

  // 2. Record missing (trigger may have failed) — attempt to create it
  const { data: authData } = await supabase.auth.getUser();
  const authUser = authData?.user || user;

  let insertError = null;
  const { error: initialInsertError } = await supabase
    .from('students')
    .upsert(
      {
        profile_id:  user.id,
        // Use null instead of '' to avoid UNIQUE constraint conflicts on empty roll_number
        roll_number: authUser.user_metadata?.roll_number || null,
        department:  authUser.user_metadata?.department  || '',
        cgpa:        0,
      },
      { onConflict: 'profile_id', ignoreDuplicates: true }
    );

  if (initialInsertError) {
    // If it's a unique constraint violation on roll_number (code 23505), retry with null roll_number
    if (
      initialInsertError.code === '23505' &&
      (initialInsertError.message?.includes('roll_number') || initialInsertError.details?.includes('roll_number'))
    ) {
      const { error: retryError } = await supabase
        .from('students')
        .upsert(
          {
            profile_id:  user.id,
            roll_number: null, // Fallback to null to let the user update it later
            department:  authUser.user_metadata?.department  || '',
            cgpa:        0,
          },
          { onConflict: 'profile_id', ignoreDuplicates: true }
        );
      insertError = retryError;
    } else {
      insertError = initialInsertError;
    }
  }

  if (insertError) {
    // Log with full details so the actual error is visible (not just `{}`)
    console.error('Failed to create fallback student record:', {
      message: insertError.message,
      code:    insertError.code,
      details: insertError.details,
      hint:    insertError.hint,
    });
  }

  // IMPORTANT: upsert with ignoreDuplicates:true always returns null data — even on success.
  // Always do a final select to fetch the real row (whether just created or already existing).
  const { data: finalStudent } = await supabase
    .from('students')
    .select('*')
    .eq('profile_id', user.id)
    .maybeSingle();

  return finalStudent || null;
}
