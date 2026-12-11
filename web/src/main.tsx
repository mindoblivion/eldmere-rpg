import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./App";
import { installErrorLog } from "./errorLog";
import { soundEngine } from "./audio";

installErrorLog();

// Mobile browsers block audio until the user taps. Unlock on the first tap so
// the music starts even when the first action is silent.
window.addEventListener("pointerdown", () => soundEngine.unlock(), { once: true });

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
