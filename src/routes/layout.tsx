import {
  component$,
  createContextId,
  Signal,
  Slot,
  useContextProvider,
  useSignal,
  useStore,
  useVisibleTask$,
} from '@qwik.dev/core';

import Footer from '~/components/Elements/Footer';
import Nav from '~/components/Elements/Nav';
import {
  Link,
  routeLoader$,
} from '@qwik.dev/router';
import { inlineTranslate } from 'qwik-speak';
import { loadOpenItems } from '~/components/Elements/Accordion';
import {
  getCSSString,
  ThemeContext,
  ThemeContextType,
  ThemeName,
  themes,
} from '~/util/themeUtil';

import {
  NotificationContext,
  NotificationType,
} from '~/util/Notification';
import { getCookies } from '~/util/dataUtils';
import { languages } from '~/speak-config';

export type Settings = {
  cookies?: boolean;
  theme?: ThemeName;
  locale?: keyof typeof languages;
  flopbird: {
    toggle: boolean;
  };
};

export type FlopbirdStore = {
  ref?: string;
  track?: {
    id?: string;
    ref?: string;
    nextStep?: string;
    description: string;
    openItem?: string;
  }[];
};

export const useSettingsCookies = routeLoader$(({ cookie, url }) => {
  const settingsCookies = getCookies<Settings>(
    cookie,
    'settings',
    url.searchParams
  );

  const theme = settingsCookies.cookies.theme || 'dark';

  return {
    ...settingsCookies,
    theme: {
      currentTheme: theme,
      ...(theme !== 'auto' && {
        isDark: theme === 'dark' || theme === 'black' || theme === 'simplymc',
        css: themes[theme],
        cssString: getCSSString(theme),
      }),
    },
  };
}, { serializationStrategy: 'always' });

export const birdStoreContext =
  createContextId<FlopbirdStore>('birdstore-context');
export const SettingsContext = createContextId<Settings>('settings-context');
export const openItemsContext =
  createContextId<Signal<string[]>>('openitems-context');
export default component$(() => {
  const t = inlineTranslate();
  /* Settings store */
  const { cookies: settingsCookies, theme: serverThemeData } =
    useSettingsCookies().value;
  const settingsStore = useStore<Settings>({
    ...settingsCookies,
  });
  useContextProvider(SettingsContext, settingsStore);

  /* Notification store */
  const notifications = useStore<NotificationType[]>([]);
  useContextProvider(NotificationContext, notifications);

  // Open items store
  const openItems = useSignal([] as string[]);
  useContextProvider(openItemsContext, openItems);

  /* Theme store */
  const themeStore = useStore<ThemeContextType>(serverThemeData);
  useContextProvider(ThemeContext, themeStore);

  /* Misc */
  // oxlint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(async () => {
    // If the theme is not set, check the user's preference
    if (themeStore.isDark === undefined) {
      themeStore.isDark = window.matchMedia(
        '(prefers-color-scheme: dark)'
      ).matches;
    }

    // Load open items from localStorage
    const savedOpenItems = await loadOpenItems();
    if (savedOpenItems && savedOpenItems.length > 0) {
      openItems.value = savedOpenItems;
    }
  });

  return (
    <>
      <style
        dangerouslySetInnerHTML={`:root { ${themeStore.cssString} }`}
      ></style>
      <Nav />
      <Slot />
      <div
        // Bottom-right by default; with Flopbird on, birdThreeJS moves this
        // next to the bird's head once the bird has loaded.
        class="fixed right-4 bottom-4 z-50 flex max-w-full flex-col gap-1 md:max-w-2/2 lg:max-w-2/3 xl:max-w-2/4"
        id="notifications"
        style={{ '--lum-border-radius': '1rem' }}
      >
        {notifications.map((notification) => {
          if (!notification) return null;
          const id = notification.id;
          const onClick$ = notification.action?.onClick$;

          if (!notification.persist) {
            setTimeout(() => {
              const el = document.getElementById(id);
              el?.classList.add(
                'animate-out',
                'fade-out',
                'slide-out-to-bottom-8',
                'sm:slide-out-to-right-8'
              );
              setTimeout(() => {
                notifications.splice(
                  notifications.findIndex((n) => n?.id === id),
                  1
                );
              }, 300);
            }, 4000);
          }

          return (
            <button
              id={notification.id}
              class={{
                [notification.bgColor ?? 'lum-grad-bg-lum-input-bg/60']: true,
                'lum-card sm:rounded-lum max-w-lg min-w-[min(21rem,calc(100vw-2rem))] gap-0 p-4 text-left backdrop-blur-xl': true,
                'animate-in fade-in slide-in-from-bottom-8 sm:slide-in-from-right-8 duration-500': true,
              }}
              key={notification.id}
              onClick$={async (e, el) => {
                await onClick$?.();
                el.classList.add(
                  'animate-out',
                  'fade-out',
                  'slide-out-to-bottom-8',
                  'sm:slide-out-to-right-8'
                );
                setTimeout(() => {
                  notifications.splice(
                    notifications.findIndex((n) => n?.id === id),
                    1
                  );
                }, 300);
              }}
            >
              <h5 class="section-title">
                <span class="flex flex-1 items-center gap-2">
                  {notification.title}
                </span>
              </h5>
              <p>{notification.description}</p>
              {notification.buttons && notification.buttons.length > 0 && (
                <div class="flex flex-wrap items-center justify-end gap-2">
                  {notification.buttons.map((button, index) => (
                    <Link
                      key={index}
                      href={button.href}
                      class="lum-btn lum-bg-blue hover:lum-bg-blue"
                    >
                      {button.text}
                    </Link>
                  ))}
                </div>
              )}
              {notification.persist && (
                <p class="lum-text-xs text-lum-text-secondary/50! mt-1!">
                  {notification.action?.text ??
                    t('nav.clickToDismiss@@Click to dismiss')}
                </p>
              )}
              {/*
          <audio autoplay volume={0.2}>
            <source src={`/minecraft/parrot_sounds/idle${Math.floor(Math.random() * 5) + 1}.ogg`} type="audio/ogg" />
          </audio>
          */}
            </button>
          );
        })}
      </div>
      <Footer />
    </>
  );
});
