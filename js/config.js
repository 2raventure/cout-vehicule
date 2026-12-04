// ─── CONFIGURATION & CONSTANTES ──────────────────────────────────────────────

// BREVO — endpoint du formulaire d'inscription (sibforms)
// Formulaire Brevo "Calculateur mobilité" — les clés de F correspondent aux
// attributs name= des champs du formulaire généré par Brevo.
// consentAom/consentNl : attributs case à cocher (booleans) envoyés = "1"
// uniquement quand la case correspondante de l'étape 5 est cochée.
export const BREVO = {
  URL: "https://b6ddf32d.sibforms.com/serve/MUIFAGlr_IZrUIfCMAU5fkB0HYiV9V7MCA8uE6X5cq85fYBa8n39dH72uoTJP0UAQcmxEmeTf5VGV2lopITTN_-_VqP17M92cjEl89x2VqsTSGxyR7w_iLPvmjtgNAIl0Pl1yXuKX6Rq_OL3d-73gaDKCFiLRL74JMHEofHIilvg0W6FL-IF0Az9-2kEtisU9mjypKUQU5cYQF7P",
  F: {
    email: "EMAIL", prenom: "PRENOM", nom: "NOM", tel: "SMS",
    structure: "STRUCTURE", role: "ROLE", cp: "CODE_POSTAL", aom: "AOM",
    consentAom: "CONSENT_AOM", consentNl: "CONSENT_NL"
  }
};

// STORE — archivage du bilan dans Supabase (étape 6)
// PostgREST upsert sur la table `calmob_snapshots` (cf. supabase/schema.sql).
// URL = URL du projet ; KEY = clé publishable — lecture impossible grâce au
// RLS (INSERT/UPDATE uniquement). Laisser vide pour désactiver l'envoi.
export const STORE = {
  URL: "https://iczoapexdzjnlebejnsj.supabase.co",
  KEY: "sb_publishable_6BZmIpFyFPN0CjfV__Fv8A_r6OmUonz",
  TABLE: "calmob_snapshots"
};

// Vélo : moyenne pondérée arceaux couverts 80€ / abris 650€ / consignes 1200€ — cofinancement moyen 40%
// Déductibilité IS 25% si mise à disposition vélos salariés (bofip 10630)
export const PARK_COSTS = {
  none: { invest: 0, entretien: 0 },
  velo: { invest: 600, entretien: 40, cofin: 0.40, isded: 0.25 },
  surface: { invest: 3500, entretien: 150 },
  silo: { invest: 13000, entretien: 250 },
  souterrain: { invest: 25000, entretien: 400 }
};

// Régions → départements
export const HDF = { "02": 1, "59": 1, "60": 1, "62": 1, "80": 1 };
export const IDF_D = { "75": 1, "77": 1, "78": 1, "91": 1, "92": 1, "93": 1, "94": 1, "95": 1 };
export const PACA_D = { "04": 1, "05": 1, "06": 1, "13": 1, "83": 1, "84": 1 };

// Parts modales — clés des curseurs auto-rééquilibrés
export const MODAL_KEYS = ["voit", "tc", "velo", "cov", "aut"];

// Progression (%) affichée par étape du wizard
export const STEP_PROGRESS = [0, 17, 28, 45, 62, 79, 100];
