import { GraduationCap } from 'lucide-react';
import { ReactNode } from 'react';

/**
 * Layout for all auth pages (login, register).
 * Provides a centered card with branding on the side.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left panel - Branding */}
      <div className="hidden lg:flex flex-col items-center justify-center animated-gradient p-12 relative overflow-hidden">
        {/* Decorative circles */}
        <div className="absolute top-10 right-10 w-32 h-32 bg-white/10 rounded-full" />
        <div className="absolute bottom-20 left-10 w-48 h-48 bg-white/5 rounded-full" />
        <div className="absolute top-1/2 right-0 w-24 h-24 bg-white/10 rounded-full -translate-y-1/2" />

        <div className="relative z-10 text-center text-white">
          <div className="flex items-center justify-center gap-3 mb-8">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
              <GraduationCap className="w-7 h-7 text-white" />
            </div>
            <span className="text-2xl font-bold">PlaceMe</span>
          </div>

          <h1 className="text-4xl font-bold mb-4 leading-tight">
            Your Gateway to<br />Dream Placements
          </h1>
          <p className="text-white/75 text-lg max-w-sm leading-relaxed">
            Connecting students with top companies through a smart, modern placement management platform.
          </p>

          {/* Floating stats */}
          <div className="mt-12 grid grid-cols-2 gap-4 max-w-xs mx-auto">
            {[
              { value: '500+', label: 'Students Placed' },
              { value: '80+',  label: 'Companies'       },
              { value: '95%',  label: 'Success Rate'    },
              { value: '₹8L+', label: 'Avg. Package'    },
            ].map((s) => (
              <div key={s.label} className="bg-white/15 backdrop-blur-sm rounded-xl p-4 border border-white/20">
                <div className="text-xl font-bold">{s.value}</div>
                <div className="text-xs text-white/70 mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel - Auth Form */}
      <div className="flex items-center justify-center p-6 lg:p-12 bg-background">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-8 h-8 rounded-lg animated-gradient flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl gradient-text">PlaceMe</span>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
