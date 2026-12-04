// ─── ÉCONOMIES — ARCHITECTURE DÉCOUPLÉE ──────────────────────────────────────
// state.ECO_ITEMS = array of {id, name, cur, max, unit, saving, cost, impl, tools, ...}
// buildEcoItems()  crée le tableau depuis l'état courant
// renderEcoHTML()  construit le HTML une fois (appelé par calc)
// renderEcoValues() met à jour les valeurs sans reconstruire le HTML
// updEco(el)       = slider déplacé → met à jour les valeurs, SANS rebuild
// Les clics (accordion) et inputs (sliders) sont délégués dans main.js.

import { PARK_COSTS } from "./config.js";
import { fmt } from "./utils.js";
import { isIDF } from "./geo.js";
import { state } from "./state.js";

export function buildEcoItems() {
  const vc = Math.round(state.pm_velo), cc = Math.round(state.pm_cov), ec = Math.round(state.pct_el), ttc = state.tt_pct;
  state.ECO_ITEMS = [
    {
      id: "sl_velo", ico: "🚲", name: "Encourager le vélo",
      detail: "Part modale du vélo cible. Réduit l’absentéisme (−15%), le stationnement, le turn-over.",
      impl: ["Forfait Mobilité Durable (jusqu’à 600€/an, exonéré de charges)", "Abris vélo sécurisés", "Ateliers vélo / marquage", "Label Employeur pro-Vélo"],
      cur: vc, max: 40, unit: "%",
      saving: (v) => { const dl = Math.max(0, v - vc); return dl > 0 ? dl / 100 * state.nb_sal * (200 + (state.C.c_abs_mob || 0) / Math.max(1, state.nb_sal) * 0.15 + (state.C.c_park || 0) / Math.max(1, Math.max(1, state.nb_park)) * 0.08) : 0; },
      cost: (v) => { const dl = Math.max(0, v - vc); return dl > 0 ? Math.round(state.nb_sal * v / 100) * 300 : 0; },
      tools: [{ l: "Label Employeur pro-Vélo", u: "https://employeurprovelo.fr/" }, { l: "ADEME — ressources Plan de mobilité employeur", u: "https://employeursprocovoiturage.ademe.fr/centre-de-ressources-mobilite-durable-employeur/mettre-en-place-un-plan-de-mobilite-employeur/" }, { l: "1kmàpied — guide Plan de mobilité employeur", u: "https://www.1kmapied.com/post/plan-mobilite-employeur-5" }]
    },
    {
      id: "sl_cov", ico: "🤝", name: "Déployer le covoiturage",
      detail: "Part modale du covoiturage cible. Libère des places de stationnement et fidélise.",
      impl: ["Convention avec une plateforme de covoiturage", "Communication interne", "Incitation au premier trajet"],
      cur: cc, max: 30, unit: "%",
      saving: (v) => { const dl = Math.max(0, v - cc); if (dl <= 0) return 0; const pl = Math.round(state.nb_park * (dl / 100) * 0.5); const pc = PARK_COSTS[state.type_park] || PARK_COSTS.surface; return pl * (state.type_park === "loue" ? state.loyer_park * 12 : pc.invest / 20 + pc.entretien); },
      cost: (v) => v > cc ? (state.nb_sal < 50 ? 3000 : state.nb_sal < 200 ? 6000 : 12000) : 0,
      tools: [{ l: "Karos", u: "https://www.karos.fr/" }, { l: "Ecov — lignes de covoiturage", u: "https://www.ecov.fr/" }, { l: "PassPass Covoiturage", u: "https://www.passpasscovoiturage.fr/" }, { l: "Mobicoop", u: "https://www.mobicoop.fr/" }]
    },
    {
      id: "sl_elec", ico: "⚡", name: "Électrifier la flotte de véhicules",
      detail: "% de véhicules électriques dans la flotte cible. Réduit le coût d’usage.",
      impl: ["Audit de flotte (MobiliPro — ADEME)", "Bornes de recharge (~1 500€/borne)", "Aides à l’achat de véhicules électriques"],
      cur: ec, max: 70, unit: "%",
      saving: (v) => { const dl = Math.max(0, v - ec) / 100; return dl * state.nb_veh * state.km_an * (0.397 - 0.357); },
      cost: (v) => Math.max(0, v - ec) / 100 * state.nb_veh * 1500 / 7,
      tools: [{ l: "MobiliPro — audit flotte (ADEME)", u: "https://www.mobilipro.fr/" }, { l: "Programme Marguerite (<20 salariés)", u: "https://www.programme-marguerite.fr/" },
      ...(isIDF(state.cp_val) ? [{ l: "Véligo pro (Ile-de-France) — location vélo à assistance électrique", u: "https://www.veligo-location.fr/professionnels/comment-s-abonnner" }] : [])]
    },
    {
      id: "sl_park", ico: "🅿️", name: "Libérer des places de stationnement",
      detail: "Nombre de places libérées via report modal (Plan de mobilité employeur).",
      impl: ["Réalisation d’un Plan de mobilité employeur", "Animation mobilité interne", "Communication"],
      cur: 0, max: Math.max(1, state.nb_park), unit: " places",
      saving: (v) => { const pc = PARK_COSTS[state.type_park] || PARK_COSTS.surface; return v * (state.type_park === "loue" ? state.loyer_park * 12 : pc.invest / 20 + pc.entretien); },
      cost: (v) => v > 0 ? (state.nb_sal >= 250 ? 20000 : 10000) / 5 : 0,
      tools: [{ l: "2R Aventure — outils Plan de mobilité employeur", u: "https://2raventure.com/plan-de-mobilite/" }, { l: "ADEME — mettre en place un Plan de mobilité employeur", u: "https://employeursprocovoiturage.ademe.fr/centre-de-ressources-mobilite-durable-employeur/mettre-en-place-un-plan-de-mobilite-employeur/" }]
    },
    {
      id: "sl_tt", ico: "🏠", name: "Développer le télétravail",
      detail: "% du temps de travail en télétravail cible. Réduit stationnement, absentéisme et turn-over.",
      impl: ["Accord ou charte de télétravail", "Organisation des présences sur site", "Équipement des salariés"],
      cur: ttc, max: 80, unit: "%",
      saving: (v) => { const dl = Math.max(0, v - ttc) / 100; const pc = PARK_COSTS[state.type_park] || PARK_COSTS.surface; const ps = Math.round(state.nb_park * dl * 0.3) * (state.type_park === "loue" ? state.loyer_park * 12 : pc.entretien); const rs = dl * state.nb_sal * (state.C.c_abs_mob || 0) / Math.max(1, state.nb_sal) * 0.2; return ps + rs; },
      cost: (v) => v > ttc ? 2000 : 0,
      tools: []
    },
    {
      id: "sl_dist", ico: "📍", name: "Réduire les distances domicile–travail",
      detail: "Via recrutement local ou mobilité interne géographique. Réduit les indemnités kilométriques et facilite l’accès à l’emploi.",
      impl: ["Outil Kelsite (mobilité interne géographique)", "Aide à la mobilité pour les candidats éloignés", "Partenariat avec les acteurs de l’insertion"],
      cur: 0, max: 50, unit: "% de réduction",
      saving: (v) => v > 0 ? ((state.C.c_ik || 0) * v / 100 + (state.C.c_to_mob || 0) * v / 200) : 0,
      cost: (v) => v > 0 ? 1500 : 0,
      tools: [{ l: "Kelsite — outil de mobilité interne géographique", u: "https://www.1kmapied.com/outil/kelsite" }]
    },
    {
      id: "sl_to", ico: "📉", name: "Initier un Plan de mobilité employeur",
      detail: "Réduit le turn-over lié aux difficultés de trajet et renforce l’attractivité pour les candidats éloignés.",
      impl: ["Diagnostic d’accessibilité", "Enquête salariés", "Plan d’actions", "Dépôt auprès de l’autorité organisatrice de mobilité"],
      cur: 0, max: 50, unit: "% de réduction",
      saving: (v) => (state.C.c_to_mob || 0) * v / 100,
      cost: (v) => v > 0 ? (state.nb_sal >= 250 ? 20000 : 10000) / 5 : 0,
      tools: [{ l: "2R Aventure — Plan de mobilité employeur", u: "https://2raventure.com/plan-de-mobilite/" }, { l: "ADEME — centre de ressources", u: "https://employeursprocovoiturage.ademe.fr/centre-de-ressources-mobilite-durable-employeur/mettre-en-place-un-plan-de-mobilite-employeur/" }, { l: "1kmàpied — guide", u: "https://www.1kmapied.com/post/plan-mobilite-employeur-5" }]
    }
  ];
}

export function curV(item) {
  const el = document.getElementById(item.id);
  return el ? parseInt(el.value) : Math.min(item.cur + 10, item.max);
}

// BUILD HTML ONCE — called only from calc()
export function renderEcoHTML() {
  // Sort items: items with saving > 0 first (by saving desc), then optional (saving == 0)
  const defaultVals = state.ECO_ITEMS.map((item) => Math.min(item.cur + 10, item.max));
  const sorted = state.ECO_ITEMS.slice().map((item, i) => ({ item: item, v: defaultVals[state.ECO_ITEMS.indexOf(item)] }));
  sorted.sort((a, b) => {
    const sa = a.item.saving(a.v), sb = b.item.saving(b.v);
    if (sa <= 0 && sb <= 0) return 0;
    if (sa <= 0) return 1;
    if (sb <= 0) return -1;
    return sb - sa;
  });

  let mainHtml = "", optHtml = "";
  sorted.forEach((s) => {
    const item = s.item, v = s.v;
    const saving = item.saving(v);
    const isOptional = saving <= 0;
    const implH = item.impl.map((i) => "<span class='eco-impl-tag'>" + i + "</span>").join("");
    const toolsH = item.tools.map((t) => "<a href='" + t.u + "' target='_blank' class='eco-tool-link'><span>→</span>" + t.l + "</a>").join("");
    const toolsSec = item.tools.length ? "<div class='eco-tools-section'><div class='eco-impl-title'>Outils et ressources</div><div class='eco-tools-links'>" + toolsH + "</div></div>" : "";
    const optStyle = isOptional ? "opacity:.65;" : "";
    const optBadge = isOptional ? "<span style='display:inline-block;background:#e0e0e0;color:#666;border-radius:10px;padding:1px 8px;font-size:.68rem;margin-left:6px;vertical-align:middle'>optionnel</span>" : "";
    const card =
      "<div class='eco-item' id='wi_" + item.id + "' style='" + optStyle + "'>" +
      "<div class='eco-header' data-id='" + item.id + "'>" +
      "<div class='eco-ico-wrap'>" + item.ico + "</div>" +
      "<div class='eco-title-wrap'>" +
      "<div class='eco-n'>" + item.name + optBadge + "</div>" +
      "<div class='eco-d'>" + item.detail + "</div>" +
      "<div class='eco-summary-badges' id='badges_" + item.id + "'>" +
      "<span class='eco-badge eco-badge-sav' id='sav_" + item.id + "'>+0 €</span>" +
      "<span class='eco-badge eco-badge-cost' id='cost_" + item.id + "'>Coût : 0 €</span>" +
      "<span class='eco-badge eco-badge-net-pos' id='net_" + item.id + "'>Net : 0 €</span>" +
      "</div>" +
      "</div>" +
      "<div class='eco-arr' id='arr_" + item.id + "'>▼</div>" +
      "</div>" +
      "<div class='eco-body' id='body_" + item.id + "'>" +
      "<div class='eco-slider-row'>" +
      "<label>Cible :</label>" +
      "<input type='range' id='" + item.id + "' min='" + item.cur + "' max='" + item.max + "' value='" + v + "' step='1' data-unit='" + item.unit + "' aria-label='Cible — " + item.name + "'>" +
      "<span id='" + item.id + "_v'>" + v + item.unit + "</span>" +
      "</div>" +
      "<div class='eco-balance'>" +
      "<div class='eco-bal-card eco-bal-sav'>" +
      "<div class='eco-bal-label'>💰 Économies potentielles</div>" +
      "<div class='eco-bal-val' id='bsav_" + item.id + "'>+0 €</div>" +
      "<div class='eco-bal-sub'>par an</div>" +
      "</div>" +
      "<div class='eco-bal-card eco-bal-cost'>" +
      "<div class='eco-bal-label'>🛠 Coût de mise en oeuvre</div>" +
      "<div class='eco-bal-val' id='bcost_" + item.id + "'>0 €</div>" +
      "<div class='eco-bal-sub'>par an</div>" +
      "</div>" +
      "</div>" +
      "<div class='eco-net-row' id='bnet_" + item.id + "'>Solde net : 0 € / an</div>" +
      "<div class='eco-impl-section'><div class='eco-impl-title'>Ce que cela implique</div><div class='eco-impl-tags'>" + implH + "</div></div>" +
      toolsSec +
      "</div>" +
      "</div>";
    if (isOptional) optHtml += card; else mainHtml += card;
  });

  let finalHtml = mainHtml;
  if (optHtml) {
    finalHtml += "<div style='margin-top:12px;padding:8px 12px;background:#f5f5f5;border-radius:8px;font-size:.76rem;color:#666;font-weight:600'>□ Actions optionnelles (économies négligeables ou négatives)</div>" + optHtml;
  }
  document.getElementById("eco_actions").innerHTML = finalHtml;
  renderEcoValues(); // populate with current values
}

// UPDATE VALUES ONLY — no HTML rebuild, called by updEco and renderEcoHTML
export function renderEcoValues() {
  let total = 0;
  state.ECO_ITEMS.forEach((item) => {
    const v = curV(item);
    const saving = item.saving(v);
    const cost = item.cost(v);
    const net = saving - cost;
    if (saving > 0) total += saving;
    const netCls = net >= 0 ? "eco-badge-net-pos" : "eco-badge-net-neg";
    const netSign = net >= 0 ? "+" : "";
    // Update badge row
    const savEl = document.getElementById("sav_" + item.id);
    const costEl = document.getElementById("cost_" + item.id);
    const netEl = document.getElementById("net_" + item.id);
    if (savEl) savEl.textContent = "+" + fmt(saving);
    if (costEl) costEl.textContent = "Coût : " + fmt(cost);
    if (netEl) { netEl.textContent = "Net : " + netSign + fmt(net); netEl.className = "eco-badge " + netCls; }
    // Update body cards
    const bsavEl = document.getElementById("bsav_" + item.id);
    const bcostEl = document.getElementById("bcost_" + item.id);
    const bnetEl = document.getElementById("bnet_" + item.id);
    if (bsavEl) bsavEl.textContent = "+" + fmt(saving);
    if (bcostEl) bcostEl.textContent = fmt(cost);
    if (bnetEl) bnetEl.textContent = "Solde net : " + netSign + fmt(net) + " / an";
    // Update slider value display
    const el = document.getElementById(item.id);
    const vEl = document.getElementById(item.id + "_v");
    if (el && vEl) vEl.textContent = el.value + (el.dataset.unit || "%");
  });
  // Update totals
  document.getElementById("total_eco").textContent = fmt(total);
  document.getElementById("eco_teaser_val").textContent = fmt(total);
}

// CALLED BY SLIDER — targeted update only, NO HTML rebuild
export function updEco(id) {
  // Update the display value of the moved slider
  const el = document.getElementById(id);
  const vEl = document.getElementById(id + "_v");
  if (el && vEl) vEl.textContent = el.value + (el.dataset.unit || "%");
  // Recalculate and update all displayed values
  renderEcoValues();
}

// TOGGLE ACCORDION — pure CSS class toggle, slider stays alive
export function toggleEco(id) {
  const body = document.getElementById("body_" + id);
  const arr = document.getElementById("arr_" + id);
  const hdr = document.querySelector("#wi_" + id + " .eco-header");
  if (!body) return;
  const isOpen = body.classList.contains("open");
  body.classList.toggle("open", !isOpen);
  if (arr) arr.classList.toggle("open", !isOpen);
  if (hdr) hdr.classList.toggle("open", !isOpen);
}
