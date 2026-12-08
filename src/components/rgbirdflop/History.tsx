import {
  $,
  component$,
  useContext,
  useSignal,
  useVisibleTask$,
} from '@qwik.dev/core';
import {
  combinedDefaults,
  generateOutput,
  rgbDefaults,
} from '@birdflop/rgbirdflop';
import { useLocation } from '@qwik.dev/router';
import Braces from 'lucide-icons-qwik/icons/Braces';
import LinkIcon from 'lucide-icons-qwik/icons/Link';
import Download from 'lucide-icons-qwik/icons/Download';
import Upload from 'lucide-icons-qwik/icons/Upload';
import { loadPreset, stripPresetDefaults } from '~/util/rgb/presets';
import { Notification, NotificationContext } from '~/util/Notification';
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
  const notifications = useContext(NotificationContext);
  const loc = useLocation();
  const importRef = useSignal<HTMLInputElement>();
  const fileRef = useSignal<HTMLInputElement>();

  const notify = $((title: string, description: string, ok = true) => {
    const n = new Notification()
      .setTitle(title)
      .setDescription(description)
      .setBgColor(ok ? 'lum-grad-bg-green/50' : 'lum-grad-bg-red/50');
    notifications.push(n.toJSON());
  });

  // Aplica um preset (JSON) na ferramenta; o que não vier no JSON volta ao padrão
  const applyPresetJSON = $(async (json: string) => {
    if (!json.trim()) return false;
    try {
      const preset = loadPreset(json) as Record<string, unknown>;
      (Object.keys(rgbStore) as Array<keyof typeof rgbStore>).forEach((key) => {
        if (rgbStore[key] === undefined) return;
        if (key === 'text') {
          (rgbStore as Record<string, unknown>)[key] =
            preset[key] ?? rgbStore[key];
          return;
        }
        (rgbStore as Record<string, unknown>)[key] =
          preset[key] ??
          (combinedDefaults as Record<string, unknown>)[key as string];
      });
      return true;
    } catch (err) {
      await notify(
        'Preset inválido',
        `Erro: ${err instanceof Error ? err.message : String(err)}`,
        false
      );
      return false;
    }
  });

  const copyJSON = $(async () => {
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(stripPresetDefaults({ ...rgbStore }))
      );
      await notify('Copiado!', 'Preset copiado para a área de transferência.');
    } catch (err) {
      await notify('Falha ao copiar', String(err), false);
    }
  });

  const getUrl = $(async () => {
    const url = new URL(`${loc.url.protocol}//${loc.url.host}${loc.url.pathname}`);
    (
      Object.entries({ ...rgbStore }) as Array<
        [keyof typeof combinedDefaults, unknown]
      >
    ).forEach(([key, value]) => {
      const def = combinedDefaults[key];
      if (typeof value === 'object' && value !== null) {
        value = JSON.stringify(value);
        if (value === JSON.stringify(def)) return;
      }
      if (value === def) return;
      url.searchParams.set(key, String(value));
    });
    window.history.pushState({}, '', url.href);
    try {
      await navigator.clipboard.writeText(url.href);
      await notify('Link copiado!', 'O link também está na barra de endereço.');
    } catch {
      await notify('URL atualizada!', 'Copie o link da barra de endereço.');
    }
  });

  const exportHistory = $(() => {
    const data = JSON.stringify(
      { app: 'endercraft-rgb', version: 1, history: readHistory() },
      null,
      2
    );
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    a.download = `historico-rgb-endercraft-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  const importHistory = $(async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as
        | { history?: HistoryEntry[] }
        | HistoryEntry[];
      const incoming = (Array.isArray(parsed) ? parsed : parsed.history) ?? [];
      const valid = incoming.filter(
        (e) => e && typeof e.id === 'string' && e.store && e.ts
      );
      const current = readHistory();
      const ids = new Set(current.map((e) => e.id));
      const merged = [...current, ...valid.filter((e) => !ids.has(e.id))]
        .sort((a, b) => b.ts - a.ts)
        .slice(0, MAX_ENTRIES);
      writeHistory(merged);
      entries.value = merged;
      await notify('Histórico importado', `${valid.length} item(ns) lido(s) do arquivo.`);
    } catch (err) {
      await notify('Arquivo inválido', String(err), false);
    }
  });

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

      <div class="flex flex-col gap-1">
        <label for="import" class="flex items-center gap-1 text-sm">
          <Braces size={16} />
          Importar
        </label>
        <input
          ref={importRef}
          class="lum-input w-full"
          id="import"
          name="import"
          placeholder="Cole um preset em JSON aqui"
          onInput$={async (_, el) => {
            if (await applyPresetJSON(el.value)) {
              await notify('Importado!', 'Preset aplicado com sucesso.');
              el.value = '';
            }
          }}
        />
        <div class="flex gap-1">
          <button class="lum-btn flex-1 gap-1" onClick$={copyJSON}>
            <Copy size={16} />
            Copiar
          </button>
          <button class="lum-btn flex-1 gap-1" onClick$={getUrl}>
            <LinkIcon size={16} />
            Obter link
          </button>
        </div>
        <div class="flex flex-col gap-1">
          <button class="lum-btn gap-1" onClick$={exportHistory}>
            <Download size={16} />
            Exportar histórico
          </button>
          <button
            class="lum-btn gap-1"
            onClick$={() => fileRef.value?.click()}
          >
            <Upload size={16} />
            Importar histórico
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            class="hidden"
            onChange$={async (_, el) => {
              const f = el.files?.[0];
              if (f) await importHistory(f);
              el.value = '';
            }}
          />
        </div>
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
