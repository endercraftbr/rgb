/** Origem canônica do site. */
export const SITE_ORIGIN = 'https://rgb.endercraft.com.br';

export function absoluteUrl(path: string): string {
  return `${SITE_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`;
}
