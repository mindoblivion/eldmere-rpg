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

/** True when the saved hero on this device can be loaded. */
export function hasValidSave(): boolean {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return !!raw && looksLikeSave(raw);
  } catch (_e) {
    return false;
  }
}

/** File name for a save copy: eldmere-save-2026-12-11.json. */
export function saveFileName(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `eldmere-save-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.json`;
}

/** True when the text holds a hero save. Nothing is written here. */
function looksLikeSave(text: string): boolean {
  let data: any = null;
  try {
    data = JSON.parse(text);
  } catch (_e) {
    return false;
  }
  // A hero save is an object with a name, a zone, a pack or skills.
  return !!data && typeof data === "object" && !Array.isArray(data) &&
    (typeof data.name === "string" || typeof data.zoneId === "string" ||
      Array.isArray(data.inventory) || (!!data.skills && typeof data.skills === "object"));
}

/**
 * The Android app adds this bridge to its WebView (MainActivity.kt). A browser
 * does not have it. A plain WebView has no download listener, so the blob
 * download below is dropped without a word; the bridge opens the system save
 * dialog instead and the player picks a folder.
 */
interface EldmereAndroidBridge {
  exportSave?: (filename: string, text: string) => void;
}

/** Write the hero save to a file on the device. False when there is no save. */
export function saveToFile(): boolean {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const name = saveFileName();
    const bridge = (typeof window !== "undefined"
      ? (window as unknown as { EldmereAndroid?: EldmereAndroidBridge }).EldmereAndroid
      : undefined);
    if (bridge && typeof bridge.exportSave === "function") {
      bridge.exportSave(name, raw);
      return true;
    }
    const blob = new Blob([raw], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return true;
  } catch (_e) {
    return false;
  }
}

/**
 * Put a file's save back on this device. The file is checked first: a bad file
 * must leave the current hero alone. The caller reloads on ok.
 */
export function loadSaveFromText(text: string): { ok: boolean; error?: string } {
  if (!looksLikeSave(text)) {
    return { ok: false, error: "That file is not an Eldmere save. Your hero is unchanged." };
  }
  try {
    // Keep the current hero as a rollback copy before the file replaces it.
    const current = localStorage.getItem(SAVE_KEY);
    if (current) {
      localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: Date.now(), data: current }));
    }
    localStorage.setItem(SAVE_KEY, text);
    return { ok: true };
  } catch (_e) {
    return { ok: false, error: "This device refused the save. Your hero is unchanged." };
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
