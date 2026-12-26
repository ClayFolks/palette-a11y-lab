# Palette A11y Lab

Build a five-color UI palette and find out right away whether people can read it.

**Live app:** https://clayfolks.github.io/palette-a11y-lab/

## What it does

- Generates palettes from five color harmonies in OKLCH; lock the colors you like and shuffle the rest (press Space)
- Checks eight real pairings (body text, links, buttons, badges, input outlines) against WCAG AA and AAA
- Fixes a failing color with the smallest lightness change that passes
- Simulates protanopia, deuteranopia, tritanopia and achromatopsia, and warns when two colors start to look alike
- Previews the palette on a sample screen, in light and dark, through any simulation
- Exports CSS variables, JSON design tokens or a Tailwind theme, each with 10-step shade scales
- Puts the palette in the page address, so a link shares it
- Installs as an app and works offline

## How it works

Contrast uses the WCAG 2.2 relative luminance formula. Ratios are cut rather than rounded, so 4.499 is never shown as a pass. Color-vision simulation uses the severity 1.0 matrices from Machado, Oliveira and Fernandes (2009), applied in linear RGB; achromatopsia uses relative luminance. Simulations are approximations, so test with real people too.

## Run it

```bash
npm start        # web app and API on http://localhost:3000
npm test
npm run sync     # after editing data/ or web/core.js
```

No packages to install for the web app or API (Node 20 or newer).

### REST API

| Method | Path | Input |
| --- | --- | --- |
| GET | `/api/health` | |
| GET | `/api/palettes` | |
| GET | `/api/generate` | `?harmony=triad&hue=200` |
| GET | `/api/contrast` | `?fg=0b6e69&bg=ffffff` |
| POST | `/api/audit` | `{ "palette": { "ink", "primary", "secondary", "accent", "paper" } }` |
| POST | `/api/tokens` | `{ "palette": { ... }, "format": "css" }` (or `json`, `tailwind`) |

```bash
curl 'localhost:3000/api/contrast?fg=6fb7d6&bg=ffffff'
```

### Mobile app (Expo)

```bash
cd mobile
npm install
npm start
```

## Layout

```
web/      installable web app, no build step
data/     starter palettes and color-vision matrices
api/      REST API
mobile/   React Native app
tests/    color engine tests
```

## Free vs. Pro

Palette A11y Lab is free for its core features (about 25% of the features). Pro unlocks the rest with a ClayFolks license key.

- [$4.99 Palette A11y Lab Pro License](https://payhip.com/b/6UJT7)
- [$24.99 ClayFolks Bundle 2 (10 New Apps)](https://payhip.com/b/SZ2GI)
- [$29.99 ClayFolks All-Access Pass](https://payhip.com/b/DQT94)

To activate, click **Unlock Pro** in the app and paste the license key from your Payhip download. The key is checked on your device, and Pro stays unlocked in that browser until you click **Clear / Lock**.

## License

MIT. Copyright (c) 2026 ClayFolks.
