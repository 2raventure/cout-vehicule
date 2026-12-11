// CalMob backoffice — liste des snapshots + exports (Basic Auth navigateur).

const tbody = document.querySelector("#snapshots tbody");
const summary = document.getElementById("summary");
const latest = document.getElementById("latest");
const detailWrap = document.getElementById("detail_wrap");
const detailId = document.getElementById("detail_id");
const detailPre = document.getElementById("detail");

const eur = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const dtf = new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short" });

const txt = (v) => (v == null || v === "" ? "—" : String(v));
const consents = (r) => [r.consent_aom ? "AOM" : null, r.consent_nl ? "NL" : null].filter(Boolean).join("+") || "—";

const suffix = () => (latest.checked ? "?latest=1" : "");

async function load() {
  summary.textContent = "Chargement…";
  tbody.textContent = "";
  const r = await fetch("api/snapshots" + suffix());
  if (!r.ok) {
    summary.textContent = "Erreur de chargement (" + r.status + ").";
    return;
  }
  const data = await r.json();
  summary.textContent =
    data.count + " snapshot" + (data.count > 1 ? "s" : "") +
    (latest.checked ? " (dernier par session)" : "");
  for (const row of data.rows) {
    const tr = document.createElement("tr");
    const cells = [
      dtf.format(new Date(row.created_at)),
      txt(row.email),
      txt(row.code_postal),
      txt(row.aom),
      txt(row.secteur),
      txt(row.nb_sal),
      row.grand_total == null ? "—" : eur.format(row.grand_total),
      consents(row)
    ];
    for (const c of cells) {
      const td = document.createElement("td");
      td.textContent = c;
      tr.appendChild(td);
    }
    const td = document.createElement("td");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "link";
    btn.textContent = "Détail";
    btn.addEventListener("click", () => showDetail(row.id));
    td.appendChild(btn);
    tr.appendChild(td);
    tbody.appendChild(tr);
  }
}

async function showDetail(id) {
  const r = await fetch("api/snapshots?id=" + encodeURIComponent(id));
  if (!r.ok) return;
  const row = await r.json();
  detailId.textContent = "#" + row.id;
  detailPre.textContent = JSON.stringify(row, null, 2);
  detailWrap.hidden = false;
  detailWrap.scrollIntoView();
}

document.getElementById("detail_close").addEventListener("click", () => {
  detailWrap.hidden = true;
});
document.getElementById("export_csv").addEventListener("click", () => {
  location.href = "api/export.csv" + suffix();
});
document.getElementById("export_json").addEventListener("click", () => {
  location.href = "api/export.json" + suffix();
});
latest.addEventListener("change", load);
load();
