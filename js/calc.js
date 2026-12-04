// ─── MAIN CALC ───────────────────────────────────────────────────────────────
// Relit tous les inputs du DOM → met à jour state → calcule les coûts →
// déclenche tous les rendus.

import { PARK_COSTS } from "./config.js";
import { getVMTaux } from "./geo.js";
import { state } from "./state.js";
import {
  updateVMCard, updateOblig0, updateParkInfo,
  renderBilan, renderOblig, renderRes, renderFAQ
} from "./render.js";
import { buildEcoItems, renderEcoHTML, renderEcoValues } from "./eco.js";

export function calcPark() {
  const lp = parseFloat((document.getElementById("loyer_park") || { value: "130" }).value) || 130;
  if (state.type_park === "loue") return state.nb_park * lp * 12;
  const pc = PARK_COSTS[state.type_park] || PARK_COSTS.surface;
  return state.nb_park * (pc.invest / 20 + pc.entretien);
}

export function calc() {
  // 1. Relecture des inputs
  state.nb_sal = Math.max(0, parseInt(document.getElementById("nb_sal_r").value) || 0);
  state.sal_moy = parseFloat(document.getElementById("sal_moy_n").value) || 2400;
  state.secteur = document.getElementById("secteur").value;
  state.nb_veh = parseInt(document.getElementById("nb_veh_r").value) || 0;
  state.km_an = parseInt(document.getElementById("km_an").value) || 11600;
  state.nb_park = parseInt(document.getElementById("nb_park_r").value) || 0;
  state.type_park = document.getElementById("type_park").value;
  state.rbt_tc = parseFloat(document.getElementById("rbt_tc").value) || 50;
  state.abo_tc = parseFloat(document.getElementById("abo_tc").value) || 65;
  state.pct_ik = parseFloat(document.getElementById("pct_ik").value.trim()) || 0;
  state.km_ik = parseFloat(document.getElementById("km_ik").value) || 3000;
  state.tx_ik = parseFloat(document.getElementById("tx_ik").value) || 0.32;
  state.fmd_mt = parseFloat(document.getElementById("fmd_mt").value) || 0;
  state.fmd_adh = parseFloat(document.getElementById("fmd_adh").value) || 20;
  state.dep_bgt = parseFloat(document.getElementById("dep_bgt").value) || 300;
  state.dep_nb = parseInt(document.getElementById("dep_nb").value) || 0;
  state.to_tx = parseFloat(document.getElementById("to_tx").value) || 0;
  state.to_mob = parseFloat(document.getElementById("to_mob").value) || 0;
  state.abs_tx = parseFloat(document.getElementById("abs_tx").value) || 0;
  state.tt_pct = parseFloat(document.getElementById("tt_pct_r").value) || 0;
  state.tt_j = parseInt(document.getElementById("tt_j_r").value) || 0;
  state.dist_val = parseInt(document.getElementById("dist_r").value) || 0;

  // 2. Affichage des valeurs courantes
  document.getElementById("nb_sal_v").textContent = state.nb_sal;
  document.getElementById("sal_moy_v").textContent = state.sal_moy.toLocaleString("fr-FR") + " €";
  document.getElementById("to_v").textContent = state.to_tx + "%";
  document.getElementById("to_mob_v").textContent = state.to_mob + "%";
  document.getElementById("abs_v").textContent = state.abs_tx + "%";
  document.getElementById("tt_pct_v").textContent = state.tt_pct + "%";
  document.getElementById("tt_j_v").textContent = state.tt_j + " j";
  document.getElementById("dist_v").textContent = state.dist_val + " km";
  document.getElementById("pct_ik_v").textContent = state.pct_ik + "%";
  document.getElementById("nb_veh_v").textContent = state.nb_veh;
  document.getElementById("nb_park_v").textContent = state.nb_park;

  updateVMCard(); updateOblig0(); updateParkInfo();

  // 3. Calcul des coûts
  const PRK_E = 0.429, PRK_D = 0.397, PRK_EL = 0.357;
  const avg_prk = PRK_E * (state.pct_e / 100) + PRK_D * (state.pct_d / 100) + PRK_EL * (state.pct_el / 100);
  const c_fleet = state.nb_veh * state.km_an * avg_prk * 1.35 + state.nb_veh * ((state.pct_d / 100) * 1200 + (state.pct_e / 100) * 200) + state.sal_moy * 12 * 1.45 * (state.nb_veh <= 5 ? 0.05 : state.nb_veh <= 15 ? 0.10 : 0.15);
  const c_park = calcPark();
  const nb_tc = Math.round(state.nb_sal * (state.pm_tc / 100));
  const c_tc = nb_tc * state.abo_tc * (state.rbt_tc / 100) * 12;
  const nb_ik = Math.round(state.nb_sal * (state.pct_ik / 100));
  const c_ik = nb_ik * state.km_ik * state.tx_ik;
  const nb_fmd = Math.round(state.nb_sal * (state.fmd_adh / 100));
  const c_fmd = nb_fmd * state.fmd_mt;
  let c_vm = 0;
  const taux = getVMTaux();
  if (state.nb_sal >= 11 && taux != null) c_vm = state.nb_sal * state.sal_moy * 12 * (taux / 100);
  const c_dep = state.dep_bgt * state.dep_nb * 12;
  const c_mob = c_fleet + c_park + c_tc + c_ik + c_fmd + c_vm + c_dep;
  const nb_dep = Math.round(state.nb_sal * (state.to_tx / 100));
  const c_to_mob = Math.round(nb_dep * (state.to_mob / 100)) * state.sal_moy * 12 * 0.75;
  const c_abs_mob = state.nb_sal * (state.abs_tx / 100) * 220 * (state.sal_moy * 1.45 / 220) * 0.25;
  const c_rh = c_to_mob + c_abs_mob;
  const grand = c_mob + c_rh;
  const ms_an = state.nb_sal * state.sal_moy * 12;
  state.C = {
    c_fleet: c_fleet, c_park: c_park, c_tc: c_tc, nb_tc: nb_tc, c_ik: c_ik, nb_ik: nb_ik,
    c_fmd: c_fmd, nb_fmd: nb_fmd, c_vm: c_vm, c_dep: c_dep, c_mob: c_mob,
    c_to_mob: c_to_mob, nb_dep: nb_dep, c_abs_mob: c_abs_mob, c_rh: c_rh, grand: grand, ms_an: ms_an
  };

  // 4. Rendus
  renderBilan();
  buildEcoItems();   // build ECO_ITEMS array
  renderEcoHTML();   // build HTML once
  renderEcoValues(); // update all displayed values
  renderOblig(); renderRes(); renderFAQ();
}
