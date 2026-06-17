import { SupabaseClient, User } from '@supabase/supabase-js';

export async function getOrCreateCompanyProfile(supabase: SupabaseClient, user: User) {
  // Try to fetch company profile
  const { data: comp } = await supabase
    .from('companies')
    .select('*')
    .eq('profile_id', user.id)
    .maybeSingle();

  if (comp) return comp;

  // If not found, create one from user metadata
  const { data: authData } = await supabase.auth.getUser();
  const authUser = authData?.user;
  if (!authUser) return null;

  const { data: newComp } = await supabase
    .from('companies')
    .insert({
      profile_id: user.id,
      name: authUser.user_metadata?.company_name || 'Company Name',
      hr_name: authUser.user_metadata?.full_name || '',
      hr_email: authUser.email || '',
      industry: authUser.user_metadata?.industry || '',
      website: authUser.user_metadata?.website || '',
    })
    .select('*')
    .maybeSingle();

  return newComp || null;
}
