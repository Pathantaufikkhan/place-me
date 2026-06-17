import type { Config } from 'tailwindcss';

/**
 * Tailwind v4 Configuration
 *
 * In Tailwind v4, most theme configuration is done in CSS using @theme.
 * See: app/globals.css for color and spacing tokens.
 *
 * This file only needs the content paths for class scanning.
 */
const config: Config = {
  darkMode: 'class',
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './hooks/**/*.{js,ts,jsx,tsx}',
    './providers/**/*.{js,ts,jsx,tsx}',
  ],
};

export default config;
