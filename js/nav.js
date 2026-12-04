// ─── NAVIGATION ──────────────────────────────────────────────────────────────
// Stepper (étapes 0–6), onglets du Bilan et accordéons.

import { STEP_PROGRESS } from "./config.js";
import { fv } from "./utils.js";
import { calc } from "./calc.js";
import { sendBrevo, sendStore } from "./services.js";

let cur = 0;
let bilanReached = false; // le Bilan n'est accessible qu'après l'étape 5

export function navTo(n) {
  document.getElementById("sc" + cur).classList.remove("active");
  document.getElementById("sb" + cur).classList.remove("active");
  if (n > cur) document.getElementById("sb" + cur).classList.add("done");
  cur = n;
  document.getElementById("sc" + n).classList.add("active");
  document.getElementById("sb" + n).classList.add("active");
  document.querySelectorAll(".pb").forEach((b) => { b.style.width = STEP_PROGRESS[n] + "%"; });
  window.scrollTo(0, 0);
  calc();
  if (n === 6) { bilanReached = true; sendStore(); }
}

export function goTo(n) {
  if (n === 6 && cur === 5) { sendBrevo((ok) => { if (ok) navTo(6); }); return; }
  if (n === 6 && !bilanReached) { navTo(5); return; }
  if (n === 6 && fv("c_email")) sendBrevo();
  navTo(n);
}

export function showTab(n) {
  document.querySelectorAll(".tab-btn").forEach((b, i) => b.classList.toggle("active", i === n));
  document.querySelectorAll(".tab-pnl").forEach((p, i) => p.classList.toggle("active", i === n));
}

export function togAcc(h) {
  h.classList.toggle("open");
  h.nextElementSibling.classList.toggle("open");
}
