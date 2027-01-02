# CONTINUITY

Last updated: 2027-01-02

## Goal

A collection of web games for Evan. First game: Times Monsters, for mastering
multiplication facts in line with the six-week schedule doc.

## Success criteria

- Works on a Fire tablet (touch) and on desktop (keyboard).
- Matches the schedule doc: 78 facts, three-second rule, number days, Mix-up,
  Trouble facts, Speed, check-ups with saved scores.

## Constraints and key decisions

- Static site, no build step; GitHub Pages from `main` root.
- Merge directly to `main`; Conventional Commits.
- No voice input (unlikely to work in the Fire tablet browser, and too laggy
  for the three-second rule). On-screen number pad; clock stops at first tap.
- Monster-battle style with original creatures (emoji art for the prototype).

## State

- Branch `claude/kind-turing-jmlrdc`, fast-forwarded into `main`.
- Times Monsters playable end to end. Round 2 added quieter feedback, typing
  the answer after a miss, an end-of-round recap, and a gentler "almost your
  friend" result with trouble facts first on the next visit.

- Round 3 added progress visuals: home strip (monsters and facts), "My facts"
  grid for the player, and 14 day stamps on the Grown-ups page.
- Round 4 added sound effects (`shared/sound.js`, Web Audio, mute button) and
  hit effects (burst, flash, shake, spin-down, confetti).

## Open items

- Not yet tried on a real Fire tablet.
- Not done yet: drawn characters, monsters that level up, player profiles, syncing
  between devices.
