// Android Back button stack.
//
// MainActivity.onBackPressed asks the page first instead of closing the app.
// The page keeps a stack of layers (a dialog, a panel, the pause card). Back
// closes the top-most open layer. Only when no layer handles the press does
// the app close, which is the same rule as the Escape key on a desktop.
type BackHandler = () => boolean;

const stack: BackHandler[] = [];

/** Add one layer. Returns a function that removes it again. */
export function pushBackHandler(handler: BackHandler): () => void {
  stack.push(handler);
  return () => {
    const i = stack.lastIndexOf(handler);
    if (i >= 0) stack.splice(i, 1);
  };
}

/** Ask each layer from the top down. True when one layer handled it. */
export function handleBack(): boolean {
  for (let i = stack.length - 1; i >= 0; i--) {
    try {
      if (stack[i]()) return true;
    } catch (_e) {
      // A broken layer must not stop Back from reaching the next one.
    }
  }
  return false;
}

/** Install window.__eldmereBack for the Android bridge. Safe to call twice. */
export function installBackBridge(): void {
  if (typeof window === "undefined") return;
  (window as any).__eldmereBack = handleBack;
}
