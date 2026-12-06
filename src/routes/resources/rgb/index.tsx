import {
  component$,
  useContextProvider,
  useSignal,
  useStore,
} from '@qwik.dev/core';
import { defaultDescription, generateHead } from '~/root';
import { routeLoader$ } from '@qwik.dev/router';
import { getCookies } from '~/util/dataUtils';
import { generateOutput, rgbDefaults } from '@birdflop/rgbirdflop';
import {
  previewStyleContext,
  Selection,
  selectionContext,
} from '~/components/rgbirdflop/Input';
import Palette from 'lucide-icons-qwik/icons/Palette';
import { inlineTranslate } from 'qwik-speak';
import RgbPreview from '~/components/rgbirdflop/RgbPreview';
import RGBirdflop, {
  rgbStoreContext,
  showAllGradientsContext,
} from '~/components/rgbirdflop/RGBirdflop';
import AllGradientsPreview from '~/components/rgbirdflop/AllGradientsPreview';


export const useRGBCookies = routeLoader$(({ cookie, url }) => {
  const cookies = getCookies<Partial<typeof rgbDefaults>>(
    cookie,
    'rgb',
    url.searchParams
  );

  return cookies;
}, { serializationStrategy: 'always' });

export default component$(() => {
  const t = inlineTranslate();
  const useCookiesValue = useRGBCookies().value;
  const { cookies: rgbCookies, errors } = useCookiesValue;

  const rgbStore = useStore(
    {
      ...structuredClone(rgbDefaults),
      ...rgbCookies,
    },
    { deep: true }
  );
  useContextProvider(rgbStoreContext, rgbStore);

  const selection = useSignal<Selection>();
  useContextProvider(selectionContext, selection);
  const previewStyle = useSignal('default');
  useContextProvider(previewStyleContext, previewStyle);
  const showAllGradients = useSignal(false);
  useContextProvider(showAllGradientsContext, showAllGradients);

  return (
    <RGBirdflop
      errors={errors}
      output={generateOutput(rgbStore)}
    >
      <h1 class="page-title" q:slot="header">
        <Palette size={32} />
        {t('nav.resources.hexGradient.title@@RGB EnderCraft')}
      </h1>
      <p class="text-lum-text-secondary mb-2" q:slot="header">
        {t(
          'nav.resources.hexGradient.description@@Gerador de texto com gradiente RGB (hex) para Minecraft.'
        )}
      </p>

      {showAllGradients.value ? (
        <AllGradientsPreview
          q:slot="input"
          showSelection
          shadowLength={previewStyle.value == 'default' ? 4 : 2}
        />
      ) : (
        <RgbPreview
          q:slot="input"
          showSelection
          shadowLength={previewStyle.value == 'default' ? 4 : 2}
        />
      )}
    </RGBirdflop>
  );
});

export const head = generateHead({
  title: 'RGB EnderCraft - Gerador de gradiente RGB para Minecraft',
  description:
    'Gerador de texto com gradiente RGB (hex) para Minecraft. ' + defaultDescription,
});
