// mattelab.no – emnene i kartleggingen i 1T, laget fra oppgavesettet i generatoren.
// Hver oppgavetype som har nivåer (lop/nivaer1t.js), blir ett emne med nivå 1–3. Høyst åtte emner.
// Emnene har samme form som delene i «Klar for 1T» (lop/motor.js), så den samme motoren og siden kan brukes.

import { finnType, standardInnst } from "../oppgavegenerator/hefte.js";
import { NIVAER_1T } from "./nivaer1t.js";

export const MAKS_EMNER = 8;

/** Kan oppgavetypen kartlegges? */
export const kanKartlegges = (id) => id in NIVAER_1T;

/** Ett emne fra en oppgavetype: { id, tittel, antallSteg, steg, lagSteg, fasit, feil, forklaring(n), forkunnskap, typeDef }. */
export function emneFra(typeDef, fag = "1T") {
  const d = NIVAER_1T[typeDef.id];
  const grunn = standardInnst(typeDef, fag);
  return {
    id: typeDef.id, tittel: typeDef.tittel, typeDef, antallSteg: d.nivaer.length,
    steg: Object.fromEntries(d.nivaer.map((x, i) => [i + 1, x.navn])),
    lagSteg: (n, r) => typeDef.lag(r, { ...grunn, [d.innst]: d.nivaer[n - 1].verdier }),
    fasit: (o) => typeDef.fasit(o),
    feil: (o) => (typeDef.feil ? typeDef.feil(o) : []),
    forklaring: (n) => ({ tekst: d.nivaer[n - 1].tekst, tips: d.nivaer[n - 1].tips }),
    forkunnskap: d.forkunnskap,
  };
}

/** Emnene i et oppsett fra generatoren, i rekkefølgen i settet. Gir { emner, utenfor } der utenfor er typene som ikke kan kartlegges. */
export function emnerFra(oppsett) {
  const emner = [], utenfor = [], sett = new Set();
  for (const b of oppsett.blokker) {
    const t = finnType(b.type);
    if (!t || sett.has(t.id)) continue;
    sett.add(t.id);
    if (kanKartlegges(t.id) && emner.length < MAKS_EMNER) emner.push(emneFra(t));
    else utenfor.push(t);
  }
  return { emner, utenfor };
}
