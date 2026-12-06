import { component$ } from '@qwik.dev/core';
import { repoLink, siteLink } from './Nav';

export default component$(() => {
  return (
    <footer class="bg-lum-card-bg border-t-lum-border/10 text-lum-text-secondary relative mt-20 flex w-full items-center justify-center gap-10 border-t p-6 pb-20 text-sm">
      <p class="text-center">
        Ferramenta gratuita da{' '}
        <a href={siteLink} class="text-link">
          EnderCraft
        </a>
        . Fork do{' '}
        <a href="https://github.com/birdflop/web" class="text-link">
          RGBirdflop
        </a>{' '}
        (Birdflop, AGPL-3.0). Código em{' '}
        <a href={repoLink} class="text-link">
          endercraftbr/rgb
        </a>
        .
      </p>
    </footer>
  );
});
