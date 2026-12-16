# SlotWords

**MAKE WORDS • EARN COINS**

A mobile-first word game on a slot machine: pull the lever, hold the letters you like, pull again, make a word, and collect coins equal to the letter values you used.

Plain HTML, CSS and JavaScript modules. No build step, no dependencies.

## Run it

ES modules need a web server (opening `index.html` straight from disk won't work):

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

It also runs as-is on GitHub Pages (Settings → Pages → deploy from branch `main`, folder `/`).

## How a round works

`READY → FIRST_SPIN → HOLD_SELECTION → SECOND_SPIN → SOLVE → RESULT → NEXT_ROUND`

1. Pull (tap or drag) the red lever. All six reels spin.
2. Tap reels to hold them (they glow green). Pull again; only unheld reels spin.
3. Build a word from any of the six letters: tap tiles on the LED panel (or the reels, or type on a keyboard). Tap a word tile to remove it, drag it to move it.
4. Submit. You earn the sum of the values of the letters you used. **NO WORD** skips the hand with no penalty.
5. Coins drop into the tray. Tap anywhere to skip the animation.

The first visit runs a short tutorial with a scripted practice hand. Replay it from Settings or the **?** button.

## Project layout

| Path | What it does |
| --- | --- |
| `js/config.js` | **Tuning**: letter values, letter weights, minimum word length, vowel guarantee, animation speed, test hands |
| `js/logic/game.js` | State machine (no DOM): spins, holds, word building, validation, coin accounting |
| `js/logic/letters.js` | Weighted random letters and scripted hands |
| `js/logic/scoring.js` | Scoring, `C(2) + A(1) + …` breakdowns, word checks |
| `js/logic/dictionary.js` | Loads the word list |
| `js/logic/rng.js` | Seedable random numbers |
| `js/ui/machine.js` | Bulbs, reels, LED panel, lever |
| `js/ui/coins.js` | Coin pile and payout animation |
| `js/ui/tutorial.js` | Intro card and guided practice round |
| `js/ui/audio.js` | Synthesized sound effects |
| `data/words.txt` | 42,000 English words, 2–6 letters |
| `tests/logic.test.mjs` | Logic tests: `node tests/logic.test.mjs` |

## Playtesting helpers (URL options)

- `?hand=CATSOW`: first spin lands on CATSOW
- `?hand=STARKQ-STARED`: first spin STARKQ, then unheld reels land on STARED's letters
- `?hand=tutorial`, `?hand=heavy`, `?hand=novowel`: named test hands from `config.js`
- `?seed=42`: repeatable random spins
- `?tutorial`: force the tutorial
- `?reset`: wipe saved coins and settings

In the browser console, `slotwords.game` and `slotwords.CONFIG` are exposed for poking at state.

## Credits

- Word list: [`word-list`](https://github.com/sindresorhus/word-list) by Sindre Sorhus (MIT), trimmed to 2–6 letters.
- Fonts: Lobster, Russo One and Archivo Black (SIL Open Font License), via Fontsource.
