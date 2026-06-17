'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Mail, ArrowLeft, Loader2 } from 'lucide-react';

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
});
type FormType = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const supabase = createClient();
  const [successLink, setSuccessLink] = useState<string | null>(null);
  const [serverError, setServerError] = useState('');

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormType>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormType) => {
    setServerError('');
    try {
      const response = await fetch('/api/auth/send-reset-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: data.email,
          origin: window.location.origin,
        }),
      });

      const responseData = await response.json().catch(() => ({}));

      if (!response.ok) {
        setServerError(responseData.error || 'Failed to send reset link. Please try again.');
        return;
      }

      setSuccessLink(responseData.resetLink || null);
    } catch {
      setServerError('Something went wrong. Please try again.');
    }
  };

  if (successLink) {
    return (
      <div className="text-center animate-fade-in space-y-4">
        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto text-primary">
          <Mail className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-foreground">Reset Link Generated</h2>
        <div className="bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-900 p-4 rounded-lg text-left">
          <p className="text-amber-800 dark:text-amber-200 text-sm font-medium mb-2">
            Note: Since company emails are simulated, this scenario is only for the company testing environment. Click the link below to reset your password:
          </p>
          <a href={successLink} className="text-primary hover:underline break-all text-sm font-medium">
            {successLink}
          </a>
        </div>
        <div className="pt-4">
          <Link href="/login" className="inline-flex items-center gap-2 text-sm text-primary hover:underline font-medium">
            <ArrowLeft className="w-4 h-4" /> Back to Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Reset your password</h1>
        <p className="text-muted-foreground mt-1 text-sm">Enter your email and we will send you a reset link</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label htmlFor="forgot-email" className="block text-sm font-medium mb-1.5">
            Email Address
          </label>
          <input
            id="forgot-email"
            type="email"
            placeholder="name@example.com"
            autoComplete="email"
            {...register('email')}
            className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-shadow"
          />
          {errors.email && (
            <p className="text-destructive text-xs mt-1">{errors.email.message}</p>
          )}
        </div>

        {serverError && (
          <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm">
            {serverError}
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-2.5 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 disabled:opacity-60 transition-opacity flex items-center justify-center gap-2"
        >
          {isSubmitting ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Sending Link...</>
          ) : (
            'Send Reset Link'
          )}
        </button>
      </form>

      <div className="text-center pt-2">
        <Link href="/login" className="inline-flex items-center gap-2 text-sm text-primary hover:underline font-medium">
          <ArrowLeft className="w-4 h-4" /> Back to Sign In
        </Link>
      </div>
    </div>
  );
}
