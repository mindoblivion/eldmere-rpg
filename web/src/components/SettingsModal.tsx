import React, { useState } from "react";
import { loadSettings, saveSettings, type GameSettings, type VideoQuality, type ScreenFilter } from "../settings";
import { t, setLanguage } from "../i18n";
import {
  MAX_SAVE_CHARS, deleteSave, hasSaveBackup, importSaveText, readQuarantinedSave,
  readSaveText, restoreSaveBackup, saveBackupAt, saveExportFilename, storageUsageBytes,
  suspendAutosave, validateSaveText, type SaveProblem,
} from "../saveSlots";
import { clearErrorLog, errorLogText, readErrorLog } from "../errorLog";
import { syncNpcVoiceSettings } from "../npcVoice";

interface SettingsModalProps {
  onClose: () => void;
  onSettingsChanged: (s: GameSettings) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ onClose, onSettingsChanged }) => {
  const [settings, setSettings] = useState<GameSettings>(() => {
    const loaded = loadSettings();
    setLanguage(loaded.language);
    return loaded;
  });
  const [activeTab, setActiveTab] = useState<"video" | "audio" | "social" | "extras">("video");

  const updateSetting = (updater: (s: GameSettings) => void) => {
    const copy = JSON.parse(JSON.stringify(settings)) as GameSettings;
    updater(copy);
    setSettings(copy);
    setLanguage(copy.language);
    saveSettings(copy);
    onSettingsChanged(copy);
    // Voice toggle / SFX volume apply to a line already playing, not just
    // the next dialogue.
    syncNpcVoiceSettings();
  };

  // Import / delete / restore replace the stored hero, then reload. The
  // pagehide autosave must be suspended first or it writes the in-memory
  // hero straight back over the replacement (the old import/delete bug).
  const reloadWithStoredSave = () => {
    suspendAutosave();
    location.reload();
  };
  const importProblemText = (problem: SaveProblem): string => {
    switch (problem) {
      case "future-version":
        return t("That save was written by a newer version of Eldmere. Update the game first; your current hero was not changed.");
      case "too-large":
        return t("That file is too large to be an Eldmere save. Your current hero was not changed.");
      case "storage-full":
        return t("This device has no room to store that save. Free some space and try again; your current hero was not changed.");
      default:
        return t("That file is not a valid Eldmere save. Your current hero was not changed.");
    }
  };
  // In the Android app a blob download goes nowhere; the native bridge
  // opens the system "create document" picker instead (no permission).
  const exportTextFile = (filename: string, text: string) => {
    const bridge = (window as any).EldmereAndroid;
    if (bridge && typeof bridge.exportSave === "function") {
      bridge.exportSave(filename, text);
      return;
    }
    const blob = new Blob([text], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const storedSave = readSaveText();
  const storedCheck = storedSave ? validateSaveText(storedSave, true) : null;
  const backupAt = saveBackupAt();
  const saveInfo = storedCheck?.ok
    ? `${t("Hero")}: ${typeof storedCheck.save.name === "string" ? storedCheck.save.name : "?"} · ` +
      `${t("save version")} ${storedCheck.save.saveVersion ?? 1} · ` +
      `${Math.max(1, Math.round((storedSave?.length ?? 0) / 1024))} KB` +
      (typeof storedCheck.save.savedAt === "number"
        ? ` · ${t("saved")} ${new Date(storedCheck.save.savedAt).toLocaleString()}` : "") +
      (backupAt ? ` · ${t("backup")} ${new Date(backupAt).toLocaleString()}` : "") +
      ` · ${t("device storage used by the game")}: ${Math.max(1, Math.round(storageUsageBytes() / 1024))} KB`
    : storedSave
      ? t("The stored save could not be read. Export it below for recovery, restore the last backup, or delete it to start fresh.")
      : t("No hero save on this device yet.");

  const tabs = [
    { id: "video", label: "Display", emoji: "📺" },
    { id: "audio", label: "Audio", emoji: "🔊" },
    { id: "social", label: "Save", emoji: "💾" },
    { id: "extras", label: "Helpers", emoji: "⚔️" },
  ] as const;

  return (
    <div style={overlayStyle}>
      <div style={modalStyle} role="dialog" aria-modal="true" aria-label={t("Game Options")}>
        {/* Header */}
        <div style={headerStyle}>
          <span style={{ fontSize: 18 }}>⚙️ {t("Game Options")}</span>
          <button style={closeButtonStyle} onClick={onClose} aria-label="Close">✕</button>
        </div>

        {/* Tabs and Body wrapper */}
        <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
          {/* Sidebar Tabs */}
          <div style={sidebarStyle}>
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                aria-pressed={activeTab === tab.id}
                style={{
                  ...tabButtonStyle,
                  background: activeTab === tab.id ? "#5A4833" : "#28211A",
                  borderColor: activeTab === tab.id ? "#FFEE33" : "#42372A",
                  color: activeTab === tab.id ? "#FFEE33" : "#C0B29F",
                }}
              >
                <span style={{ marginRight: 6 }}>{tab.emoji}</span>
                {t(tab.label)}
              </button>
            ))}
            <div style={{ marginTop: "auto", padding: 8, fontSize: 10, color: "#8C8070", textAlign: "center" }}>
              v1.0.0
            </div>
          </div>

          {/* Content Pane */}
          <div style={contentPaneStyle}>
            {activeTab === "video" && (
              <div>
                <h3 style={sectionTitleStyle}>{t("Video & Quality Settings")}</h3>
                <div style={controlRowStyle}>
                  <label style={labelStyle}>{t("Player Display Name:")}</label>
                  <input
                    type="text"
                    value={settings.playerName}
                    onChange={(e) => updateSetting(s => { s.playerName = e.target.value; })}
                    maxLength={15}
                    style={inputStyle}
                  />
                </div>

                <div style={controlRowStyle}>
                  <label style={labelStyle}>{t("Video Quality Level:")}</label>
                  <div style={{ display: "flex", gap: 6 }}>
                    {(["low", "medium", "high", "ultra"] as const).map(quality => (
                      <button
                        key={quality}
                        onClick={() => updateSetting(s => { s.videoQuality = quality; })}
                        style={{
                          ...buttonStyle,
                          background: settings.videoQuality === quality ? "#4caf50" : "#2e251f",
                          borderColor: settings.videoQuality === quality ? "#FFEE33" : "#5a4a3a",
                        }}
                      >
                        {quality.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ ...controlRowStyle, marginTop: 16 }}>
                  <label style={labelStyle}>{t("Custom Screen Filter:")}</label>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {([
                      { id: "none", name: "Normal (3D Dynamic)" },
                      { id: "retro", name: "Retro Pixel Grid" },
                      { id: "vintage", name: "Warm Vintage Sepia" },
                      { id: "crt", name: "Classic CRT Scanlines" },
                    ] as const).map(filter => (
                      <button
                        key={filter.id}
                        onClick={() => updateSetting(s => { s.screenFilter = filter.id; })}
                        style={{
                          ...buttonStyle,
                          background: settings.screenFilter === filter.id ? "#2196F3" : "#2e251f",
                          borderColor: settings.screenFilter === filter.id ? "#FFEE33" : "#5a4a3a",
                        }}
                      >
                        {t(filter.name)}
                      </button>
                    ))}
                  </div>
                </div>

                <p style={{ fontSize: 9, color: "#8a7a6a", marginTop: 12 }}>
                  {t("💡 Display settings apply instantly to improve framerates on low-end mobile devices and tablets.")}
                </p>

                <div style={{ marginTop: 24, borderTop: "1px solid #42372A", paddingTop: 12 }}>
                  <label style={{ ...labelStyle, color: "#FF4444" }}>{t("⚠️ Reset Character State:")}</label>
                  <p style={{ fontSize: 9, color: "#8a7a6a", margin: "2px 0 6px 0" }}>
                    {t("Permanently wipe your adventurer save, items, equipment, and levels to start fresh.")}
                  </p>
                  <button
                    onClick={() => {
                      if (confirm(t("Are you sure you want to completely reset your character? This will delete all skills, inventory items, bank slots, and positions permanently!"))) {
                        // The rollback copy must go too, or it could bring
                        // the hero back; suspend autosave so the reload
                        // does not re-save the in-memory hero.
                        deleteSave();
                        reloadWithStoredSave();
                      }
                    }}
                    style={{
                      ...buttonStyle,
                      background: "linear-gradient(180deg, #d32f2f 0%, #b71c1c 100%)",
                      borderColor: "#FFEE33",
                      color: "#FFF",
                    }}
                  >
                    {t("WIPE & RESET ADVENTURER DATA")} ❌
                  </button>
                </div>
              </div>
            )}

            {activeTab === "audio" && (
              <div>
                <h3 style={sectionTitleStyle}>{t("Audio & Music Controls")}</h3>
                
                <div style={sliderContainerStyle}>
                  <div style={{ display: "flex", justifyContent: "space-between", color: "#FFF", fontSize: 11 }}>
                    <span>🎵 {t("Music Volume")}</span>
                    <span>{settings.volumeMusic}%</span>
                  </div>
                  <input
                    type="range"
                    aria-label={t("Music Volume")}
                    min="0"
                    max="100"
                    value={settings.volumeMusic}
                    onChange={(e) => updateSetting(s => { s.volumeMusic = parseInt(e.target.value); })}
                    style={sliderStyle}
                  />
                </div>

                <div style={{ ...sliderContainerStyle, marginTop: 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", color: "#FFF", fontSize: 11 }}>
                    <span>⚔️ {t("SFX Volume")}</span>
                    <span>{settings.volumeSfx}%</span>
                  </div>
                  <input
                    type="range"
                    aria-label={t("SFX Volume")}
                    min="0"
                    max="100"
                    value={settings.volumeSfx}
                    onChange={(e) => updateSetting(s => { s.volumeSfx = parseInt(e.target.value); })}
                    style={sliderStyle}
                  />
                </div>

                <div style={{ ...sliderContainerStyle, marginTop: 16 }}>
                  <label style={{ display: "flex", justifyContent: "space-between", color: "#FFF", fontSize: 11, cursor: "pointer" }}>
                    <span>🗣️ {t("NPC Voices")}</span>
                    <input
                      type="checkbox"
                      style={{ width: 22, height: 22, flexShrink: 0 }}
                      checked={settings.npcVoice !== false}
                      onChange={(e) => updateSetting(s => { s.npcVoice = e.target.checked; })}
                    />
                  </label>
                </div>

                <p style={{ fontSize: 9, color: "#8a7a6a", marginTop: 16 }}>
                  {t("🔊 Rest assured that ambient noises and battle hit markers scale directly with SFX options.")}
                </p>
              </div>
            )}

            {activeTab === "social" && (
              <div>
                <h3 style={sectionTitleStyle}>{t("Your Save (on this device only)")}</h3>
                <p style={{ fontSize: 10, color: "#aaa", marginBottom: 6 }}>
                  {t("Eldmere: The Ninth Oath is offline with no accounts. Your hero is stored only on this device. Export a backup file before switching devices or clearing app data.")}
                </p>
                <p style={{ fontSize: 10, color: "#c9b896", marginBottom: 12 }}>{saveInfo}</p>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <button style={socialLinkBtnStyle} onClick={() => {
                    const data = readSaveText() ?? readQuarantinedSave();
                    if (!data) {
                      alert(t("There is no hero save to export yet."));
                      return;
                    }
                    const readable = validateSaveText(data, true).ok;
                    exportTextFile(
                      readable ? saveExportFilename() : "eldmere-save-unreadable.json",
                      data,
                    );
                    if (!readable) {
                      alert(t("The stored save could not be read, so the raw file was exported for recovery. It cannot be imported until it is repaired."));
                    }
                  }}>⬇️ {t("Export save backup")}</button>
                  <label style={{ ...socialLinkBtnStyle, textAlign: "center", cursor: "pointer" }}>
                    ⬆️ {t("Import save backup")}
                    <input type="file" accept="application/json,.json" style={{ display: "none" }} onChange={e => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (!f) return;
                      if (f.size > MAX_SAVE_CHARS) {
                        alert(importProblemText("too-large"));
                        return;
                      }
                      f.text().then(text => {
                        const result = importSaveText(text);
                        if (result.ok === false) {
                          alert(importProblemText(result.problem));
                          return;
                        }
                        reloadWithStoredSave();
                      }).catch(() => alert(t("That file could not be read. Your current hero was not changed.")));
                    }} />
                  </label>
                  {hasSaveBackup() && (
                    <button style={{ ...socialLinkBtnStyle, borderColor: "#c9a227" }} onClick={() => {
                      if (confirm(t("Restore the last backup? Your current save is kept as the new backup."))) {
                        if (restoreSaveBackup()) reloadWithStoredSave();
                        else alert(t("There is no backup to restore."));
                      }
                    }}>↩️ {t("Restore last backup")}</button>
                  )}
                  <button style={{ ...socialLinkBtnStyle, borderColor: "#a33" }} onClick={() => {
                    if (confirm(t("Delete your hero and all progress on this device? This cannot be undone."))) {
                      deleteSave();
                      reloadWithStoredSave();
                    }
                  }}>🗑️ {t("Delete save")}</button>
                  {/* The game sends nothing, so a crash report is only possible
                      if the player can export this file. */}
                  <button style={{ ...socialLinkBtnStyle }} onClick={() => {
                    exportTextFile("eldmere-error-log.txt", errorLogText());
                  }}>🩺 {t("Export error log")}</button>
                  {readErrorLog().length > 0 && (
                    <button style={{ ...socialLinkBtnStyle, borderColor: "#a33" }} onClick={() => {
                      clearErrorLog();
                      alert(t("Error log cleared."));
                    }}>🧹 {t("Clear error log")}</button>
                  )}
                </div>
              </div>
            )}

            {activeTab === "extras" && (
              <div>
                <h3 style={sectionTitleStyle}> {t("Helpers")}</h3>
                <p style={{ fontSize: 10, color: "#aaa", marginBottom: 10 }}>
                  {t("Customize your Eldmere experience.")}
                </p>

                <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 180, overflowY: "auto" }}>
                  {[
                    {
                      id: "trueTile",
                      title: "📍 Player True Tile Highlight",
                      desc: "Draws a colored indicator outlining the exact tile you are standing on.",
                    },
                    {
                      id: "groundItems",
                      title: "🎒 Ground Items List Overlay",
                      desc: "Highlights and labels dropped items directly on the floor with tiers, rarities, and stack counts.",
                    },
                    {
                      id: "entityHider",
                      title: "👥 Performance Entity Hider",
                      desc: "Hides passive background characters for optimized framerates.",
                    },
                    {
                      id: "xpTracker",
                      title: "📊 Interactive XP Tracker Panel",
                      desc: "Renders an onscreen floating widget showing total XP, levels gained, and hourly skill projections.",
                    },
                    {
                      id: "idleNotifier",
                      title: "⚡ Idle skilling Alert Flashes",
                      desc: "Briefly flashes the canvas edges to notify you when woodcutting or fishing spots are finished.",
                    },
                    {
                      id: "riddleHelper",
                      title: "📜 Quest Riddle Helper Guide",
                      desc: "Provides clear guide recommendations and highlights correct interactive nodes during conversation.",
                    },
                  ].map(plugin => {
                    const enabled = settings.plugins[plugin.id as keyof typeof settings.plugins];
                    return (
                      <div key={plugin.id} style={pluginRowStyle}>
                        <div style={{ flex: 1, paddingRight: 8 }}>
                          <div style={{ color: "#FFEE33", fontSize: 11, fontWeight: "bold" }}>{t(plugin.title)}</div>
                          <div style={{ color: "#bbb", fontSize: 9, marginTop: 2 }}>{t(plugin.desc)}</div>
                        </div>
                        <div style={{ alignSelf: "center" }}>
                          <button
                            onClick={() => updateSetting(s => {
                              const key = plugin.id as keyof typeof settings.plugins;
                              s.plugins[key] = !enabled;
                            })}
                            style={{
                              ...pluginToggleBtnStyle,
                              background: enabled ? "#4caf50" : "#2e251f",
                              color: enabled ? "#FFF" : "#8a7a6a",
                            }}
                          >
                            {enabled ? t("ACTIVE") : t("DISABLED")}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div style={footerStyle}>
          <button style={saveButtonStyle} onClick={onClose}>
            {t("Back to Game")} ⚔️
          </button>
        </div>
      </div>
    </div>
  );
};

const overlayStyle: React.CSSProperties = {
  position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
  background: "rgba(0,0,0,0.75)", display: "flex", alignItems: "center", justifyContent: "center",
  zIndex: 1000,
  backdropFilter: "blur(2px)",
};

const modalStyle: React.CSSProperties = {
  width: "min(580px, calc(100vw - 16px))",
  height: "min(350px, calc(100dvh - 16px))",
  background: "#1E1813",
  border: "2px solid #6B583E",
  borderRadius: 8,
  display: "flex",
  flexDirection: "column",
  overflow: "hidden",
  fontFamily: "monospace, sans-serif",
  boxShadow: "0 10px 25px rgba(0,0,0,0.8)",
};

const headerStyle: React.CSSProperties = {
  background: "#15100C",
  borderBottom: "1.5px solid #6B583E",
  padding: "8px 12px",
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  color: "#FFEE33",
  fontWeight: "bold",
};

const closeButtonStyle: React.CSSProperties = {
  background: "transparent",
  border: "none",
  color: "#C0B29F",
  fontSize: 16,
  cursor: "pointer",
  padding: 4,
  minWidth: 36,
  minHeight: 36,
};

const sidebarStyle: React.CSSProperties = {
  width: "min(140px, 34vw)",
  flexShrink: 0,
  background: "#15100C",
  borderRight: "1.5px solid #6B583E",
  display: "flex",
  flexDirection: "column",
  padding: 4,
  gap: 4,
};

const tabButtonStyle: React.CSSProperties = {
  border: "1px solid transparent",
  borderRadius: 4,
  padding: "8px 10px",
  textAlign: "left",
  fontSize: 11,
  fontWeight: "bold",
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  transition: "all 0.1s ease",
};

const contentPaneStyle: React.CSSProperties = {
  flex: 1,
  padding: 12,
  overflowY: "auto",
  background: "#1E1813",
};

const sectionTitleStyle: React.CSSProperties = {
  color: "#FFEE33",
  fontSize: 13,
  marginTop: 0,
  marginBottom: 12,
  borderBottom: "1px solid #42372A",
  paddingBottom: 4,
};

const controlRowStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 5,
  marginBottom: 10,
};

const labelStyle: React.CSSProperties = {
  color: "#C0B29F",
  fontSize: 10.5,
  fontWeight: "bold",
};

const inputStyle: React.CSSProperties = {
  background: "#120D0A",
  border: "1.5px solid #6B583E",
  color: "#FFF",
  padding: "6px 8px",
  borderRadius: 4,
  fontSize: 11,
  fontFamily: "monospace",
  outline: "none",
};

const buttonStyle: React.CSSProperties = {
  border: "1.5px solid #5a4a3a",
  color: "#FFF",
  padding: "5px 10px",
  borderRadius: 4,
  fontSize: 10,
  fontWeight: "bold",
  cursor: "pointer",
  outline: "none",
};

const sliderContainerStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 5,
};

const sliderStyle: React.CSSProperties = {
  width: "100%",
  accentColor: "#FFEE33",
  background: "#120D0A",
  height: 5,
  borderRadius: 3,
  outline: "none",
  cursor: "pointer",
};

const socialRowStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  background: "#15100C",
  border: "1px solid #42372A",
  borderRadius: 4,
  padding: "6px 10px",
};

const socialLinkBtnStyle: React.CSSProperties = {
  border: "1.5px solid #6B583E",
  color: "#FFEE33",
  fontSize: 9.5,
  fontWeight: "bold",
  padding: "4px 8px",
  borderRadius: 4,
  cursor: "pointer",
  minWidth: 105,
  textAlign: "center",
};

const pluginRowStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  background: "#15100C",
  border: "1px solid #42372A",
  borderRadius: 4,
  padding: "8px 10px",
  alignItems: "stretch",
};

const pluginToggleBtnStyle: React.CSSProperties = {
  border: "1px solid #FFEE33",
  fontSize: 9,
  fontWeight: "bold",
  padding: "4px 8px",
  borderRadius: 4,
  cursor: "pointer",
  minWidth: 70,
  textAlign: "center",
};

const footerStyle: React.CSSProperties = {
  background: "#15100C",
  borderTop: "1.5px solid #6B583E",
  padding: "8px 12px",
  display: "flex",
  justifyContent: "flex-end",
};

const saveButtonStyle: React.CSSProperties = {
  background: "#5A4833",
  border: "1.5px solid #FFEE33",
  color: "#FFEE33",
  fontWeight: "bold",
  fontSize: 11,
  padding: "6px 16px",
  borderRadius: 4,
  cursor: "pointer",
};
