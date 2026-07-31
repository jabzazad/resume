// Side-scroll engine: a single `worldX` drives translate3d on a handful of
// layers. No layout reads (offsetLeft/getBoundingClientRect) ever happen
// inside the animation loop — only writes. Section reveals are handled by
// IntersectionObserver, which is driven by the browser's own compositor,
// not by polling in this loop.

const SPEED_PX_PER_SEC = 480;
const WHEEL_TO_WORLD = 1.1;

const MOVE_RIGHT_KEYS = new Set(["d", "D", "ArrowRight"]);
const MOVE_LEFT_KEYS = new Set(["a", "A", "ArrowLeft"]);
const PREVENTABLE_KEYS = new Set(["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown"]);

export interface EngineElements {
  viewport: HTMLElement;
  track: HTMLElement;
  parallaxLayers: { el: HTMLElement; factor: number }[];
}

export class RideEngine {
  private worldX = 0;
  private maxWorld = 0;
  private heldKeys = new Set<string>();
  private pointerDirection = 0;
  private activePointerId: number | null = null;
  private rafId: number | null = null;
  private lastTime = 0;
  private observer: IntersectionObserver | null = null;
  private running = false;
  private currentDirection = 0;

  constructor(private els: EngineElements) {}

  /** -1 (moving back), 0 (stopped), or 1 (moving forward) as of the last tick. */
  get direction(): number {
    return this.currentDirection;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.recomputeMaxWorld();

    window.addEventListener("resize", this.onResize);
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    this.els.viewport.addEventListener("pointerdown", this.onPointerDown);
    this.els.viewport.addEventListener("pointerup", this.onPointerEnd);
    this.els.viewport.addEventListener("pointercancel", this.onPointerEnd);
    this.els.viewport.addEventListener("pointerleave", this.onPointerEnd);
    this.els.viewport.addEventListener("wheel", this.onWheel, { passive: false });

    this.observer = new IntersectionObserver(this.onIntersect, {
      root: this.els.viewport,
      threshold: 0.35,
    });
    this.els.track.querySelectorAll(".stop").forEach((stop) => this.observer!.observe(stop));

    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  stop(): void {
    if (!this.running) return;
    this.running = false;

    window.removeEventListener("resize", this.onResize);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    this.els.viewport.removeEventListener("pointerdown", this.onPointerDown);
    this.els.viewport.removeEventListener("pointerup", this.onPointerEnd);
    this.els.viewport.removeEventListener("pointercancel", this.onPointerEnd);
    this.els.viewport.removeEventListener("pointerleave", this.onPointerEnd);
    this.els.viewport.removeEventListener("wheel", this.onWheel);

    this.observer?.disconnect();
    this.observer = null;

    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.rafId = null;
    this.heldKeys.clear();
    this.pointerDirection = 0;
    this.currentDirection = 0;

    // Reset transforms so plain-document flow renders correctly.
    this.els.track.style.transform = "";
    for (const { el } of this.els.parallaxLayers) el.style.transform = "";
  }

  private recomputeMaxWorld = (): void => {
    const viewportWidth = this.els.viewport.clientWidth;
    // Measured, not assumed: don't trust a (count - 1) * 100vw formula that
    // silently breaks if any CSS constraint (e.g. a max-width) makes the
    // flex items narrower than a full viewport. This read only happens
    // here (init/resize), never inside the per-frame tick.
    this.maxWorld = Math.max(0, this.els.track.scrollWidth - viewportWidth);
    this.worldX = Math.min(this.worldX, this.maxWorld);

    // Parallax layers (sky/buildings/road) must span the whole scrollable
    // world, not just one screen — otherwise their repeating patterns run
    // out and leave a blank gap once worldX exceeds one viewport width.
    for (const { el, factor } of this.els.parallaxLayers) {
      const span = viewportWidth + this.maxWorld * Math.max(factor, 1);
      el.style.width = `${span}px`;
    }
  };

  private onResize = (): void => this.recomputeMaxWorld();

  private onKeyDown = (e: KeyboardEvent): void => {
    if (MOVE_RIGHT_KEYS.has(e.key) || MOVE_LEFT_KEYS.has(e.key)) {
      this.heldKeys.add(e.key);
      if (PREVENTABLE_KEYS.has(e.key)) e.preventDefault();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.heldKeys.delete(e.key);
  };

  private onPointerDown = (e: PointerEvent): void => {
    this.activePointerId = e.pointerId;
    const half = this.els.viewport.clientWidth / 2;
    this.pointerDirection = e.clientX > half ? 1 : -1;
  };

  private onPointerEnd = (e: PointerEvent): void => {
    if (e.pointerId !== this.activePointerId) return;
    this.pointerDirection = 0;
    this.activePointerId = null;
  };

  private onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    this.setWorldX(this.worldX + delta * WHEEL_TO_WORLD);
  };

  private onIntersect = (entries: IntersectionObserverEntry[]): void => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-revealed");
        this.observer?.unobserve(entry.target);
      }
    }
  };

  private setWorldX(next: number): void {
    this.worldX = Math.min(this.maxWorld, Math.max(0, next));
  }

  private tick = (now: number): void => {
    const dt = (now - this.lastTime) / 1000;
    this.lastTime = now;

    let movingRight = false;
    let movingLeft = false;
    for (const key of this.heldKeys) {
      if (MOVE_RIGHT_KEYS.has(key)) movingRight = true;
      if (MOVE_LEFT_KEYS.has(key)) movingLeft = true;
    }
    let direction = movingRight === movingLeft ? 0 : movingRight ? 1 : -1;
    if (direction === 0) direction = this.pointerDirection;
    this.currentDirection = direction;

    if (direction !== 0) {
      this.setWorldX(this.worldX + direction * SPEED_PX_PER_SEC * dt);
    }

    this.els.track.style.transform = `translate3d(${-this.worldX}px,0,0)`;
    for (const { el, factor } of this.els.parallaxLayers) {
      el.style.transform = `translate3d(${-this.worldX * factor}px,0,0)`;
    }

    this.rafId = requestAnimationFrame(this.tick);
  };
}
