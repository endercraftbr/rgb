import { type Cookie } from '@qwik.dev/router';
import { loadPreset } from './rgb/presets';
import {
  animTABDefaults,
  rgbColorDefaultsWithColorMode,
  rgbDefaults,
} from '@birdflop/rgbirdflop';

type names =
  | 'rgb'
  | 'rgbsegments'
  | 'animtab'
  | 'parsed'
  | 'settings';

const getDefaults = (name: names) => {
  switch (name) {
    case 'rgb':
      return rgbDefaults;
    case 'rgbsegments':
      return [rgbColorDefaultsWithColorMode];
    case 'animtab':
      return animTABDefaults;
  }
  return {};
};

export function parseParams(params: Record<string, string>, name: names) {
  const errors: string[] = [];
  const defaults = getDefaults(name);
  const parsedParams: Record<string, unknown> = {};
  const hasDefaults = Object.keys(defaults).length > 0;

  for (const key of Object.keys(params)) {
    try {
      const isSegmentsKey = name === 'rgbsegments' && key === 'segments';
      if (!isSegmentsKey && hasDefaults && !(key in defaults)) continue;

      const defaultValue = defaults[key as keyof typeof defaults];
      let parsedValue: unknown;

      if (defaultValue !== undefined) {
        // We have a default value, use its type
        if (typeof defaultValue === 'object') {
          parsedValue = JSON.parse(params[key]);
        } else if (typeof defaultValue === 'boolean') {
          parsedValue = params[key] === 'true';
        } else if (typeof defaultValue === 'number') {
          if (isNaN(Number(params[key]))) {
            errors.push(`Invalid value found for ${key}: ${params[key]}`);
            continue;
          }
          parsedValue = Number(params[key]);
        } else {
          parsedValue = params[key];
        }
      } else {
        // No default value, detect type from the value
        const val = params[key];
        const isJsonObject =
          isSegmentsKey || val.startsWith('{') || val.startsWith('[');
        const isBoolean = val === 'true' || val === 'false';
        const isNumber = !isNaN(Number(val)) && val.trim() !== '';

        if (isJsonObject) {
          parsedValue = JSON.parse(val);
        } else if (isBoolean) {
          parsedValue = val === 'true';
        } else if (isNumber) {
          parsedValue = Number(val);
        } else {
          parsedValue = val;
        }
      }

      parsedParams[key] = parsedValue;
    } catch (e) {
      parsedParams[key] = undefined;
      errors.push(
        `Error parsing the ${key} value: ${e instanceof Error ? e.message : String(e)}`
      );
    }
  }
  return {
    params: parsedParams,
    errors,
  };
}

export function getCookies<T extends Record<string, unknown>>(
  cookie: Cookie,
  name: names,
  urlParams?: URLSearchParams
) {
  let cookies = {} as T;
  const errors: string[] = [];

  const cookieVal = cookie.get(name)?.value;

  // parse the cookie value if it exists
  if (cookieVal) {
    try {
      cookies = JSON.parse(cookieVal) as T;
    } catch (e) {
      errors.push(
        `Failed to parse cookie ${name}: ${e instanceof Error ? e.message : String(e)}`
      );
    }
  }

  if (urlParams) {
    const { params, errors: parseErrors } = parseParams(
      Object.fromEntries(urlParams.entries()),
      name
    );
    if (parseErrors.length > 0) errors.push(...parseErrors);
    cookies = { ...cookies, ...params };
  }

  try {
    // Migrate between versions (only the classic 'rgb' store uses preset migration)
    if (name === 'rgb' && cookies.version != rgbDefaults.version) {
      cookies = loadPreset(JSON.stringify(cookies)) as T;
      cookie.set(name, JSON.stringify(cookies), {
        path: '/',
        expires: new Date(Date.now() + 1000 * 60 * 60 * 24 * 365),
      });
    }
  } catch (e) {
    errors.push(
      `Error loading preset: ${e instanceof Error ? e.message : String(e)}`
    );
  }

  // Check for any numbers lower than 1 in the cookies
  Object.keys(cookies).forEach((key) => {
    const value = cookies[key as keyof T];
    if (typeof value === 'number' && value < 1) {
      errors.push(`Invalid value found in ${key}: ${value}`);
      cookies[key as keyof T] = 1 as typeof value; // Reset values lower than 1 to 1
    }
  });

  // log any errors encountered
  if (errors.length > 0) {
    console.error(
      `Errors encountered while processing cookies for ${name}:`,
      errors
    );
  }

  return { cookies, errors };
}

export function getClientCookies(): { [key: string]: string } {
  const cookie: { [key: string]: string } = {};
  if (typeof document === 'undefined') return cookie;
  document.cookie.split(/\s*;\s*/).forEach(function (pair) {
    const pairsplit = pair.split(/\s*=\s*/);
    cookie[pairsplit[0]] = pairsplit.splice(1).join('=');
  });
  return cookie;
}

export function setCookies<T extends Record<string, unknown>>(
  name: names,
  cookies: T
) {
  console.debug('cookie', name, JSON.stringify(cookies));

  const cookie = getClientCookies();

  // Settings cookie may not exist yet (e.g. a fresh browser); default to allowing cookies.
  let settings: { cookies?: boolean } = {};
  try {
    if (cookie.settings)
      settings = JSON.parse(
        decodeURIComponent(cookie.settings)
      ) as typeof settings;
  } catch {
    settings = {};
  }
  // don't set cookies if user has opted out unless this is the settings cookie itself
  if (settings.cookies === false && name !== 'settings') return;

  const cookieValue = { ...cookies };

  const defaults = getDefaults(name);
  Object.keys(cookieValue).forEach((key) => {
    if (
      key != 'version' &&
      JSON.stringify(cookieValue[key]) ===
        JSON.stringify(defaults[key as keyof typeof defaults])
    ) {
      delete cookieValue[key];
    }
  });

  const existingCookie = cookie[name];
  const encodedValue = encodeURIComponent(JSON.stringify(cookieValue));
  if (existingCookie === encodedValue) return;
  console.debug('cookie processed', name, encodedValue);
  document.cookie = `${name}=${encodedValue}; path=/; expires=${new Date(Date.now() + 1000 * 60 * 60 * 24 * 365).toUTCString()};`;
}
