# jabzazad.com

An interactive resume: hold **D** / touch-right to ride forward through career history, skills, and projects. Toggle to a plain readable page anytime — it's the same content either way, and it's what screen readers, crawlers, and JS-disabled visitors get by default.

- **Dark/light theme** follows your OS/browser setting automatically (`prefers-color-scheme`), no toggle.
- **Ride mode** is on by default, off automatically under `prefers-reduced-motion` — no toggle either.
- **TL;DR button** (top right) opens a quick summary for anyone who doesn't want to ride through the whole thing.

## Stack

Vite + TypeScript, no framework. No third-party fonts, analytics, or CDN dependencies — everything ships from `self`, which keeps the CSP in `vercel.json` strict (`default-src 'self'`, no `unsafe-inline`).

All game art (skyline, pistol, effects) is procedurally generated at build time via small scripts in `scripts/` — no external image assets, no licensing risk.

## Development

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build -> dist/
npm run preview   # serve the production build locally
```

Regenerate art after tuning a script:

```bash
npm run optimize-images         # hero photo -> responsive avif/webp/png
npm run optimize-rider-sprite   # rider photo -> HUD sprite
npm run build-skyline           # procedural pixel-art skyline (day + night)
```

Source photos for the two `optimize-*` scripts live in `research_source/` (gitignored — not shipped, not in this repo).

## Deploy

Deployed via Vercel, connected to this repo. `vercel.json` carries the security headers (CSP, HSTS, X-Frame-Options, etc.) — no dashboard configuration needed beyond the standard Vite build settings.
