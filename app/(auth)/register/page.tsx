'use client';

import { useState, useRef, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import {
  GraduationCap, Building2, Eye, EyeOff, Loader2,
  Mail, CheckCircle2, ArrowLeft, RefreshCw, ShieldCheck,
} from 'lucide-react';
import { DEPARTMENTS, INDUSTRIES } from '@/lib/constants';

// ── Zod schema for student registration ──────────────────────────────────────
const studentSchema = z.object({
  full_name:   z.string().min(2, 'Full name is required'),
  email:       z.string().email('Enter a valid email'),
  password:    z.string().min(8, 'Password must be at least 8 characters'),
  roll_number: z.string().regex(/^\d+$/, 'Roll number must contain only numbers').min(2, 'Roll number is required'),
  department:  z.string().min(1, 'Department is required'),
});

// ── Zod schema for company registration ──────────────────────────────────────
const companySchema = z.object({
  company_name: z.string().min(2, 'Company name is required'),
  hr_name:      z.string().min(2, 'HR name is required'),
  email:        z.string().email('Enter a valid email'),
  password:     z.string().min(8, 'Password must be at least 8 characters'),
  industry:     z.string().min(1, 'Industry is required'),
  website:      z.string().url('Enter a valid website URL').optional().or(z.literal('')),
});

type StudentForm = z.infer<typeof studentSchema>;
type CompanyForm = z.infer<typeof companySchema>;

// ── Step type for student registration flow ───────────────────────────────────
type StudentStep = 'form' | 'otp' | 'success';

export default function RegisterPage() {
  const router   = useRouter();
  const supabase = createClient();

  // ── Shared state ────────────────────────────────────────────────────────────
  const [tab, setTab]                 = useState<'student' | 'company'>('student');
  const [showPass, setShowPass]       = useState(false);
  const [serverError, setServerError] = useState('');

  // ── Student OTP flow state ───────────────────────────────────────────────────
  const [studentStep, setStudentStep]       = useState<StudentStep>('form');
  const [pendingStudentData, setPendingStudentData] = useState<StudentForm | null>(null);
  const [otpDigits, setOtpDigits]           = useState(['', '', '', '', '', '']);
  const [sendingOtp, setSendingOtp]         = useState(false);
  const [verifyingOtp, setVerifyingOtp]     = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  // ── Company state ────────────────────────────────────────────────────────────
  const [companySuccess, setCompanySuccess] = useState(false);

  // Forms
  const studentForm = useForm<StudentForm>({ resolver: zodResolver(studentSchema) });
  const companyForm = useForm<CompanyForm>({ resolver: zodResolver(companySchema) });

  // ── Cooldown timer for resend ─────────────────────────────────────────────
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  // ── OTP digit input handler ───────────────────────────────────────────────
  const handleOtpChange = (index: number, value: string) => {
    // Only allow single digit
    const digit = value.replace(/\D/g, '').slice(-1);
    const next  = [...otpDigits];
    next[index] = digit;
    setOtpDigits(next);
    setServerError('');

    // Auto-advance to next box
    if (digit && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
    if (e.key === 'ArrowLeft' && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
    if (e.key === 'ArrowRight' && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const next = [...otpDigits];
    pasted.split('').forEach((ch, i) => { if (i < 6) next[i] = ch; });
    setOtpDigits(next);
    // Focus last filled box
    const lastIdx = Math.min(pasted.length - 1, 5);
    otpRefs.current[lastIdx]?.focus();
  };

  // ── Send OTP ─────────────────────────────────────────────────────────────
  const sendOtp = async (data: StudentForm) => {
    setSendingOtp(true);
    setServerError('');
    try {
      const res = await fetch('/api/auth/send-otp', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ email: data.email, formData: data }),
      });
      const json = await res.json();

      if (!res.ok) {
        setServerError(json.error || 'Failed to send OTP.');
        return;
      }

      setPendingStudentData(data);
      setOtpDigits(['', '', '', '', '', '']);
      setResendCooldown(60);
      setStudentStep('otp');
      // Auto-focus first OTP box
      setTimeout(() => otpRefs.current[0]?.focus(), 100);
    } catch {
      setServerError('Network error. Please check your connection and try again.');
    } finally {
      setSendingOtp(false);
    }
  };

  // ── Resend OTP ────────────────────────────────────────────────────────────
  const handleResend = async () => {
    if (!pendingStudentData || resendCooldown > 0) return;
    await sendOtp(pendingStudentData);
  };

  // ── Verify OTP and create account ─────────────────────────────────────────
  const handleVerifyOtp = async () => {
    const otp = otpDigits.join('');
    if (otp.length < 6) {
      setServerError('Please enter all 6 digits of the OTP.');
      return;
    }
    if (!pendingStudentData) return;

    setVerifyingOtp(true);
    setServerError('');
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ email: pendingStudentData.email, otp }),
      });
      const json = await res.json();

      if (!res.ok) {
        setServerError(json.error || 'OTP verification failed.');
        return;
      }

      // ── Sign in the newly created user ────────────────────────────────────
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email:    json.user_email,
        password: json.password,
      });

      if (signInError) {
        // Account created but sign-in failed — redirect to login
        setStudentStep('success');
        setTimeout(() => router.push('/login'), 3000);
        return;
      }

      setStudentStep('success');
      setTimeout(() => router.push('/student'), 2000);
    } catch {
      setServerError('Network error. Please try again.');
    } finally {
      setVerifyingOtp(false);
    }
  };

  // ── Handle Company Registration (unchanged) ───────────────────────────────
  const onCompanySubmit = async (data: CompanyForm) => {
    setServerError('');
    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email:    data.email,
        password: data.password,
        options: {
          data: {
            full_name:    data.hr_name,
            role:         'company',
            company_name: data.company_name,
            industry:     data.industry,
            website:      data.website || null,
          },
        },
      });

      if (authError) { setServerError(authError.message); return; }
      if (!authData.user) { setServerError('Registration failed. Try again.'); return; }

      setCompanySuccess(true);
      setTimeout(() => router.push('/company'), 2000);
    } catch {
      setServerError('Something went wrong. Please try again.');
    }
  };

  // ── SUCCESS SCREEN ──────────────────────────────────────────────────────────
  if (studentStep === 'success' || companySuccess) {
    return (
      <div className="text-center animate-fade-in space-y-4">
        <div className="w-20 h-20 rounded-full bg-emerald-500/10 border-2 border-emerald-500/30 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-10 h-10 text-emerald-500" />
        </div>
        <h2 className="text-2xl font-bold">Account Created! 🎉</h2>
        <p className="text-muted-foreground text-sm">
          {studentStep === 'success'
            ? 'Email verified. Redirecting to your dashboard...'
            : 'Company registered! Redirecting...'}
        </p>
        <div className="flex justify-center">
          <div className="h-1.5 w-32 bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-emerald-500 rounded-full animate-[progressBar_2s_linear_forwards]" />
          </div>
        </div>
      </div>
    );
  }

  // ── OTP ENTRY SCREEN ────────────────────────────────────────────────────────
  if (studentStep === 'otp') {
    const otpFilled = otpDigits.every((d) => d !== '');

    return (
      <div className="animate-fade-in">
        {/* Back button */}
        <button
          onClick={() => { setStudentStep('form'); setServerError(''); }}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to registration
        </button>

        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-full bg-indigo-500/10 border-2 border-indigo-500/20 flex items-center justify-center mx-auto mb-4">
            <ShieldCheck className="w-8 h-8 text-indigo-400" />
          </div>
          <h1 className="text-2xl font-bold">Verify your email</h1>
          <p className="text-muted-foreground text-sm mt-2 leading-relaxed">
            We sent a 6-digit code to<br />
            <strong className="text-foreground">{pendingStudentData?.email}</strong>
          </p>
        </div>

        {/* 6-Digit OTP Input */}
        <div className="flex justify-center gap-3 mb-6">
          {otpDigits.map((digit, i) => (
            <input
              key={i}
              ref={(el) => { otpRefs.current[i] = el; }}
              id={`otp-digit-${i}`}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleOtpChange(i, e.target.value)}
              onKeyDown={(e) => handleOtpKeyDown(i, e)}
              onPaste={i === 0 ? handleOtpPaste : undefined}
              className={`w-12 h-14 text-center text-2xl font-bold rounded-xl border-2 bg-background transition-all outline-none
                ${digit
                  ? 'border-indigo-500 text-indigo-400'
                  : 'border-border text-foreground'
                }
                focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20`}
            />
          ))}
        </div>

        {/* Error */}
        {serverError && (
          <div className="mb-4 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm text-center">
            {serverError}
          </div>
        )}

        {/* Verify Button */}
        <button
          id="verify-otp-btn"
          onClick={handleVerifyOtp}
          disabled={verifyingOtp || !otpFilled}
          className="w-full py-3 rounded-xl bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 mb-4"
        >
          {verifyingOtp
            ? <><Loader2 className="w-4 h-4 animate-spin" /> Verifying...</>
            : <><ShieldCheck className="w-4 h-4" /> Verify &amp; Create Account</>
          }
        </button>

        {/* Resend */}
        <div className="text-center">
          {resendCooldown > 0 ? (
            <p className="text-sm text-muted-foreground">
              Resend code in <strong className="text-foreground tabular-nums">{resendCooldown}s</strong>
            </p>
          ) : (
            <button
              onClick={handleResend}
              disabled={sendingOtp}
              className="text-sm text-indigo-400 hover:text-indigo-300 transition-colors flex items-center gap-1.5 mx-auto"
            >
              {sendingOtp
                ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Sending...</>
                : <><RefreshCw className="w-3.5 h-3.5" /> Resend OTP</>
              }
            </button>
          )}
        </div>

        {/* Info note */}
        <p className="text-center text-xs text-muted-foreground mt-6 leading-relaxed">
          Didn&apos;t receive an email? Check your spam folder.<br />
          Code expires in <strong>10 minutes</strong>.
        </p>
      </div>
    );
  }

  // ── REGISTRATION FORM ───────────────────────────────────────────────────────
  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Create your account</h1>
        <p className="text-muted-foreground mt-1 text-sm">Join PlaceMe and start your placement journey</p>
      </div>

      {/* Tab switcher */}
      <div className="flex bg-muted rounded-xl p-1 mb-6 gap-1">
        <button
          type="button"
          onClick={() => { setTab('student'); setServerError(''); }}
          className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all ${
            tab === 'student' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          Student
        </button>
        <button
          type="button"
          onClick={() => { setTab('company'); setServerError(''); }}
          className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all ${
            tab === 'company' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Building2 className="w-4 h-4" />
          Company
        </button>
      </div>

      {/* ── Student Registration Form ── */}
      {tab === 'student' && (
        <form onSubmit={studentForm.handleSubmit(sendOtp)} className="space-y-4">
          {/* OTP info banner */}
          <div className="flex items-start gap-3 p-3 rounded-lg bg-indigo-500/10 border border-indigo-500/20">
            <Mail className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
            <p className="text-xs text-indigo-300 leading-relaxed">
              An OTP will be sent to your email for verification before your account is created.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label htmlFor="student-name" className="block text-sm font-medium mb-1.5">Full Name</label>
              <input
                id="student-name"
                placeholder="Rahul Kumar Sharma"
                {...studentForm.register('full_name')}
                className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
              {studentForm.formState.errors.full_name && (
                <p className="text-destructive text-xs mt-1">{studentForm.formState.errors.full_name.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="student-roll" className="block text-sm font-medium mb-1.5">Roll Number</label>
              <input
                id="student-roll"
                placeholder="2024001"
                inputMode="numeric"
                {...studentForm.register('roll_number')}
                className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
              {studentForm.formState.errors.roll_number && (
                <p className="text-destructive text-xs mt-1">{studentForm.formState.errors.roll_number.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="student-dept" className="block text-sm font-medium mb-1.5">Department</label>
              <select
                id="student-dept"
                {...studentForm.register('department')}
                className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">Select dept.</option>
                {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              {studentForm.formState.errors.department && (
                <p className="text-destructive text-xs mt-1">{studentForm.formState.errors.department.message}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="student-email" className="block text-sm font-medium mb-1.5">Email Address</label>
            <input
              id="student-email"
              type="email"
              placeholder="rahul@college.edu.in"
              autoComplete="email"
              {...studentForm.register('email')}
              className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
            {studentForm.formState.errors.email && (
              <p className="text-destructive text-xs mt-1">{studentForm.formState.errors.email.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="student-password" className="block text-sm font-medium mb-1.5">Password</label>
            <div className="relative">
              <input
                id="student-password"
                type={showPass ? 'text' : 'password'}
                placeholder="Min 8 characters"
                autoComplete="new-password"
                {...studentForm.register('password')}
                className="w-full px-4 py-2.5 pr-11 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {studentForm.formState.errors.password && (
              <p className="text-destructive text-xs mt-1">{studentForm.formState.errors.password.message}</p>
            )}
          </div>

          {serverError && (
            <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm">
              {serverError}
            </div>
          )}

          <button
            id="student-register-btn"
            type="submit"
            disabled={sendingOtp || studentForm.formState.isSubmitting}
            className="w-full py-2.5 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {(sendingOtp || studentForm.formState.isSubmitting)
              ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending OTP...</>
              : <><Mail className="w-4 h-4" /> Send Verification OTP</>
            }
          </button>
        </form>
      )}

      {/* ── Company Registration Form (unchanged) ── */}
      {tab === 'company' && (
        <form onSubmit={companyForm.handleSubmit(onCompanySubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="company-name" className="block text-sm font-medium mb-1.5">Company Name</label>
              <input
                id="company-name"
                placeholder="TCS, Infosys..."
                {...companyForm.register('company_name')}
                className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
              {companyForm.formState.errors.company_name && (
                <p className="text-destructive text-xs mt-1">{companyForm.formState.errors.company_name.message}</p>
              )}
            </div>
            <div>
              <label htmlFor="hr-name" className="block text-sm font-medium mb-1.5">HR Contact Name</label>
              <input
                id="hr-name"
                placeholder="Priya Sharma"
                {...companyForm.register('hr_name')}
                className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
              {companyForm.formState.errors.hr_name && (
                <p className="text-destructive text-xs mt-1">{companyForm.formState.errors.hr_name.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="company-industry" className="block text-sm font-medium mb-1.5">Industry</label>
              <select
                id="company-industry"
                {...companyForm.register('industry')}
                className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">Select industry</option>
                {INDUSTRIES.map((i) => <option key={i} value={i}>{i}</option>)}
              </select>
              {companyForm.formState.errors.industry && (
                <p className="text-destructive text-xs mt-1">{companyForm.formState.errors.industry.message}</p>
              )}
            </div>
            <div>
              <label htmlFor="company-website" className="block text-sm font-medium mb-1.5">Website (optional)</label>
              <input
                id="company-website"
                placeholder="https://company.com"
                {...companyForm.register('website')}
                className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div>
            <label htmlFor="company-email" className="block text-sm font-medium mb-1.5">HR Email</label>
            <input
              id="company-email"
              type="email"
              placeholder="hr@company.com"
              {...companyForm.register('email')}
              className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
            {companyForm.formState.errors.email && (
              <p className="text-destructive text-xs mt-1">{companyForm.formState.errors.email.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="company-password" className="block text-sm font-medium mb-1.5">Password</label>
            <div className="relative">
              <input
                id="company-password"
                type={showPass ? 'text' : 'password'}
                placeholder="Min 8 characters"
                {...companyForm.register('password')}
                className="w-full px-4 py-2.5 pr-11 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {companyForm.formState.errors.password && (
              <p className="text-destructive text-xs mt-1">{companyForm.formState.errors.password.message}</p>
            )}
          </div>

          {serverError && (
            <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm">
              {serverError}
            </div>
          )}

          <button
            id="company-register-btn"
            type="submit"
            disabled={companyForm.formState.isSubmitting}
            className="w-full py-2.5 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {companyForm.formState.isSubmitting
              ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating Account...</>
              : 'Register Company'
            }
          </button>
        </form>
      )}

      <p className="text-center text-sm text-muted-foreground mt-6">
        Already have an account?{' '}
        <Link href="/login" className="text-primary font-medium hover:underline">Sign in</Link>
      </p>
    </div>
  );
}
