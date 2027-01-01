// Zones and day types, in the order of the six-week schedule doc.

export const STARTER = { emoji: "🐥", name: "Pip" };
export const BOSS = { emoji: "👾", name: "Mixmaster" };
export const TROUBLE = { emoji: "👻", name: "Trickster" };
export const SPEEDSTER = { emoji: "🐆", name: "Zoomer" };

export const ZONES = [
  { id: "z1-2", label: "1s and 2s", numbers: [1, 2], monster: { emoji: "🐸", name: "Hoppit" } },
  { id: "z10", label: "10s", numbers: [10], monster: { emoji: "🦉", name: "Hootle" } },
  { id: "z5", label: "5s", numbers: [5], monster: { emoji: "🐙", name: "Inkle" } },
  { id: "z11", label: "11s", numbers: [11], monster: { emoji: "🦔", name: "Prickle" } },
  { id: "z3", label: "3s", numbers: [3], monster: { emoji: "🐢", name: "Shellby" } },
  { id: "z4", label: "4s", numbers: [4], monster: { emoji: "🦎", name: "Zigzag" } },
  { id: "z9", label: "9s", numbers: [9], monster: { emoji: "🐝", name: "Buzzle" } },
  { id: "z6", label: "6s", numbers: [6], monster: { emoji: "🦀", name: "Snapper" } },
  { id: "z7", label: "7s", numbers: [7], monster: { emoji: "🦖", name: "Rexling" } },
  { id: "z8", label: "8s", numbers: [8], monster: { emoji: "🐲", name: "Emberling" } },
  { id: "z12", label: "12s", numbers: [12], monster: { emoji: "🦄", name: "Glimmer" } },
];

export const SPEED_GROUPS = [
  { id: "s1", label: "1s, 2s, 5s, 10s, 11s", numbers: [1, 2, 5, 10, 11] },
  { id: "s2", label: "3s, 4s, 9s", numbers: [3, 4, 9] },
  { id: "s3", label: "6s, 7s, 8s, 12s", numbers: [6, 7, 8, 12] },
  { id: "s4", label: "Full mix", numbers: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
];

export const CHECKUP_LABELS = ["Baseline", "Midpoint", "Final"];

// Share of quick answers in the catch round needed to win the monster
// ("Mostly quick answers? Move on.").
export const CATCH_SHARE = 0.8;
// A slow or missed fact comes back, up to this many tries per battle.
export const MAX_TRIES = 4;
// Cap on mixed rounds so a session stays near ten minutes.
export const ROUND_SIZE = 24;
