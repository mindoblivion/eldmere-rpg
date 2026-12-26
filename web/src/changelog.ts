// Player-visible changes, newest first. The HUD shows the newest entry in the
// More drawer, so keep every line short and free of developer words.
export interface ChangelogEntry {
  version: string;
  date: string;
  lines: string[];
}

// Version numbers here must match the shipped versionName. Walter's call
// 2026-12-26: keep versionName 1.1.0. The old 1.2/1.3/1.4 entries were
// development milestones that never shipped as separate releases, so their
// contents are folded into the single 1.1.0 entry below; the 1.0.x entries
// stay as pre-release history. test:release guards the match.
export const CHANGELOG: ChangelogEntry[] = [
  {
    version: "1.1.0",
    date: "Dec 2026",
    lines: [
      "Thirteen side quests from the people of Brindle and beyond.",
      "First boss Snagtooth, Daily Oath streaks and Brindle errands.",
      "New skills Endurance, Hunting and Lore; lanterns relight the dark.",
      "Sideways wisps, parry, Deepening, museum, six Sigil Arts (weapon skills).",
    ],
  },
  {
    version: "1.0.5",
    date: "Dec 2026",
    lines: [
      "Options has a text size choice: normal, large or extra large.",
      "The bag can equip the best gear and eat the best food in one tap.",
      "The daily oath pays 250 coins once a day.",
    ],
  },
  {
    version: "1.0.4",
    date: "Dec 2026",
    lines: [
      "The More drawer closes on a tap outside it.",
      "Fights start with a sound when you tap the screen.",
      "The game saves when you leave the app.",
    ],
  },
];
