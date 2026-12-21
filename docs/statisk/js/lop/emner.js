// mattelab.no – emnene i kartleggingen i 1T og R1, laget fra oppgavesettet i generatoren.
// Hver oppgavetype som har nivåer for faget (lop/nivaer1t.js og lop/nivaerr1.js), blir ett emne med nivå 1–3.
// Emnene har samme form som delene i «Klar for 1T» (lop/motor.js), så den samme motoren og siden kan brukes.
//
// Valgene i generatoren (oppsett.valg.kartlegging):
//   fag:    "auto" (R1 når settet har en type som bare er i R1, ellers 1T), "1T" eller "R1"
//   lengde: "kort" (høyst 8 emner, omtrent et kvarter) eller "lang" (høyst 20 emner, opp mot 45 minutter)

import { finnType, standardInnst, MAKS_BLOKKER } from "../oppgavegenerator/hefte.js";
import { NIVAER_1T } from "./nivaer1t.js";
import { NIVAER_R1 } from "./nivaerr1.js";

export const NIVAER = { "1T": NIVAER_1T, R1: NIVAER_R1 };
export const MAKS_EMNER = 8;
export const MAKS_LANG = Math.min(20, MAKS_BLOKKER);
/** Omtrent hvor mange minutter kartleggingen tar. */
export const minutter = (antall) => Math.max(5, antall * 2);

/** Kan oppgavetypen kartlegges i faget? Uten fag: i minst ett fag. */
export const kanKartlegges = (id, fag) => (fag ? id in NIVAER[fag] : Object.values(NIVAER).some((n) => id in n));

/** Faget kartleggingen bruker nivåene fra. */
export function fagFor(oppsett) {
  const valgt = oppsett.valg?.kartlegging?.fag;
  if (valgt === "1T" || valgt === "R1") return valgt;
  return oppsett.blokker.some((b) => { const t = finnType(b.type); return t && !t.fag.includes("1T") && t.fag.includes("R1"); }) ? "R1" : "1T";
}

/** Høyst så mange emner. */
export const maksFor = (oppsett) => (oppsett.valg?.kartlegging?.lengde === "lang" ? MAKS_LANG : MAKS_EMNER);

/** Ett emne fra en oppgavetype: { id, tittel, antallSteg, steg, lagSteg, fasit, feil, forklaring(n), forkunnskap, typeDef, def }. */
export function emneFra(typeDef, fag = "1T") {
  const d = NIVAER[fag][typeDef.id];
  const grunn = standardInnst(typeDef, fag);
  return {
    id: typeDef.id, tittel: typeDef.tittel, typeDef, def: d, antallSteg: d.nivaer.length,
    steg: Object.fromEntries(d.nivaer.map((x, i) => [i + 1, x.navn])),
    lagSteg: (n, r) => typeDef.lag(r, { ...grunn, [d.innst]: d.nivaer[n - 1].verdier }),
    fasit: (o) => typeDef.fasit(o),
    feil: (o) => (typeDef.feil ? typeDef.feil(o) : []),
    forklaring: (n) => ({ tekst: d.nivaer[n - 1].tekst, tips: d.nivaer[n - 1].tips }),
    forkunnskap: d.forkunnskap,
  };
}

/**
 * Emnene i et oppsett fra generatoren, i rekkefølgen i settet.
 * Gir { emner, utenfor, fag, maks } der utenfor er typene som ikke kan kartlegges i faget, eller som ikke får plass.
 */
export function emnerFra(oppsett) {
  const fag = fagFor(oppsett), maks = maksFor(oppsett);
  const emner = [], utenfor = [], sett = new Set();
  for (const b of oppsett.blokker) {
    const t = finnType(b.type);
    if (!t || sett.has(t.id)) continue;
    sett.add(t.id);
    if (kanKartlegges(t.id, fag) && emner.length < maks) emner.push(emneFra(t, fag));
    else utenfor.push(t);
  }
  return { emner, utenfor, fag, maks };
}
