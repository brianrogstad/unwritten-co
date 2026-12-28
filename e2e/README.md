# QA: browser journeys, matrix and the gate

The contract is `projects/unwritten-co/specs/qa-spec.md` in unwritten-ops.

## Run it

| Command            | What it does                                                                             |
| ------------------ | ---------------------------------------------------------------------------------------- |
| `npm run e2e`      | Every journey and accessibility scan across the matrix, against a local production build |
| `npm run gate`     | The regression gate: unit tests with coverage, script guards, then `npm run e2e`         |
| `npm run e2e:live` | The post-deploy smoke: `smoke.spec.ts` in Chromium against theunwrittencompany.com       |

A new machine needs the browsers once: `npx playwright install chromium firefox webkit`.

## Matrix

`playwright.config.ts` must match this table; `scripts/qa-matrix.test.mjs` fails when it doesn't.

| Project         | Playwright device | Viewport | Runs                                                      | Automated or manual |
| --------------- | ----------------- | -------- | --------------------------------------------------------- | ------------------- |
| `chromium`      | Desktop Chrome    | 1280×720 | nav, a11y, design, accessibility, smoke (also at 390×844) | Automated           |
| `firefox`       | Desktop Firefox   | 1280×720 | nav, a11y, design, accessibility                          | Automated           |
| `webkit`        | Desktop Safari    | 1280×720 | nav, a11y, design, accessibility                          | Automated           |
| `mobile-safari` | iPhone 14         | 390×664  | nav, a11y, design, accessibility                          | Automated           |

Not automated: a real Safari, a real phone, and Android. The WebKit and iPhone projects are
emulations. Checking on real hardware is manual and not part of the gate.

## Regression gate

`npm run gate` exits 0 before a change merges. It is run by hand: CI (`.github/workflows/ci.yml`)
runs the unit tests and script guards, and does not run the browser journeys.

After a deploy, `npm run e2e:live` exits 0. It answers Google Analytics locally, so a run is not
counted as a visit.

The accessibility scan fails on any serious or critical axe violation, on `/`, `/about` and
`/privacy`, with reduced motion on so that sections which fade in are read.

## Who owns what

Each check has one home. QA runs browsers; it does not restate another spec's check.

| Spec                   | Owns                                                                                                                                                                  | QA's part                                     |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| qa                     | Browser journeys, the matrix, the automated axe scan, the gate                                                                                                        |                                               |
| design                 | Token use, motion, breakpoints and the hero's fallback (`design.spec.ts`, `scripts/design-tokens.test.mjs`)                                                           | Runs them inside the gate                     |
| unit-tests             | Component logic and coverage                                                                                                                                          | Runs them inside the gate                     |
| test-infrastructure    | The unit runner, the pre-commit hook, the single-browser smoke                                                                                                        | Extends its Playwright config; runs the smoke |
| accessibility          | Fixing what a scan finds, the conformance cases (`accessibility.spec.ts`: zero axe findings, focus, menu, tap size, motion, reflow) and the manual screen-reader pass | Runs them inside the gate                     |
| performance-and-deploy | Lighthouse, load numbers, the deploy workflow                                                                                                                         | None                                          |
| seo                    | Titles, social tags, sitemap, structured data                                                                                                                         | None; the smoke's address checks are seo's    |
| site                   | What the pages say and how the site is put together                                                                                                                   | Checks that the built site behaves            |
