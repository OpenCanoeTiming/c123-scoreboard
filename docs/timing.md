# Display timing

The lifetimes below are the board's own display policy, defined in `src/view/displayPolicy.ts`. Each is measured from the receipt of the event that starts it, read through the injected `Clock`, and re-evaluated on a Clock tick every `TICK_PERIOD_MS`, so a lifetime ends no later than one tick after its deadline.

| Constant | Value | Purpose |
|----------|-------|---------|
| `FINISH_DISPLAY_DURATION` | 8000 ms | A finisher stays on top of the board, with his rank beside the result once the results row has it; after a second run only when the combined result delivered with the rank equals that run's own total, so a worse second run shows none |
| `FINISHED_GRACE_PERIOD` | 5000 ms | A finisher still counts as on course (Phase choice) |
| `HIGHLIGHT_DURATION` | 5000 ms | The finisher's result row is highlighted |
| `DEPARTING_TIMEOUT` | 3000 ms | An athlete whose run ends in a mark stays on the row as departing |
| `TICK_PERIOD_MS` | 250 ms | Clock tick on which the lifetimes are re-evaluated |

Auto-scroll timings (page interval, view time of a highlighted row) live in `src/hooks/useAutoScroll.ts` and also run on the Clock.
