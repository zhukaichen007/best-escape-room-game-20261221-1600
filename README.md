# Salt & Starlight — The Keeper's Study

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/zhukaichen007/best-escape-room-game-20261221-1600/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/zhukaichen007/best-escape-room-game-20261221-1600/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

Entered in [Make the best escape room game](https://make.fun/bounty/best-escape-room-game-20261221-1600?ref=keen-badger-89-8798) on make.fun.

Old keeper Elias Wren vanished at dusk, leaving his study locked from the
inside and the great lamp unlit. You came up the cliff path to warn him
about the gale — and the heavy oak door swung shut behind you. Three locks
stand between you and the night air, and at least one clue is hiding in
plain sight the whole time.

## Play

Open `game/index.html` in a desktop browser — it plays fully offline, no
build step, no network requests. Everything (the room, the rain, the sea,
every creak and clockwork tick) is drawn and synthesised in code; there are
no image, font or audio assets. For local serving instead: `node serve.ts`.

- **Look** — move the mouse; named things can be examined, and the
  narration panel keeps Elias's story in view.
- **Take & use** — click to collect into the inventory bar. Select an
  item, then click where to use it. Click a selected item again to
  examine it (the torn note is worth re-reading).
- **Think** — codes come from clues in the room. `H` asks for a hint
  (six total, escalating from nudge to plain truth, and each one costs
  score), `Esc` closes panels, `M` mutes, `P` pauses, number keys work
  the keypad, arrow keys turn the dials.

A run is timed and move-counted; escaping earns a score and a grade from
S ("keeper-grade") down to D ("the tide sends its regards").

## The room (spoiler-light)

One frame, one room: a seascape painting, a stopped wall clock, a storm
window with a sheltering gull, a tide chart, a glass cabinet with three
symbol dials, an iron wall safe with a four-digit keypad, a lamp
mechanism with an empty socket, and the oak door. The chain runs through
a hidden key, a locked drawer and a torn note; a code derived from
something you have been looking at since you walked in; a crank that
wakes the lamp and throws three painted signs onto the wall; and a final
heavy iron key. Wrong codes and wrong dials are refused with feedback,
nothing can be lost or broken, and restart always resets cleanly.

## Layout

- `game/` — the static game (`index.html`, `style.css`, `src/*.js`:
  art, audio, data, logic). Classic scripts, so `file://` works.
- `screenshots/` — four real renders: mid-game room, keypad, the clock
  clue, and the escape.
- `main.ts` — copies `game/` + `screenshots/` to the output directory
  and writes `dossier.json` via `vendor/makefun-game.ts`.
- `serve.ts` — a dependency-free static server for local play.

## License

MIT — see `LICENSE`.
