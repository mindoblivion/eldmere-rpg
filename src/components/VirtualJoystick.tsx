import React, { useRef, useState, useCallback, useEffect } from "react";

interface VirtualJoystickProps {
  onMove: (dx: number, dy: number) => void;
  onStop?: () => void;
  size?: number;
}

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({
  onMove,
  onStop,
  size = 90,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });
  const [isActive, setIsActive] = useState(false);
  const activeDirectionRef = useRef<{ dx: number; dy: number } | null>(null);

  const radius = size / 2;
  const knobRadius = size * 0.22;
  const maxDistance = radius - knobRadius;

  const updateMoveDirection = useCallback((clientX: number, clientY: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const centerX = rect.left + radius;
    const centerY = rect.top + radius;

    const deltaX = clientX - centerX;
    const deltaY = clientY - centerY;
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

    if (distance === 0) {
      setKnobPos({ x: 0, y: 0 });
      activeDirectionRef.current = null;
      return;
    }

    const clampedDist = Math.min(distance, maxDistance);
    const angle = Math.atan2(deltaY, deltaX);
    const knobX = clampedDist * Math.cos(angle);
    const knobY = clampedDist * Math.sin(angle);

    setKnobPos({ x: knobX, y: knobY });

    // Deadzone
    if (distance < 12) {
      activeDirectionRef.current = null;
      return;
    }

    // Convert screen vector (deltaX, deltaY) to isometric grid movement (dx, dy)
    // Screen Up (-Y) -> Isometric North (-1, -1)
    // Screen Down (+Y) -> Isometric South (+1, +1)
    // Screen Right (+X) -> Isometric East (+1, -1)
    // Screen Left (-X) -> Isometric West (-1, +1)
    const deg = (angle * 180) / Math.PI; // -180 to 180
    let dx = 0;
    let dy = 0;

    if (deg >= -22.5 && deg < 22.5) {
      // East: +1, -1
      dx = 1; dy = -1;
    } else if (deg >= 22.5 && deg < 67.5) {
      // South-East: +1, 0
      dx = 1; dy = 0;
    } else if (deg >= 67.5 && deg < 112.5) {
      // South: +1, +1
      dx = 1; dy = 1;
    } else if (deg >= 112.5 && deg < 157.5) {
      // South-West: 0, +1
      dx = 0; dy = 1;
    } else if (deg >= 157.5 || deg < -157.5) {
      // West: -1, +1
      dx = -1; dy = 1;
    } else if (deg >= -157.5 && deg < -112.5) {
      // North-West: -1, 0
      dx = -1; dy = 0;
    } else if (deg >= -112.5 && deg < -67.5) {
      // North: -1, -1
      dx = -1; dy = -1;
    } else if (deg >= -67.5 && deg < -22.5) {
      // North-East: 0, -1
      dx = 0; dy = -1;
    }

    activeDirectionRef.current = { dx, dy };
  }, [radius, maxDistance]);

  const handlePointerDown = (e: React.PointerEvent) => {
    setIsActive(true);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    updateMoveDirection(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isActive) return;
    updateMoveDirection(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    setIsActive(false);
    setKnobPos({ x: 0, y: 0 });
    activeDirectionRef.current = null;
    onStop?.();
  };

  // Continuous movement ticker while holding joystick
  useEffect(() => {
    if (!isActive) return;
    const interval = setInterval(() => {
      const dir = activeDirectionRef.current;
      if (dir) {
        onMove(dir.dx, dir.dy);
      }
    }, 240);
    return () => clearInterval(interval);
  }, [isActive, onMove]);

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: isActive
          ? "radial-gradient(circle at 50% 40%, rgba(64,48,32,0.95) 0%, rgba(20,15,10,0.95) 100%)"
          : "radial-gradient(circle at 50% 40%, rgba(38,28,20,0.8) 0%, rgba(18,14,10,0.9) 100%)",
        border: isActive ? "2px solid #FFD700" : "2px solid rgba(141,110,99,0.85)",
        boxShadow: isActive
          ? "0 0 16px rgba(255,215,0,0.35), inset 0 0 12px rgba(0,0,0,0.75)"
          : "0 3px 10px rgba(0,0,0,0.55), inset 0 0 10px rgba(0,0,0,0.65)",
        opacity: isActive ? 1 : 0.82,
        transition: "opacity 0.15s ease-out, box-shadow 0.15s ease-out",
        position: "relative",
        touchAction: "none",
        userSelect: "none",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
      aria-label="Virtual Movement Thumbstick"
    >
      {/* Soft travel ring, so the knob has a track to slide along */}
      <div
        style={{
          position: "absolute",
          width: maxDistance * 2,
          height: maxDistance * 2,
          borderRadius: "50%",
          border: `1px dashed ${isActive ? "rgba(255,215,0,0.45)" : "rgba(141,110,99,0.35)"}`,
          transition: "border-color 0.15s ease-out",
          pointerEvents: "none",
        }}
      />

      {/* Direction indicators */}
      <span style={{ position: "absolute", top: 3, color: isActive ? "#FFD700" : "rgba(226, 204, 178, 0.72)", fontSize: 10, fontWeight: "bold", opacity: isActive ? 0.95 : 0.78, pointerEvents: "none" }}>▲</span>
      <span style={{ position: "absolute", bottom: 3, color: isActive ? "#FFD700" : "rgba(226, 204, 178, 0.72)", fontSize: 10, fontWeight: "bold", opacity: isActive ? 0.95 : 0.78, pointerEvents: "none" }}>▼</span>
      <span style={{ position: "absolute", left: 5, color: isActive ? "#FFD700" : "rgba(226, 204, 178, 0.72)", fontSize: 10, fontWeight: "bold", opacity: isActive ? 0.95 : 0.78, pointerEvents: "none" }}>◀</span>
      <span style={{ position: "absolute", right: 5, color: isActive ? "#FFD700" : "rgba(226, 204, 178, 0.72)", fontSize: 10, fontWeight: "bold", opacity: isActive ? 0.95 : 0.78, pointerEvents: "none" }}>▶</span>

      {/* Draggable Knob */}
      <div
        style={{
          width: knobRadius * 2,
          height: knobRadius * 2,
          borderRadius: "50%",
          background: isActive
            ? "radial-gradient(circle at 35% 30%, #FFF3C4 0%, #FFC107 45%, #B26A00 100%)"
            : "radial-gradient(circle at 35% 30%, #EFE9E2 0%, #B9A79B 55%, #6D5440 100%)",
          border: isActive ? "1.5px solid #FFF6D8" : "1.5px solid #4E3A2A",
          boxShadow: isActive
            ? "0 3px 8px rgba(0,0,0,0.6), 0 0 10px rgba(255,193,7,0.55), inset 0 -2px 4px rgba(0,0,0,0.35)"
            : "0 2px 5px rgba(0,0,0,0.6), inset 0 -2px 3px rgba(0,0,0,0.25)",
          transform: `translate(${knobPos.x}px, ${knobPos.y}px)`,
          transition: isActive ? "none" : "transform 0.15s ease-out",
          pointerEvents: "none",
        }}
      />
    </div>
  );
};
