# evan-games

A collection of small web games for Evan. Live at
https://longility.github.io/evan-games/ (GitHub Pages serves `main` from the
repo root).

## Games

- **Times Monsters** (`games/times-monsters/`): win monsters by answering
  multiplication facts quickly. Follows the six-week multiplication schedule:
  facts 1 to 12, 78 facts with flips dropped, the three-second rule, number
  days, Mix-up, Trouble facts, Speed rounds and check-ups. Progress is kept in
  the browser on each device.

## Layout

```
index.html        home screen, one tile per game
shared/           styles and helpers every game can use (storage, sound effects)
games/<name>/     one folder per game, self-contained
```

Plain HTML, CSS and JavaScript modules. There is no build step and there are
no dependencies.

## Add a game

1. Create `games/<name>/index.html` (link `../../shared/base.css`).
2. Add a tile for it in the root `index.html`.

## Run and test

```bash
npm start
```

Then open http://localhost:8000/.

```bash
npm test
```
