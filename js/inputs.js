// ─── INPUTS ──────────────────────────────────────────────────────────────────
// Handlers des champs des étapes 1–4 : synchronisation range ↔ number,
// rééquilibrage des parts modales et de la flotte, puis recalcul via calc().

import { MODAL_KEYS } from "./config.js";
import { lookupAOM } from "./geo.js";
import { state } from "./state.js";
import {
  showAOM, showTC, updateVMCard, updateOblig0, updateModalTips,
  updateParkInfo, updateHuwart
} from "./render.js";
import { calc } from "./calc.js";

// ─── SYNC range ↔ number ──────────────────────────────────────────────────────
export function syncSal(src) {
  const v = src === "r" ? parseInt(document.getElementById("nb_sal_r").value) || 50 : parseInt(document.getElementById("nb_sal_n").value) || 50;
  if (src === "r") document.getElementById("nb_sal_n").value = v; else document.getElementById("nb_sal_r").value = Math.min(v, 500);
  state.nb_sal = v;
  document.getElementById("nb_sal_v").textContent = v;
  updateOblig0(); updateVMCard(); calc();
}

export function syncSalMoy(src) {
  const v = src === "r" ? parseInt(document.getElementById("sal_moy_r").value) || 2400 : parseInt(document.getElementById("sal_moy_n").value) || 2400;
  if (src === "r") document.getElementById("sal_moy_n").value = v; else document.getElementById("sal_moy_r").value = Math.min(v, 8000);
  state.sal_moy = v;
  document.getElementById("sal_moy_v").textContent = v.toLocaleString("fr-FR") + " €";
  updateVMCard(); calc();
}

export function syncVeh(src) {
  const v = src === "n" ? parseInt(document.getElementById("nb_veh_n").value) || 0 : parseInt(document.getElementById("nb_veh_r").value) || 0;
  if (src === "n") document.getElementById("nb_veh_r").value = Math.min(v, 200); else document.getElementById("nb_veh_n").value = v;
  state.nb_veh = v;
  document.getElementById("nb_veh_v").textContent = v;
  document.getElementById("vtfe_ob").style.display = v >= 100 ? "block" : "none";
  calc();
}

export function syncPark(src) {
  const v = src === "n" ? parseInt(document.getElementById("nb_park_n").value) || 0 : parseInt(document.getElementById("nb_park_r").value) || 0;
  if (src === "n") document.getElementById("nb_park_r").value = Math.min(v, 500); else document.getElementById("nb_park_n").value = v;
  state.nb_park = v;
  document.getElementById("nb_park_v").textContent = v;
  updateParkInfo(); updateHuwart(); calc();
}

// ─── AOM (code postal + taux VM) ───────────────────────────────────────────────
export function onCP(v) {
  state.cp_val = v;
  if (v.length === 5) { state.cp_aom = lookupAOM(v); showAOM(state.cp_aom); showTC(v); }
  else { state.cp_aom = null; document.getElementById("aombox").classList.remove("vis"); document.getElementById("tc_box").classList.remove("vis"); }
  document.getElementById("cb_aom_name").textContent = state.cp_aom ? state.cp_aom.name : "—";
  updateVMCard(); calc();
}

export function onVMTauxCustom() {
  const v = parseFloat(document.getElementById("vm_taux_r").value) || 2.0;
  state.vm_taux_custom = v;
  document.getElementById("vm_taux_custom_v").textContent = v.toFixed(2) + "%";
  updateVMCard(); calc();
}

// ─── MODAL — parts modales auto-rééquilibrées à 100% ───────────────────────────
let lockM = false;
export function onModal(changed) {
  if (lockM) return;
  lockM = true;
  const v = {};
  MODAL_KEYS.forEach((k) => { v[k] = parseFloat(document.getElementById("pm_" + k).value) || 0; });
  const rest = 100 - v[changed];
  const oth = MODAL_KEYS.filter((k) => k !== changed);
  const ss = oth.reduce((a, k) => a + v[k], 0);
  if (ss > 0) oth.forEach((k) => { v[k] = v[k] / ss * rest; });
  else { const eq = rest / oth.length; oth.forEach((k) => { v[k] = eq; }); }
  MODAL_KEYS.forEach((k) => {
    const x = Math.max(0, Math.min(100, v[k]));
    document.getElementById("pm_" + k).value = x.toFixed(1);
    document.getElementById("pm_" + k + "_v").textContent = Math.round(x) + "%";
  });
  state.pm_voit = parseFloat(document.getElementById("pm_voit").value);
  state.pm_tc = parseFloat(document.getElementById("pm_tc").value);
  state.pm_velo = parseFloat(document.getElementById("pm_velo").value);
  state.pm_cov = parseFloat(document.getElementById("pm_cov").value);
  state.pm_aut = parseFloat(document.getElementById("pm_aut").value);
  lockM = false;
  updateModalTips(); calc();
}

export function onDist() {
  state.dist_val = parseInt(document.getElementById("dist_r").value) || 0;
  document.getElementById("dist_v").textContent = state.dist_val + " km";
  const tip = document.getElementById("dist_tip");
  if (state.dist_val <= 12) tip.innerHTML = "<span class='al-ico'>🚲</span><span>Distance ≤12 km : <strong>le vélo est pertinent</strong>.</span>";
  else if (state.dist_val <= 25) tip.innerHTML = "<span class='al-ico'>⚡</span><span>Le <strong>vélo à assistance électrique</strong> ou le <strong>covoiturage</strong> sont de bonnes alternatives.</span>";
  else tip.innerHTML = "<span class='al-ico'>🤝</span><span><strong>Le covoiturage</strong> et les aides au rapprochement géographique sont à privilégier.</span>";
  tip.style.display = "flex";
  calc();
}

export function onTT() {
  state.tt_pct = parseInt(document.getElementById("tt_pct_r").value) || 0;
  document.getElementById("tt_pct_v").textContent = state.tt_pct + "%";
  calc();
}

// ─── FLEET — répartition auto-rééquilibrée ─────────────────────────────────────
let lockF = false;
export function onFleet(changed) {
  if (lockF) return;
  lockF = true;
  let e = parseFloat(document.getElementById("pct_e").value) || 0;
  let dd = parseFloat(document.getElementById("pct_d").value) || 0;
  let el = parseFloat(document.getElementById("pct_el").value) || 0;
  if (changed === "e") {
    const r = 100 - e;
    const ss = dd + el;
    if (ss > 0) { dd = dd / ss * r; el = el / ss * r; } else { dd = r * .9; el = r * .1; }
  } else if (changed === "d") {
    const r2 = 100 - dd;
    const s2 = e + el;
    if (s2 > 0) { e = e / s2 * r2; el = el / s2 * r2; } else { e = r2 * .9; el = r2 * .1; }
  } else {
    const r3 = 100 - el;
    const s3 = e + dd;
    if (s3 > 0) { e = e / s3 * r3; dd = dd / s3 * r3; } else { e = r3 * .5; dd = r3 * .5; }
  }
  const sf = (k, v) => {
    v = Math.max(0, Math.min(100, v));
    document.getElementById("pct_" + k).value = v.toFixed(1);
    document.getElementById("pct_" + k + "_v").textContent = v.toFixed(1) + "%";
  };
  sf("e", e); sf("d", dd); sf("el", el);
  state.pct_e = e; state.pct_d = dd; state.pct_el = el;
  lockF = false;
  calc();
}

// ─── PARKING ───────────────────────────────────────────────────────────────────
export function onParkType() {
  state.type_park = document.getElementById("type_park").value;
  document.getElementById("park_loue_row").style.display = state.type_park === "loue" ? "" : "none";
  document.getElementById("park_nb_row").style.display = state.type_park === "none" ? "none" : "";
  if (state.type_park === "none") {
    state.nb_park = 0;
    document.getElementById("nb_park_r").value = 0;
    document.getElementById("nb_park_n").value = 0;
    document.getElementById("nb_park_v").textContent = "0";
  }
  updateParkInfo(); updateHuwart(); calc();
}

export function syncVeloPark(src) {
  const v = src === "n" ? parseInt(document.getElementById("nb_park_velo_n").value) || 0 : parseInt(document.getElementById("nb_park_velo_r").value) || 0;
  if (src === "n") document.getElementById("nb_park_velo_r").value = Math.min(v, 200); else document.getElementById("nb_park_velo_n").value = v;
  document.getElementById("nb_park_velo_v").textContent = v;
  const tvp = document.getElementById("type_park_velo").value;
  const info = document.getElementById("velo_park_info");
  info.style.display = tvp !== "none" && v > 0 ? "flex" : "none";
  calc();
}

export function onVeloParkType() {
  const tvp = document.getElementById("type_park_velo").value;
  const sg = document.getElementById("velo_park_sg");
  const info = document.getElementById("velo_park_info");
  if (tvp === "none") { sg.style.display = "none"; info.style.display = "none"; }
  else {
    sg.style.display = "";
    const v = parseInt(document.getElementById("nb_park_velo_r").value) || 0;
    info.style.display = v > 0 ? "flex" : "none";
  }
  calc();
}

// ─── RH — turn-over ────────────────────────────────────────────────────────────
export function onTO() {
  state.to_tx = parseFloat(document.getElementById("to_tx").value) || 0;
  document.getElementById("to_v").textContent = state.to_tx + "%";
  const al = document.getElementById("to_alert");
  if (state.to_tx > 20) { al.className = "al al-d"; al.style.display = "flex"; al.innerHTML = "<span class='al-ico'>⚠️</span><span>Turn-over <strong>" + state.to_tx + "%</strong> : signal d’alerte.</span>"; }
  else if (state.to_tx > 15) { al.className = "al al-w"; al.style.display = "flex"; al.innerHTML = "<span class='al-ico'>⚠️</span><span>Turn-over <strong>" + state.to_tx + "%</strong> légèrement au-dessus de la normale.</span>"; }
  else al.style.display = "none";
  calc();
}
