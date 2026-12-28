# Components

Components render a `BoardView` (`src/view/boardView.ts`) and nothing else: display strings and flags, no contract or store types. A component reads it with `useBoardView()` or receives the relevant part as props; an import rule (`src/components/__tests__/importBoundary.test.ts`) keeps contract, store and transport imports out of `src/components`.

## Where the view comes from

`src/App.tsx` reads the URL (`?server=`, `?source=fixture&fixture=`, `?category=`, ...) and mounts one of two producers under a `BoardProvider`: the live one (transport, store, `selectBoardView`) or a synthetic fixture. Both hand the components the same `BoardView`.

| `BoardView` field | Rendered by |
|-------------------|-------------|
| `connection` | `ConnectionStatus` |
| `title` | `EventInfo` (`Title`, `TopBar`) |
| `dayTime` | `TimeDisplay` (vertical layout; the board's policy keeps it off) |
| `featured` | `CurrentCompetitor` (the featured on-course row, gate penalties) |
| `rows`, `resultsScroll` | `ResultsList`, `ResultRow` |
| `visibility` | which of the blocks above are shown |

Other folders: `Layout` (page frame for vertical and ledwall), `Footer`, `TimeDisplay`, `ErrorBoundary`.

## Hooks (`src/hooks`)

| Hook | Role |
|------|------|
| `useLayout` | Layout mode (`?type=`, else aspect ratio >= 1.5 is ledwall), row count (`?displayRows=`), row height |
| `useAutoScroll` | Auto-scroll state machine of the results list; paced by `BoardView.resultsScroll` (highlight bib, someone racing); timers on the Clock |
| `useFitScale` | Scales the ledwall board to fit the viewport |
| `useAssets` | Logo and banner URLs: a pushed image, then URL parameters, then a pushed "none" (nothing shown, null), then the default graphic |

## Styling

CSS Modules next to each component; shared variables in `src/styles`.

## Adding a component

1. Create `src/components/MyComponent/` with `MyComponent.tsx`, `MyComponent.module.css`, `index.ts`.
2. Take its data from the `BoardView`; add a field there (and in `selectBoardView`) if it is missing.
3. Test it with the `BoardView` builders in `src/test/views.ts`.
