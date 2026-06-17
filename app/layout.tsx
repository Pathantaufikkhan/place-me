import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/providers/ThemeProvider';
import { AuthProvider } from '@/hooks/useAuth';
import { Toaster } from '@/components/ui/toaster';

// Load the Inter font from Google Fonts (modern and clean)
const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

// SEO metadata for the application
export const metadata: Metadata = {
  title: {
    default: 'PlaceMe — Campus Placement Portal',
    template: '%s | PlaceMe',
  },
  description: 'A comprehensive campus placement management system connecting students, companies, and administrators for seamless placement drives.',
  keywords: ['placement', 'campus recruitment', 'MCA', 'internship', 'jobs', 'placement management'],
};

/**
 * Root layout wraps every page in the app.
 * - ThemeProvider: enables dark/light mode
 * - AuthProvider: provides user session to all components
 * - Toaster: global toast notification display
 */
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning className={inter.variable}>
      <body className="min-h-screen bg-background font-sans antialiased">
        <ThemeProvider>
          <AuthProvider>
            {children}
            <Toaster />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
