'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session, AuthChangeEvent } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';
import { Profile, Student, Company } from '@/lib/types';
import { useRouter } from 'next/navigation';

import { getOrCreateStudentProfile } from '@/lib/supabase/student';
import { getOrCreateCompanyProfile } from '@/lib/supabase/company';

// Define what our Auth context will provide to components
interface AuthContextType {
  user:           User | null;
  session:        Session | null;
  profile:        Profile | null;
  studentProfile: Student | null;   // populated when role === 'student'
  companyProfile: Company | null;   // populated when role === 'company'
  loading:        boolean;
  signOut:        () => Promise<void>;
}

// Create the context with a default value
const AuthContext = createContext<AuthContextType>({
  user:           null,
  session:        null,
  profile:        null,
  studentProfile: null,
  companyProfile: null,
  loading:        true,
  signOut:        async () => {},
});

// Instantiate Supabase client once at the module level (browser singleton)
const supabase = createClient();

/**
 * AuthProvider wraps your app and provides auth state to all components.
 * It listens for auth changes (login/logout) and fetches the user's profile.
 *
 * IMPORTANT: getOrCreateStudentProfile / getOrCreateCompanyProfile are called
 * ONLY here — never in page components — to prevent race conditions.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user,           setUser]           = useState<User | null>(null);
  const [session,        setSession]        = useState<Session | null>(null);
  const [profile,        setProfile]        = useState<Profile | null>(null);
  const [studentProfile, setStudentProfile] = useState<Student | null>(null);
  const [companyProfile, setCompanyProfile] = useState<Company | null>(null);
  const [loading,        setLoading]        = useState(true);

  const router = useRouter();

  useEffect(() => {
    /**
     * Fetches the user's profile row and their role-specific record.
     * Called once on mount (from getSession) and again on every auth state change.
     */
    const fetchProfile = async (userId: string, currentUser: User) => {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (data) {
        setProfile(data);

        if (data.role === 'student') {
          // Single authoritative call — no page should call this independently
          const student = await getOrCreateStudentProfile(supabase, currentUser);
          setStudentProfile(student as Student | null);
          setCompanyProfile(null);
        } else if (data.role === 'company') {
          const company = await getOrCreateCompanyProfile(supabase, currentUser);
          setCompanyProfile(company as Company | null);
          setStudentProfile(null);
        } else {
          setStudentProfile(null);
          setCompanyProfile(null);
        }
      } else {
        setProfile(null);
        setStudentProfile(null);
        setCompanyProfile(null);
      }
    };

    // Get initial session when the component mounts
    supabase.auth.getSession().then(async (res: { data: { session: Session | null } }) => {
      const session = res.data.session;
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        await fetchProfile(session.user.id, session.user);
      }
      setLoading(false);
    });

    // Listen for auth state changes (login, logout, token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event: AuthChangeEvent, session: Session | null) => {
        setLoading(true);
        setSession(session);
        setUser(session?.user ?? null);
        if (session?.user) {
          await fetchProfile(session.user.id, session.user);
        } else {
          setProfile(null);
          setStudentProfile(null);
          setCompanyProfile(null);
        }
        setLoading(false);
      }
    );

    // Cleanup subscription when component unmounts
    return () => subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setProfile(null);
    setStudentProfile(null);
    setCompanyProfile(null);
    router.push('/login');
  };

  return (
    <AuthContext.Provider value={{
      user, session, profile, studentProfile, companyProfile, loading, signOut,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Custom hook to use auth state in any component.
 * Example: const { user, profile, studentProfile, signOut } = useAuth();
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}
