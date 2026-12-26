import React, { useState } from "react";
import { loadSettings, saveSettings, TEXT_SCALES, type GameSettings } from "../settings";
import { t, setLanguage } from "../i18n";
import { DIFFICULTIES } from "../kindled";
import { deleteSave, hasSaveBackup, loadSaveFromText, restoreSaveBackup, saveHealthText, saveToFile, suspendAutosave } from "../saveSlots";
import { clearErrorLog, errorLogText, readErrorLog } from "../errorLog";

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
  // One line under the save buttons: what the file copy did, or why it failed.
  const [fileMsg, setFileMsg] = useState("");

  const updateSetting = (updater: (s: GameSettings) => void) => {
    const copy = JSON.parse(JSON.stringify(settings)) as GameSettings;
    updater(copy);
    setSettings(copy);
    setLanguage(copy.language);
    saveSettings(copy);
    onSettingsChanged(copy);
  };

  const tabs = [
    { id: "video", label: "Display", emoji: "📺" },
    { id: "audio", label: "Audio", emoji: "🔊" },
    { id: "social", label: "Save", emoji: "💾" },
    { id: "extras", label: "Helpers", emoji: "⚔️" },
  ] as const;

  return (
    <div style={overlayStyle}>
      <div role="dialog" aria-modal="true" aria-label={t("Game Options")} tabIndex={-1} autoFocus style={modalStyle}>
        {/* Header */}
        <div style={headerStyle}>
          <h2 style={{ fontSize: 18 }}>⚙️ {t("Game Options")}</h2>
          <button style={closeButtonStyle} onClick={onClose} aria-label="Close">✕</button>
        </div>

        {/* Tabs and Body wrapper */}
        <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
          {/* Sidebar Tabs */}
          <div style={sidebarStyle}>
            {tabs.map(tab => (
              <button
                key={tab.id}
                aria-pressed={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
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
              v1.1.0
            </div>
          </div>

          {/* Content Pane */}
          <div style={contentPaneStyle}>
            {activeTab === "video" && (
              <div>
                <h3 style={sectionTitleStyle}>{t("Video & Quality Settings")}</h3>
                <div style={controlRowStyle}>
                  <label htmlFor="eld-settings-name" style={labelStyle}>{t("Player Display Name:")}</label>
                  <input
                    id="eld-settings-name"
                    type="text"
                    value={settings.playerName}
                    onChange={(e) => updateSetting(s => { s.playerName = e.target.value; })}
                    maxLength={15}
                    style={inputStyle}
                  />
                </div>

                <div style={controlRowStyle}>
                  <div style={labelStyle}>{t("Video Quality Level:")}</div>
                  {/* A narrow pane wraps the row. Four squeezed buttons cut the
                      word ULTRA in half; a whole button on row two does not. */}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {(["low", "medium", "high", "ultra"] as const).map(quality => (
                      <button
                        key={quality}
                        data-quality={quality}
                        aria-pressed={settings.videoQuality === quality}
                        onClick={() => updateSetting(s => { s.videoQuality = quality; })}
                        style={{
                          ...buttonStyle,
                          whiteSpace: "nowrap",
                          flex: "0 0 auto",
                          background: settings.videoQuality === quality ? "#2E7D32" : "#2e251f",
                          borderColor: settings.videoQuality === quality ? "#FFEE33" : "#5a4a3a",
                        }}
                      >
                        {quality.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ ...controlRowStyle, marginTop: 16 }}>
                  <div style={labelStyle}>{t("Custom Screen Filter:")}</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {([
                      { id: "none", name: "Normal (3D Dynamic)" },
                      { id: "retro", name: "Retro Pixel Grid" },
                      { id: "vintage", name: "Warm Vintage Sepia" },
                      { id: "crt", name: "Classic CRT Scanlines" },
                    ] as const).map(filter => (
                      <button
                        key={filter.id}
                        aria-pressed={settings.screenFilter === filter.id}
                        onClick={() => updateSetting(s => { s.screenFilter = filter.id; })}
                        style={{
                          ...buttonStyle,
                          background: settings.screenFilter === filter.id ? "#1565C0" : "#2e251f",
                          borderColor: settings.screenFilter === filter.id ? "#FFEE33" : "#5a4a3a",
                        }}
                      >
                        {t(filter.name)}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ ...controlRowStyle, marginTop: 16 }}>
                  <div style={labelStyle}>{t("Reduce Motion:")}</div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      aria-pressed={settings.reduceMotion} onClick={() => updateSetting(s => { s.reduceMotion = true; })}
                      style={{
                        ...buttonStyle,
                        background: settings.reduceMotion ? "#2E7D32" : "#2e251f",
                        borderColor: settings.reduceMotion ? "#FFEE33" : "#5a4a3a",
                      }}
                    >
                      {t("ON")}
                    </button>
                    <button
                      aria-pressed={!settings.reduceMotion} onClick={() => updateSetting(s => { s.reduceMotion = false; })}
                      style={{
                        ...buttonStyle,
                        background: !settings.reduceMotion ? "#1565C0" : "#2e251f",
                        borderColor: !settings.reduceMotion ? "#FFEE33" : "#5a4a3a",
                      }}
                    >
                      {t("OFF")}
                    </button>
                  </div>
                  <p style={{ fontSize: 9, color: "#9E8F80", margin: 0 }}>
                    {t("Stops bobbing, drifting sparks and rising damage numbers. The phone setting is used on first load.")}
                  </p>
                </div>

                <div style={{ ...controlRowStyle, marginTop: 16 }}>
                  <div style={labelStyle}>{t("Show FPS:")}</div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      aria-pressed={settings.showFps} onClick={() => updateSetting(s => { s.showFps = true; })}
                      style={{
                        ...buttonStyle,
                        background: settings.showFps ? "#2E7D32" : "#2e251f",
                        borderColor: settings.showFps ? "#FFEE33" : "#5a4a3a",
                      }}
                    >
                      {t("ON")}
                    </button>
                    <button
                      aria-pressed={!settings.showFps} onClick={() => updateSetting(s => { s.showFps = false; })}
                      style={{
                        ...buttonStyle,
                        background: !settings.showFps ? "#1565C0" : "#2e251f",
                        borderColor: !settings.showFps ? "#FFEE33" : "#5a4a3a",
                      }}
                    >
                      {t("OFF")}
                    </button>
                  </div>
                  <p style={{ fontSize: 9, color: "#9E8F80", margin: 0 }}>
                    {t("Small frame-rate readout at the bottom left. Use it to report a slow phone.")}
                  </p>
                </div>

                <div style={{ ...controlRowStyle, marginTop: 16 }}>
                  <div style={labelStyle}>{t("Text size:")}</div>
                  <div style={{ display: "flex", gap: 6 }}>
                    {TEXT_SCALES.map(scale => (
                      <button
                        key={scale}
                        aria-pressed={settings.textScale === scale}
                        onClick={() => updateSetting(s => { s.textScale = scale; })}
                        style={{
                          ...buttonStyle,
                          background: settings.textScale === scale ? "#2E7D32" : "#2e251f",
                          borderColor: settings.textScale === scale ? "#FFEE33" : "#5a4a3a",
                        }}
                      >
                        {scale === "normal" ? t("Normal") : scale === "large" ? t("Large") : t("Biggest")}
                      </button>
                    ))}
                  </div>
                  <p style={{ fontSize: 9, color: "#9E8F80", margin: 0 }}>
                    {t("Makes the labels at the top of the game bigger. Use it when the small text is hard to read.")}
                  </p>
                </div>

                <div style={{ ...controlRowStyle, marginTop: 16 }}>
                  <div style={labelStyle}>{t("Battery saver:")}</div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      aria-pressed={settings.batterySaver} onClick={() => updateSetting(s => { s.batterySaver = true; })}
                      style={{
                        ...buttonStyle,
                        background: settings.batterySaver ? "#2E7D32" : "#2e251f",
                        borderColor: settings.batterySaver ? "#FFEE33" : "#5a4a3a",
                      }}
                    >
                      {t("ON")}
                    </button>
                    <button
                      aria-pressed={!settings.batterySaver} onClick={() => updateSetting(s => { s.batterySaver = false; })}
                      style={{
                        ...buttonStyle,
                        background: !settings.batterySaver ? "#1565C0" : "#2e251f",
                        borderColor: !settings.batterySaver ? "#FFEE33" : "#5a4a3a",
                      }}
                    >
                      {t("OFF")}
                    </button>
                  </div>
                  <p style={{ fontSize: 9, color: "#9E8F80", margin: 0 }}>
                    {t("Draws at 30 frames per second. The phone stays cooler and the battery lasts longer.")}
                  </p>
                </div>

                <p style={{ fontSize: 9, color: "#9E8F80", marginTop: 12 }}>
                  {t("💡 Display settings apply instantly to improve framerates on low-end mobile devices and tablets.")}
                </p>

                <div style={{ marginTop: 24, borderTop: "1px solid #42372A", paddingTop: 12 }}>
                  <div style={{ ...labelStyle, color: "#FF4444" }}>{t("⚠️ Reset Character State:")}</div>
                  <p style={{ fontSize: 9, color: "#9E8F80", margin: "2px 0 6px 0" }}>
                    {t("Permanently wipe your adventurer save, items, equipment, and levels to start fresh.")}
                  </p>
                  <button
                    onClick={() => {
                      if (confirm(t("Are you sure you want to completely reset your character? This will delete all skills, inventory items, bank slots, and positions permanently!"))) {
                        // deleteSave clears main + backup + quarantine and
                        // verifies. Suspend autosave before reloading, or the
                        // pagehide autosave writes the in-memory hero straight
                        // back and the wipe silently undoes itself.
                        if (deleteSave()) { suspendAutosave(); window.location.reload(); }
                        else alert(t("The save could not be fully deleted because device storage is unavailable. Your remaining data was not overwritten."));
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
                    min="0"
                    max="100"
                    aria-label={t("Music Volume")}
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
                    min="0"
                    max="100"
                    aria-label={t("SFX Volume")}
                    value={settings.volumeSfx}
                    onChange={(e) => updateSetting(s => { s.volumeSfx = parseInt(e.target.value); })}
                    style={sliderStyle}
                  />
                </div>

                <div style={{ ...sliderContainerStyle, marginTop: 16 }}>
                  <label style={{ display: "flex", justifyContent: "space-between", color: "#FFF", fontSize: 11, cursor: "pointer" }}>
                    <span>🔇 {t("Mute all sound")}</span>
                    <input
                      type="checkbox"
                      checked={settings.muted}
                      onChange={(e) => updateSetting(s => { s.muted = e.target.checked; })}
                    />
                  </label>
                </div>

                <div style={{ ...sliderContainerStyle, marginTop: 16 }}>
                  <label style={{ display: "flex", justifyContent: "space-between", color: "#FFF", fontSize: 11, cursor: "pointer" }}>
                    <span>🗣️ {t("NPC Voices")}</span>
                    <input
                      type="checkbox"
                      checked={settings.npcVoice !== false}
                      onChange={(e) => updateSetting(s => { s.npcVoice = e.target.checked; })}
                    />
                  </label>
                </div>

                <p style={{ fontSize: 9, color: "#9E8F80", marginTop: 16 }}>
                  {t("Music, effects, ambience and NPC voices follow these controls. Mute is remembered between sessions.")}
                </p>
                <p style={{ fontSize: 9, color: "#9E8F80", marginTop: 8 }}>
                  {t("Language: English only.")}
                </p>
              </div>
            )}

            {activeTab === "social" && (
              <div>
                <h3 style={sectionTitleStyle}>{t("Your Save (on this device only)")}</h3>
                <p style={{ fontSize: 10, color: "#aaa", marginBottom: 12 }}>
                  {t("Eldmere: The Ninth Oath is offline with no accounts. Your hero is stored only on this device. Export a backup file before switching devices or clearing app data.")}
                </p>
                <p style={{ fontSize: 9, color: "#9E8F80", marginBottom: 8 }}>
                  {saveHealthText()}
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <button style={socialLinkBtnStyle} onClick={() => {
                    if (saveToFile()) setFileMsg(t("Save copied. Keep the file somewhere safe."));
                    else setFileMsg(t("There is no save to copy yet."));
                  }}>⬇️ {t("Save to file")}</button>
                  <label style={{ ...socialLinkBtnStyle, textAlign: "center", cursor: "pointer" }}>
                    ⬆️ {t("Load from file")}
                    <input type="file" accept="application/json,.json" style={{ display: "none" }} onChange={e => {
                      const input = e.currentTarget;
                      const f = e.target.files?.[0]; if (!f) return;
                      f.text().then(text => {
                        // The file is checked first, so a bad file keeps this hero.
                        const result = loadSaveFromText(text);
                        if (!result.ok) {
                          setFileMsg(t(result.error));
                          input.value = "";
                          return;
                        }
                        // Suspend first: the reload's pagehide autosave would
                        // otherwise overwrite the imported hero with the
                        // in-memory one.
                        suspendAutosave();
                        location.reload();
                      }).catch(() => {
                        setFileMsg(t("That file could not be read. Your hero is unchanged."));
                        input.value = "";
                      });
                    }} />
                  </label>
                  {fileMsg && (
                    <p role="status" style={{ fontSize: 10, color: fileMsg.startsWith(t("Save copied")) ? "#8BC34A" : "#FF8A80", margin: 0 }}>
                      {fileMsg.startsWith(t("Save copied")) ? "✓ " : "⚠ "}{fileMsg}
                    </p>
                  )}
                  {hasSaveBackup() && (
                    <button style={{ ...socialLinkBtnStyle, borderColor: "#c9a227" }} onClick={() => {
                      if (confirm(t("Restore the last backup? Your current save is kept as the new backup."))) {
                        if (restoreSaveBackup()) { suspendAutosave(); location.reload(); }
                        else alert(t("There is no backup to restore."));
                      }
                    }}>↩️ {t("Restore last backup")}</button>
                  )}
                  <button style={{ ...socialLinkBtnStyle, borderColor: "#a33" }} onClick={() => {
                    if (confirm(t("Delete your hero and all progress on this device? This cannot be undone."))) {
                      // Clear and verify every save copy before reloading.
                      // deleteSave resumes autosave on success (a fresh hero
                      // in the same session must be able to save), so suspend
                      // it again here: the reload's pagehide autosave would
                      // otherwise resurrect the deleted hero. On failure,
                      // autosave stays suspended and the player is informed.
                      if (deleteSave()) { suspendAutosave(); location.reload(); }
                      else alert(t("The save could not be fully deleted because device storage is unavailable. Your remaining data was not overwritten."));
                    }
                  }}>🗑️ {t("Delete save")}</button>
                  {/* The game sends nothing, so a crash report is only possible
                      if the player can export this file. */}
                  <button style={{ ...socialLinkBtnStyle }} onClick={() => {
                    const blob = new Blob([errorLogText()], { type: "text/plain" });
                    const a = document.createElement("a");
                    a.href = URL.createObjectURL(blob); a.download = "eldmere-error-log.txt"; a.click();
                    URL.revokeObjectURL(a.href);
                  }}>🩺 {t("Export error log")}</button>
                  <button style={{ ...socialLinkBtnStyle, borderColor: "#4CAF50" }} onClick={async () => {
                    // Save health plus the error log, in one paste-able block.
                    const text = `${saveHealthText()}\n\n${errorLogText()}`;
                    try {
                      await navigator.clipboard.writeText(text);
                      alert(t("Diagnostics copied. Paste them into your bug report."));
                    } catch (_e) {
                      alert(text);
                    }
                  }}>📋 {t("Copy diagnostics")}</button>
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

                <div style={{ marginBottom: 12 }}>
                  <div style={labelStyle}>⚔️ Difficulty (change any time, applies next hit):</div>
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:6, marginTop:6 }}>
                    {DIFFICULTIES.map(d=>(
                      <button key={d.id} aria-pressed={settings.difficulty===d.id}
                        onClick={()=>updateSetting(s=>{s.difficulty=d.id;})}
                        style={{...buttonStyle,minHeight:52,textAlign:"left",background:settings.difficulty===d.id?"#5A3A12":"#2e251f",borderColor:settings.difficulty===d.id?"#FFEE33":"#5a4a3a"}}>
                        <b>{d.name}</b><br/><span style={{fontSize:9}}>{d.blurb} Taken ×{d.damageTaken} · Dealt ×{d.damageDealt} · Loot ×{d.loot} (non-coin chance, coin qty) · XP ×{d.xp}</span>
                      </button>))}
                  </div>
                  <p style={{fontSize:9,color:"#9E8F80"}}>Nothing is locked by difficulty. Story is relaxed; Nightmare is brutal with double loot (non-coin chance, coin quantity) and XP.</p>
                  <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                    <button aria-pressed={settings.parryWindow==="wide"} style={buttonStyle} onClick={()=>updateSetting(s=>{s.parryWindow=s.parryWindow==="wide"?"standard":"wide";})}>🛡️ Parry window: {settings.parryWindow==="wide"?"Wide (tap tick + 3)":"Standard (tap tick + 2)"}</button>
                    <button aria-pressed={settings.haptics} style={buttonStyle} onClick={()=>updateSetting(s=>{s.haptics=!s.haptics;})}>📳 Haptics: {settings.haptics?"ON":"OFF"}</button>
                  </div>
                </div>
                <div style={{ ...controlRowStyle, marginBottom: 10 }}>
                  <div style={labelStyle}>{t("Auto-eat:")}</div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      aria-pressed={settings.autoEat} onClick={() => updateSetting(s => { s.autoEat = true; })}
                      style={{
                        ...buttonStyle,
                        background: settings.autoEat ? "#2E7D32" : "#2e251f",
                        borderColor: settings.autoEat ? "#FFEE33" : "#5a4a3a",
                      }}
                    >
                      {t("ON")}
                    </button>
                    <button
                      aria-pressed={!settings.autoEat} onClick={() => updateSetting(s => { s.autoEat = false; })}
                      style={{
                        ...buttonStyle,
                        background: !settings.autoEat ? "#1565C0" : "#2e251f",
                        borderColor: !settings.autoEat ? "#FFEE33" : "#5a4a3a",
                      }}
                    >
                      {t("OFF")}
                    </button>
                  </div>
                  <p style={{ fontSize: 9, color: "#9E8F80", margin: 0 }}>
                    {t("Eats the best plain food in your bag under half health. Potions stay yours to use.")}
                  </p>
                </div>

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
                            aria-pressed={enabled}
                            aria-label={`${t(plugin.title)}: ${enabled ? t("ACTIVE") : t("DISABLED")}`}
                            onClick={() => updateSetting(s => {
                              const key = plugin.id as keyof typeof settings.plugins;
                              s.plugins[key] = !enabled;
                            })}
                            style={{
                              ...pluginToggleBtnStyle,
                              background: enabled ? "#2E7D32" : "#2e251f",
                              color: enabled ? "#FFF" : "#9E8F80",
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
  width: "min(580px, calc(100dvw - 16px - env(safe-area-inset-left) - env(safe-area-inset-right)))",
  height: "min(350px, calc(100dvh - 16px - env(safe-area-inset-top) - env(safe-area-inset-bottom)))",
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
  minWidth: 44,
  minHeight: 44,
};

const sidebarStyle: React.CSSProperties = {
  width: 140,
  background: "#15100C",
  borderRight: "1.5px solid #6B583E",
  display: "flex",
  flexDirection: "column",
  padding: 4,
  gap: 4,
};

const tabButtonStyle: React.CSSProperties = {
  minHeight: 44,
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
};

const buttonStyle: React.CSSProperties = {
  minHeight: 44,
  border: "1.5px solid #5a4a3a",
  color: "#FFF",
  padding: "5px 10px",
  borderRadius: 4,
  fontSize: 10,
  fontWeight: "bold",
  cursor: "pointer",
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
  minHeight: 44,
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
  minHeight: 44,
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
  minHeight: 44,
  background: "#5A4833",
  border: "1.5px solid #FFEE33",
  color: "#FFEE33",
  fontWeight: "bold",
  fontSize: 11,
  padding: "6px 16px",
  borderRadius: 4,
  cursor: "pointer",
};
