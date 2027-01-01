# evan-games

Web games for a child. Static site on GitHub Pages (`main`, repo root):
https://longility.github.io/evan-games/

## Rules for this repo

- No build step and no dependencies: plain HTML, CSS and JavaScript modules.
  Use relative paths everywhere; the site is served under `/evan-games/`.
- Every game must work on a tablet (touch only, upright and sideways; the
  target device is an Amazon Fire tablet) and on a desktop (keyboard only).
- Merge directly to `main`, no pull requests: after checks pass, fast-forward
  `main` and push. Never force-push.
- Commit messages use Conventional Commits (`feat:`, `fix:`, `docs:`,
  `chore:`, optional scope such as `feat(times-monsters):`). This replaces the
  `NOISSUE:` prefix used in work repos.
- Original characters and art only; do not copy existing games.

## Checks

- `npm test` runs the logic tests (`games/**/*.test.js`).
- Play changed screens in a browser at tablet and desktop sizes before
  publishing.

## Times Monsters

Follows the owner's "Multiplication facts six-week schedule" doc. Fact logic is
in `games/times-monsters/facts.js` (no DOM), the schedule and tuning numbers in
`schedule.js`, screens in `game.js`. The three-second clock stops at the first
tap or key press, so typing speed does not count against the player.
