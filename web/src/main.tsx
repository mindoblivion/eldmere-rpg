import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./App";
import { installErrorLog } from "./errorLog";
import { soundEngine, applyAudioSettings } from "./audio";
import { loadSettings } from "./settings";

installErrorLog();

// Optional sprite pack gate (Dec 25 playtest: 9 console 404s on fresh load).
// Item/creature portraits point at /assets/items/*.webp, but that WebP pack
// is an optional import (SPRITE_ASSET_IMPORT.md) and is not in this build:
// every portrait requested a missing file, logged a 404, and only then fell
// back to the procedural SVG. When the pack is absent at build time
// (vite.config.ts bakes this flag in), intercept those image loads before
// any request is made and fire the same error event a 404 would, so the
// existing onError fallback renders immediately with a clean console.
// Importing the pack into public/assets/items/ and rebuilding turns this
// guard off and the real artwork loads as before.
declare const __ELDMERE_SPRITE_PACK_PRESENT__: boolean;
if (!__ELDMERE_SPRITE_PACK_PRESENT__) {
  const spritePackPath = /(?:^|\/)assets\/items\/[^?#]+\.webp(?:[?#].*)?$/;
  const transparentPixel =
    "data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=";
  const failLikeMissingFile = (img: HTMLImageElement) => {
    // After the current commit, so React's onError handler is attached and
    // the components' reset-on-src-change effect has already run.
    window.setTimeout(() => img.dispatchEvent(new Event("error")), 0);
  };
  const srcDescriptor = Object.getOwnPropertyDescriptor(
    HTMLImageElement.prototype,
    "src"
  );
  if (srcDescriptor?.get && srcDescriptor.set) {
    Object.defineProperty(HTMLImageElement.prototype, "src", {
      configurable: true,
      enumerable: srcDescriptor.enumerable,
      get(this: HTMLImageElement) {
        return srcDescriptor.get!.call(this);
      },
      set(this: HTMLImageElement, value: string) {
        if (typeof value === "string" && spritePackPath.test(value)) {
          srcDescriptor.set!.call(this, transparentPixel);
          failLikeMissingFile(this);
          return;
        }
        srcDescriptor.set!.call(this, value);
      },
    });
  }
  const originalSetAttribute = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (name: string, value: string) {
    if (
      this instanceof HTMLImageElement &&
      name.toLowerCase() === "src" &&
      typeof value === "string" &&
      spritePackPath.test(value)
    ) {
      originalSetAttribute.call(this, name, transparentPixel);
      failLikeMissingFile(this);
      return;
    }
    originalSetAttribute.call(this, name, value);
  };
}

// Saved mute/volume apply before the title screen can make a sound: a
// muted player used to hear title music at engine defaults after one tap.
applyAudioSettings(loadSettings());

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
