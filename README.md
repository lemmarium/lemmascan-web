# LemmaScan Web (`lemmascan-web`)

Decoupled bilingual (**English / 中文**) static React + TypeScript block, bounty, and Lean 4 formal proof explorer for the **Lemmarium** network.

## Live Hosting & Default API

- **GitHub Pages CI**: `.github/workflows/pages.yml` automatically builds and publishes `dist/` on every push to `main` (default URL: `https://lemmarium.github.io/lemmascan-web/`).
- **Default Explorer API**: Built-in default targets **`https://devnet-scan.lemmarium.org`** (1-level subdomain compatible with Cloudflare Free Universal SSL; Testnet/Mainnet follow `https://testnet-scan.lemmarium.org` and `https://mainnet-scan.lemmarium.org`).
- **Switch API live**:
  - Pass `?api=https://devnet-scan.lemmarium.org` (or `?api=http://127.0.0.1:8080`) in the URL, or
  - Click **Devnet** / **Local** or enter any `lemmascan` API host in the top **Explorer API** bar (persisted to `localStorage`), or
  - Override at build time via `VITE_DEFAULT_API_HOST=https://... npm run build`.
- **Language Toggle (`EN` / `中文`)**: Auto-detects browser language, supports `?lang=zh` / `?lang=en`, and persists user preference in `localStorage`.

## Development

```bash
npm install
npm run dev
```

## Production Static Build

```bash
VITE_DEFAULT_API_HOST=https://devnet-scan.lemmarium.org npm run build
```

Upload `dist/` to GitHub Pages, Cloudflare Pages, Vercel, or Nginx — LemmaScan uses hash routing (`#/blocks`, `#/goals`, `#/stubs`, `#/roster`, `#/tx/...`), so no custom server rewrite rules are required. The `#/roster` view displays on-chain Validators & Archive DA nodes alongside live online status, signed `software_version` (`semver`), and observed network peers (`/api/v1/roster` and `/api/v1/peers`).
