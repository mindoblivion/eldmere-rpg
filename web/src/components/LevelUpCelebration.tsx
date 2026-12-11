import React, { useEffect, useMemo, useState } from "react";

interface LevelUpCelebrationProps {
  skillName: string;
  newLevel: number;
  emoji: string;
  onClose: () => void;
}

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  rotation: number;
  rotationSpeed: number;
}

/**
 * Level-up banner. Same props and the same close button: the confetti, the
 * glow and the entrance are drawing only. Players who ask the system for
 * less motion get a still card with no confetti.
 */
export const LevelUpCelebration: React.FC<LevelUpCelebrationProps> = ({ skillName, newLevel, emoji, onClose }) => {
  const [particles, setParticles] = useState<Particle[]>([]);

  const reducedMotion = useMemo(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  // Initialize confetti particle physics explosion
  useEffect(() => {
    if (reducedMotion) return;
    const colors = ["#FFD700", "#FF6B6B", "#00FF44", "#00E5FF", "#FF33FF", "#FFEE33", "#FF9100"];
    const pList: Particle[] = [];
    const count = 60;

    for (let i = 0; i < count; i++) {
      pList.push({
        id: i,
        x: 50,
        y: 40,
        vx: (Math.random() - 0.5) * 6,
        vy: (Math.random() - 0.7) * 8 - 3,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: Math.random() * 7 + 5,
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 10,
      });
    }

    setParticles(pList);

    let rafId: number;
    let lastTime = Date.now();

    const updatePhysics = () => {
      const now = Date.now();
      const dt = (now - lastTime) / 16;
      lastTime = now;

      setParticles(prev =>
        prev
          .map(p => ({
            ...p,
            x: p.x + p.vx * dt * 0.25,
            y: p.y + p.vy * dt * 0.25,
            vy: p.vy + 0.15 * dt,
            rotation: p.rotation + p.rotationSpeed * dt,
          }))
          .filter(p => p.y < 110 && p.x > -10 && p.x < 110)
      );

      rafId = requestAnimationFrame(updatePhysics);
    };

    rafId = requestAnimationFrame(updatePhysics);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion]);

  return (
    <div style={overlayStyle} role="dialog" aria-modal="true" aria-label={`${skillName} level ${newLevel}`}>
      <style>{`
        @keyframes lvlup-scaleIn {
          0% { transform: scale(0.86) translateY(8px); opacity: 0; }
          100% { transform: scale(1) translateY(0); opacity: 1; }
        }
        @keyframes lvlup-badge {
          0% { transform: translateY(0); }
          100% { transform: translateY(-4px); }
        }
        @keyframes lvlup-glow {
          0% { opacity: 0.45; transform: translate(-50%, -50%) scale(0.95); }
          100% { opacity: 0.9; transform: translate(-50%, -50%) scale(1.08); }
        }
        .lvlup-btn { transition: transform 0.12s ease, box-shadow 0.2s ease, filter 0.2s ease; }
        .lvlup-btn:hover { filter: brightness(1.08); box-shadow: 0 0 14px rgba(255,238,51,0.45), 0 4px 8px rgba(0,0,0,0.5); }
        .lvlup-btn:active { transform: translateY(1px) scale(0.99); }
        .lvlup-card { animation: lvlup-scaleIn 0.28s cubic-bezier(0.175, 0.885, 0.32, 1.2) both; }
        .lvlup-glow { animation: lvlup-glow 2.4s ease-in-out infinite alternate; }
        .lvlup-badge { animation: lvlup-badge 1.6s ease-in-out infinite alternate; }
        @media (prefers-reduced-motion: reduce) {
          .lvlup-card, .lvlup-glow, .lvlup-badge { animation: none !important; }
        }
      `}</style>

      {/* Confetti */}
      <div style={particleContainerStyle}>
        {particles.map(p => (
          <div
            key={p.id}
            style={{
              position: "absolute",
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: p.size,
              height: p.size,
              background: p.color,
              transform: `translate(-50%, -50%) rotate(${p.rotation}deg)`,
              borderRadius: p.id % 3 === 0 ? "50%" : "2px",
              boxShadow: "0 2px 4px rgba(0,0,0,0.3)",
              pointerEvents: "none",
            }}
          />
        ))}
      </div>

      <div style={celebrationCardStyle} className="lvlup-card">
        {/* Gold hairline inside the frame */}
        <div style={innerHairlineStyle} />
        <div style={glowEffectStyle} className="lvlup-glow" />

        <div style={emojiContainerStyle} className="lvlup-badge">
          <span style={emojiStyle}>{emoji}</span>
          <div style={badgeValueStyle}>{newLevel}</div>
        </div>

        <h2 style={congratsTitleStyle}>Congratulations!</h2>
        <p style={subTextStyle}>
          You have just advanced your <strong style={{ color: "#FFEE33" }}>{skillName}</strong> level.
        </p>
        <p style={achievementTextStyle}>
          You have reached level <span style={levelHighlightStyle}>{newLevel}</span>!
        </p>

        <button onClick={onClose} style={continueButtonStyle} className="lvlup-btn">
          Click here to continue ⚔️
        </button>
      </div>
    </div>
  );
};

const overlayStyle: React.CSSProperties = {
  position: "absolute",
  top: 0, left: 0, right: 0, bottom: 0,
  background: "radial-gradient(circle at 50% 40%, rgba(40,28,12,0.72) 0%, rgba(0,0,0,0.78) 70%)",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 1500,
  fontFamily: "monospace, sans-serif",
  backdropFilter: "blur(2px)",
};

const particleContainerStyle: React.CSSProperties = {
  position: "absolute",
  top: 0, left: 0, right: 0, bottom: 0,
  overflow: "hidden",
  pointerEvents: "none",
  zIndex: 1510,
};

const celebrationCardStyle: React.CSSProperties = {
  position: "relative",
  width: "90%",
  maxWidth: 340,
  background: "linear-gradient(180deg, #463521 0%, #2A1E12 55%, #150F0A 100%)",
  border: "3px solid #6B583E",
  borderRadius: 10,
  padding: "24px 22px 20px",
  textAlign: "center",
  boxSizing: "border-box",
  boxShadow: "0 18px 40px rgba(0,0,0,0.85), inset 0 1px 0 rgba(255,255,255,0.06)",
  zIndex: 1520,
  overflow: "hidden",
};

const innerHairlineStyle: React.CSSProperties = {
  position: "absolute",
  inset: 5,
  border: "1px solid rgba(255,238,51,0.22)",
  borderRadius: 6,
  pointerEvents: "none",
};

const glowEffectStyle: React.CSSProperties = {
  position: "absolute",
  top: "30%",
  left: "50%",
  transform: "translate(-50%, -50%)",
  width: 150,
  height: 150,
  background: "radial-gradient(circle, rgba(255,215,0,0.30) 0%, rgba(255,215,0,0.10) 45%, rgba(255,215,0,0) 72%)",
  borderRadius: "50%",
  pointerEvents: "none",
};

const emojiContainerStyle: React.CSSProperties = {
  position: "relative",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: 68,
  height: 68,
  background: "radial-gradient(circle at 40% 35%, #2A2018 0%, #0D0A08 100%)",
  border: "2px solid #FFEE33",
  borderRadius: "50%",
  marginBottom: 16,
  boxShadow: "0 0 12px rgba(255,238,51,0.28), 0 4px 10px rgba(0,0,0,0.6)",
};

const emojiStyle: React.CSSProperties = {
  fontSize: 34,
  filter: "drop-shadow(0 2px 2px rgba(0,0,0,0.5))",
};

const badgeValueStyle: React.CSSProperties = {
  position: "absolute",
  bottom: -4,
  right: -4,
  background: "linear-gradient(180deg, #5ED873 0%, #2E7D32 100%)",
  border: "1.5px solid #FFEE33",
  borderRadius: "50%",
  width: 23,
  height: 23,
  color: "#FFF",
  fontSize: 10,
  fontWeight: "bold",
  lineHeight: "20px",
  textAlign: "center",
  boxShadow: "0 2px 4px rgba(0,0,0,0.5)",
};

const congratsTitleStyle: React.CSSProperties = {
  color: "#FFEE33",
  fontSize: 22,
  margin: "0 0 10px 0",
  textShadow: "0 2px 0 #000, 0 0 12px rgba(255,238,51,0.35)",
  letterSpacing: 1,
};

const subTextStyle: React.CSSProperties = {
  color: "#C9BCA9",
  fontSize: 12,
  margin: "0 0 4px 0",
  lineHeight: 1.5,
};

const achievementTextStyle: React.CSSProperties = {
  color: "#FFF",
  fontSize: 14,
  fontWeight: "bold",
  margin: "0 0 20px 0",
};

const levelHighlightStyle: React.CSSProperties = {
  color: "#00FF44",
  fontSize: 18,
  fontWeight: 900,
  textShadow: "0 1px 2px #000",
};

const continueButtonStyle: React.CSSProperties = {
  background: "linear-gradient(180deg, #8A6E4F 0%, #5A4833 100%)",
  border: "1.5px solid #FFEE33",
  color: "#FFEE33",
  fontWeight: "bold",
  fontSize: 12,
  padding: "9px 18px",
  borderRadius: 5,
  cursor: "pointer",
  textShadow: "1px 1px 1px #000",
  boxShadow: "0 4px 6px rgba(0,0,0,0.4)",
  outline: "none",
  textTransform: "uppercase",
  letterSpacing: 0.5,
};
