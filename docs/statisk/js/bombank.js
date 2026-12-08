// mattelab.no – det eleven har bommet på, til «Øv på det du bommet på».
//
// Når en elev svarer feil i sprinten eller på et oppgavesett, lagres oppgavetypen (og variantene) her.
// Et riktig svar på samme type senere fjerner den eldste bommen. Bommer eldre enn 21 dager forsvinner.
// Sprinten og «Min fremgang» foreslår så en økt med det eleven bommet på, noen dager senere.
// Alt lagres bare i elevens nettleser.

import { lagre, hent } from "./felles.js";

const NOKKEL = "bombank";
const DAGER = 21;
const MAKS = 150;

/** Alle bommene som ikke er for gamle: [{ type, varianter, tid }]. */
export function lesBom() {
  try {
    const l = JSON.parse(hent(NOKKEL, "[]"));
    const grense = Date.now() - DAGER * 864e5;
    return Array.isArray(l) ? l.filter((b) => b && typeof b.type === "string" && b.tid > grense) : [];
  } catch (e) {
    return [];
  }
}

const skriv = (l) => lagre(NOKKEL, JSON.stringify(l.slice(-MAKS)));

/** Et feil svar på en oppgavetype. varianter er variantene oppgaven kom fra, eller null. */
export function registrerBom(type, varianter = null) {
  const l = lesBom();
  l.push({ type, varianter: Array.isArray(varianter) ? varianter : null, tid: Date.now() });
  skriv(l);
}

/** Et riktig svar: fjern den eldste bommen på samme type. */
export function registrerTreff(type) {
  const l = lesBom(), i = l.findIndex((b) => b.type === type);
  if (i >= 0) { l.splice(i, 1); skriv(l); }
}

/** Bommene samlet per type, flest først: [{ type, antall, sist, varianter }]. */
export function bomPerType() {
  const m = new Map();
  for (const b of lesBom()) {
    const x = m.get(b.type) || { type: b.type, antall: 0, sist: 0, varianter: new Set(), alle: false };
    x.antall++;
    x.sist = Math.max(x.sist, b.tid);
    if (b.varianter) b.varianter.forEach((v) => x.varianter.add(v)); else x.alle = true;
    m.set(b.type, x);
  }
  return [...m.values()].map((x) => ({ type: x.type, antall: x.antall, sist: x.sist, varianter: x.alle ? null : [...x.varianter] }))
    .sort((a, b) => b.antall - a.antall || b.sist - a.sist);
}

export function slettBom() { lagre(NOKKEL, "[]"); }
