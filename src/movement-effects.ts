// Random decorative flair tied to travel direction — riding forward has a
// chance to fire a shot or lob a grenade, riding backward has a chance to
// show a medkit heal-pulse. Purely cosmetic (no health/damage system);
// checked on a coarse interval since it's flavor, not physics.

import type { RideEngine } from "./engine";
import { restartAnimation } from "./shoot";

const CHECK_INTERVAL_MS = 300;
const FORWARD_CHANCE = 0.42;
const BACKWARD_CHANCE = 0.4;

export interface MovementEffectElements {
  viewport: HTMLElement;
  pistolIcon: HTMLElement;
  muzzleFlash: HTMLElement;
  bulletTrail: HTMLElement;
  grenade: HTMLElement;
  explosion: HTMLElement;
  medkitPulse: HTMLElement;
}

export class MovementEffectsController {
  private intervalId: number | null = null;

  constructor(private engine: RideEngine, private els: MovementEffectElements) {}

  start(): void {
    if (this.intervalId !== null) return;
    this.intervalId = window.setInterval(this.tick, CHECK_INTERVAL_MS);
  }

  stop(): void {
    if (this.intervalId === null) return;
    clearInterval(this.intervalId);
    this.intervalId = null;
  }

  private tick = (): void => {
    const direction = this.engine.direction;

    if (direction > 0 && Math.random() < FORWARD_CHANCE) {
      if (Math.random() < 0.5) this.fireShot();
      else this.throwGrenade();
    } else if (direction < 0 && Math.random() < BACKWARD_CHANCE) {
      this.healPulse();
    }
  };

  private fireShot(): void {
    restartAnimation(this.els.pistolIcon, "drawn");
    restartAnimation(this.els.muzzleFlash, "firing");
    restartAnimation(this.els.bulletTrail, "firing");
    restartAnimation(this.els.viewport, "screen-shake");
  }

  private throwGrenade(): void {
    restartAnimation(this.els.grenade, "firing");
    restartAnimation(this.els.explosion, "firing");
    // Shake lands with the explosion, not the throw (explosion-burst's
    // animation-delay in CSS is 0.5s — kept in sync with that here).
    window.setTimeout(() => restartAnimation(this.els.viewport, "screen-shake"), 500);
  }

  private healPulse(): void {
    restartAnimation(this.els.medkitPulse, "firing");
  }
}
