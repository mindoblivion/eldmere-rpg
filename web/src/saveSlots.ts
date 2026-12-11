// Save keys and the rollback copy.
//
// Kept in its own small module so the Options panel can offer "Restore last
// backup" without pulling the whole game engine into its bundle.
export const SAVE_KEY = "dungeon_quest_player_save";
export const BACKUP_KEY = "dungeon_quest_player_backup";

/** True when a rollback copy of an older save exists on this device. */
export function hasSaveBackup(): boolean {
  try {
    return !!localStorage.getItem(BACKUP_KEY);
  } catch (_e) {
    return false;
  }
}

/** Put the last backup save back and keep the current one as a new backup. */
/** One line about the save on this device, for a bug report. */
export function saveHealthText(): string {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    const backup = localStorage.getItem(BACKUP_KEY);
    if (!raw) return "No save on this device.";
    const save = JSON.parse(raw);
    const name = typeof save?.name === "string" ? save.name : "?";
    const level = save?.combatLevel ?? "?";
    const qp = save?.questPoints ?? 0;
    const version = save?.saveVersion ?? 1;
    return `Eldmere save: ${name} · combat ${level} · QP ${qp} · save v${version} · ${raw.length} bytes · backup ${backup ? "yes" : "no"}`;
  } catch (_e) {
    return "Save could not be read.";
  }
}

export function restoreSaveBackup(): boolean {
  try {
    const raw = localStorage.getItem(BACKUP_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.data !== "string") return false;
    // Check the copy before it replaces anything: a corrupt backup must not
    // wipe a good save.
    const save = JSON.parse(parsed.data);
    if (!save || typeof save !== "object") return false;
    if (typeof save.name !== "string" || !save.skills || !save.inventory) return false;
    const current = localStorage.getItem(SAVE_KEY);
    if (current) {
      localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: Date.now(), data: current }));
    }
    localStorage.setItem(SAVE_KEY, parsed.data);
    return true;
  } catch (_e) {
    return false;
  }
}
