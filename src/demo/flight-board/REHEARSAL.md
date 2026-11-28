# Flight board — rehearsal notes

Open with `npm run dev`, then `/?stage=board`. Add `&record=1` to put the page on
Stageshow's virtual clock for frame-exact recording.

## Gold copied

`dark-hero` (a row opening at the top of a list, its status changing on its own
pill), in the light theme to match the badges.

## What changed from the gold

- A departures board: title, two real flights (number, city, time), four
  placeholder rows at real line heights.
- The status pill is the repo's own `StatusBadge`, so its icon signatures and
  width/color morph play as in the component.
- Two scenes with different outcomes, so the loop isn't one beat twice:
  1. LH 401 arrives On time, BA 117 turns Departed and leaves, LH 401 boards.
  2. BA 117 arrives Delayed, LH 401 turns Departed and leaves, BA 117 boards.
- Seam: the board ends on BA 117 Boarding on top, the opening frame. Twin
  BA 117 rows sit above and below LH 401's closed slot and swap with `snap`.
  Statuses reset only while a row is closed. Loop length 12.8s.
- Compact (358 wide, below 760): 16px gutter top and left, window well past
  the right edge, no sidebar or time column.

## Film results

- Wide 760×440 and 390: `--gate` ends `rehearsal passed`.
- Remaining lines, intentional:
  - `lopsided` badge padding (3px left, 10px right): the badge spec's anatomy.
  - `vanishes with no exit`: badges remounted inside closed (zero-height) rows,
    and the invisible twin-row swap at the seam.

## Not checked

- Dark theme (the badges are light-only by spec).
- A real phone; compact was checked at 390 in Chrome only.
