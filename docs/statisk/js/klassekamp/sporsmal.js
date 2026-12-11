// mattelab.no – spørsmålene i klassekampen, laget fra oppgavetypene. Ingenting her bruker siden, så fila kan testes alene.
//
// Hvert spørsmål er et flervalg: det riktige svaret og to eller tre typiske feilsvar (feil() i oppgavetypene), stokket.
// Oppgaver med figur er ikke med, for spørsmålet sendes som tekst til elevenes mobiler. Det samme gjelder oppgavetyper
// med mange riktige svar (apen). Forklaringen (hva) til hvert feilsvar vises på tavla etter spørsmålet.

import { lagUlike, nyBlokk, standardInnst, tomtOppsett, TYPER } from "../oppgavegenerator/hefte.js";
import { feilsvar } from "../oppgavegenerator/diagnose.js";
import { kortSvar, svarNokler, synligLengde } from "../oppgavegenerator/spill.js";
import { lagTilfeldigFra } from "../tilfeldig.js";

/** Standardkampen, som kan ha felles toppliste. Serveren godtar bare disse tallene for en toppliste. */
export const STANDARD = { antall: 10, tid: 20 };

/** Kan oppgaven bli et spørsmål i klassekampen? */
export const passerKamp = (o, t) => !t.apen && !o.figur && synligLengde(o.tekst) <= 260 && feilsvar(o, t).length >= 2
  && kortSvar(o).length <= 300;

/** Gir oppgavetypen spørsmål til klassekampen? Prøver noen oppgaver med standardinnstillingene. */
const typeCache = new Map();
export function typePasser(t, fag = "") {
  const n = `${t.id}|${fag}`;
  if (!typeCache.has(n)) {
    const r = lagTilfeldigFra(5051), innst = standardInnst(t, fag);
    let ok = false;
    for (let i = 0; i < 40 && !ok; i++) { try { ok = passerKamp(t.lag(r, innst), t); } catch (e) { /* hopp over */ } }
    typeCache.set(n, ok);
  }
  return typeCache.get(n);
}

/** Oppgavetypene i et tema som gir spørsmål til klassekampen. */
export const typerITema = (tema, fag = "") => TYPER.filter((t) => t.tema.includes(tema) && (!fag || t.fag.includes(fag)) && typePasser(t, fag));

/** Et oppsett med alle typene i temaet som passer. */
export function temaOppsett(tema, fag = "", tittel = "") {
  const o = { ...tomtOppsett(), tittel };
  for (const t of typerITema(tema, fag)) o.blokker.push(nyBlokk(t, fag));
  return o;
}

/** Navnet på den felles topplisten for et tema og et fag, for eksempel «1t-algebra». */
export const listeNavn = (tema, fag = "") => `${(fag || "alle").toLowerCase()}-${tema}`;

/**
 * Spørsmålene. Gir { sporsmal: [{ tekst, alt: [svar …], riktig, hva: [forklaring …], type, svar }], ubrukte }.
 * alt og hva har samme rekkefølge. hva er tom for det riktige svaret.
 */
export function lagKamp(oppsett, antall) {
  const { oppgaver, ubrukte } = lagUlike(oppsett, 0, antall, { passer: passerKamp, nokkel: svarNokler });
  const r = lagTilfeldigFra(oppsett.blokker.reduce((a, b) => a + b.fro, 0) + 977);
  const sporsmal = oppgaver.map(({ o, typeDef }) => {
    const feil = feilsvar(o, typeDef).slice(0, 3).map((f) => ({ svar: kortSvar({ svar: f.svar }), hva: f.hva || "", riktig: false }));
    const alle = [{ svar: kortSvar(o), hva: "", riktig: true }, ...feil];
    for (let i = alle.length - 1; i > 0; i--) { const j = Math.floor(r.tall() * (i + 1)); [alle[i], alle[j]] = [alle[j], alle[i]]; }
    return { tekst: o.tekst, alt: alle.map((a) => a.svar), riktig: alle.findIndex((a) => a.riktig), hva: alle.map((a) => a.hva), type: typeDef.tittel, svar: o.svar };
  });
  return { sporsmal, ubrukte };
}
