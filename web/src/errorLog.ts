// Local error log. The game sends nothing, so this is the only way to hear
// about a crash in the field: the player can export the last few errors from
// Settings > Save and send the file.
const KEY = "dungeon_quest_error_log";
const MAX_ENTRIES = 20;

export interface ErrorEntry {
  at: string;
  kind: string;
  message: string;
}

export function readErrorLog(): ErrorEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(e => e && typeof e.message === "string") : [];
  } catch (_e) {
    return [];
  }
}

export function clearErrorLog(): void {
  try {
    localStorage.removeItem(KEY);
  } catch (_e) {}
}

function record(kind: string, message: string): void {
  try {
    const entry: ErrorEntry = { at: new Date().toISOString(), kind, message: message.slice(0, 500) };
    const log = readErrorLog();
    log.push(entry);
    localStorage.setItem(KEY, JSON.stringify(log.slice(-MAX_ENTRIES)));
  } catch (_e) {}
}

/** Call once at startup. Safe to call twice: the handlers are idempotent. */
export function installErrorLog(): void {
  if (typeof window === "undefined" || (window as any).__eldmereErrorLog) return;
  (window as any).__eldmereErrorLog = true;
  window.addEventListener("error", (e) => {
    record("error", `${e.message} at ${e.filename ?? "?"}:${e.lineno ?? 0}`);
  });
  window.addEventListener("unhandledrejection", (e) => {
    const reason = (e as PromiseRejectionEvent).reason;
    record("promise", reason instanceof Error ? reason.message : String(reason));
  });
}

/** The log as plain text, for the export button. */
export function errorLogText(): string {
  const log = readErrorLog();
  if (log.length === 0) return "No errors recorded.";
  const head = [
    "Eldmere error log",
    `entries: ${log.length}`,
    `exported: ${new Date().toISOString()}`,
    "",
  ];
  return head.concat(log.map(e => `[${e.at}] ${e.kind}: ${e.message}`)).join("\n");
}
