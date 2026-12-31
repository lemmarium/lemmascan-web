# LemmaScan Web (`lemmascan-web`)

Decoupled static React + TypeScript block, bounty, and Lean 4 formal proof explorer for the **Lemmarium** network.

## Architecture

LemmaScan is a pure static SPA (`dist/`). It requires **zero backend server of its own** and talks solely to any compatible headless `lemmascan` API host (`/api/v1/*`):

- Pass `?api=https://api.devnet.lemmascan.org` in the URL, or
- Enter any `lemmascan` API URL in the top **Explorer API** bar (persisted to `localStorage`), or
- Bake a default host at build time via `VITE_DEFAULT_API_HOST=https://api.devnet.lemmascan.org` (if omitted in production builds, defaults to same-origin `window.location.origin` for Caddy/Nginx setups).

## Development

```bash
npm install
npm run dev
```

## Production Static Build (Cloudflare Pages / GitHub Pages / Vercel / Nginx)

```bash
VITE_DEFAULT_API_HOST=https://api.devnet.lemmascan.org npm run build
```

Upload `dist/` to any static host — LemmaScan uses hash routing (`#/blocks`, `#/goals`, `#/stubs`, `#/roster`, `#/tx/...`), so no custom server rewrite rules are required. The `#/roster` view displays on-chain Validators & Archive DA nodes alongside live online status, signed `software_version` (`semver`), and observed network peers (`/api/v1/roster` and `/api/v1/peers`).
