'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { GraduationCap, Building2, Shield, Eye, EyeOff, Loader2 } from 'lucide-react';

// ── Zod validation schema ──
const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});
type LoginForm = z.infer<typeof loginSchema>;

// Role tabs for switching between login types
const ROLES = [
  { key: 'student', label: 'Student', icon: GraduationCap, color: 'text-blue-500' },
  { key: 'admin', label: 'Admin', icon: Shield, color: 'text-emerald-500' },
  { key: 'company', label: 'Company', icon: Building2, color: 'text-purple-500' },
] as const;
type RoleKey = typeof ROLES[number]['key'];

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [role, setRole] = useState<RoleKey>('student');
  const [showPass, setShowPass] = useState(false);
  const [serverError, setServerError] = useState('');

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  // Handle login form submission
  const onSubmit = async (data: LoginForm) => {
    setServerError('');
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      });

      if (error) {
        setServerError(error.message);
        return;
      }

      // Redirect based on selected role tab
      const redirects: Record<RoleKey, string> = {
        student: '/student',
        admin: '/admin',
        company: '/company',
      };
      router.push(redirects[role]);
      router.refresh();
    } catch {
      setServerError('Something went wrong. Please try again.');
    }
  };

  const activeRole = ROLES.find((r) => r.key === role)!;

  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-foreground">Welcome back 👋</h1>
        <p className="text-muted-foreground mt-1">Sign in to your PlaceMe account</p>
      </div>

      {/* Role Selector Tabs */}
      <div className="flex bg-muted rounded-xl p-1 mb-6 gap-1" role="tablist">
        {ROLES.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            role="tab"
            aria-selected={role === key}
            onClick={() => { setRole(key); setServerError(''); }}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-sm font-medium transition-all ${role === key
                ? 'bg-background shadow-sm text-foreground'
                : 'text-muted-foreground hover:text-foreground'
              }`}
          >
            <Icon className="w-4 h-4" />
            <span className="hidden sm:inline">{label}</span>
          </button>
        ))}
      </div>

      {/* Login Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Email */}
        <div>
          <label htmlFor="login-email" className="block text-sm font-medium mb-1.5">
            Email Address
          </label>
          <input
            id="login-email"
            type="email"
            placeholder={`${role}@example.com`}
            autoComplete="email"
            {...register('email')}
            className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-shadow"
          />
          {errors.email && (
            <p className="text-destructive text-xs mt-1">{errors.email.message}</p>
          )}
        </div>

        {/* Password */}
        <div>
          <div className="flex justify-between items-center mb-1.5">
            <label htmlFor="login-password" className="block text-sm font-medium">
              Password
            </label>
            <Link href="/forgot-password" className="text-xs text-primary hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={showPass ? 'text' : 'password'}
              placeholder="Enter your password"
              autoComplete="current-password"
              {...register('password')}
              className="w-full px-4 py-2.5 pr-11 rounded-lg border border-input bg-background text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-shadow"
            />
            <button
              type="button"
              onClick={() => setShowPass(!showPass)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label="Toggle password visibility"
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {errors.password && (
            <p className="text-destructive text-xs mt-1">{errors.password.message}</p>
          )}
        </div>

        {/* Server Error */}
        {serverError && (
          <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm">
            {serverError}
          </div>
        )}

        {/* Submit Button */}
        <button
          id="login-submit-btn"
          type="submit"
          disabled={isSubmitting}
          className={`w-full py-2.5 rounded-lg font-semibold text-sm transition-all flex items-center justify-center gap-2 ${activeRole.color.replace('text-', 'bg-').replace('-500', '-600')
            } bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-60`}
        >
          {isSubmitting ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Signing in...</>
          ) : (
            `Sign In as ${activeRole.label}`
          )}
        </button>
      </form>

      {/* Register Link */}
      {role !== 'admin' && (
        <p className="text-center text-sm text-muted-foreground mt-6">
          Don&apos;t have an account?{' '}
          <Link href="/register" className="text-primary font-medium hover:underline">
            Create one free
          </Link>
        </p>
      )}

      {/* Demo credentials hint */}
      {/* <div className="mt-6 p-4 rounded-xl bg-muted/50 border border-border">
        <p className="text-xs text-muted-foreground font-medium mb-2">🔑 Demo Credentials (after seeding DB):</p>
        <p className="text-xs text-muted-foreground">Student: student@demo.com / demo1234</p>
        <p className="text-xs text-muted-foreground">Admin: admin@demo.com / admin1234</p>
        <p className="text-xs text-muted-foreground">Company: company@demo.com / demo1234</p>
      </div> */}
    </div>
  );
}
