// ─── STATE ───────────────────────────────────────────────────────────────────
// État partagé de l'application. Les handlers d'inputs (inputs.js) écrivent
// ici ; calc() relit le DOM à chaque appel puis recalcule state.C.

export const state = {
  // Étape 1 — structure
  nb_sal: 50,
  sal_moy: 2400,
  secteur: "gen",
  cp_val: "",
  cp_aom: null,
  vm_taux_custom: null,

  // Étape 2 — déplacements
  pm_voit: 70,
  pm_tc: 20,
  pm_velo: 4,
  pm_cov: 4,
  pm_aut: 2,
  dist_val: 0,
  tt_pct: 0,
  tt_j: 0,

  // Étape 3 — flotte & budget
  nb_veh: 5,
  km_an: 11600,
  pct_e: 46.7,
  pct_d: 48.3,
  pct_el: 5.0,
  nb_park: 30,
  type_park: "surface",
  loyer_park: 130,
  rbt_tc: 50,
  abo_tc: 65,
  pct_ik: 15,
  km_ik: 3000,
  tx_ik: 0.32,
  fmd_mt: 0,
  fmd_adh: 20,
  dep_bgt: 300,
  dep_nb: 5,

  // Étape 4 — RH
  to_tx: 0,
  to_mob: 20,
  abs_tx: 0,

  // Résultats calculés (remplis par calc() / buildEcoItems())
  C: {},
  ECO_ITEMS: []
};
