// Quickdraw Easter egg: press Space to fire. Purely decorative — restarts
// short CSS animations via a remove/reflow/re-add class trick, since CSS
// animations don't restart just by re-applying the same class name.

/** Restarts a short CSS animation bound to `className` even if it's still playing. */
export function restartAnimation(el: HTMLElement, className: string): void {
  el.classList.remove(className);
  void el.offsetWidth; // force reflow so the animation restarts
  el.classList.add(className);
}

const COOLDOWN_MS = 260;

export class ShootController {
  private lastFired = 0;
  private active = false;

  constructor(
    private viewport: HTMLElement,
    private pistolIcon: HTMLElement,
    private muzzleFlash: HTMLElement,
    private bulletTrail: HTMLElement
  ) {}

  start(): void {
    if (this.active) return;
    this.active = true;
    window.addEventListener("keydown", this.onKeyDown);
  }

  stop(): void {
    if (!this.active) return;
    this.active = false;
    window.removeEventListener("keydown", this.onKeyDown);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.key !== " " && e.code !== "Space") return;

    // A focused button/link/input activates on Space natively — don't hijack
    // that (e.g. tabbing to the "Ride mode" toggle and pressing Space).
    const target = e.target as HTMLElement | null;
    if (target?.closest("button, input, textarea, select, a[href]")) return;

    e.preventDefault(); // Space must not scroll the page mid-ride.

    const now = performance.now();
    if (now - this.lastFired < COOLDOWN_MS) return;
    this.lastFired = now;

    restartAnimation(this.pistolIcon, "drawn");
    restartAnimation(this.muzzleFlash, "firing");
    restartAnimation(this.bulletTrail, "firing");
    restartAnimation(this.viewport, "screen-shake");
  };
}
