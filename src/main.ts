import "./style.css";
import { RideEngine } from "./engine";
import { ShootController } from "./shoot";
import { MovementEffectsController } from "./movement-effects";

const viewport = document.getElementById("viewport") as HTMLElement;
const track = document.getElementById("content") as HTMLElement;
const sky = document.querySelector(".parallax-sky") as HTMLElement;
const clouds = document.querySelector(".parallax-clouds") as HTMLElement;
const buildingsFar = document.querySelector(".parallax-buildings-far") as HTMLElement;
const buildings = document.querySelector(".parallax-buildings") as HTMLElement;
const road = document.querySelector(".road") as HTMLElement;
const pistolIcon = document.getElementById("pistol-icon") as HTMLElement;
const muzzleFlash = document.getElementById("muzzle-flash") as HTMLElement;
const bulletTrail = document.getElementById("bullet-trail") as HTMLElement;
const grenade = document.getElementById("grenade") as HTMLElement;
const explosion = document.getElementById("explosion") as HTMLElement;
const medkitPulse = document.getElementById("medkit-pulse") as HTMLElement;

const engine = new RideEngine({
  viewport,
  track,
  parallaxLayers: [
    { el: sky, factor: 0.08 },
    { el: clouds, factor: 0.18 },
    { el: buildingsFar, factor: 0.28 },
    { el: buildings, factor: 0.5 },
    { el: road, factor: 1.2 },
  ],
});

const shootController = new ShootController(viewport, pistolIcon, muzzleFlash, bulletTrail);
const movementEffects = new MovementEffectsController(engine, {
  viewport,
  pistolIcon,
  muzzleFlash,
  bulletTrail,
  grenade,
  explosion,
  medkitPulse,
});

// Ride mode is now fully automatic, no manual toggle: on by default, off
// only when the OS/browser signals a reduced-motion preference (the plain
// document underneath is always there and always readable regardless).
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (!prefersReducedMotion) {
  document.body.classList.add("ride-mode");
  engine.start();
  shootController.start();
  movementEffects.start();
}

// --- TL;DR dialog ---

const tldrDialog = document.getElementById("tldr-dialog") as HTMLDialogElement;
const tldrOpenBtn = document.getElementById("tldr-open") as HTMLButtonElement;
const tldrCloseBtn = document.getElementById("tldr-close") as HTMLButtonElement;

tldrOpenBtn.addEventListener("click", () => tldrDialog.showModal());
tldrCloseBtn.addEventListener("click", () => tldrDialog.close());
tldrDialog.addEventListener("click", (e) => {
  if (e.target === tldrDialog) tldrDialog.close(); // click on the backdrop
});
