# Unwritten Co.

Company website for Unwritten Co. at theunwrittencompany.com. Live on GitHub Pages since 2026-04-04. Public face of the company — credibility site, not commerce.

## Quick Reference

| Task | Command |
|------|---------|
| Dev server | `npm start` (port 7100) |
| Production build | `npm run build` |
| Watch build | `npm run watch` |
| Unit tests | `npm test` |
| Tests + coverage | `npm run test:coverage` |
| E2E smoke | `npm run e2e` (first run: `npx playwright install chromium`) |

## Tech Stack

- **Frontend:** Angular 22, TypeScript, SCSS
- **SSR:** None (static site)
- **Hosting:** GitHub Pages via GitHub Actions (deploys on push to master)
- **Domain:** theunwrittencompany.com
- **Status:** Live (deployed 2026-04-04)

## L2.5 Review Context

When reviewing PRs for this project, query QMD for reference material:

| Reviewer | Query |
|----------|-------|
| Leo (design) | `qmd query "Unwritten design standards"` |
| Sam (backend) | `qmd query "Unwritten backend conventions"` |
| Elizabeth (content) | `qmd query "Unwritten voice and content standards"` |
| Raven (security) | See Security Context below |

## Security Context

Baseline for Raven's L2.5 security review. Update this section whenever the posture changes.

### Current state (live static site)
- **Auth:** None. No login, no accounts, no sessions.
- **User data:** None collected. No forms, no contact capture, no analytics events tied to individuals.
- **Backend:** None. No API, no database, no server-side logic.
- **Secrets:** None in the repo. No API keys, no tokens, no credentials.
- **Third-party origins:** Three, and they are the entire remote-code/asset surface: Google Analytics 4 (`gtag.js` from `www.googletagmanager.com`, beacons to `google-analytics.com`, inline `gtag('config', 'G-3K2QPR9VE0')` in `src/index.html`; the measurement ID is a public identifier, not a secret), Google Fonts (`fonts.googleapis.com` stylesheet + `fonts.gstatic.com` font files, `src/index.html`), and the Unsplash hero image (`images.unsplash.com`, `src/app/components/hero/hero.component.html`). No CSP exists today; any CSP must allowlist these origins, and any new origin (analytics, embeds, CDN assets) requires a deliberate CSP update. Target posture: `projects/unwritten-co/specs/security-spec.md` in unwritten-ops.
- **Deployment platform:** GitHub Pages via GitHub Actions (`.github/workflows/deploy.yml`, deploys on push to master). Custom domain via `public/CNAME`.
- **Security headers:** GitHub Pages static hosting cannot set custom response headers via config, so CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy and Permissions-Policy are not available as headers. HTTPS and HSTS come from GitHub Pages itself (enforce HTTPS on the custom domain). Any CSP or Referrer-Policy must go in `<meta>` tags in `src/index.html` (none today); frame-ancestors and X-Frame-Options cannot be set by meta. Moving to header-level control means moving off Pages or fronting it with a CDN.

### What to flag on review
- Any addition of a form, input, or contact-capture mechanism without a clear data-handling plan
- Any third-party script, iframe, embed, or external font load — these need CSP review
- Any API call, fetch, or backend integration (changes the threat model)
- Any addition of analytics or tracking pixels — check for PII leakage
- Any secret, token, or credential appearing in the repo, env files, or build artifacts
- Any change to deployment config that affects security headers

### Future-state checklist (update when these land)
- [ ] **Auth model** — which provider, session handling, token storage, CSRF posture
- [ ] **User data handling** — what's collected, where it's stored, retention policy, PII classification
- [ ] **API exposure** — which endpoints are public, which require auth, rate limiting, input validation
- [ ] **Secrets management** — where secrets live (env vars, secret manager), how they're injected at build/runtime
- [ ] **Third-party integrations** — CSP entries, SRI for CDN assets, vendor security review notes
- [ ] **Cookie policy** — which cookies are set, SameSite/Secure/HttpOnly flags, consent handling if applicable

## Testing

Unit tests run on **Vitest + jsdom** via Angular 22's `@angular/build:unit-test` builder. This is a deliberate divergence from league-app / version-seven / portfolioSite, which still use Karma + Jasmine — those projects are on older Angular majors. The alignment principle is "use whatever the Angular CLI ships by default for your version" rather than "copy the exact framework from the older projects."

- **Framework:** Vitest 5 (lockfile-resolved), jsdom environment, Angular TestBed. `docs/jsdom-31-migration.md` is historical compatibility evidence, not the current runner contract
- **Spec files:** colocated with sources, `*.spec.ts`
- **Run:** `npm test` (one shot) or `npm run test:coverage` (with coverage report)
- **Coverage provider:** `@vitest/coverage-v8`, reporters `text-summary` and `lcov`
- **Coverage scope:** all of `src/` except bootstrap/config (`main.ts`, `app.config.ts`, `*.d.ts`) and the T3 presentational components (`features`, `philosophy`, `footer`), which get a spec when next touched (`features` has one). The route table is in. `coverageThresholds` in `angular.json` fails `npm run test:coverage`, and so CI and the deploy, when statements, branches, functions or lines fall under 85%
- **Coverage (2026-12-21):** 98.41% statements, 94.28% branches, 96.42% functions, 98.61% lines over that scope. The whole-suite 2026-04-09 baseline (43% functions) is history.
- **What to test:** component creation, rendering without throwing, public methods, service logic, pure functions. Skip DOM fine-grained assertions for placeholder components until the design stabilizes.
- **Pattern:** follow `app.spec.ts` (standalone component + TestBed) and `hero.component.spec.ts` (smoke test for a component with injected dependencies).
- **CI:** `.github/workflows/ci.yml` runs `npm ci`, `npm run test:coverage -- --watch=false` and `npm run test:scripts` on Node 24 for every pull request to master. `deploy.yml` calls it on every push to master and its build needs it, so a red suite never deploys. Node 24 because its npm 11 matches the lockfile; npm 10 rejects the lockfile at `npm ci`.
- **E2E smoke:** `npm run e2e` runs `e2e/smoke.spec.ts` in one Chromium: home, About through the navbar, then Back, failing on any console or page error. Playwright serves `ng serve --configuration production` on port 7110 (`E2E_PORT` overrides), never the 7100 dev server. The GA loader is answered locally, so a run never counts as a visit. It is not part of `npm test` or the pre-commit hook; any cross-browser matrix belongs to the qa spec.

### Pre-commit hook

A git hook in `.githooks/pre-commit` runs `npm test` before every commit and blocks on failure. It is installed automatically by the `prepare` script when `npm install` runs (`git config core.hooksPath .githooks`). Manual install:

```bash
git config core.hooksPath .githooks
```

If tests need to be skipped for an emergency commit, use `git commit --no-verify` — but file a follow-up to fix the broken test, don't leave it red.

## Deep Docs

Full project context lives in `unwritten-ops/projects/unwritten-co/` (paths below are relative to that folder; some sit under `reference/`):
- `project.md` — project overview
- `design-standards.md` — design tokens, type, colors, visual guides
- `voice.md` — voice and content standards
- `reference/marketing-standards.md` — marketing content rules
- `reference/tooling-configs.md` — tooling configs

Or search the knowledge base:
```
qmd query "Unwritten <your question>"
```
