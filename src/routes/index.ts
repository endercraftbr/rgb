import type { RequestHandler } from '@qwik.dev/router';

// A raiz leva direto ao gerador de RGB, mantendo a query string.
// Só redireciona a página "/" de verdade: as requisições internas de dados do
// layout (/q-loader-*.json) chegam aqui com url.pathname "/" também, então o
// caminho real vem de request.url. Redirecionar essas faria toda navegação
// interna voltar para o RGB.
export const onGet: RequestHandler = ({ redirect, request, url, next }) => {
  if (new URL(request.url).pathname !== '/') return next();
  throw redirect(302, `/resources/rgb/${url.search}`);
};
