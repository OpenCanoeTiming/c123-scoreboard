# Claude Code Instructions - C123 Scoreboard

## Project

Real-time scoreboard for canoe slalom races. On-site display for race officials and spectators. Works with data from c123-server via WebSocket.

**GitHub:** OpenCanoeTiming/c123-scoreboard | **License:** MIT | **Status:** Migration to the on-site contract in M3 (Rebuild 2026/27); venues run `legacy-2026` (v3.5.4)

---

## Rebuild 2026/27 — read first

- **Design (normative):** c123-server `main`, `docs/arch/` — start at `README.md` (reading order, implementation sequence); then `CONTRACTS.md`, `DECISIONS/ADR-*`, `TEST-ARCHITECTURE.md`. Point to it, never restate it. A default for a case nobody recorded gets no rule; a maintainer ruling is one row in `docs/arch/RULINGS.md`.
- **Legacy line:** venues run tag `legacy-2026`; branch `legacy/2026` takes `fix:` commits only. `main` is the rebuild, in place: replaced code is deleted, never kept beside the new.
- **Releases:** rebuild code reaches no venue. Release Please PRs on `main` stay unmerged during the rebuild (no 3.x release from rebuild code); the rebuild ships as `Release-As: 4.0.0` when M6 Release 1.0 closes (see "Rebuild versioning" below).
- **Target:** the Jarní slalom, early April 2027, slalom only. Everything runs on the new line, the new live included: no shadow run, the legacy line is the fallback. Order of work: server shell → scoreboard → penalty-check → live-mini.
- **Work items:** one issue each in project "Rebuild 2026/27" (https://github.com/orgs/OpenCanoeTiming/projects/3), milestones M2 Server shell · M3 Scoreboard · M4 Penalty-check · M5 Live · M6 Release 1.0 (Jarní slalom). The milestone `Hardening (after Jarní slalom)` is a parking place: nobody works on it before the race.
- **How a change is made:** c123-server `CONTRIBUTING.md`. The failing test is its own commit before the code that passes it; a review blocks only for a defect; no rule or test for a situation nobody recorded. Tiers and the `Clock` rule: `TEST-ARCHITECTURE.md` §3, §5.
- **Client repos:** definition of done = `CLIENT-OBLIGATIONS.md` Common + "c123-scoreboard". A wrong obligation is fixed in c123-server `docs/arch` (same PR as the cited section, or label `obligations-unchanged`), never by deviating here.
- **Upstream provenance** stays in the private c123-protocol-docs repo; public repos state behaviour only, never how it was established.
- **Git:** conventional commits; Release Please owns versions and CHANGELOG; squash merges; `git add <file>`, never commit `.claude/` or `.superpowers/`. Czech with the maintainer, English in code, commits and docs.

---

## Architecture

The board consumes the on-site contract (CONTRACTS §7) and nothing else: transport (REST hydration, `/ws`) → store → `selectBoardView` → `BoardView` → components. Configuration travels on `/ws/client`. Time passes only through the injected `Clock` (`src/clock`). See [docs/architecture.md](docs/architecture.md).

---

## Key References

| Purpose | Path |
|---------|------|
| **Definition of done (M3)** | `../c123-server/docs/arch/CLIENT-OBLIGATIONS.md` → Common + "c123-scoreboard" |
| **Test tiers, Clock rule** | `../c123-server/docs/arch/TEST-ARCHITECTURE.md` §3.3, §5 |
| **Architecture** | `./docs/architecture.md` |
| **Display lifetimes** | `./docs/timing.md` |
| **Testing and guards** | `./docs/testing.md` |
| **Troubleshooting** | `./docs/troubleshooting.md` |
| **Server API** | `../c123-server/docs/arch/CONTRACTS.md` §7 |
| **Protocol docs** | `../c123-protocol-docs/` |
| **Recordings for testing** | `../c123-protocol-docs/recordings/` |

---

## Important Rules

1. **Phase choice is the board's** — no "current race" comes from the server; choose from `Phase.status`, `stage`, `programmeOrder`, the on-course set and `Standing.asOf`, and cycle or split when several Phases run (CLIENT-OBLIGATIONS, rendering clients).
2. **Rebuild in place** — the migration replaces code on `main`; replaced code is deleted, not kept beside the new. The legacy board is `legacy/2026` (fix-only).
3. **Render, never interpret** — show what the contract delivers (`status`, `placement`, `Standing`, the on-course set); detect no finish, parse no gate string, merge nothing (ADR-002).
4. **No direct timers** — `setTimeout`, `setInterval`, `requestAnimationFrame`, `Date.now`, `performance.now` are lint errors in all of `src/` except `src/clock/` and tests; use the `Clock` (CLIENT-OBLIGATIONS L120).
5. **No interpretation logic, no tier-1 tests of it** — finish, gates, rank and run merging are the server's; the board imports none (guards: `src/__tests__/legacyProducerGone.test.ts`, `src/components/__tests__/importBoundary.test.ts`).
6. **Comments and test names say why, in words** — a ruling (R-nn) or a section of `docs/arch` may be named where it is the reason; never an issue number, a pull request number or a review round.

---

## Development

```bash
# Install (needs NODE_AUTH_TOKEN: a classic PAT with read:packages, for @opencanoetiming/c123-contract on GitHub Packages)
NODE_AUTH_TOKEN=<token> npm install

# Dev server
npm run dev

# Tests
npm test

# Build
npm run build
```

**Without a server:** `?source=fixture&fixture=<id>` plays a synthetic fixture from `tests/fixtures/synthetic/` through the store and view-model, e.g. `http://localhost:5173/?source=fixture&fixture=slalom-populated-board`. Behaviour tests (tier 3) feed the same fixtures through the harness with a fake `Clock` (TEST-ARCHITECTURE §3.3); CI runs `npm run test:e2e:ci` on them.

**Against a server:** in c123-server, `npm run dev:env` starts a recording player and the on-site process on free ports (see its README and `scripts/dev-env.mjs`):

```bash
# in c123-server (the gh token needs read:packages: gh auth refresh -s read:packages)
NODE_AUTH_TOKEN=$(gh auth token) C123_PROTOCOL_DOCS=../c123-protocol-docs \
  npm run dev:env -- --recording 2026-04-19-jarni-ne-odp --speed 10 --state-dir <fresh dir>
# ports are in <state-dir>/state.json; stop with: npm run dev:env -- --down --state-dir <dir>
```

Open the board with `http://localhost:5173/?server=127.0.0.1:<serverPort>`; without `?server=` it runs discovery. Recordings: `node tools/recordings-cli.js list` in c123-protocol-docs ([README](../c123-protocol-docs/recordings/README.md#quick-start)).

### Real-race check (tier 4, local)

`npm run check:race` compares the built board with a c123-server on-site process replaying a recording. Not in CI: the recordings are not public.

```bash
npm run build                    # the script serves dist/ and does not build
# in c123-server (ports are in <state-dir>/state.json; gh token needs read:packages: gh auth refresh -s read:packages)
NODE_AUTH_TOKEN=$(gh auth token) C123_PROTOCOL_DOCS=../c123-protocol-docs \
  npm run dev:env -- --recording 2026-04-19-jarni-ne-odp --speed 10 --state-dir <fresh dir>
npm run check:race -- --server 127.0.0.1:<serverPort> --control 127.0.0.1:<controlPort>
npm run dev:env -- --down --state-dir <dir>      # in c123-server
```

One board per class in both layouts, every row read from the DOM and compared with `/api/classes/{classId}/standings` (rank, bib, time, penalty, behind, mark, `*`); a missing or extra row, a different order or cell fails the run (exit 1). The compared standing is the Phase of the latest whole-class Standing, and the board's title must name that Phase. Rules and format are in the header of `scripts/race-check.mjs`. Without `--control` the run waits only for a quiet period (`--quiet`, default 30 s).

---

## Workflow

Rebuild rules: see "Rebuild 2026/27 — read first" above. Every change starts with a GitHub issue.

### 1. Rozbor (Analysis)
- Comment on issue: restate problem, challenge the idea, define scope, identify risks
- Use `/second-opinion` for non-trivial architectural decisions

### 2. Plan
- Use Claude Code plan mode to design implementation
- Post plan summary to issue: key decisions, files to change, approach
- Get user confirmation before implementation

### 3. Implement
- Branch from main: `feat/{N}-{slug}` or `fix-{N}-{slug}`
- Commit incrementally, push regularly
- Comment on issue with progress updates

### 4. PR & Review
- Every issue → PR with `Closes #N`
- Include the verification: commands run, exit codes, CI run link; for a migration item, the CLIENT-OBLIGATIONS lines it closes
- Summarize what changed and why

---

## DEVLOG.md

Append-only record of dead ends, surprising problems, and solutions. Never edit existing entries.

```markdown
## YYYY-MM-DD — Short description

**Problem:** What went wrong or didn't work
**Attempted:** What was tried
**Solution:** What actually worked (or: still open)
**Lesson:** What to remember next time
```

---

## Language

- User communication: **Czech**
- Documentation (README, docs): **English**
- Code, comments, commit messages: **English**

---

## Commit Message Format

```
feat: show the provisional mark on a result row
fix: keep the finisher on top for the full display time
test: add a fixture for a contradicted finish
```

---

## Versioning & Releases

This project uses **Release Please** (commit-based) for automatic versioning. **Never manually bump `package.json` version or edit `CHANGELOG.md`** — Release Please owns both via its rolling release PR.

### How it works

1. Every push to `main` runs `.github/workflows/release-please.yml`.
2. Release Please keeps a rolling **release PR** open (label `autorelease: pending`) that aggregates pending changes and proposes the next version.
3. Merging the release PR creates a commit `chore(main): release X.Y.Z`, tag `vX.Y.Z`, and a GitHub Release with generated CHANGELOG.
4. Scoreboard is a browser app, not an npm package — there is no `publish.yml`. The GitHub Release is the release artifact.

### Commit types and bump rules

| Commit type | Bump | Shown in CHANGELOG |
|---|---|---|
| `feat:` | **minor** | ✓ Features |
| `fix:` / `perf:` | **patch** | ✓ Bug Fixes / Performance |
| `feat!:` or `BREAKING CHANGE:` | **major** | ✓ Features |
| `revert:` | none | ✓ Reverts |
| `docs:` | none | hidden |
| `chore:` / `ci:` / `test:` / `style:` / `refactor:` / `build:` | **none** | hidden |
| `chore(deps):` / `chore(deps-dev):` (dependabot) | **none** | hidden |

### Rules for agents preparing PRs

1. **Always use conventional commits** (`feat:`, `fix:`, `chore:`...). Release Please reads commit prefixes to decide bumps.
2. **Don't edit `package.json` version or `CHANGELOG.md`** in regular PRs — Release Please owns those.
3. **Don't merge the release PR together with feature PRs** — it must be the last to merge in a release cycle.
4. **PR title should keep the commit prefix** (squash merges — ensure the final merged commit stays conventional).
5. **Never commit skill state** — `.superpowers/` and `.claude/` are local per-session tool state. Prefer `git add <file>` over `git add -A`.

### Rebuild versioning (maintainer decision 2026-10-18)

During the rebuild, the Release Please PR on `main` is left **unmerged**: no 3.x release is cut from rebuild code (any `feat:` on `main` would otherwise propose 3.6.0). When milestone M6 Release 1.0 closes, the rebuild ships as 4.0.0, with this footer on the closing commit:

```
Release-As: 4.0.0
```

Venue fixes in the meantime go to `legacy/2026`.
