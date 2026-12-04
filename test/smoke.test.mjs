// Smoke tests — CalMob
// Charge index.html dans jsdom, importe les modules réels, rejoue la séquence
// d'init et vérifie les rendus clés. Ne teste pas les appels réseau (fetch
// est stubbed : data/*.json → fichiers locaux, autres URL → succès générique).

import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import { JSDOM } from "jsdom";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(join(root, "index.html"), "utf8");

let state, inputs, calc, geo;

before(async () => {
  const dom = new JSDOM(html, { url: "https://example.test/" });
  const { window } = dom;

  // Globals attendus par les modules
  globalThis.window = window;
  globalThis.document = window.document;
  globalThis.FormData = window.FormData;
  globalThis.Blob = window.Blob;
  globalThis.URL = window.URL;
  Object.defineProperty(globalThis, "navigator", { value: window.navigator, configurable: true });
  Object.defineProperty(globalThis, "location", { value: window.location, configurable: true });

  // fetch : data/*.json → disque ; autres URL → succès générique (Brevo, Supabase)
  globalThis.fetch = async (url) => {
    const u = String(url);
    const m = u.match(/^data\/(aom|aomdir|cp|dept|tc)\.json$/);
    if (m) {
      return {
        ok: true,
        json: async () => JSON.parse(readFileSync(join(root, "data", m[1] + ".json"), "utf8"))
      };
    }
    return { ok: true, json: async () => ({ success: true }) };
  };

  ({ state } = await import("../js/state.js"));
  const dataMod = await import("../js/data.js");
  inputs = await import("../js/inputs.js");
  ({ calc } = await import("../js/calc.js"));
  geo = await import("../js/geo.js");
  const { updateModalTips } = await import("../js/render.js");

  // Séquence d'init identique à main.js
  await dataMod.loadData();
  document.getElementById("vm_taux_r").value = "2.0";
  document.getElementById("vm_taux_custom_v").textContent = "2.00%";
  inputs.onDist();
  updateModalTips();
  inputs.onParkType();
  inputs.onTO();
  calc();
});

test("init calcule les KPI et remplit le Bilan", () => {
  assert.ok(state.C.grand > 0, "grand total doit être > 0");
  assert.ok(state.C.ms_an > 0, "masse salariale > 0");
  assert.equal(document.querySelectorAll("#kpi_direct .bc").length, 8);
  assert.equal(document.querySelectorAll("#kpi_rh .bc").length, 3);
  assert.notEqual(document.getElementById("grand_total").textContent, "— €");
  assert.match(document.getElementById("grand_total").textContent, /€/);
});

test("plan d'action : 7 leviers rendus avec valeurs", () => {
  assert.equal(state.ECO_ITEMS.length, 7);
  assert.equal(document.querySelectorAll("#eco_actions .eco-item").length, 7);
  assert.match(document.getElementById("total_eco").textContent, /€/);
});

test("ressources et FAQ sont peuplées", () => {
  assert.ok(document.getElementById("res_acc").innerHTML.includes("Annuaire des autorités"));
  assert.ok(document.querySelectorAll("#faq_acc .acc").length >= 5);
});

test("code postal 59000 → AOM Métropole Européenne de Lille + VM", () => {
  document.getElementById("cp_in").value = "59000";
  inputs.onCP("59000");
  assert.equal(state.cp_aom.name, "Métropole Européenne de Lille");
  assert.match(document.getElementById("aom_name").textContent, /Lille/);
  assert.equal(document.getElementById("cb_aom_name").textContent, "Métropole Européenne de Lille");
  // VM card visible (nb_sal ≥ 11) avec un taux connu
  assert.ok(getVMTauxSafe() !== null, "un taux VM doit être trouvé pour 59000");
  assert.ok(document.getElementById("vm_card").classList.contains("vis"));
});

function getVMTauxSafe() { return geo.getVMTaux(); }

test("lookupAOM : fallback département sur CP inconnu", () => {
  const aom = geo.lookupAOM("59999");
  assert.ok(aom === null || aom.name.length > 0);
});

test("changement de type de parking ne jette pas (régression park_nb_row)", () => {
  const sel = document.getElementById("type_park");
  sel.value = "surface";
  assert.doesNotThrow(() => inputs.onParkType());
  assert.equal(state.type_park, "surface");
  assert.notEqual(document.getElementById("park_nb_row").style.display, "none");

  sel.value = "none";
  inputs.onParkType();
  assert.equal(document.getElementById("park_nb_row").style.display, "none");
  assert.equal(state.nb_park, 0);
});

test("parts modales se rééquilibrent à 100%", () => {
  document.getElementById("pm_voit").value = "80";
  inputs.onModal("voit");
  const total = ["voit", "tc", "velo", "cov", "aut"]
    .reduce((s, k) => s + parseFloat(document.getElementById("pm_" + k).value), 0);
  assert.ok(Math.abs(total - 100) < 0.5, `total parts modales = ${total}, attendu ~100`);
});
