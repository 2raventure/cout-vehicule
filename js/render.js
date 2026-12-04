// ─── RENDER ──────────────────────────────────────────────────────────────────
// Toutes les fonctions qui écrivent dans le DOM (KPI, alertes, obligations,
// ressources, FAQ).

import { PARK_COSTS } from "./config.js";
import { fmt } from "./utils.js";
import { data } from "./data.js";
import {
  dp, isHdF, isIDF, isParis, isPACA, isMar, isBdx, isLyon, isNts, isGrn,
  isSIMOUV, getVMTaux, getAOMDirEntry
} from "./geo.js";
import { state } from "./state.js";

// ─── KPI CARDS ────────────────────────────────────────────────────────────────
function mkbc(ico, lbl, val, sub, cls, isTot, tip, pct, nat) {
  const c = isTot ? "bc bc-total" : "bc";
  const tipH = tip ? "<span class='tw'><span class='ti'>?</span><span class='tb'>" + tip + "</span></span>" : "";
  const pctH = pct ? "<div class='bc-pct'>" + pct + "</div>" : "";
  const natH = nat && !isTot ? "<div class='bc-nat'>" + nat + "</div>" : "";
  return "<div class='" + c + "'><div class='bc-ico'>" + ico + "</div><div class='bc-lbl'>" + lbl + tipH + "</div><div class='bc-val " + (cls || "") + "'>" + val + "</div>" + pctH + natH + "<div class='bc-sub'>" + (sub || "") + "</div></div>";
}
export function pctT(v, t) { return t > 0 ? Math.round(v / t * 100) + "% du total" : ""; }
export function pctMS(v) { return state.C.ms_an > 0 ? Math.round(v / state.C.ms_an * 100) + "% masse sal." : ""; }

export function renderBilan() {
  const d = state.C;
  const taux = getVMTaux();
  document.getElementById("kpi_direct").innerHTML =
    mkbc("🚗", "Flotte de véhicules", fmt(d.c_fleet), state.nb_veh + " véh. · " + state.km_an.toLocaleString("fr-FR") + " km/an", "rd", false,
      "Barème kilométrique × kilométrage × 1,35 (frais réels) + Taxe sur les véhicules de société + gestion administrative.", pctT(d.c_fleet, d.grand), "Nat. : 5 000–10 000€/véh./an") +
    mkbc("🅿️", "Parking", fmt(d.c_park), state.nb_park + " places", "or", false,
      "Amortissement sur 20 ans + entretien. Surface : 3 500€/pl. Silo : 13 000€. Souterrain : 25 000€.", pctT(d.c_park, d.grand), "") +
    mkbc("🚌", "Transport en commun", fmt(d.c_tc), d.nb_tc + " salariés · " + state.rbt_tc + "% remb.", "", false,
      "Nombre de salariés × abonnement mensuel × taux de remboursement × 12. Minimum légal : 50%.", pctT(d.c_tc, d.grand), "Min. 50% abonnement") +
    mkbc("⛽", "Indemnités kilométriques", fmt(d.c_ik), d.nb_ik + " salariés · " + state.km_ik.toLocaleString("fr-FR") + " km/an", "", false,
      "Remboursements déplacements professionnels avec véhicule personnel. Barème fiscal 2024.", pctT(d.c_ik, d.grand), "") +
    mkbc("😴", "Forfait Mobilité Durable", fmt(d.c_fmd), state.fmd_mt > 0 ? d.nb_fmd + " bénéficiaires" : "Non activé", "", false,
      "Versé aux salariés venant à vélo, trottinette ou covoiturage. Exonéré de charges. Plafond : 600€/an.", state.fmd_mt > 0 ? pctT(d.c_fmd, d.grand) : "") +
    mkbc("💼", "Versement mobilité", fmt(d.c_vm), state.nb_sal >= 11 && taux ? taux.toFixed(2) + "% masse sal." : state.nb_sal < 11 ? "Exonéré (<11 salariés)" : "Code postal requis", "", false,
      "Cotisation obligatoire dès 11 salariés. Finance les transports en commun de l’autorité organisatrice de mobilité.", d.c_vm > 0 ? pctMS(d.c_vm) : "", (state.nb_sal >= 11 ? "Oblig. dès 11 salariés" : "")) +
    mkbc("✈️", "Frais de déplacement (missions)", fmt(d.c_dep), state.dep_nb + " salariés", "", false,
      "Missions, voyages d’affaires hors indemnités kilométriques.", pctT(d.c_dep, d.grand)) +
    mkbc("💰", "Total mobilité directe", fmt(d.c_mob), "", "", true, null, pctMS(d.c_mob));

  const sb = document.getElementById("simouv_banner");
  if (isSIMOUV(state.cp_val)) {
    sb.style.display = "";
    sb.innerHTML = "<div class='al al-i' style='font-size:.79rem;border:1.5px solid var(--t)'><span class='al-ico'>🎉</span><span><strong>Réseau Transvilles GRATUIT</strong> — Depuis septembre 2026, les transports en commun SIMOUV sont entièrement gratuits sur votre territoire (Valenciennes Métropole + Porte du Hainaut). Vos salariés n'ont plus à financer leur abonnement. <a href='https://www.simouv.fr/le-syndicat/lactualite/2026-septembre/3096-reseau-transvilles-gratuit' target='_blank' style='color:var(--v)'>→ Voir l'annonce</a></span></div>";
  } else sb.style.display = "none";

  document.getElementById("kpi_rh").innerHTML =
    mkbc("📉", "Turn-over lié à la mobilité", fmt(d.c_to_mob), state.to_mob + "% des départs · " + d.nb_dep + " départs/an", "rd", false,
      "Nombre de départs × part liée mobilité × coût remplacement (7,5 mois salaire brut).", pctT(d.c_to_mob, d.grand), "Nat. : 6–9 mois/remplacement") +
    mkbc("🏥", "Absentéisme lié à la mobilité", fmt(d.c_abs_mob), "25% de l’absentéisme total", "or", false,
      "Coût absentéisme total × 25% (accidents de trajet, fatigue, stress).", pctT(d.c_abs_mob, d.grand), "Nat. : 4–5% d’absentéisme/an") +
    mkbc("👥", "Total ressources humaines", fmt(d.c_rh), "", "", true, null, pctMS(d.c_rh));

  document.getElementById("grand_total").textContent = fmt(d.grand);
  document.getElementById("grand_total_pct").textContent = d.ms_an > 0 ? Math.round(d.grand / d.ms_an * 100) + "% de la masse salariale annuelle" : "";
}

// ─── AOM / VERSEMENT MOBILITÉ (étape 1) ─────────────────────────────────────────
export function showAOM(aom) {
  const box = document.getElementById("aombox");
  if (!aom) { box.classList.remove("vis"); return; }
  box.classList.add("vis");
  document.getElementById("aom_name").textContent = aom.name + (aom.fallback ? " (approximatif)" : "");
  document.getElementById("aom_ville").textContent = aom.ville || "";
  document.getElementById("aom_vm_line").innerHTML = aom.vm != null
    ? "Taux de versement mobilité : <strong style='color:var(--t)'>" + aom.vm + " %</strong>"
    : "<span style='color:#999'>Taux non renseigné — contactez votre autorité organisatrice de mobilité</span>";
}

// Réseau de transport en commun du département (data/tc.json).
// Exception CASA : réseau Envibus (et non Lignes d'Azur, réseau de Nice Métropole).
export function showTC(cp) {
  let tc = data.tc[dp(cp)];
  if (state.cp_aom && state.cp_aom.name === "CA de Sophia Antipolis") {
    tc = { name: "Envibus", url: "https://www.envibus.fr/" };
  }
  const box = document.getElementById("tc_box");
  if (!tc) { box.classList.remove("vis"); return; }
  box.classList.add("vis");
  document.getElementById("tc_name").textContent = tc.name;
  document.getElementById("tc_url").href = tc.url;
}

export function updateVMCard() {
  const taux = getVMTaux();
  const show = state.nb_sal >= 11 && taux != null;
  document.getElementById("vm_card").classList.toggle("vis", show);
  if (!show) return;
  const ms = state.nb_sal * state.sal_moy * 12;
  document.getElementById("vm_tx").textContent = taux.toFixed(2) + "%";
  document.getElementById("vm_aom_s").textContent = state.cp_aom ? state.cp_aom.name : "(taux ajusté manuellement)";
  document.getElementById("vm_ms").textContent = fmt(ms);
  document.getElementById("vm_mt").textContent = fmt(ms * (taux / 100));
  document.getElementById("vm_taux_r").value = taux;
  document.getElementById("vm_taux_custom_v").textContent = taux.toFixed(2) + "%";
}

// ─── OBLIGATIONS (étape 1 inline + onglet Bilan) ────────────────────────────────
export function updateOblig0() {
  let h = "";
  if (state.nb_sal >= 50) h += "<div class='ob'>⚖️ <strong>Accord de mobilité (dès 50 salariés)</strong> négocié lors des Négociations Annuelles Obligatoires. <a href='https://travail-emploi.gouv.fr/les-negociations-obligatoires-dans-lentreprise-theme-periodicite-et-deroulement' target='_blank'>→ Détail</a></div>";
  if (state.cp_aom && state.cp_aom.name && state.cp_aom.name.indexOf("Lille") >= 0 && state.nb_sal >= 250) h += "<div class='ob'>⚖️ <strong>Plan de mobilité employeur obligatoire — Métropole Européenne de Lille (+250 salariés)</strong>. <a href='https://www.nord.gouv.fr/Actions-de-l-Etat/Environnement/Air-climat-energie/Plan-de-protection-de-l-atmosphere-des-agglomerations-de-Lille-et-du-bassin-minier' target='_blank'>→ PPA MEL</a></div>";
  document.getElementById("oblig0").innerHTML = h;
}

export function renderOblig() {
  const taux = getVMTaux();
  let h = "";
  if (state.nb_sal >= 11) h += "<div class='ob'>ℹ️ <strong>Versement mobilité (dès 11 salariés)</strong> : cotisation patronale obligatoire qui finance les transports en commun. " + (taux ? "Taux : " + taux.toFixed(2) + "%." : "Renseignez votre code postal.") + " <a href='https://www.urssaf.fr/accueil/employeur/calculer-les-cotisations/taux-cotisations-charges-patrona/versement-mobilite.html' target='_blank'>→ URSSAF</a> · <a href='https://annuaireaom.softr.app/' target='_blank'>→ Contacter votre autorité organisatrice de mobilité</a></div>";
  if (state.nb_sal >= 50) h += "<div class='ob'>⚖️ <strong>Accord de mobilité (dès 50 salariés)</strong> : négocié lors des Négociations Annuelles Obligatoires. <a href='https://travail-emploi.gouv.fr/les-negociations-obligatoires-dans-lentreprise-theme-periodicite-et-deroulement' target='_blank'>→ Détail</a></div>";
  if (state.cp_aom && state.cp_aom.name && state.cp_aom.name.indexOf("Lille") >= 0 && state.nb_sal >= 250) h += "<div class='ob'>⚖️ <strong>Plan de mobilité employeur obligatoire — Métropole Européenne de Lille (+250 salariés)</strong>. <a href='https://www.nord.gouv.fr/Actions-de-l-Etat/Environnement/Air-climat-energie/Plan-de-protection-de-l-atmosphere-des-agglomerations-de-Lille-et-du-bassin-minier' target='_blank'>→ Plan de protection de l’atmosphère</a></div>";
  if (state.nb_veh >= 100) h += "<div class='ob'>⚖️ <strong>Obligation de verdissement de flotte (+100 véhicules)</strong> :<br>🟡 10% depuis jan. 2022 · 🟠 20% depuis 2024 · 🔴 40% en 2027 · 🔴 70% en 2030. <a href='https://www.ecologie.gouv.fr/politiques-publiques/verdissement-du-parc-automobile' target='_blank'>→ Détail</a></div>";
  if (!h) h = "<p style='font-size:.83rem;color:#888'>Aucune obligation spécifique détectée. Vous pouvez néanmoins engager une démarche volontaire.</p>";
  document.getElementById("oblig_box").innerHTML = h;
}

// ─── PARKING (étape 3) ─────────────────────────────────────────────────────────
export function updateParkInfo() {
  const el = document.getElementById("park_info");
  if (state.type_park === "none") { el.innerHTML = "<small>Aucun stationnement voiture.</small>"; return; }
  const lp = parseFloat((document.getElementById("loyer_park") || { value: "130" }).value) || 130;
  state.loyer_park = lp;
  if (state.type_park === "loue") {
    el.innerHTML = "<span class='al-ico'>🅿️</span><span>Coût annuel : <strong>" + fmt(state.nb_park * lp * 12) + "</strong></span>";
  } else {
    const pc = PARK_COSTS[state.type_park] || PARK_COSTS.surface;
    el.innerHTML = "<span class='al-ico'>🅿️</span><span>Coût annuel : <strong>" + fmt(state.nb_park * (pc.invest / 20 + pc.entretien)) + "</strong> (amort. 20 ans)</span>";
  }
}

export function updateHuwart() {
  const hEl = document.getElementById("huwart_ob");
  if (!hEl) return;
  if (state.type_park !== "surface" || state.nb_park < 100) { hEl.style.display = "none"; return; }
  const sMin = state.nb_park * 15;
  const sMax = state.nb_park * 20;
  const assuj = sMin >= 1500;
  if (!assuj) { hEl.style.display = "none"; return; }
  hEl.style.display = "block";
  const deadline = sMax > 10000 ? "<strong style='color:#C62828'>1ᵉʳ juillet 2026</strong> (parc &gt;10 000 m²)" : "<strong>1ᵉʳ juillet 2028</strong> (report possible jusqu'en 2030 — contrat signé avant juin 2027)";
  const pvMin = Math.round(sMin * 0.175), pvMax = Math.round(sMax * 0.175);
  const vegMin = Math.round(sMin * 0.325), vegMax = Math.round(sMax * 0.325);
  const pvCostMin = pvMin * 700, pvCostMax = pvMax * 1000;
  const pv100Min = Math.round(sMin * 0.5) * 700, pv100Max = Math.round(sMax * 0.5) * 1000;
  hEl.innerHTML = "<div style='background:#FFF8E1;border:1.5px solid #F9A825;border-radius:8px;padding:10px 12px;font-size:.76rem'>" +
    "<strong>⚖️ Loi APER / Huwart — Obligation ombrières</strong><br>" +
    "<span style='color:#555'>Surface estimée : <strong>" + fmt(sMin) + "–" + fmt(sMax) + " m²</strong> (15–20 m²/place) · Échéance : " + deadline + "</span>" +
    "<table style='width:100%;margin-top:7px;border-collapse:collapse;font-size:.74rem'>" +
    "<tr style='background:#FFF3CD'><th style='text-align:left;padding:4px 6px;font-weight:700'>Option</th><th style='padding:4px 6px'>Surface PV</th><th style='padding:4px 6px'>Surface végétale</th><th style='padding:4px 6px'>Coût invest. HT</th></tr>" +
    "<tr><td style='padding:4px 6px'>🌿 Mixte (Loi Huwart)</td><td style='padding:4px 6px;text-align:center'>" + pvMin + "–" + pvMax + " m²</td><td style='padding:4px 6px;text-align:center'>" + vegMin + "–" + vegMax + " m²</td><td style='padding:4px 6px;font-weight:700;text-align:center'>" + fmt(pvCostMin) + "–" + fmt(pvCostMax) + "</td></tr>" +
    "<tr style='background:#FFF3CD'><td style='padding:4px 6px'>⚡ 100% PV</td><td style='padding:4px 6px;text-align:center'>" + (Math.round(sMin * 0.5)) + "–" + (Math.round(sMax * 0.5)) + " m²</td><td style='padding:4px 6px;text-align:center'>—</td><td style='padding:4px 6px;font-weight:700;text-align:center'>" + fmt(pv100Min) + "–" + fmt(pv100Max) + "</td></tr>" +
    "</table>" +
    "<div style='margin-top:6px;color:#C62828'><strong>⚠️ Risque d'inaction :</strong> 20 000–140 000 €/an par parc non conforme (sanction préfectorale).</div>" +
    "<div style='margin-top:4px;font-size:.72rem;color:#777'>Tiers-investissement possible (opérateur finance l'ombrière, se rémunère sur l'électricité) — hors chiffrage. <a href='https://www.ecologie.gouv.fr/politiques-publiques/parcs-stationnement' target='_blank' style='color:var(--v)'>→ ecologie.gouv.fr</a></div>" +
    "</div>";
}

// ─── TIPS (étape 2) ────────────────────────────────────────────────────────────
export function updateModalTips() {
  const t = [];
  if (state.pm_voit > 60) t.push("Voiture seule dominante (" + Math.round(state.pm_voit) + "%). Un plan de mobilité peut réduire ce ratio.");
  if (state.pm_velo < 5) t.push("Part vélo faible : Forfait Mobilité Durable + abris + ateliers peuvent atteindre 40% de part modale.");
  if (state.pm_cov < 5) t.push("Covoiturage sous-exploité : une plateforme libère des places de stationnement.");
  const el = document.getElementById("modal_tips");
  el.style.display = t.length ? "flex" : "none";
  if (t.length) el.innerHTML = "<span class='al-ico'>💡</span><span>" + t.join(" ") + "</span>";
}

// ─── RESSOURCES (onglet Bilan) ──────────────────────────────────────────────────
function renderAOMDirCard(entries) {
  if (!entries || !entries.length) return "";
  let h = "<div class='card' style='border:2px solid var(--t);margin-bottom:13px;background:var(--vc)'>";
  h += "<div class='ct'>\u{1F3DB}&#xFE0F; Votre autorité organisatrice de mobilité — dispositifs locaux</div>";
  entries.forEach((e) => {
    h += "<div style='margin-bottom:12px;padding-bottom:12px;border-bottom:1px solid var(--bd)'>";
    const titleTag = e.site ? "<a href='" + e.site + "' target='_blank' style='color:var(--v);font-weight:700;font-size:.9rem'>" + e.nom + "&thinsp;\u2197</a>"
      : "<span style='font-weight:700;font-size:.9rem'>" + e.nom + "</span>";
    h += titleTag;
    if (e.ville) h += " <span style='color:#999;font-size:.75rem'>(" + e.ville + ")</span>";
    h += "<br>";
    const badges = [];
    if (e.aide_tc) badges.push("<span class='dir-badge dir-tc'>Aide abonnements TC</span>");
    if (e.aide_velo) badges.push("<span class='dir-badge dir-velo'>Aide vélo / VAE</span>");
    if (e.covoiturage) badges.push("<span class='dir-badge dir-cov'>Covoiturage organisé</span>");
    if (e.pdme_online) badges.push("<span class='dir-badge dir-pdme'>Dépôt PDME en ligne</span>");
    if (e.anim_velo) badges.push("<span class='dir-badge dir-anim'>Animation vélo</span>");
    if (e.anim_cov) badges.push("<span class='dir-badge dir-anim'>Animation covoiturage</span>");
    if (e.anim_tc) badges.push("<span class='dir-badge dir-anim'>Animation TC</span>");
    if (badges.length) h += "<div style='display:flex;flex-wrap:wrap;gap:4px;margin:6px 0'>" + badges.join("") + "</div>";
    const links = [];
    if (e.aide_tc && e.aide_tc_detail && e.aide_tc_detail.length > 5) {
      const um = e.aide_tc_detail.match(/https?:\/\/[^\s)>'"]+/);
      if (um) links.push({ l: "Détail aide transports en commun", u: um[0].replace(/[.,;)]+$/, "") });
    }
    if (e.lien_velo) links.push({ l: "Dispositif vélo — détail", u: e.lien_velo });
    if (e.lien_cov) links.push({ l: "Dispositif covoiturage — détail", u: e.lien_cov });
    if (e.cv_plateforme && e.cv_plateforme.length > 2)
      links.push({ l: "Plateforme : " + e.cv_plateforme.slice(0, 60), u: null });
    if (links.length) {
      h += "<div style='display:flex;flex-direction:column;gap:3px;margin-top:4px'>";
      links.forEach((lk) => {
        if (lk.u) h += "<a href='" + lk.u + "' target='_blank' class='rli' style='font-size:.77rem'><span>\u2192</span>" + lk.l + "</a>";
        else h += "<div style='font-size:.76rem;color:#666;padding:4px 8px;background:#fff;border-radius:5px;border:1px solid var(--bd)'>" + lk.l + "</div>";
      });
      h += "</div>";
    }
    h += "</div>";
  });
  h += "</div>";
  return h;
}

export function renderRes() {
  const mel = state.cp_aom && state.cp_aom.name && state.cp_aom.name.indexOf("Lille") >= 0;
  const simouv = isSIMOUV(state.cp_val);
  const paris = isParis(state.cp_val), idf = isIDF(state.cp_val), paca = isPACA(state.cp_val), marseille = isMar(state.cp_val);
  const bordeaux = isBdx(state.cp_val), lyon = isLyon(state.cp_val), nantes = isNts(state.cp_val), grenoble = isGrn(state.cp_val);
  const hdf = isHdF(state.cp_val), isSm = state.nb_sal < 20;
  const isMed = state.secteur === "med", isPro = state.secteur === "pro", isPub = state.secteur === "pub";

  function sec(t, items) {
    const inner = items.filter(Boolean).map((i) => i.raw ? i.raw : "<a href='" + i.u + "' target='_blank' class='rli'><span>→</span>" + i.l + "</a>").join("");
    return "<div class='acc'><div class='ach'><span>" + t + "</span><span class='aar'>▼</span></div><div class='acb'><div class='rl'>" + inner + "</div></div></div>";
  }

  const aides = [];
  aides.push({ l: "Annuaire des autorités organisatrices de mobilité", u: "https://annuaireaom.softr.app/" });
  if (paris) {
    aides.push({ l: "Aides écomobilité Ville de Paris (vélo cargo, utilitaire électrique, Mobilib’, abri vélo)", u: "https://www.paris.fr/pages/lutte-contre-la-pollution-les-aides-a-la-mobilite-5373" });
    aides.push({ l: "Véligo Location — location vélo à assistance électrique longue durée (50-100% employeur)", u: "https://www.veligo-location.fr/professionnels/comment-s-abonnner" });
    aides.push({ l: "ProMobilité / MaMob — accompagnement gratuit Ile-de-France", u: "https://www.iledefrance.fr/toutes-les-actualites/promobilite" });
  } else if (idf) {
    aides.push({ l: "Véligo Location — location vélo à assistance électrique longue durée", u: "https://www.veligo-location.fr/professionnels/comment-s-abonnner" });
    aides.push({ l: "ProMobilité / MaMob — accompagnement gratuit Ile-de-France", u: "https://www.iledefrance.fr/toutes-les-actualites/promobilite" });
  }
  if (marseille) {
    aides.push({ raw: "<div style='background:#fff;border-radius:8px;padding:10px 12px;border:1.5px solid var(--bd);font-size:.79rem;margin:3px 0'><strong>Mobipro — service gratuit Métropole Aix-Marseille-Provence</strong><br>Analyse de fichiers RH, enquête collaborateurs, co-construction, rédaction et dépôt du Plan de mobilité employeur. <a href='https://mobipro.ampmetropole.fr/' target='_blank'>mobipro.ampmetropole.fr</a> — Fabien Palate 07 56 82 82 19 / <a href='mailto:mobipro@ampmetropole.fr'>mobipro@ampmetropole.fr</a></div>" });
    aides.push({ l: "Le Vélo+ — location vélo longue durée salariés (Provence-Alpes-Côte d'Azur)", u: "https://www.leveloplus.com/" });
  } else if (paca) {
    aides.push({ l: "Le Vélo+ — location vélo longue durée salariés (Provence-Alpes-Côte d'Azur)", u: "https://www.leveloplus.com/" });
    aides.push({ l: "Mobipro — Aix-Marseille-Provence", u: "https://mobipro.ampmetropole.fr/" });
  }
  if (bordeaux) aides.push({ l: "Accompagnement Plan de mobilité employeur — Bordeaux Métropole", u: "https://entreprendre.bordeaux-metropole.fr/accompagnement-plans-mobilite-employeurs" });
  if (lyon) aides.push({ l: "Agence des Mobilités Grand Lyon — accompagnement gratuit", u: "https://mobilites.grandlyon.com/mobilite-durable-au-travail" });
  if (nantes) aides.push({ l: "Packs Mobilité — Nantes Métropole", u: "https://pro.naolib.fr/#decouvertepro" });
  if (grenoble) aides.push({ l: "Démarche M'PRO — accompagnement gratuit (Syndicat des Mobilités de l'Aire Grenobloise)", u: "https://www.mobilites-m.fr/demarche-mpro" });
  if (mel) aides.push({ l: "Diagnostic accessibilité gratuit — ilévia (Métropole Européenne de Lille)", u: "https://www.ilevia.fr/" });
  if (simouv) aides.push({ raw: "<div style='background:#E8F5F4;border-radius:8px;padding:10px 12px;border:1.5px solid var(--t);font-size:.79rem;margin:3px 0'><strong>🎉 Réseau Transvilles GRATUIT sur votre territoire</strong><br>Depuis septembre 2026, le réseau de transport en commun SIMOUV (Valenciennes Métropole + Porte du Hainaut) est <strong>entièrement gratuit</strong> pour tous les usagers. Levier fort pour réduire les coûts de mobilité de vos salariés et votre versement mobilité. <a href='https://www.simouv.fr/le-syndicat/lactualite/2026-septembre/3096-reseau-transvilles-gratuit' target='_blank' style='color:var(--v)'>→ Voir l'annonce SIMOUV</a></div>" });
  if (hdf) aides.push({ l: "Booster REV3 (jusqu’à 10 000€ — Hauts-de-France, <250 salariés)", u: "https://www.rev3.fr/" });
  if (isSm) aides.push({ l: "Programme Marguerite (<20 salariés) — mobilité et logistique durables", u: "https://www.programme-marguerite.fr/" });
  aides.push({ l: "ADEME — aides à la transition écologique pour les employeurs", u: "https://agirpourlatransition.ademe.fr/entreprises/" });

  let sections = "";
  const _aom = getAOMDirEntry(state.cp_val, state.cp_aom ? state.cp_aom.name : null);
  if (_aom && _aom.length) sections += renderAOMDirCard(_aom);
  aides.push({ l: "mesaidesvelo.fr — toutes les aides à l'achat d'un vélo", u: "https://mesaidesvelo.fr/" });
  aides.push({ l: "Leasing social véhicule électrique — kit de com' employeur (2R Aventure)", u: "https://2raventure.com/2026/08/17/leasing-social/" });
  sections += sec("💰 Aides financières et accompagnements sur votre territoire", aides);
  sections += sec("🎓 Se former et s'initier", [
    { l: "Parcours Déclic Mobilités — Réseau Alliances", u: "https://www.declic-mobilites.org/" },
    { l: "Réseau Alliances — formations et webinaires", u: "https://www.reseau-alliances.org/" },
    { l: "Newsletter Déclic Mobilités", u: "https://www.declic-mobilites.org/inscription-newsletter" },
    { l: "Newsletter 2R Aventure", u: "https://2raventure.com/newsletter/" },
    { l: "Newsletter employeurs pro-vélo (FUB — Fédération des usagers de la bicyclette)", u: "https://447a20d1.sibforms.com/serve/MUIFAGaaNTlpIxrXYWljinKjb-Xx2TV7p5rFA12II_V9OPsTB1NY2vEV_QJRlRwDi7MgdCBJ1RwEeV5Amc_b6Y31Jj1GwCAmvAJDWjjoqwCARg8AYZZTKTiVl78PpP06mTxhgxgo013Kn0XUFjZ-RVVMauYFQWt2esC0dXpp7X7pYESNS8VlDZ9IGCXawdKGOdEaYEGcR6Z2yV-x" },
    { l: "Livre blanc FAVE — conversion de salaire en mobilité", u: "https://lnkd.in/p/e4ZZkSiS" },
  ]);
  sections += sec("📋 Réaliser un Plan de mobilité employeur", [
    { l: "Outils et templates — 2R Aventure", u: "https://2raventure.com/plan-de-mobilite/" },
    { l: "ADEME — centre de ressources Plan de mobilité employeur", u: "https://employeursprocovoiturage.ademe.fr/centre-de-ressources-mobilite-durable-employeur/mettre-en-place-un-plan-de-mobilite-employeur/" },
    { l: "Accords de mobilité signés — Légifrance", u: "https://www.legifrance.gouv.fr/search?fonds=ACCO&searchField=ALL&query=v%C3%A9lo+forfait+mobilit%C3%A9&page=1&init=true" },
    { l: "Portail RSE — obligations extra-financières", u: "https://portail-rse.beta.gouv.fr/" },
  ]);
  sections += sec("🚴 Animer la démarche mobilité", [
    { l: "Plan vélo en entreprise — 2R Aventure", u: "https://2raventure.com/2026/05/05/mettre-en-place-un-plan-velo-en-entreprise/" },
    { l: "Challenge Mobilité Hauts-de-France", u: "https://challenge-mobilite-hdf.fr/" },
    { l: "Heureux Cyclage — ateliers vélo participatifs (FUB)", u: "https://www.heureux-cyclage.org/les-ateliers-en-france.html" },
    { l: "Mai à Vélo 2026", u: "https://maiavelo.fr/" },
    { l: "Jeu des 7 familles de la mobilité durable (2R Aventure)", u: "https://2raventure.com/produit/jeu-des-7-familles-de-la-mobilite-durable/" },
    { l: "Citiz — autopartage (réseau national)", u: "https://www.citiz.coop/" },
    { l: "Karos — covoiturage domicile-travail", u: "https://www.karos.fr/" },
    { l: "Ecov — lignes de covoiturage", u: "https://www.ecov.fr/" },
    { l: "Mobicoop — covoiturage associatif", u: "https://www.mobicoop.fr/" },
    (mel ? { l: "MobiliMEL — dispositifs sociaux mobilité (Métropole Européenne de Lille)", u: "https://mobilimel.fr/" } : null),
  ].filter(Boolean));
  sections += sec("🛠️ Outils gratuits", [
    { l: "Leasing social — kit de communication employeur (2R Aventure)", u: "https://2raventure.com/2026/08/17/leasing-social/" },
    { l: "Livre blanc FAVE — conversion de salaire en mobilité", u: "https://lnkd.in/p/e4ZZkSiS" },
    { l: "Calculateur conversion salariale vélo (2R Aventure)", u: "https://2raventure.github.io/calcul-cout-velo/conversion-salariale.html" },
  ]);
  sections += sec("🏷️ Labellisation et réseaux professionnels", [
    { l: "Label Employeur pro-Vélo", u: "https://employeurprovelo.fr/" },
    { l: "Bipiz — entreprises responsables", u: "https://www.bipiz.org/fr/" },
    { l: "Communauté Déclic Mobilités", u: "https://www.declic-mobilites.org/" },
    (mel ? { l: "Tous à Biclou (Métropole Européenne de Lille)", u: "https://www.linkedin.com/company/tous-a-biclou/" } : null),
  ].filter(Boolean));
  if (isMed) sections += sec("🏥 Secteur médico-social", [{ l: "Ressources ANAP mobilité", u: "https://www.anap.fr/" }]);
  if (isPro) sections += sec("🧹 Secteur propreté", [{ l: "FARE propreté", u: "https://www.fare-proprete.fr/" }]);
  if (isPub) sections += sec("🏗️ Secteur public et associatif", [
    { l: "Forfait Mobilité Durable dans la fonction publique", u: "https://www.fonction-publique.gouv.fr/etre-agent-public/ma-remuneration/les-elements-accessoires-de-remuneration/forfait-mobilite-durable-fmd" },
    { l: "Portail RSE", u: "https://portail-rse.beta.gouv.fr/" },
  ]);
  document.getElementById("res_acc").innerHTML = sections;
}

// ─── FAQ (onglet Bilan) ────────────────────────────────────────────────────────
export function renderFAQ() {
  const isPub = state.secteur === "pub";
  const items = [
    { q: "Qu’est-ce qu’un Plan de mobilité employeur ?", a: "Le Plan de mobilité employeur optimise les déplacements liés au travail en termes de coût, qualité de vie et impact carbone. Il comprend un diagnostic, une enquête, un plan d’actions et un suivi. Obligatoire dans certaines zones (Métropole Européenne de Lille +250 salariés), recommandé partout. <a href='https://2raventure.com/plan-de-mobilite/' target='_blank'>→ Outils 2R Aventure</a>" },
    { q: "Qu’est-ce qu’un accord de mobilité ?", a: "Négocié lors des Négociations Annuelles Obligatoires pour les structures de plus de 50 salariés. Définit les engagements (Forfait Mobilité Durable, transports en commun, covoiturage…). <a href='https://www.1kmapied.com/post/accord-mobilite-entreprise' target='_blank'>→ Exemples d’accords</a>" },
    { q: "Le Forfait Mobilité Durable est-il obligatoire ?", a: isPub ? "<strong>Oui pour la fonction publique</strong>. <a href='https://www.fonction-publique.gouv.fr/etre-agent-public/ma-remuneration/les-elements-accessoires-de-remuneration/forfait-mobilite-durable-fmd' target='_blank'>→ Détail</a>" : "<strong>Facultatif pour le secteur privé</strong>, fortement recommandé. Jusqu’à 600 €/an exonéré de charges. <a href='https://www.francemobilites.fr/actualites/barometre-fmd-edition-2025' target='_blank'>→ Baromètre 2025</a> · <a href='https://entreprendre.service-public.gouv.fr/vosdroits/F33808' target='_blank'>→ Conditions</a>" },
    { q: "Qu’est-ce que le leasing social ?", a: "Permet à des personnes à revenus modestes d’accéder à un véhicule électrique à moins de 100 €/mois. Levier fort pour l’accès à l’emploi. Mobilisez vos salariés éligibles avec un kit de com’ clé en main. <a href='https://2raventure.com/2026/08/17/leasing-social/' target='_blank'>→ Kit employeur 2R Aventure</a>" },
    { q: "Quelles sont les limites de ce calculateur ?", a: "Ratios de simplification basés sur les statistiques nationales 2024. Intègre flotte, parking, transports en commun, indemnités kilométriques, Forfait Mobilité Durable, versement mobilité, frais de déplacement et coûts de ressources humaines. Ne couvre pas l’accidentologie. <strong>Pour des chiffres précis, réalisez un Plan de mobilité employeur complet.</strong>" },
    { q: "Comment la CARSAT peut-elle aider ?", a: "La CARSAT accompagne sur la prévention des risques routiers. Faites un bilan des accidents de trajet (obligatoire) et rapprochez-vous de la CARSAT régionale si besoin." },
  ];
  document.getElementById("faq_acc").innerHTML = items.map((f) =>
    "<div class='acc'><div class='ach'><span>" + f.q + "</span><span class='aar'>▼</span></div><div class='acb'>" + f.a + "</div></div>"
  ).join("");
}
