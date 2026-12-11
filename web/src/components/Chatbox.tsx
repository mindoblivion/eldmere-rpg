import React, { useState, useRef, useEffect } from "react";
import type { ChatLogEntry } from "../types";

interface Props {
  messages: ChatLogEntry[];
  width?: string;
  /** The filter row needs ~190px. The narrowest phones hide it. */
  showFilters?: boolean;
}

const FILTERS = ["All", "Game", "Public", "Combat", "Loot"] as const;

/**
 * Which filter tab a line belongs to. Messages do not carry a channel field,
 * so the line's own words and icons decide. Good enough to make the tabs do
 * real work without touching every addChat call site.
 */
function channelOf(line: string): string {
  // Game lines first: many carry a sword or coin icon but are not combat.
  if (/Welcome to Eldmere|Auto-save|Entered |Quest (Started|Complete)|Objective Complete|Tutorial|Bounty (Accepted|Claimed)|You receive|Journal|Codex|Level up|You (found|obtain|collect|receive|gain)/i.test(line)) return "Game";
  if (/RARE DROP|🎁|📦|Treasure|bounty tokens/i.test(line)) return "Loot";
  if (/defeated|hit for|damage|Critical hit|killed|slain|died|attacks? you|struck you|Special Attack|Your (hit|attack)/i.test(line)) return "Combat";
  if (/^[A-Z][^:]{2,24}:\s*'/.test(line)) return "Public";
  return "Game";
}

/**
 * Chat window. Only the look changed: same props, same messages, same
 * expand button. A soft fade at the top and larger line height make the
 * newest line easy to read on a phone.
 */
export const Chatbox: React.FC<Props> = ({ messages, width = "74%", showFilters = true }) => {
  const [expanded, setExpanded] = useState(false);
  const [filter, setFilter] = useState<string>("All");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  const filtered = filter === "All"
    ? messages
    : messages.filter(m => channelOf(String(m?.message ?? "")) === filter);

  return (
    <div style={{
      width, maxWidth: 330, position: "absolute",
      bottom: "env(safe-area-inset-bottom)", left: "env(safe-area-inset-left)", zIndex: 5,
      background: "linear-gradient(180deg, rgba(34,27,21,0.92) 0%, rgba(16,13,10,0.92) 100%)",
      borderRadius: "0 8px 0 0",
      border: "1.5px solid #6B583E", borderTop: "none", borderLeft: "none",
      padding: 3, boxSizing: "border-box",
      boxShadow: "0 -2px 10px rgba(0,0,0,0.35)",
    }}>
      {/* Header */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "2px 5px", marginBottom: 2,
        background: "linear-gradient(180deg, #322A21 0%, #241E18 100%)",
        borderRadius: 3, border: "1px solid #3E3226",
      }}>
        <span style={{ color: "#FFEE33", fontSize: 9, fontWeight: "bold", textShadow: "1px 1px 1px #000", letterSpacing: 0.3 }}>
          📜 Chat
        </span>
        <button
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          aria-label={expanded ? "Collapse chat" : "Expand chat"}
          style={{
            background: "linear-gradient(180deg, #463A2C 0%, #2C2319 100%)",
            border: "1px solid #6B583E", borderRadius: 3, minWidth: 28, minHeight: 28,
            cursor: "pointer", color: "#FFEE33", fontSize: 10, lineHeight: "15px", padding: 0,
          }}
        >
          {expanded ? "▼" : "▲"}
        </button>
      </div>

      {/* Messages, with a soft fade over the oldest line */}
      <div style={{ position: "relative" }}>
        <div
          ref={scrollRef}
          role="log"
          aria-label="Game chat"
          style={{
            height: expanded ? 132 : 66, overflowY: "auto", padding: "4px 5px 2px",
            scrollbarWidth: "none",
          }}
        >
          {filtered.slice(-20).map(log => (
            <div
              key={log.id}
              style={{
                color: log.color, fontSize: 10, lineHeight: "15px",
                textShadow: "0 1px 1px #000, 0 0 2px rgba(0,0,0,0.6)",
                paddingBottom: 1,
              }}
            >
              {log.message}
            </div>
          ))}
        </div>
        <div style={{
          position: "absolute", top: 0, left: 0, right: 0, height: 12,
          background: "linear-gradient(180deg, rgba(16,13,10,0.95) 0%, rgba(16,13,10,0) 100%)",
          pointerEvents: "none",
        }} />
      </div>

      {/* Filter tabs */}
      {showFilters && (
      <div style={{ display: "flex", gap: 2, padding: "2px 0 1px", overflowX: "auto", scrollbarWidth: "none" }}>
        {FILTERS.map(f => {
          const active = filter === f;
          return (
            <button
              key={f}
              onClick={() => setFilter(f)}
              aria-pressed={active}
              style={{
                padding: "2px 6px", minHeight: 24, borderRadius: 8, cursor: "pointer",
                fontSize: 9, fontWeight: active ? "bold" : "normal",
                border: active ? "1px solid #FFEE33" : "1px solid transparent",
                background: active ? "linear-gradient(180deg, #5A4726 0%, #3A2D18 100%)" : "transparent",
                color: active ? "#FFEE33" : "#8C8070",
                textShadow: "1px 1px 1px #000", whiteSpace: "nowrap",
                transition: "background 0.15s ease, color 0.15s ease",
              }}
            >
              {f}
            </button>
          );
        })}
      </div>
      )}
    </div>
  );
};
