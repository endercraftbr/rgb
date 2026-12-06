import type { RequestHandler } from '@qwik.dev/router';

// A raiz leva direto ao gerador de RGB, mantendo a query string.
export const onGet: RequestHandler = ({ redirect, url }) => {
  throw redirect(302, `/resources/rgb/${url.search}`);
};
