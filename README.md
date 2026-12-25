# PRIX — Next.js App Router Version (`prix-next`)

A properly modularized, code-split **Next.js 15 + React 19 + TypeScript** port of the PRIX landing page (`../frontend`), preserving every animation, SVG diagram, interactive workbench, Lenis smooth scroll, GSAP ScrollTrigger sequence, and light/dark theme toggle verbatim.

> The original static site in `../frontend` (and its live GitHub Pages deployment) remains untouched.

## Architecture & Code Splitting

```text
src/
├── app/
│   ├── layout.tsx          # Metadata, pre-paint theme/boot script, root HTML shell
│   ├── globals.css         # Exact 10-layer PRIX CSS cascade
│   └── page.tsx            # Server shell + next/dynamic split below-the-fold sections
├── components/
│   ├── brand/              # Shared inline SVG <defs> sprite (PrixSymbols)
│   ├── layout/             # SiteHeader, SiteFooter (animated waterfront)
│   ├── sections/           # One component per page section (BootIntro, Hero, Compat, Workflow, Features, Impact, Setup, Faq, Contact)
│   └── runtime/            # PrixRuntime — deterministic vendor loader + dynamic import() controller chunks
├── data/
│   └── markup/             # Verbatim section markup & generated 40 KB hero isometric chip SVG
├── lib/
│   └── controllers/        # 8 ES-module interactive/animation engines with Strict Mode idempotency guards
└── styles/                 # 10 layered PRIX stylesheets rewritten to /assets/... paths
```

## Scripts

```bash
npm run dev        # Start Next.js dev server at http://localhost:3000
npm run typecheck  # Strict TypeScript check
npm run build      # Production build & code-split verification
npm run start      # Serve production build locally
```
