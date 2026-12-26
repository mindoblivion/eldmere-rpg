// Save keys, validation, and the rollback copy.
//
// Kept in its own small module so the Options panel can offer export /
// import / "Restore last backup" without pulling the whole game engine into
// its bundle. The keys are unchanged from Dungeon Quest on purpose: renaming
// them would orphan every existing hero.
//
// Safety rules enforced here:
//  - A save is only ever replaced by text that validates as a hero save.
//  - The rollback copy is only ever a validated save, never corrupt text.
//  - Writing the main save outranks writing the backup: a full disk must
//    not stop the hero saving (the old order wrote the backup first and a
//    quota error there silently blocked every later save).
//  - After import / delete / restore the caller reloads the page. The
//    pagehide autosave would otherwise write the in-memory hero straight
//    back over the imported / deleted / restored save, so the caller must
//    suspendAutosave() before reloading.
export const SAVE_KEY = "dungeon_quest_player_save";
export const BACKUP_KEY = "dungeon_quest_player_backup";
// Unreadable main-slot text is parked here (never over a good backup) so it
// can still be exported for manual recovery after a fresh hero starts.
export const QUARANTINE_KEY = "dungeon_quest_player_quarantine";

// Bump when the save shape changes, so a future build can migrate from a
// known point instead of guessing. A save without the field is version 1.
export const SAVE_VERSION = 2;

// A real hero save is a few KB (fresh ~2.5 KB; a very full bank/house is
// still well under 100 KB). Anything near this cap is not a hero save, and
// accepting it would only blow the ~5 MB localStorage quota.
export const MAX_SAVE_CHARS = 1_000_000;

const BACKUP_INTERVAL_MS = 60_000;
let lastBackupAt = 0;
let autosaveSuspended = false;

/** Stop every autosave until resumeAutosave(). Used before a reload that
 *  follows import / delete / restore, and when a newer-version save must
 *  not be overwritten by this older build. */
export function suspendAutosave(): void {
  autosaveSuspended = true;
}

export function resumeAutosave(): void {
  autosaveSuspended = false;
}

export function isAutosaveSuspended(): boolean {
  return autosaveSuspended;
}

export type SaveProblem =
  | "empty"
  | "too-large"
  | "not-json"
  | "not-a-save"
  | "future-version"
  | "storage-full";

export type SaveValidation =
  | { ok: true; save: Record<string, any> }
  | { ok: false; problem: SaveProblem };

const PROGRESS_MARKERS = ["skills", "inventory", "bank", "equipment", "storyQuests", "quests"];

/**
 * Validate save text without touching storage. Accepts every shape the game
 * itself has written (including pre-versioning Dungeon Quest saves) and
 * rejects anything that would load as a blank or broken hero.
 */
export function validateSaveText(text: unknown, strict = false): SaveValidation {
  if (typeof text !== "string" || text.trim() === "") return { ok: false, problem: "empty" };
  if (text.length > MAX_SAVE_CHARS) return { ok: false, problem: "too-large" };
  let data: any;
  try {
    data = JSON.parse(text);
  } catch (_e) {
    return { ok: false, problem: "not-json" };
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { ok: false, problem: "not-a-save" };
  }
  const version = data.saveVersion;
  if (version !== undefined
    && (typeof version !== "number" || !Number.isInteger(version) || version < 1)) {
    return { ok: false, problem: "not-a-save" };
  }
  if (typeof version === "number" && version > SAVE_VERSION) {
    // Written by a newer build. Loading it here and autosaving would drop
    // every field this build does not know, so refuse rather than strip it.
    return { ok: false, problem: "future-version" };
  }
  const hasIdentity = typeof data.name === "string" || typeof data.zoneId === "string";
  // Loading salvages a half-corrupt hero (progress keys present but damaged
  // values are sanitized field by field in the engine). Importing is
  // stricter: a file that replaces a good hero must hold readable progress.
  const hasProgress = PROGRESS_MARKERS.some((k) => {
    if (!strict) return k in data;
    const v = data[k];
    return Array.isArray(v) || (!!v && typeof v === "object");
  });
  if (!hasIdentity || !hasProgress) return { ok: false, problem: "not-a-save" };
  return { ok: true, save: data };
}

export function readSaveText(): string | null {
  try {
    return localStorage.getItem(SAVE_KEY);
  } catch (_e) {
    return null;
  }
}

/** True when a loadable hero save exists (corrupt text does not count). */
export function hasValidSave(): boolean {
  const raw = readSaveText();
  return raw !== null && validateSaveText(raw).ok;
}

interface BackupEnvelope {
  at: number;
  data: string;
}

function readBackup(): BackupEnvelope | null {
  try {
    const raw = localStorage.getItem(BACKUP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.data !== "string") return null;
    // A backup that does not validate is not a rollback point.
    if (!validateSaveText(parsed.data, true).ok) return null;
    return { at: typeof parsed.at === "number" ? parsed.at : 0, data: parsed.data };
  } catch (_e) {
    return null;
  }
}

/** True when a rollback copy of an older, loadable save exists. */
export function hasSaveBackup(): boolean {
  return readBackup() !== null;
}

/** When the rollback copy was taken (epoch ms), or null. */
export function saveBackupAt(): number | null {
  return readBackup()?.at ?? null;
}

function writeBackupOf(text: string, now: number): boolean {
  try {
    localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: now, data: text }));
    lastBackupAt = now;
    return true;
  } catch (_e) {
    // A failed backup must never block the main save. Remember the attempt
    // so a full disk is not retried on every autosave.
    lastBackupAt = now;
    return false;
  }
}

/**
 * Write the main save, rotating the previous good save into the rollback
 * slot at most once a minute. Returns false only when the main save itself
 * could not be written.
 */
export function writeSaveText(text: string, now: number = Date.now()): boolean {
  const previous = readSaveText();
  if (previous && previous !== text && (now - lastBackupAt > BACKUP_INTERVAL_MS || !hasSaveBackup())) {
    // Only a strictly validated save may become the rollback point: the
    // loose check accepts damaged progress (skills: "junk") that
    // readBackup then rejects, so rotating it in evicted a good backup
    // for an unusable one. Corrupt main text likewise never evicts.
    if (validateSaveText(previous, true).ok) writeBackupOf(previous, now);
    else lastBackupAt = now;
  }
  try {
    localStorage.setItem(SAVE_KEY, text);
    return true;
  } catch (_e) {
    // Quota: the rollback copy is the expendable half. Drop it and retry
    // the hero save once.
    try {
      localStorage.removeItem(BACKUP_KEY);
      localStorage.setItem(SAVE_KEY, text);
      return true;
    } catch (_e2) {
      return false;
    }
  }
}

/**
 * Replace the hero with imported save text. The current hero becomes the
 * rollback copy first (when it is itself loadable). On any failure the
 * current save is left exactly as it was.
 */
export function importSaveText(
  text: string,
  now: number = Date.now(),
): { ok: true } | { ok: false; problem: SaveProblem } {
  const checked = validateSaveText(text, true);
  if (!checked.ok) return checked;
  const current = readSaveText();
  const currentIsHero = !!current && validateSaveText(current, true).ok;
  // Only a backup written by this call duplicates the current hero and
  // may be dropped for quota; an older rollback copy is a different hero.
  const backupDuplicated = currentIsHero ? writeBackupOf(current, now) : false;
  try {
    localStorage.setItem(SAVE_KEY, text);
  } catch (_e) {
    if (!backupDuplicated) return { ok: false, problem: "storage-full" };
    try {
      localStorage.removeItem(BACKUP_KEY);
      localStorage.setItem(SAVE_KEY, text);
    } catch (_e2) {
      return { ok: false, problem: "storage-full" };
    }
  }
  resumeAutosave();
  return { ok: true };
}

/** Put the last backup save back and keep the current one as a new backup. */
export function restoreSaveBackup(now: number = Date.now()): boolean {
  const backup = readBackup();
  if (!backup) return false;
  const current = readSaveText();
  // Main slot first: writing the current hero into the backup slot before
  // the restore landed destroyed the rollback copy when the main write
  // then failed. Swap only after the restore is in place.
  try {
    localStorage.setItem(SAVE_KEY, backup.data);
  } catch (_e) {
    return false;
  }
  if (current && current !== backup.data && validateSaveText(current, true).ok) {
    writeBackupOf(current, now);
  }
  resumeAutosave();
  return true;
}

/** Delete the hero and its rollback copy (either could resurrect it). */
export function deleteSave(): boolean {
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(BACKUP_KEY);
    localStorage.removeItem(QUARANTINE_KEY);
    // Storage APIs can fail silently in some embedded/browser environments.
    // Verify every resurrection source is actually gone before reporting success.
    if (
      localStorage.getItem(SAVE_KEY) !== null
      || localStorage.getItem(BACKUP_KEY) !== null
      || localStorage.getItem(QUARANTINE_KEY) !== null
    ) return false;
    resumeAutosave();
    return true;
  } catch (_e) {
    // Keep autosave suspended: writing the in-memory hero could recreate a
    // save the player explicitly asked to delete.
    return false;
  }
}

/**
 * Park unreadable main-slot text aside for manual recovery. Never evicts a
 * good rollback copy. Returns true when the text is preserved (or a good
 * backup already exists), so a fresh hero may safely take the main slot.
 */
export function quarantineCorruptSave(raw: string, now: number = Date.now()): boolean {
  if (readBackup()) return true;
  if (raw.length > MAX_SAVE_CHARS) return false;
  try {
    const existing = localStorage.getItem(QUARANTINE_KEY);
    if (existing) {
      const parsed = JSON.parse(existing);
      if (parsed && typeof parsed.data === "string") return true; // keep the first copy
    }
    localStorage.setItem(QUARANTINE_KEY, JSON.stringify({ at: now, data: raw }));
    return true;
  } catch (_e) {
    return false;
  }
}

/** Parked unreadable save text, for the recovery export, or null. */
export function readQuarantinedSave(): string | null {
  try {
    const raw = localStorage.getItem(QUARANTINE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed.data === "string" ? parsed.data : null;
  } catch (_e) {
    return null;
  }
}

/** Rough bytes this origin holds in localStorage (UTF-16, keys included). */
export function storageUsageBytes(): number {
  try {
    let chars = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      chars += key.length + (localStorage.getItem(key)?.length ?? 0);
    }
    return chars * 2;
  } catch (_e) {
    return 0;
  }
}

/** Dated export name; import accepts any .json, including the old name. */
export function saveExportFilename(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `eldmere-save-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
}

/**
 * One-line, player-facing summary of save health for the Options panel.
 * With no argument it inspects the stored main slot (plus backup /
 * quarantine); pass explicit text to describe that text instead.
 */
export function saveHealthText(text?: string | null): string {
  const raw = text === undefined ? readSaveText() : text;
  if (raw === null || raw.trim() === "") {
    return hasSaveBackup()
      ? "No hero save found, but a backup is available to restore."
      : "No hero save found yet.";
  }
  const checked = validateSaveText(raw);
  if (checked.ok) {
    const at = saveBackupAt();
    return at
      ? `Save is healthy. Backup from ${new Date(at).toLocaleString()} is available.`
      : "Save is healthy. No backup yet — one is taken automatically as you play.";
  }
  switch ((checked as { problem: SaveProblem }).problem) {
    case "future-version":
      return "This save was written by a newer version of the game. Update the game to load it; it has not been changed.";
    case "too-large":
      return "This save file is too large to be a hero save and was not loaded.";
    case "not-json":
      return hasSaveBackup()
        ? "The save is unreadable, but a backup is available to restore."
        : "The save is unreadable. Export it for recovery before starting a new hero.";
    default:
      return hasSaveBackup()
        ? "The save does not look like a hero save, but a backup is available to restore."
        : "The save does not look like a hero save and was not loaded.";
  }
}

/** Settings-modal alias: import with a player-facing error string. */
export function loadSaveFromText(text: string): { ok: boolean; error?: string } {
  const result = importSaveText(text) as { ok: boolean; problem?: SaveProblem };
  if (result.ok) return { ok: true };
  const errors: Record<SaveProblem, string> = {
    "empty": "That file is empty. Your hero is unchanged.",
    "too-large": "That save file is too large to be a hero save and was not loaded.",
    "not-json": "That file could not be read. Your hero is unchanged.",
    "not-a-save": "That file does not look like a hero save. Your hero is unchanged.",
    "future-version": "This save was written by a newer version of the game. Update the game to load it; it has not been changed.",
    "storage-full": "There is not enough storage space to load that save. Your hero is unchanged.",
  };
  return { ok: false, error: errors[result.problem as SaveProblem] ?? errors["not-a-save"] };
}

/** Download the current save as a dated .json file. False when no save. */
export function saveToFile(): boolean {
  const raw = readSaveText();
  if (!raw || !validateSaveText(raw).ok) return false;
  // Android WebView drops blob downloads: hand the file to the native
  // bridge (MainActivity SaveBridge, exposed as EldmereAndroid) when present.
  const bridge = (globalThis as any).EldmereAndroid;
  if (bridge && typeof bridge.exportSave === "function") {
    try { bridge.exportSave(saveExportFilename(), raw); return true; }
    catch (_e) { return false; }
  }
  try {
    const blob = new Blob([raw], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = saveExportFilename(); a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch (_e) {
    return false;
  }
}

export function snapshotCurrentSave(now: number = Date.now()): boolean {
  const current = readSaveText();
  if (!current || !validateSaveText(current, true).ok) return false;
  if (!writeBackupOf(current, now)) return false;
  return readBackup()?.data === current;
}
export function writeMainSaveVerified(text: string): boolean {
  if (!validateSaveText(text, true).ok) return false;
  try { localStorage.setItem(SAVE_KEY, text); } catch { return false; }
  return readSaveText() === text;
}
