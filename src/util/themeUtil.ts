import { createContextId } from '@qwik.dev/core';
export type ThemeName = keyof typeof themes | 'auto';

const darkTheme = {
  '--lum-depth': '0',
  '--color-bg': 'hsl(270deg, 24%, 6%)',
  '--color-lum-gradient': 'hsl(270deg, 28%, 4%)',
  '--color-nav-bg': 'hsl(270deg, 24%, 8% / 80%)',
  '--color-green': 'var(--color-green-800)',
  '--color-red': 'var(--color-red-800)',
  '--color-orange': 'var(--color-orange-800)',
  '--color-yellow': 'var(--color-yellow-800)',
  '--color-blue': 'var(--color-violet-700)',
  '--color-violet': 'var(--color-violet-700)',
  '--color-pink': 'var(--color-pink-800)',
  '--color-purple': 'var(--color-purple-700)',
  '--color-cyan': 'var(--color-cyan-800)',
  '--color-lime': 'var(--color-lime-800)',
  '--color-teal': 'var(--color-teal-800)',
  '--color-lum-border': 'hsl(270deg, 30%, 80% / 45%)',
  '--color-lum-card-bg': 'hsl(270deg, 20%, 10%)',
  '--color-lum-input-bg': 'hsl(270deg, 18%, 14%)',
  '--color-lum-input-hover-bg': 'hsl(270deg, 16%, 19%)',
  '--color-lum-accent': 'var(--color-violet-500)',
  '--color-lum-text': 'hsl(270deg, 20%, 94%)',
  '--color-lum-text-secondary': 'hsl(270deg, 8%, 66%)',
};

const lightTheme = {
  ...darkTheme,
  '--color-bg': 'hsl(270deg, 30%, 97%)',
  '--color-lum-gradient': 'hsl(270deg, 30%, 94%)',
  '--color-nav-bg': 'hsl(270deg, 30%, 99% / 80%)',
  '--color-green': 'var(--color-green-400)',
  '--color-red': 'var(--color-red-400)',
  '--color-orange': 'var(--color-orange-400)',
  '--color-yellow': 'var(--color-yellow-400)',
  '--color-blue': 'var(--color-violet-400)',
  '--color-violet': 'var(--color-violet-400)',
  '--color-pink': 'var(--color-pink-400)',
  '--color-purple': 'var(--color-purple-400)',
  '--color-cyan': 'var(--color-cyan-400)',
  '--color-lime': 'var(--color-lime-400)',
  '--color-teal': 'var(--color-teal-400)',
  '--color-lum-border': 'hsl(270deg, 30%, 85%)',
  '--color-lum-card-bg': 'hsl(0deg, 0%, 100%)',
  '--color-lum-input-bg': 'hsl(270deg, 30%, 96%)',
  '--color-lum-input-hover-bg': 'hsl(270deg, 30%, 92%)',
  '--color-lum-accent': 'var(--color-violet-600)',
  '--color-lum-text': 'hsl(270deg, 30%, 12%)',
  '--color-lum-text-secondary': 'hsl(270deg, 10%, 38%)',
};

export const themes = {
  dark: darkTheme,
  black: {
    ...darkTheme,
    '--color-bg': 'var(--color-black)',
    '--color-nav-bg':
      'color-mix(in oklab, var(--color-black), transparent 30%)',
    '--color-lum-card-bg': 'var(--color-black)',
    '--color-lum-input-bg': 'var(--color-neutral-900)',
    '--color-lum-input-hover-bg': 'var(--color-neutral-800)',
    '--color-lum-accent': 'var(--color-violet-700)',
  },
  simplymc: {
    ...darkTheme,
    '--lum-depth': '0',
    '--color-bg': 'hsl(270deg, 22%, 5%)',
    '--color-nav-bg':
      'color-mix(in oklab, var(--color-violet-900), transparent 80%)',
    '--color-lum-card-bg': 'hsl(270deg, 18%, 12%)',
    '--color-lum-input-bg': 'hsl(270deg, 18%, 12%)',
    '--color-lum-input-hover-bg': 'hsl(270deg, 16%, 21%)',
    '--color-lum-accent':
      'color-mix(in oklab, var(--color-luminescent-400), transparent 20%)',
  },
  light: lightTheme,
};

export interface ThemeContextType {
  currentTheme: ThemeName;
  isDark?: boolean;
  css?: {
    [key: string]: string;
  };
  cssString?: string;
}

export const ThemeContext = createContextId<ThemeContextType>('theme-context');

/**
 * Generate CSS variables string for server-side theme injection
 * This prevents theme flashing by applying theme styles immediately during SSR
 * @param themeName - The theme name to apply
 * @param userAgent - Optional user agent string for auto theme detection
 * @returns CSS variables string to inject into the document
 */
export function getCSSString(themeName: Exclude<ThemeName, 'auto'>): string {
  const css = themes[themeName];

  // Generate CSS custom properties
  const cssString = Object.entries(css)
    .map(([cssVarName, value]) => `${cssVarName}: ${value};`)
    .join('\n    ');

  return cssString;
}

/**
 * Get the effective theme name (resolves 'auto' to actual theme)
 * @param themeName - The theme name (including 'auto')
 * @param userAgent - Optional user agent string for auto theme detection
 * @returns The effective theme name ('dark' or 'light' etc.)
 */
export function getEffectiveTheme(
  themeName: ThemeName
): Exclude<ThemeName, 'auto'> {
  if (themeName === 'auto') {
    // Server-side auto theme detection fallback
    return 'dark'; // Default fallback
  }
  return themeName;
}
