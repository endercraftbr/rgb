import {
  $,
  component$,
  useContext,
  useSignal,
  useVisibleTask$,
} from '@qwik.dev/core';
import { generateOutput, rgbDefaults } from '@birdflop/rgbirdflop';
import History from 'lucide-icons-qwik/icons/History';
import Copy from 'lucide-icons-qwik/icons/Copy';
import Check from 'lucide-icons-qwik/icons/Check';
import X from 'lucide-icons-qwik/icons/X';
import Trash2 from 'lucide-icons-qwik/icons/Trash2';
import { rgbStoreContext } from '~/components/rgbirdflop/RGBirdflop';
import RgbPreview from '~/components/rgbirdflop/RgbPreview';
import { deepTrack } from '~/util/track';

const STORAGE_KEY = 'rgb-history-v1';
const MAX_ENTRIES = 50;
// Salva sozinho depois de parar de mexer por este tempo
const SAVE_DELAY_MS = 1500;
// Mudanças em sequência dentro dessa janela atualizam a última entrada em vez de criar outra
const MERGE_WINDOW_MS = 15000;

type HistoryEntry = {
  id: string;
  ts: number;
  store: typeof rgbDefaults;
  output: string;
};

const readHistory = (): HistoryEntry[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as HistoryEntry[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeHistory = (list: HistoryEntry[]) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch (err) {
    console.error('Erro ao salvar histórico:', err);
  }
};

const formatTime = (ts: number) =>
  new Date(ts).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

/**
 * Histórico automático e local (localStorage) dos gradientes gerados.
 * Não envia nada para servidor nem precisa de clique para salvar.
 */
export default component$(() => {
  const rgbStore = useContext(rgbStoreContext);
  const entries = useSignal<HistoryEntry[]>([]);
  const copiedId = useSignal<string>();

  // oxlint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(({ track, cleanup }) => {
    // Carrega na primeira execução
    if (entries.value.length === 0) entries.value = readHistory();

    deepTrack(track, rgbStore);
    const snapshot = JSON.parse(JSON.stringify(rgbStore)) as typeof rgbDefaults;

    const timer = setTimeout(() => {
      if (!snapshot.text || snapshot.text.trim() === '') return;
      // Não salva o estado inicial padrão
      if (JSON.stringify(snapshot) === JSON.stringify(rgbDefaults)) return;

      const current = readHistory();
      const latest = current[0];
      const now = Date.now();
      const serialized = JSON.stringify(snapshot);
      if (latest && JSON.stringify(latest.store) === serialized) return;

      const entry: HistoryEntry = {
        id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
        ts: now,
        store: snapshot,
        output: generateOutput(snapshot),
      };

      const next =
        latest && now - latest.ts < MERGE_WINDOW_MS
          ? [entry, ...current.slice(1)]
          : [entry, ...current];
      const trimmed = next.slice(0, MAX_ENTRIES);
      writeHistory(trimmed);
      entries.value = trimmed;
    }, SAVE_DELAY_MS);

    cleanup(() => clearTimeout(timer));
  });

  const apply = $((id: string) => {
    const entry = entries.value.find((e) => e.id === id);
    if (!entry) return;
    const restored = JSON.parse(JSON.stringify(entry.store)) as Record<
      string,
      unknown
    >;
    Object.assign(rgbStore, restored);
  });

  const copy = $(async (id: string) => {
    const entry = entries.value.find((e) => e.id === id);
    if (!entry) return;
    await navigator.clipboard.writeText(entry.output);
    copiedId.value = id;
    setTimeout(() => {
      if (copiedId.value === id) copiedId.value = undefined;
    }, 1500);
  });

  const remove = $((id: string) => {
    const next = entries.value.filter((e) => e.id !== id);
    writeHistory(next);
    entries.value = next;
  });

  const clear = $(() => {
    writeHistory([]);
    entries.value = [];
  });

  return (
    <div class="flex flex-col gap-2" id="history">
      <div class="flex items-center gap-2">
        <h3 class="flex flex-1 items-center gap-2 text-lg font-bold">
          <History size={18} />
          Histórico
          <span class="text-lum-text-secondary text-sm font-normal">
            ({entries.value.length})
          </span>
        </h3>
        {entries.value.length > 0 && (
          <button
            class="lum-btn lum-btn-p-1 lum-bg-transparent gap-1 text-sm"
            onClick$={clear}
            title="Apagar todo o histórico"
          >
            <Trash2 size={14} />
            Limpar
          </button>
        )}
      </div>

      {entries.value.length === 0 ? (
        <p class="text-lum-text-secondary text-sm">
          Os gradientes que você criar aparecem aqui automaticamente. Ficam
          salvos só neste navegador.
        </p>
      ) : (
        <ul class="flex max-h-96 flex-col gap-2 overflow-y-auto pr-1">
          {entries.value.map((entry) => (
            <li
              key={entry.id}
              class="lum-card lum-bg-lum-input-bg/60 rounded-lum-2 flex flex-col gap-1 p-2"
            >
              <button
                class="font-mc cursor-pointer overflow-hidden text-left text-lg leading-tight break-all"
                onClick$={() => apply(entry.id)}
                title="Clique para usar este gradiente"
                style={{ textShadow: '1px 1px 0 #373737' }}
              >
                <RgbPreview rgbStore={entry.store} shadowLength={2} />
              </button>
              <div class="flex items-center gap-1">
                <span class="text-lum-text-secondary flex-1 truncate text-xs">
                  {formatTime(entry.ts)}
                </span>
                <button
                  class="lum-btn lum-btn-p-1 lum-bg-transparent"
                  onClick$={() => copy(entry.id)}
                  title="Copiar código"
                >
                  {copiedId.value === entry.id ? (
                    <Check size={14} />
                  ) : (
                    <Copy size={14} />
                  )}
                </button>
                <button
                  class="lum-btn lum-btn-p-1 lum-bg-transparent"
                  onClick$={() => remove(entry.id)}
                  title="Remover do histórico"
                >
                  <X size={14} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
});
