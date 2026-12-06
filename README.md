# EnderCraft RGB

Gerador de gradiente RGB (hex) e configurador de TAB animado da [EnderCraft](https://endercraft.com.br), online em **https://rgb.endercraft.com.br**.

Fork enxugado do [birdflop/web](https://github.com/birdflop/web) (RGBirdflop), mantendo só as ferramentas:

- `/resources/rgb` — gradientes RGB (RGBirdflop)
- `/resources/animtab` — Animated TAB

Removidos do original: hospedagem, docs, lista de servidores, login, banco D1, anúncios e as demais ferramentas.

## Desenvolvimento

```sh
pnpm install
pnpm build.pkg
pnpm dev
```

## Deploy (Cloudflare Workers)

```sh
pnpm build
pnpm deploy   # wrangler deploy → worker endercraft-rgb em rgb.endercraft.com.br
```

## Licença

AGPL-3.0-or-later, como o projeto original (veja `OSS_LICENSE.md` e `CSS_LICENSE.md`). Créditos ao time da Birdflop.
