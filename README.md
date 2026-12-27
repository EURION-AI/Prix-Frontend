# PRIX Frontend

![Animated PRIX launch preview with a wide desktop cut on the left and a vertical mobile cut on the right](docs/previews/launch.gif)

*PRIX launch preview · Desktop 16:9 and mobile 9:16*

The Next.js frontend for PRIX, an AI code reviewer for GitHub. It brings together the public site, repository onboarding, the developer workspace, billing, referrals, and feedback.

[Live site](https://www.prixai.xyz/) · [Local setup](#local-setup) · [Architecture](#architecture) · [Contributing](#contributing)

## Product preview

| Landing page | Workspace dashboard |
| :---: | :---: |
| ![PRIX homepage with the product introduction and code review demo](docs/previews/home.webp) | ![Dark PRIX dashboard showing plan usage and repository controls](docs/previews/dashboard.webp) |

| Affiliate program | Product feedback |
| :---: | :---: |
| ![PRIX affiliate page showing referral reward options in light mode](docs/previews/affiliate.webp) | ![PRIX feedback form and branded artwork in dark mode](docs/previews/feedback.webp) |

Screenshots show the running frontend. The dashboard uses sample account and repository data.

## What’s in the frontend

| Area | Routes | Features |
| --- | --- | --- |
| Product website | `/`, `/pricing`, `/compare`, `/changelog` | Product walkthrough, interactive demos, regional pricing, and release notes |
| Sign-in and workspace | `/login`, `/dashboard`, `/dashboard/profile` | GitHub sign-in, GitHub App setup, repository selection, and account usage |
| Workspace tools | `/dashboard?tab=verify` and other dashboard tabs | Verification, repository intelligence, connected apps, autonomous runs, and team management |
| Checkout and billing | `/checkout`, `/checkout/success`, `/dashboard/settings/billing` | Plan checkout, payment verification, and subscription management |
| Community | `/affiliate`, `/ref/[code]`, `/feedback` | Referral links, reward claims, and product feedback |

## Local setup

Use Node.js 24, npm, and Git. Run the following commands from a terminal with access to the repository.

```bash
git clone https://github.com/EURION-AI/Prix-Frontend.git
cd Prix-Frontend
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The public layouts and bundled artwork can be previewed with the frontend alone. GitHub sign-in, dashboard data, checkout, referral claims, and feedback delivery require a configured PRIX backend.

### Connect a development backend

Use [`.env.example`](.env.example) as a reference for a local `.env.local`. Set the public app origin to the exact scheme, host, and port you open in the browser. For a standard local launch, use `http://localhost:3000`. Use an authorized development backend and matching OAuth callback and payment return URLs when exercising those integrations.

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Public | App origin used by the API proxy when `PRIX_PUBLIC_ORIGIN` is unset |
| `NEXT_PUBLIC_SITE_URL` | Public | Canonical site URL and the base for social metadata |
| `NEXT_PUBLIC_GITHUB_APP_NAME` | Public | Fallback GitHub App slug for the dashboard’s installation link |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Public | Fallback key ID for Razorpay Checkout |
| `PRIX_BACKEND_URL` | Server only | Base URL for the PRIX API upstream |
| `PRIX_API_SECRET` | Server only | Credential the proxy sends to the upstream when configured |
| `PRIX_PUBLIC_ORIGIN` | Server only | Explicit public origin for deployments behind a reverse proxy |
| `PRIX_TRUST_CLOUDFLARE` | Server only | Enables country-header handling when requests arrive through a trusted Cloudflare deployment |

Keep credentials in the local or hosting environment. The PayPal flow uses the approval URL returned by PRIX’s backend.

## Architecture

PRIX uses Next.js 15 App Router, React 19, TypeScript, and CSS modules alongside shared styles. The browser talks to same-origin Next.js route handlers for authenticated and transactional work. The separate PRIX backend owns account data and integration workflows.

```mermaid
flowchart TB
    browser["Developer browser"]

    subgraph frontend["PRIX frontend · Next.js App Router"]
        publicPages["Public site and community pages"]
        accountPages["Dashboard, profile and billing"]
        auth["Shared AuthProvider"]
        region["Pricing region handler · /api/region"]
        proxy["Backend-for-frontend · /api/..."]

        publicPages --> region
        publicPages --> proxy
        accountPages --> auth
        accountPages --> proxy
        auth --> proxy
    end

    browser --> publicPages
    browser --> accountPages
    proxy -->|Allowlisted requests| upstream["PRIX backend"]
    upstream --> github["GitHub OAuth and GitHub App"]
    upstream --> payments["Razorpay and PayPal"]
```

| Layer | Source | Responsibility |
| --- | --- | --- |
| Routing and layout | [`src/app`](src/app), [`src/components/layout`](src/components/layout) | App Router pages, shared navigation, themed panels, and metadata |
| Session state | [`AuthProvider.tsx`](src/components/providers/AuthProvider.tsx) | Loads the signed-in user, shares account state, and deduplicates profile requests |
| Request boundary | [API handlers](src/app/api), [`security.ts`](src/lib/security.ts) | Proxies allowed paths, checks the origin of browser mutations, and preserves session cookies and approved redirects |
| Pricing | [`pricing.ts`](src/lib/pricing.ts), [pricing components](src/components/sections/PricingSection.tsx) | Maps detected country to pricing region and renders plan comparisons |
| Marketing interactions | [runtime components](src/components/runtime), [controllers](src/lib/controllers) | Loads GSAP, ScrollTrigger, and Lenis locally and initializes the interactive landing page |
| Presentation and assets | [`src/styles`](src/styles), [`public/assets`](public/assets) | Theme tokens, typography, brand artwork, and self-hosted media |
| Automated checks | [`tests`](tests) | Proxy behavior, frontend contracts, and pricing invariants |

### GitHub sign-in

```mermaid
sequenceDiagram
    actor Developer
    participant UI as PRIX browser UI
    participant API as Next.js BFF
    participant Service as PRIX backend
    participant GitHub

    Developer->>UI: Continue with GitHub
    UI->>API: GET /api/auth/github with a validated return path
    API->>Service: Request the authorization URL
    Service-->>API: Return the authorization URL
    API-->>UI: Deliver the URL to the login page
    UI->>GitHub: Open the authorization page
    GitHub-->>UI: Redirect to the configured callback
    UI->>API: GET /api/auth/callback
    API->>Service: Forward the callback
    Service-->>API: Return session cookies and a redirect
    API-->>UI: Preserve the cookies and redirect to PRIX
    UI->>API: Load the signed-in profile
```

### Repository onboarding

```mermaid
flowchart TD
    workspace["Open the dashboard after signing in"]
    installation{"Is the GitHub App connected?"}
    install["Install the GitHub App and grant repository access"]
    refresh["Return to PRIX and check the connection"]
    repositories["Load the repository list"]
    select["Select Enable PRIX on a repository"]
    access{"Does the app have repository access?"}
    grant["Grant access on GitHub and recheck"]
    enabled["Repository enabled for review"]
    review["Open a pull request or comment with !prix review"]

    workspace --> installation
    installation -->|No| install --> refresh --> installation
    installation -->|Yes| repositories --> select --> access
    access -->|No| grant --> select
    access -->|Yes| enabled --> review
```

## Development and verification

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js development server on port 3000 |
| `npm run typecheck` | Check TypeScript without emitting JavaScript |
| `npm test` | Run the built-in Node.js test suite |
| `npm run test:coverage` | Run the suite with Node.js coverage reporting |
| `npm run build` | Compile and validate the production build |
| `npm run start` | Serve the production build locally on port 3000 |

For a production deployment, build the app with `npm run build` and provide the appropriate public origin and upstream configuration on the hosting platform. Check both themes and the signed-in and signed-out states when changing shared UI.

## Contributing

1. Open an issue for a bug or proposal, or start from an existing issue. Include the affected route and steps to reproduce when reporting a bug.
2. Create a branch from `main` and keep the change focused on one feature or fix.
3. Run `npm run typecheck`, `npm test`, and `npm run build` before opening a pull request.
4. Describe the user-facing change, list the checks you ran, and attach desktop and mobile screenshots with sample data for visual changes.

[Browse issues](https://github.com/EURION-AI/Prix-Frontend/issues) · [View pull requests](https://github.com/EURION-AI/Prix-Frontend/pulls)

## Contributors

| Credit | Details |
| --- | --- |
| Repository owner | [EURION-AI](https://github.com/EURION-AI) |
| Git history credits | EURION-AI, Bit_Blitz, Rachit-Tiwari, and Mausam Kar |
| Contribution activity | [GitHub contributors graph](https://github.com/EURION-AI/Prix-Frontend/graphs/contributors) |

Font and vendor notices are collected in [`public/assets/licenses`](public/assets/licenses).
