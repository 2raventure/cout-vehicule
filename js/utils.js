// ─── HELPERS ─────────────────────────────────────────────────────────────────

export function fmt(n) {
  if (!n || isNaN(n)) return "0 €";
  return Math.round(n).toLocaleString("fr-FR") + " €";
}

// Field value (trimmed) — "" si le champ n'existe pas
export function fv(id) {
  const e = document.getElementById(id);
  return e ? e.value.trim() : "";
}

// Normalise un téléphone FR au format national (0XXXXXXXXX) — "" si invalide
export function normTel(raw) {
  let d = raw.replace(/\D/g, "");
  d = d.replace(/^0033/, "0").replace(/^33(?=\d{9}$)/, "0");
  if (d.length === 9) d = "0" + d;
  return /^0\d{9}$/.test(d) ? d : "";
}
