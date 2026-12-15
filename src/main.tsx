import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./App";
import { installErrorLog } from "./errorLog";
import { soundEngine } from "./audio";

installErrorLog();

// Mobile browsers block audio until the user taps. Unlock on the first tap so
// the music starts even when the first action is silent.
window.addEventListener("pointerdown", () => soundEngine.unlock(), { once: true });

// A phone can install the game to its home screen and play with no network.
// The worker only runs in a built copy: the dev server must never cache HMR.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      // No worker is fine: the game still plays, it just needs the network once.
    });
  });
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
