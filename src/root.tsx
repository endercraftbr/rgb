import { component$ } from '@qwik.dev/core';
import {
  DocumentHead,
  DocumentHeadValue,
  QwikRouterProvider,
  RouterOutlet,
} from '@qwik.dev/router';
import { RouterHead } from '~/components/Head';
import { useQwikSpeak } from 'qwik-speak';

import './global.css';
import { config } from '~/speak-config';
import { translationFn } from '~/speak-functions';

export default component$(() => {
  /**
   * The root of a QwikCity site always start with the <QwikCityProvider> component,
   * immediately followed by the document's <head> and <body>.
   *
   * Don't remove the `<head>` and `<body>` elements.
   */
  /**
   * Init Qwik Speak
   */
  useQwikSpeak({ config, translationFn });
  return (
    <QwikRouterProvider>
      <head>
        <meta charset="utf-8" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <RouterHead />
      </head>
      <body class="text-lum-text">
        <RouterOutlet />
      </body>
    </QwikRouterProvider>
  );
});

export const defaultDescription =
  'Ferramentas gratuitas da EnderCraft para Minecraft: gradiente RGB (hex) e TAB animado.';

export function generateHead({
  title = 'EnderCraft - RGB e TAB animado',
  description = defaultDescription,
  image = 'https://rgb.endercraft.com.br/branding/icon.png',
  head = {},
}: {
  title?: string;
  description?: string;
  image?: string;
  head?: Partial<DocumentHeadValue>;
}): DocumentHead {
  return {
    ...head,
    title,
    meta: [
      {
        name: 'description',
        content: description,
      },
      {
        property: 'og:description',
        content: description,
      },
      {
        property: 'og:image',
        content: image.startsWith('/') ? `https://rgb.endercraft.com.br${image}` : image,
      },
      ...(head.meta ?? []),
    ],
    scripts: [...(head.scripts ?? [])],
  };
}
