# SlotWords

**MAKE WORDS • EARN COINS**

A mobile-first puzzle game on a slot machine: pull the lever for letters and lucky (or unlucky) symbols, and solve the phrase on the marquee in as few pulls as you can.

Plain HTML, CSS and JavaScript modules. No build step, no dependencies.

## Run it

ES modules need a web server (opening `index.html` straight from disk won't work):

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

It also runs as-is on GitHub Pages (Settings → Pages → deploy from branch `main`, folder `/`).

## How to play

Solve the puzzle on the marquee in as few pulls as you can.

1. Pull (tap or drag) the red lever. Each pull costs 1 coin, and you get 8 pulls per puzzle.
2. Each reel lands on a letter, a blank symbol, or an action symbol. Tap **one** letter to try it in the puzzle. Every copy of it lights up.
3. Tap **SOLVE** at any time and type the answer. A wrong guess costs a pull.
4. Solving pays more the fewer pulls you used. Out of pulls? You get one free last guess.

**Action symbols**: Lucky 7 (pick any letter), Horseshoe (a free letter), Bell (this pull is free), Black cat (costs an extra pull), Ice (vowels are frozen).
**Blanks**: cherry, diamond, bar, lemon. They do nothing alone, but three alike pay: cherries +5 coins, diamonds +10, bars a free pull, lemons… nothing.

If you're broke, pulls are on the house.

## Project layout

| Path | What it does |
| --- | --- |
| `js/config.js` | **Tuning**: pull cost, pulls per puzzle, payout table, symbol odds and effects, letter odds, tutorial pulls |
| `js/puzzles.js` | **Puzzle bank**: clues and answers. Add your own here |
| `js/logic/game.js` | Game rules (no DOM): pulls, picks, symbol effects, solving, coins |
| `js/logic/faces.js` | What the reels land on |
| `js/logic/puzzles.js` | Shuffled puzzle order without repeats |
| `js/ui/machine.js` | Bulbs, reels, marquee board, lever |
| `js/ui/symbols.js` | SVG art for the reel symbols |
| `js/ui/coins.js` | Coin pile, payout animation, rolling counter |
| `js/ui/tutorial.js` | Intro card and practice puzzle |
| `js/ui/audio.js` | Synthesized sounds |
| `tests/logic.test.mjs` | Rule tests: `node tests/logic.test.mjs` |

## Playtesting helpers (URL options)

- `?puzzle=w1`: play a specific puzzle next (ids in `js/puzzles.js`)
- `?pulls=seven,A,lemon,E,R,cherry|ice,O,A,S,T,diamond`: script the reels, one pull per `|`
- `?seed=42`: repeatable random pulls and puzzle order
- `?tutorial`: force the tutorial
- `?reset`: wipe saved coins, progress and settings

In the browser console, `slotwords.game` and `slotwords.CONFIG` are exposed.

## Credits

- Fonts: Lobster, Russo One and Archivo Black (SIL Open Font License), via Fontsource.
