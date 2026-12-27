# Testing

```bash
npm test -- --run        # unit and tier-3 tests (vitest, jsdom), single run
npm run lint             # includes the timer rule
npx tsc -b               # typecheck
npm run build
npx playwright install chromium   # once, the browser the e2e tests need
npm run test:e2e:ci      # Playwright on synthetic fixtures (no server needed)
npm run check:race       # tier 4, local only, see below
```

## Tiers

Tiers and the Clock rule are defined in c123-server `docs/arch/TEST-ARCHITECTURE.md` (sections 3 and 5). In this repository:

| Tier | What | Where |
|------|------|-------|
| 1 | Pure units: formatting, store functions, selectors, hooks | `src/**/*.test.ts(x)`, `src/**/__tests__/` |
| 3 | Behaviour: a synthetic fixture fed through store and view-model with a fake Clock | `src/fixture/harness.ts`, `src/view/*.test.ts(x)`; fixtures in `tests/fixtures/synthetic/` |
| e2e | The board in a browser (the development server), fixtures through `?source=fixture&fixture=<id>`, both layouts | `tests/e2e/*.spec.ts` (`npm run test:e2e:ci`) |
| 4 | The whole line against a real recording | `npm run check:race` (local, not in CI) |

There are no tier-1 tests of interpretation logic: the board holds none (finish, gates, rank and run merging come from the server).

## Fixtures

A fixture is a JSON file of contract messages with a header naming the contract version (`slalom-populated-board`, `slalom-finish`, `slalom-two-on-course`, ...). The harness refuses a fixture produced against another contract version than the pinned package. Time in a fixture and in tests passes only through the fake Clock (`src/clock/fakeClock.ts`); the e2e specs use Playwright's `page.clock`.

## Component tests

Components render a `BoardView`. Tests build one with the helpers in `src/test/views.ts` and render the component; nothing reaches the store or the contract from `src/components` (guard: `src/components/__tests__/importBoundary.test.ts`).

## Guards

| Guard | Fails when |
|-------|------------|
| `src/clock/clock-lint-rule.test.ts` | the timer rule stops covering a folder of `src/` other than `src/clock/` |
| `src/__tests__/legacyProducerGone.test.ts` | finish detection, gate parsing or `src/providers` come back |
| `src/components/__tests__/importBoundary.test.ts` | a component imports past the BoardView seam |
| `src/contract/__tests__/contract-package.test.ts` | the pinned contract package changes under the board |

## Real-race check (tier 4)

See "Real-race check" in `CLAUDE.md` and the header of `scripts/race-check.mjs`. It needs a c123-server started with `npm run dev:env` and a built `dist/`.
