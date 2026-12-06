import { component$ } from '@qwik.dev/core';
import { Link, useLocation } from '@qwik.dev/router';
import Palette from 'lucide-icons-qwik/icons/Palette';
import Rainbow from 'lucide-icons-qwik/icons/Rainbow';
import { inlineTranslate } from 'qwik-speak';

export const siteLink = 'https://endercraft.com.br';
const logoSrc = "/branding/logo.png";
export const repoLink = 'https://github.com/endercraftbr/rgb';

export default component$(() => {
  const t = inlineTranslate();
  const loc = useLocation();
  const path = loc.url.pathname;

  return (
    <nav class="bg-lum-card-bg/70 border-b-lum-border/10 fixed top-0 z-20 flex w-full items-center gap-4 border-b px-4 py-2 backdrop-blur-xl">
      <a href={siteLink} class="flex items-center gap-2 font-bold">
        <img
          src={logoSrc}
          width={36}
          height={36}
          alt="EnderCraft"
          class="h-9 w-9"
        />
        <span class="hidden sm:inline">EnderCraft</span>
      </a>
      <div class="flex flex-1 items-center gap-1">
        <Link
          href="/resources/rgb"
          class={{
            'lum-btn lum-btn-p-1 gap-1': true,
            'lum-bg-transparent': !path.startsWith('/resources/rgb'),
          }}
        >
          <Palette size={18} />
          {t('nav.resources.hexGradient.title@@RGB EnderCraft')}
        </Link>
        <Link
          href="/resources/animtab"
          class={{
            'lum-btn lum-btn-p-1 gap-1': true,
            'lum-bg-transparent': !path.startsWith('/resources/animtab'),
          }}
        >
          <Rainbow size={18} />
          {t('nav.resources.animatedTAB.title@@Animated TAB')}
        </Link>
      </div>
      <a href={siteLink} class="text-lum-text-secondary text-sm">
        endercraft.com.br
      </a>
    </nav>
  );
});
