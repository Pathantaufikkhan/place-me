'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import {
  GraduationCap, Building2, Shield, ArrowRight,
  CheckCircle2, BarChart3, Calendar, FileText,
  Briefcase, Users, Star, ChevronRight, Menu, X
} from 'lucide-react';

// ============================================================
// Landing Page — PlaceMe Campus Placement Portal
// ============================================================

export default function LandingPage() {
  const { user, profile, signOut } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  return (
    <div className="min-h-screen bg-background">
      {/* ── Navigation ── */}
      <nav className="fixed top-0 w-full z-50 border-b border-border/40 backdrop-blur-md bg-background/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg animated-gradient flex items-center justify-center">
                <GraduationCap className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-xl gradient-text">PlaceMe</span>
            </div>
            {/* Nav Links - Desktop Only */}
            <div className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
              <a href="#features" className="hover:text-foreground transition-colors">Features</a>
              <a href="#portals"  className="hover:text-foreground transition-colors">Portals</a>
              <a href="#stats"    className="hover:text-foreground transition-colors">Stats</a>
            </div>
            {/* Auth Buttons - Desktop Only */}
            <div className="hidden md:flex items-center gap-3">
              {mounted && user ? (
                <>
                  <Link
                    href={profile?.role === 'admin' ? '/admin' : profile?.role === 'company' ? '/company' : '/student'}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Dashboard
                  </Link>
                  <button
                    onClick={signOut}
                    className="text-sm bg-destructive/10 text-destructive border border-destructive/20 px-4 py-2 rounded-lg hover:bg-destructive/20 transition-colors font-medium cursor-pointer"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/register"
                    className="text-sm bg-primary text-primary-foreground px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors font-medium"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
            {/* Mobile menu button */}
            <div className="flex md:hidden">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors focus:outline-none"
                aria-label="Toggle menu"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu Dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden border-b border-border bg-background/95 backdrop-blur-lg animate-fade-in">
            <div className="px-4 pt-2 pb-6 space-y-4 text-center">
              <div className="flex flex-col gap-3 py-2">
                <a
                  href="#features"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block text-base font-medium text-muted-foreground hover:text-foreground py-2 transition-colors"
                >
                  Features
                </a>
                <a
                  href="#portals"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block text-base font-medium text-muted-foreground hover:text-foreground py-2 transition-colors"
                >
                  Portals
                </a>
                <a
                  href="#stats"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block text-base font-medium text-muted-foreground hover:text-foreground py-2 transition-colors"
                >
                  Stats
                </a>
              </div>
              <div className="border-t border-border/60 pt-4 flex flex-col gap-3">
                {mounted && user ? (
                  <>
                    <Link
                      href={profile?.role === 'admin' ? '/admin' : profile?.role === 'company' ? '/company' : '/student'}
                      onClick={() => setMobileMenuOpen(false)}
                      className="w-full py-2.5 rounded-xl font-semibold text-sm border border-border hover:bg-muted transition-colors block text-center text-foreground"
                    >
                      Go to Dashboard
                    </Link>
                    <button
                      onClick={() => {
                        signOut();
                        setMobileMenuOpen(false);
                      }}
                      className="w-full py-2.5 rounded-xl font-semibold text-sm bg-destructive/10 text-destructive border border-destructive/20 hover:bg-destructive/20 transition-colors cursor-pointer"
                    >
                      Sign Out
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="w-full py-2.5 rounded-xl font-semibold text-sm border border-border hover:bg-muted transition-colors block text-center text-foreground"
                    >
                      Sign In
                    </Link>
                    <Link
                      href="/register"
                      onClick={() => setMobileMenuOpen(false)}
                      className="w-full py-2.5 rounded-xl font-semibold text-sm bg-primary text-primary-foreground hover:bg-primary/90 transition-colors block text-center font-medium"
                    >
                      Get Started
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* ── Hero Section ── */}
      <section className="pt-32 pb-20 px-4 relative overflow-hidden">
        {/* Background gradient blobs */}
        <div className="absolute top-20 left-1/4 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-40 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-5xl mx-auto text-center relative">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary text-sm font-medium px-4 py-1.5 rounded-full mb-6 border border-primary/20">
            <Star className="w-4 h-4" />
            MCA Final Year Project — Placement Management System
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight mb-6 leading-tight">
            Smart Campus
            <span className="gradient-text block">Placement Portal</span>
          </h1>

          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
            Connect students with top companies, streamline placement drives,
            schedule interviews, and track every placement — all in one powerful platform.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            {mounted && user ? (
              <>
                <Link
                  href={profile?.role === 'admin' ? '/admin' : profile?.role === 'company' ? '/company' : '/student'}
                  className="group flex items-center gap-2 bg-primary text-primary-foreground px-8 py-3.5 rounded-xl font-semibold text-base hover:bg-primary/90 transition-all hover:shadow-lg hover:shadow-primary/25"
                >
                  Go to Dashboard
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
                <button
                  onClick={signOut}
                  className="flex items-center gap-2 border border-border px-8 py-3.5 rounded-xl font-semibold text-base hover:bg-muted transition-all cursor-pointer"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/register"
                  className="group flex items-center gap-2 bg-primary text-primary-foreground px-8 py-3.5 rounded-xl font-semibold text-base hover:bg-primary/90 transition-all hover:shadow-lg hover:shadow-primary/25"
                >
                  Start for Free
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
                <Link
                  href="/login"
                  className="flex items-center gap-2 border border-border px-8 py-3.5 rounded-xl font-semibold text-base hover:bg-muted transition-all"
                >
                  Sign In
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* ── Stats Bar ── */}
      <section id="stats" className="py-12 border-y border-border/50 bg-muted/30">
        <div className="max-w-5xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {[
              { value: '500+', label: 'Students Placed'    },
              { value: '80+',  label: 'Partner Companies'  },
              { value: '95%',  label: 'Placement Rate'     },
              { value: '₹8L+', label: 'Average Package'    },
            ].map((stat) => (
              <div key={stat.label} className="animate-fade-in">
                <div className="text-3xl font-bold gradient-text mb-1">{stat.value}</div>
                <div className="text-sm text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Three Portals ── */}
      <section id="portals" className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">Three Powerful Portals</h2>
            <p className="text-muted-foreground text-lg max-w-xl mx-auto">
              One platform, three dedicated experiences — for students, companies, and administrators.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {/* Student Portal */}
            <div className="group relative p-8 rounded-2xl border border-border bg-card card-hover">
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center mb-5">
                <GraduationCap className="w-6 h-6 text-blue-500" />
              </div>
              <h3 className="text-xl font-bold mb-3">Student Portal</h3>
              <p className="text-muted-foreground text-sm mb-5 leading-relaxed">
                Build your profile, upload your resume, browse job openings, apply with one click, and track every application in real-time.
              </p>
              <ul className="space-y-2 text-sm">
                {['Profile & Resume Upload', 'Browse & Apply to Jobs', 'Track Applications', 'View Interview Schedule'].map((f) => (
                  <li key={f} className="flex items-center gap-2 text-muted-foreground">
                    <CheckCircle2 className="w-4 h-4 text-blue-500 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link href="/register" className="mt-6 flex items-center gap-1 text-blue-500 text-sm font-medium hover:gap-2 transition-all">
                Register as Student <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Company Portal */}
            <div className="group relative p-8 rounded-2xl border border-primary/40 bg-card card-hover ring-1 ring-primary/20">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                <span className="bg-primary text-primary-foreground text-xs font-semibold px-3 py-1 rounded-full">Most Used</span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center mb-5">
                <Building2 className="w-6 h-6 text-purple-500" />
              </div>
              <h3 className="text-xl font-bold mb-3">Company Portal</h3>
              <p className="text-muted-foreground text-sm mb-5 leading-relaxed">
                Post job openings, review applicants, shortlist candidates, and schedule multi-round interviews — all from a clean dashboard.
              </p>
              <ul className="space-y-2 text-sm">
                {['Post Job Openings', 'Review Applicants', 'Shortlist Candidates', 'Schedule Interviews'].map((f) => (
                  <li key={f} className="flex items-center gap-2 text-muted-foreground">
                    <CheckCircle2 className="w-4 h-4 text-purple-500 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link href="/register" className="mt-6 flex items-center gap-1 text-purple-500 text-sm font-medium hover:gap-2 transition-all">
                Register Company <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Admin Portal */}
            <div className="group relative p-8 rounded-2xl border border-border bg-card card-hover">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center mb-5">
                <Shield className="w-6 h-6 text-emerald-500" />
              </div>
              <h3 className="text-xl font-bold mb-3">Admin Portal</h3>
              <p className="text-muted-foreground text-sm mb-5 leading-relaxed">
                Oversee the entire placement process — manage students, companies, drives, interviews, and view comprehensive analytics.
              </p>
              <ul className="space-y-2 text-sm">
                {['Manage Students & Companies', 'Coordinate Placement Drives', 'Approve Applications', 'Analytics & Reports'].map((f) => (
                  <li key={f} className="flex items-center gap-2 text-muted-foreground">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link href="/login" className="mt-6 flex items-center gap-1 text-emerald-500 text-sm font-medium hover:gap-2 transition-all">
                Admin Login <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Features Grid ── */}
      <section id="features" className="py-20 px-4 bg-muted/20">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">Everything You Need</h2>
            <p className="text-muted-foreground text-lg">Powerful features to manage the complete placement lifecycle</p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { icon: FileText,   color: 'text-blue-500',   bg: 'bg-blue-500/10',   title: 'Resume Management',      desc: 'Upload and manage PDF resumes securely via cloud storage.'         },
              { icon: Briefcase,  color: 'text-purple-500', bg: 'bg-purple-500/10', title: 'Job Listings',           desc: 'Browse and filter jobs by company, salary, CGPA, and type.'       },
              { icon: Calendar,   color: 'text-orange-500', bg: 'bg-orange-500/10', title: 'Interview Scheduling',   desc: 'Schedule multi-round interviews with meeting links or locations.'  },
              { icon: BarChart3,  color: 'text-emerald-500',bg: 'bg-emerald-500/10',title: 'Analytics Dashboard',    desc: 'Visual charts for placement rates, trends, and top recruiters.'    },
              { icon: Users,      color: 'text-pink-500',   bg: 'bg-pink-500/10',   title: 'Student Management',     desc: 'Admin tools to manage and track all registered students.'          },
              { icon: CheckCircle2,color:'text-indigo-500', bg: 'bg-indigo-500/10', title: 'Application Tracking',   desc: 'Real-time status updates from application to offer letter.'        },
            ].map((feature) => (
              <div key={feature.title} className="p-6 rounded-xl border border-border bg-card card-hover">
                <div className={`w-10 h-10 rounded-lg ${feature.bg} flex items-center justify-center mb-4`}>
                  <feature.icon className={`w-5 h-5 ${feature.color}`} />
                </div>
                <h3 className="font-semibold mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Section ── */}
      <section className="py-20 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <div className="p-10 rounded-2xl animated-gradient">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Ready to Get Placed?
            </h2>
            <p className="text-white/80 text-lg mb-8">
              Join hundreds of students who found their dream jobs through PlaceMe.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/register"
                className="bg-white text-primary font-semibold px-8 py-3 rounded-xl hover:bg-white/90 transition-colors"
              >
                Register Now — It&apos;s Free
              </Link>
              <Link
                href="/login"
                className="border-2 border-white/50 text-white font-semibold px-8 py-3 rounded-xl hover:border-white hover:bg-white/10 transition-colors"
              >
                Sign In
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-border py-8 px-4">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded animated-gradient flex items-center justify-center">
              <GraduationCap className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold gradient-text">PlaceMe</span>
          </div>
          <p className="text-sm text-muted-foreground text-center">
            Campus Placement Portal — MCA Final Year Group Project
          </p>
          <p className="text-xs text-muted-foreground">
            Built with Next.js, TypeScript & Supabase
          </p>
        </div>
      </footer>
    </div>
  );
}
