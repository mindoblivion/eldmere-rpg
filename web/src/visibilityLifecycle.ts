/** Resume on visibilitychange only for a real hidden -> visible transition. */
export function shouldResumeAfterVisibilityChange(wasHidden: boolean, visibilityState: string): boolean {
  return wasHidden && visibilityState === "visible";
}
