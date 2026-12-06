// Entrada usada pelo wrangler (main: ./dist/_worker.js). Ao existir em public/,
// o adapter cloudflare-pages não gera o stub padrão.
import { fetch } from '../server/entry.cloudflare-pages';
export default { fetch };
