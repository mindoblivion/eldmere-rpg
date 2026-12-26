// Player-visible changes, newest first. The HUD shows the newest entry in the
// More drawer, so keep every line short and free of developer words.
export interface ChangelogEntry {
  version: string;
  date: string;
  lines: string[];
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: "1.4",
    date: "Dec 2026",
    lines: [
      "Four more side quests: timber, bones, embers and a beast below.",
      "Two new codex entries to discover.",
      "New sights: a lantern keeper, a rune gate, an alembic still, a rowboat.",
      "First boss Snagtooth; Daily Oath streaks; Brindle errands.",
    ],
  },
  {
    version: "1.3",
    date: "Dec 2026",
    lines: [
      "Four more side quests: supper, iron, rooftops and bloodfiends.",
      "Two new codex entries to discover.",
    ],
  },
  {
    version: "1.2",
    date: "Dec 2026",
    lines: [
      "Four new side quests from the people of Brindle.",
      "Three new skills: Endurance, Hunting and Lore.",
      "Two new codex entries to discover.",
    ],
  },
  {
    version: "1.1",
    date: "Dec 2026",
    lines: [
      "A new panel shows the enemy name, level, health and weak spot.",
      "A quest reward card shows the quest points, coins and title you win.",
      "You can now save the game to a file and load it back.",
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
