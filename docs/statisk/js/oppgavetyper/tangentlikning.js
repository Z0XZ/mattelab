// Oppgavetype: likningen til tangenten.
//
// Nivå 1: punktet og stigningstallet er gitt. Nivå 2: andregradsfunksjon, f′(x) er gitt.
// Nivå 3: tredjegradsfunksjon, f′(x) er gitt, og x₀ kan være negativ.
// Nivå 4: finn punktet der tangenten har et gitt stigningstall, og så tangenten.
//
// Uttrykket for f′(x) står i oppgaven, så oppgavene passer før derivasjonsreglene (1T).
// Oppgavene lages baklengs fra heltall, så fasiten er riktig per konstruksjon.
// Øvingen (ovelser/tangentlikning.js) og oppgavegeneratoren bruker begge denne fila.
// Tekstene er vanlig tekst med formler i $…$. Visningen tegner formlene.

import { verdi, deriver, texPoly } from "../utforskere/polynom-matte.js";
import { nokkelUttrykk } from "./hjelp.js";

/** Ren funksjon: lag en oppgave på et nivå. r er en tilfeldighetsgenerator (se tilfeldig.js). */
export function lagOppgave(niva, r) {
  const ikkeNull = (a, b) => { let t; do t = r.heltall(a, b); while (t === 0); return t; };
  const o = { niva };
  if (niva === 1) {
    o.x0 = r.heltall(-4, 4);
    o.y0 = r.heltall(-6, 8);
    o.a = ikkeNull(-5, 5);
  } else {
    if (niva === 2 || niva === 4) o.p = [r.heltall(-6, 6), r.heltall(-6, 6), ikkeNull(-3, 3)];
    else o.p = [r.heltall(-5, 5), r.heltall(-4, 4), r.heltall(-3, 3), r.velg([-1, 1])];
    o.dp = deriver(o.p);
    if (niva === 4) {
      // Velg x₀ først, og regn ut stigningstallet k = f′(x₀). Da har f′(x) = k nøyaktig én løsning.
      o.x0 = r.heltall(-3, 3);
      o.k = verdi(o.dp, o.x0);
    } else {
      o.x0 = niva === 2 ? r.heltall(-2, 3) : r.heltall(-2, 2);
    }
    o.y0 = verdi(o.p, o.x0);
    o.a = verdi(o.dp, o.x0);
  }
  o.b = o.y0 - o.a * o.x0;
  // Svarene steg for steg, i samme rekkefølge som feltene i øvingen (brukes også av testene)
  if (niva === 1) o.svar = [[o.b]];
  else if (niva === 4) o.svar = [[o.x0], [o.y0], [o.b]];
  else o.svar = [[o.y0], [o.a], [o.b]];
  return o;
}

/** Fasit for tangeringspunktet og tangenten: «(1, 2) og y = 3x - 1». */
export const punktOgLinje = (p, a, b) => ({ type: "deler", hjelp: "Skriv for eksempel: (1, 2) og y = 3x - 1.",
  deler: [{ navn: "Tangeringspunktet", ord: ["tangeringspunkt"], fasit: { type: "vektor", punkt: true, verdier: p } }, { navn: "Tangenten", ord: ["tangenten"], fasit: { type: "uttrykk", f: (v) => a * v.x + b, form: "utvidet" } }],
  tekst: `(${p[0]}, ${p[1]}) og ${texLinje(a, b)}` });

/** y = ax + b i TeX. */
export function texLinje(a, b) {
  const at = a === 0 ? "" : a === 1 ? "x" : a === -1 ? "-x" : `${a}x`;
  if (!at) return `y = ${b}`;
  return `y = ${at}${b === 0 ? "" : ` ${b < 0 ? "-" : "+"} ${Math.abs(b)}`}`;
}

/** Negative tall i parentes: (−3). */
export const P = (x) => (x < 0 ? `(${x})` : String(x));

/** Oppgaveteksten, med formler i $…$. */
export function oppgavetekst(o) {
  if (o.niva === 1) return `Grafen til en funksjon $f$ går gjennom punktet $(${o.x0}, ${o.y0})$. Der er $f'(${o.x0}) = ${o.a}$. Finn likningen til tangenten i punktet.`;
  const fd = `$f(x) = ${texPoly(o.p)}$ og $f'(x) = ${texPoly(o.dp)}$`;
  if (o.niva === 4) return `Vi har ${fd}. Grafen har en tangent med stigningstall $${o.k}$. Finn tangeringspunktet og likningen til tangenten.`;
  return `Vi har ${fd}. Finn likningen til tangenten i punktet der $x = ${o.x0}$.`;
}

/** Løsningsforslag, ett avsnitt per steg. */
export function losning(o) {
  const ut = [];
  if (o.niva === 4) ut.push(`$f'(x) = ${o.k}$ gir $${texPoly(o.dp)} = ${o.k}$, så $x_0 = ${o.x0}$.`);
  if (o.niva !== 1) ut.push(`$f(${o.x0}) = ${o.y0}$ og $f'(${o.x0}) = ${o.a}$.`);
  ut.push(`$${o.y0} = ${o.a} \\cdot ${P(o.x0)} + b$ gir $b = ${o.b}$.`);
  ut.push(`Tangenten er $${texLinje(o.a, o.b)}$.`);
  return ut;
}

// ------------------------------------------------------------------ oppgavetypen
const NIVAER = [
  { verdi: 1, tekst: "Punkt og stigningstall er gitt", fag: ["1T", "R1"] },
  { verdi: 2, tekst: "Andregradsfunksjon, f′(x) er gitt", fag: ["1T", "R1"] },
  { verdi: 3, tekst: "Tredjegradsfunksjon, f′(x) er gitt", fag: ["1T", "R1"] },
  { verdi: 4, tekst: "Finn punktet med gitt stigningstall", fag: ["1T", "R1"] },
];

export default {
  id: "tangentlikning",
  tittel: "Likningen til tangenten",
  beskrivelse: "Finn likningen til tangenten i et punkt, eller punktet der tangenten har et gitt stigningstall.",
  fag: ["1T", "R1"],
  tema: ["derivasjon"],
  ovelse: "tangentlikning",
  innstillinger: [
    { id: "nivaer", type: "flervalg", tittel: "Nivåer", valg: NIVAER, standard: [2, 3] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.nivaer), r);
    return {
      tekst: oppgavetekst(o),
      svar: o.niva === 4 ? `$(${o.x0}, ${o.y0})$ og $${texLinje(o.a, o.b)}$` : `$${texLinje(o.a, o.b)}$`,
      losning: losning(o),
      plass: o.niva === 1 ? 2 : 3,
      data: o,
    };
  },
  sprint: [1, 2],
  fasit: ({ data: o }) => (o.niva === 4 ? punktOgLinje([o.x0, o.y0], o.a, o.b) : { type: "uttrykk", f: (v) => o.a * v.x + o.b, form: "utvidet", tekst: texLinje(o.a, o.b) }),
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [];
    const svarFor = (a, b) => (o.niva === 4 ? `$(${o.x0}, ${o.y0})$ og ` : "") + `$${texLinje(a, b)}$`;
    const legg = (a, b, hva, steg) => ut.push({ svar: svarFor(a, b), hva, steg: [...steg, svarFor(a, b)], nokkel: o.niva === 4 ? "s:" + svarFor(a, b).replace(/\s/g, "") : nokkelUttrykk((x) => a * x + b) });
    const { a, b, x0, y0 } = o;
    if (o.niva === 4) {
      // Brukte stigningstallet som x-verdi: tangeringspunktet (k, f(k))
      const k = o.k, yk = verdi(o.p, k), ak = verdi(o.dp, k);
      if (k !== x0) ut.push({ svar: `$(${k}, ${yk})$ og $${texLinje(ak, yk - ak * k)}$`, hva: `Brukte stigningstallet $${k}$ som $x$-verdi. Løs $f'(x) = ${k}$ for å finne $x$.`, steg: [`$x_0 = ${k}$`, `$(${k}, ${yk})$ og $${texLinje(ak, yk - ak * k)}$`], nokkel: "s:" + `(${k},${yk})${ak};${yk - ak * k}`, som: punktOgLinje([k, yk], ak, yk - ak * k) });
    }
    if (y0 !== a && o.niva !== 4) legg(y0, y0 - y0 * x0, `Brukte funksjonsverdien $f(${x0}) = ${y0}$ som stigningstall. Stigningstallet er $f'(${x0})$.`, [`$a = ${y0}$`]);
    if (b !== 0) legg(a, 0, "Glemte konstantleddet. Tangenten går gjennom punktet, så $b$ må regnes ut.", [`$a = ${a}$`]);
    if (a * x0 !== 0) legg(a, y0 + a * x0, `Fortegnsfeil da du regnet ut $b$. $${y0} = ${a} \\cdot ${P(x0)} + b$ gir $b = ${y0} - ${P(a * x0)}$.`, [`$${y0} = ${a} \\cdot ${P(x0)} + b$`, `$b = ${y0 + a * x0}$`]);
    return ut;
  },
  kontroller({ data: o }) {
    const feil = [];
    if (o.a * o.x0 + o.b !== o.y0) feil.push("tangenten går ikke gjennom punktet");
    if (o.p) {
      const f = (x) => o.p.reduce((s, c, k) => s + c * x ** k, 0), h = 1e-6;
      if (f(o.x0) !== o.y0) feil.push("f(x₀) stemmer ikke");
      if (Math.abs((f(o.x0 + h) - f(o.x0 - h)) / (2 * h) - o.a) > 1e-5) feil.push("stigningstallet er ikke f′(x₀)");
    }
    return feil;
  },
};
