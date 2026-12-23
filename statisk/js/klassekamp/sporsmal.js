// mattelab.no – spørsmålene i klassekampen, laget fra oppgavetypene. Ingenting her bruker siden, så fila kan testes alene.
//
// Hvert spørsmål er et flervalg: det riktige svaret og to eller tre typiske feilsvar (feil() i oppgavetypene), stokket.
// Oppgaver med figur er ikke med, for spørsmålet sendes som tekst til elevenes mobiler. Det samme gjelder oppgavetyper
// med mange riktige svar (apen). Forklaringen (hva) til hvert feilsvar vises på tavla etter spørsmålet.

import { finnType, lagUlike, nyBlokk, passerFag, standardInnst, tomtOppsett, TYPER } from "../oppgavegenerator/hefte.js";
import { feilsvar } from "../oppgavegenerator/diagnose.js";
import { kortSvar, synligLengde } from "../oppgavegenerator/spill.js";
import { lagTilfeldigFra } from "../tilfeldig.js";
import { minstetid, TIDER } from "./tider.js";

/** Standardkampen, som kan ha felles toppliste. Serveren godtar bare disse tallene for en toppliste. */
export const STANDARD = { antall: 10, tid: 20 };

/** Kan oppgaven bli et spørsmål i klassekampen? */
export const passerKamp = (o, t) => !t.apen && !o.figur && synligLengde(o.tekst) <= 260 && feilsvar(o, t).length >= 2
  && kortSvar(o).length <= 300;

// Innstillingen som avgjør hvor vanskelig oppgaven er: varianter, nivåer, regler eller steg
const valgfelt = (t) => (t.innstillinger || []).find((d) => d.type === "flervalg");

/**
 * Innstillingene til typen med bare det elevene rekker på tid sekunder, eller null når ingenting passer.
 * Uten tid: standardinnstillingene. På 30 sekunder og mindre er også lette valg som ellers er slått av, med,
 * så temaene ikke går tomme.
 */
export function innstForTid(t, fag = "", tid = 0) {
  const innst = standardInnst(t, fag), d = valgfelt(t);
  if (!tid) return innst;
  if (!d) return minstetid(t.id) <= tid ? innst : null;
  const rekker = passerFag(d, fag).filter((v) => minstetid(t.id, v) <= tid);
  const std = rekker.filter((v) => innst[d.id].includes(v));
  const valg = tid <= 30 || !std.length ? rekker : std;
  return valg.length ? { ...innst, [d.id]: valg } : null;
}

/** Den korteste tiden som gir spørsmål av denne typen, eller null. */
export const kortesteTid = (t, fag = "") => TIDER.find((tid) => typePasser(t, fag, tid)) ?? null;

/** Gir oppgavetypen spørsmål til klassekampen på tid sekunder? Prøver noen oppgaver. */
const typeCache = new Map();
export function typePasser(t, fag = "", tid = 0) {
  const n = `${t.id}|${fag}|${tid}`;
  if (!typeCache.has(n)) {
    const r = lagTilfeldigFra(5051), innst = innstForTid(t, fag, tid);
    let ok = false;
    for (let i = 0; innst && i < 40 && !ok; i++) { try { ok = passerKamp(t.lag(r, innst), t); } catch (e) { /* hopp over */ } }
    typeCache.set(n, ok);
  }
  return typeCache.get(n);
}

/** Oppgavetypene i et tema som gir spørsmål til klassekampen, med tid: bare de elevene rekker. */
export const typerITema = (tema, fag = "", tid = 0) => TYPER.filter((t) => t.tema.includes(tema) && (!fag || t.fag.includes(fag)) && typePasser(t, fag, tid));

/** Alle oppgavetypene i temaet som gir spørsmål på minst én av tidene. */
export const alleITema = (tema, fag = "") => { const l = TIDER.flatMap((tid) => typerITema(tema, fag, tid)); return TYPER.filter((t) => l.includes(t)); };

/** Et oppsett med alle typene i temaet som passer til tiden. */
export function temaOppsett(tema, fag = "", tittel = "", tid = 0) {
  const o = { ...tomtOppsett(), tittel };
  for (const t of typerITema(tema, fag, tid)) o.blokker.push({ ...nyBlokk(t, fag), innst: innstForTid(t, fag, tid) });
  return o;
}

/** Hvor mange ulike spørsmål temaet gir på tid sekunder, opptil antall. Det laveste av tre forsøk med faste frø. */
const antallCache = new Map();
export function antallITema(tema, fag, tid, antall) {
  const n = [tema, fag, tid, antall].join("|");
  if (!antallCache.has(n)) {
    const o = temaOppsett(tema, fag, "", tid);
    let minst = o.blokker.length ? antall : 0;
    for (let k = 1; k <= 3 && minst; k++) {
      o.blokker.forEach((b, i) => { b.fro = 1000 * k + i; });
      minst = Math.min(minst, lagKamp(o, antall).sporsmal.length);
    }
    antallCache.set(n, minst);
  }
  return antallCache.get(n);
}

/** Den korteste tiden der temaet gir nok spørsmål. Gir ingen tid nok, er det tiden som gir flest. */
export function anbefaltTid(tema, fag, antall) {
  const n = TIDER.map((tid) => antallITema(tema, fag, tid, antall));
  return TIDER[n.indexOf(Math.max(...n))];
}

/** Oppgavetypene i et ferdig sett der noe av det som er valgt, trenger mer enn tid sekunder: [{ type, tid }]. */
export function trengerMerTid(oppsett, tid) {
  return oppsett.blokker.map((b) => {
    const t = finnType(b.type), d = valgfelt(t);
    return { type: t, tid: typePasser(t) ? Math.max(...(d ? b.innst[d.id] : [undefined]).map((v) => minstetid(t.id, v))) : 0 };
  }).filter((x) => x.tid > tid);
}

/** Navnet på den felles topplisten for et tema og et fag, for eksempel «1t-algebra». */
export const listeNavn = (tema, fag = "") => `${(fag || "alle").toLowerCase()}-${tema}`;

/**
 * Spørsmålene. Gir { sporsmal: [{ tekst, alt: [svar …], riktig, hva: [forklaring …], type, svar }], ubrukte }.
 * alt og hva har samme rekkefølge. hva er tom for det riktige svaret.
 */
export function lagKamp(oppsett, antall) {
  const { oppgaver, ubrukte } = lagUlike(oppsett, 0, antall, { passer: passerKamp });   // aldri samme spørsmål to ganger, men gjerne samme svar
  const r = lagTilfeldigFra(oppsett.blokker.reduce((a, b) => a + b.fro, 0) + 977);
  const sporsmal = oppgaver.map(({ o, typeDef }) => {
    const feil = feilsvar(o, typeDef).slice(0, 3).map((f) => ({ svar: kortSvar({ svar: f.svar }), hva: f.hva || "", riktig: false }));
    const alle = [{ svar: kortSvar(o), hva: "", riktig: true }, ...feil];
    for (let i = alle.length - 1; i > 0; i--) { const j = Math.floor(r.tall() * (i + 1)); [alle[i], alle[j]] = [alle[j], alle[i]]; }
    return { tekst: o.tekst, alt: alle.map((a) => a.svar), riktig: alle.findIndex((a) => a.riktig), hva: alle.map((a) => a.hva), type: typeDef.tittel, svar: o.svar };
  });
  return { sporsmal, ubrukte };
}
