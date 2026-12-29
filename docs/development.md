# Development Guide

How to develop the scoreboard. The design it implements is in c123-server `docs/arch/` (CONTRACTS section 7, CLIENT-OBLIGATIONS "c123-scoreboard").

---

## Prerequisites

| Requirement | Version | Notes |
|-------------|---------|-------|
| Node.js | 20.19+ on 20.x, 22.13+ on 22.x, or 24+ | the range the build tools support |
| npm | 10+ | Comes with Node.js |
| `NODE_AUTH_TOKEN` | | A token with `read:packages`, for `@opencanoetiming/c123-contract` on GitHub Packages |

---

## Quick Start

```bash
NODE_AUTH_TOKEN=<token> npm ci
npm run dev          # http://localhost:5173
npm test -- --run
```

---

## Project Structure

```
src/
├── App.tsx, main.tsx   # URL parameters, live and fixture producers
├── clock/              # The Clock; the only place that calls real timers
├── transport/          # REST hydration, /ws, liveness
├── store/              # Domain state and its pure update functions
├── view/               # selectBoardView, BoardView, display policy
├── components/         # Render a BoardView
├── hooks/              # useLayout, useAutoScroll, useFitScale, useAssets
├── config/             # Server discovery, /ws/client channel
├── fixture/            # Synthetic fixtures through the store, tier-3 harness
├── contract/           # Guards on the pinned contract package
├── styles/, utils/, test/
tests/
├── e2e/                # Playwright specs on fixtures
└── fixtures/synthetic/ # Domain-state fixtures
scripts/race-check.mjs  # Tier-4 real-race check (local)
```

See [architecture.md](architecture.md).

---

## NPM Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Development server (Vite) |
| `npm run build` | Typecheck and build for production |
| `npm run preview` | Preview the production build |
| `npm test` | Unit and tier-3 tests (Vitest) |
| `npm run test:e2e` | All Playwright specs |
| `npm run test:e2e:ci` | The Playwright specs CI runs (fixtures, no server) |
| `npm run check:race` | Tier-4 check against a c123-server replaying a recording (local) |
| `npm run lint` | ESLint, including the timer rule |

---

## Development Workflow

### 1. A synthetic fixture (no server)

```bash
npm run dev
# http://localhost:5173/?source=fixture&fixture=slalom-populated-board
```

Fixture ids are the file names in `tests/fixtures/synthetic/`.

### 2. Against a c123-server

In c123-server, start a recording player and the on-site process in one command. It needs the recordings of the private c123-protocol-docs repository, which are not public; without them use a synthetic fixture (step 1) or the `?server=` of a real server:

```bash
# in c123-server
NODE_AUTH_TOKEN=$(gh auth token) C123_PROTOCOL_DOCS=../c123-protocol-docs \
  npm run dev:env -- --recording 2026-04-19-jarni-ne-odp --speed 10 --state-dir <fresh dir>
# stop it with: npm run dev:env -- --down --state-dir <dir>
```

The ports are in `<state-dir>/state.json`. Then open the board with the server port:

```
http://localhost:5173/?server=127.0.0.1:<serverPort>
```

Without `?server=` the board tries the last server it found, then only the machine itself, because the page is on `localhost`. A server on another machine needs `?server=`.

### 3. Test changes

```bash
npm test -- --run
npm test -- src/view/selectBoardView.test.ts   # one file
```

---

## Coding Standards

### TypeScript

- **Strict mode** enabled - no `any` types
- Use proper typing for all function parameters and returns
- Prefer interfaces over types for object shapes
- Use path aliases (`@/components/...`) for imports

```typescript
// Good
import { formatName } from '@/utils/formatName'

// Avoid
import { formatName } from '../../utils/formatName'
```

### React Components

- **Function components** with hooks
- One component per file (matching component name)
- Co-locate tests in `__tests__/` subdirectory

```
ComponentName/
├── ComponentName.tsx
├── ComponentName.module.css
├── index.ts
└── __tests__/
    └── ComponentName.test.tsx
```

### CSS

CSS Modules next to each component (`ComponentName.module.css`); shared variables in `src/styles`. See [components.md](components.md).

### Naming Conventions

| Type | Convention | Example |
|------|------------|---------|
| Components | PascalCase | `ResultsList.tsx` |
| Hooks | camelCase with `use` prefix | `useAutoScroll.ts` |
| Utilities | camelCase | `formatName.ts` |
| Types/Interfaces | PascalCase | `BoardView`, `ResultRowView` |
| Constants | UPPER_SNAKE_CASE | `FINISH_DISPLAY_DURATION` |
| CSS files | Component name | `ResultsList.module.css` |

---

## Testing

### Test Framework

- **Vitest** - unit tests (Jest-compatible)
- **Playwright** - E2E and visual tests
- **Testing Library** - React component testing

### Running Tests

```bash
npm test                    # Watch mode
npm test -- --run           # Run once
npm run test:e2e:ci         # Playwright on fixtures (once: npx playwright install chromium)
```

Time in tests passes only through the fake Clock; see [testing.md](testing.md).

### Writing Unit Tests

```typescript
// src/utils/__tests__/formatName.test.ts
import { describe, it, expect } from 'vitest'
import { formatName } from '../formatName'

describe('formatName', () => {
  it('returns an empty string for null', () => {
    expect(formatName(null)).toBe('')
  })

  it('trims whitespace', () => {
    expect(formatName('  KREJČÍ Jakub  ')).toBe('KREJČÍ Jakub')
  })
})
```

### Writing Component Tests

```typescript
// src/components/__tests__/Title.test.tsx
import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { Title } from '../EventInfo/Title'

describe('Title', () => {
  it('renders the event name', () => {
    render(<Title title={{ event: 'Test Event', category: 'K1M', run: '1' }} />)
    expect(screen.getByText('Test Event')).toBeInTheDocument()
  })
})
```

### Test Directory Structure

Tests sit next to the code (`*.test.ts(x)`) or in a `__tests__/` folder beside it; Playwright specs are in `tests/e2e/`.

---

## Debugging

1. **React DevTools** - component tree
2. **Network tab** - the `/ws` and `/ws/client` WebSockets and the REST hydration
3. **A fixture** - reproduce a display problem with a synthetic fixture and `?source=fixture`

See [troubleshooting.md](troubleshooting.md) for common problems.

---

## Git Workflow

### Branch Naming

```
feat/<issue>-<slug>
fix/<issue>-<slug>
docs/<topic>
```

### Commit Messages

Use conventional commits format:

```
feat: show the provisional mark on a result row
fix: keep the finisher on top for the full display time
test: add a fixture for a contradicted finish
docs: update architecture documentation
```

### Pre-Commit Checklist

Before committing:
1. `npm run lint` - no lint errors
2. `npm test` - all tests pass
3. `npm run build` - build succeeds

---

## Path Aliases

`@/*` resolves to `src/*` (`tsconfig.app.json`, `vite.config.ts`, `vitest.config.ts`).

---

## Build Configuration

### Vite

Development and build tool. Configuration in `vite.config.ts`:
- React plugin for JSX
- Path alias resolution
- Chunk optimization (vendor split)

### Environment Variables

| Variable | Usage | Example |
|----------|-------|---------|
| `VITE_BASE_URL` | Deployment base path | `/scoreboard/` |

```bash
# Build with custom base URL
VITE_BASE_URL=/scoreboard/ npm run build
```

---

## Related Documentation

- [Architecture](architecture.md) - system design, data flow
- [Components](components.md) - React component reference
- [Configuration](configuration.md) - remote config
- [URL Parameters](url-parameters.md) - URL parameter reference
- [Testing](testing.md) - test commands and guards
- [Troubleshooting](troubleshooting.md) - common issues
