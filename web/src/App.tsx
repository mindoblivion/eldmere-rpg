import React, { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { StartupScreen } from "./components/StartupScreen";
import { soundEngine } from "./audio";
import type { StartupAppearance, OathMode } from "./startupCharacter";

// Code-split (fix queue, Dec 9): everything past the title screen — engine,
// tick loop, GameCanvas, Hud, Dialogs, story/loot data, audio — is in the
// GameApp chunk, fetched only when the player enters the realm (or hovers /
// focuses ENTER REALM, which prefetches it). Lighthouse measured 273 KiB of
// the old single 623 KiB bundle as unused on the title screen. In the
// Android WebView the chunk is a local asset, so entry stays instant and
// fully offline; on the web it is one extra same-origin request.
const loadGameApp = () => import("./GameApp");
const GameApp = lazy(() =>
  loadGameApp().then((m) => ({ default: m.GameApp }))
);

interface PlayChoice {
  playerName: string;
  characterClass: string;
  characterEmoji: string;
  appearance?: StartupAppearance;
  oathMode?: OathMode;
}

export const App: React.FC = () => {
  const [choice, setChoice] = useState<PlayChoice | null>(null);

  // Tell the Android shell that the page really rendered. The CI emulator
  // smoke test waits for ELDMERE_READY in logcat: an empty WebView never
  // sends it. On the web there is no bridge and this is a no-op.
  useEffect(() => {
    const bridge = (window as any).EldmereAndroid;
    try {
      if (bridge && typeof bridge.ready === "function") bridge.ready();
    } catch (_e) { /* not on Android */ }
  }, []);

  const handlePlay = useCallback(
    (playerName: string, characterClass: string, characterEmoji: string, appearance?: StartupAppearance, oathMode?: OathMode) => {
      soundEngine.startBackgroundMusic("FirstSteps");
      setChoice({ playerName, characterClass, characterEmoji, appearance, oathMode });
    },
    []
  );

  const prefetchGame = useCallback(() => {
    void loadGameApp();
  }, []);

  return (
    <main style={{ width: "100%", height: "100%" }}>
      {choice === null ? (
        <StartupScreen onPlay={handlePlay} onPrefetch={prefetchGame} />
      ) : (
        <Suspense
          fallback={
            <div
              role="status"
              style={{
                width: "100%", height: "100%", display: "flex",
                alignItems: "center", justifyContent: "center",
                background: "#1a1a2e", color: "#FFD700",
                fontFamily: "system-ui, Roboto, 'Segoe UI', Tahoma, sans-serif",
                letterSpacing: 2,
              }}
            >
              ENTERING ELDMERE…
            </div>
          }
        >
          <GameApp
            playerName={choice.playerName}
            characterClass={choice.characterClass}
            characterEmoji={choice.characterEmoji}
            appearance={choice.appearance}
            oathMode={choice.oathMode}
          />
        </Suspense>
      )}
    </main>
  );
};
