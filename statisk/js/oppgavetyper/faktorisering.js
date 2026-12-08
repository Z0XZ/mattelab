// Oppgavetype: faktorisering.
// Felles faktor, x² + bx + c med heltallige nullpunkter, og ax² + bx + c med a ≠ 1.
// Oppgavene lages baklengs fra faktorene.

import { tex, koef, lin, texPoly, faktor, fraRotter, verdi, ggd, ikkeNull, likeFunksjoner, pm, nokkelUttrykk } from "./hjelp.js";

const VARIANTER = [
  { verdi: "felles", tekst: "Felles faktor" },
  { verdi: "trinom", tekst: "x² + bx + c" },
  { verdi: "medA", tekst: "ax² + bx + c med a ≠ 1" },
];

/** Faktorene a(x − r1)(x − r2) i TeX. Like nullpunkter gir (x − r)². */
function texFaktorer(a, r1, r2) {
  const [s, t] = [r1, r2].sort((u, v) => u - v);
  const del = s === t ? `${faktor(s)}^2` : `${faktor(s)}${faktor(t)}`;
  return `${koef(a)}${del}`;
}

export function lagOppgave(variant, r) {
  const o = { variant };
  if (variant === "felles") {
    const k = r.heltall(2, 6), p = r.heltall(1, 4);
    let q;
    do q = ikkeNull(r, -9, 9); while (ggd(p, q) !== 1);
    const medX = r.tall() < 0.6;
    o.p = medX ? [0, k * q, k * p] : [k * q, k * p];
    o.svarTex = `${k}${medX ? "x" : ""}(${lin(p, q)})`;
    o.f = (x) => k * (medX ? x : 1) * (p * x + q);
    o.losning = `Største felles faktor er $${k}${medX ? "x" : ""}$.`;
    o.ledd = { k, p, q, medX };
    return o;
  }
  const a = variant === "medA" ? r.velg([2, 3, -1, -2, 5]) : 1;
  const r1 = ikkeNull(r, variant === "medA" ? -6 : -9, variant === "medA" ? 6 : 9);
  const r2 = ikkeNull(r, variant === "medA" ? -6 : -9, variant === "medA" ? 6 : 9);
  o.p = fraRotter(a, [r1, r2]);
  o.svarTex = texFaktorer(a, r1, r2);
  o.f = (x) => a * (x - r1) * (x - r2);
  o.fak = { a, r1, r2 };
  o.losning = a === 1
    ? `Finn to tall med sum $${-o.p[1]}$ og produkt $${o.p[0]}$: $${r1}$ og $${r2}$ gir faktorene.`
    : `Sett $${a}$ utenfor: $${koef(a)}(${texPoly(fraRotter(1, [r1, r2]))})$. Nullpunktene er $${r1}$ og $${r2}$.`;
  return o;
}

export default {
  id: "faktorisering",
  tittel: "Faktorisering",
  beskrivelse: "Sett felles faktor utenfor, og faktoriser andregradsuttrykk med og uten a ≠ 1.",
  fag: ["1T"],
  tema: ["algebra"],
  ressurser: ["faktorisering"],
  samles: true,
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["felles", "trinom"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    const polynom = texPoly(o.p);
    return {
      instruks: "Faktoriser.", tekst: `Faktoriser $${polynom}$.`, kort: tex(polynom), svar: tex(o.svarTex),
      losning: [o.losning, tex(`${polynom} = ${o.svarTex}`)], plass: 1, data: o,
    };
  },
  sprint: true,
  fasit: ({ data: o }) => ({ type: "uttrykk", f: (v) => o.f(v.x), form: "faktorisert", tekst: o.svarTex }),
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [], polynom = texPoly(o.p);
    const form = (t, f, hva) => ut.push({ svar: tex(t), hva, steg: [tex(`${polynom} = ${t}`)], nokkel: nokkelUttrykk(f) });
    if (o.variant === "felles") {
      const { k, p, q, medX } = o.ledd, X = medX ? "x" : "", gx = (x) => (medX ? x : 1);
      form(`${k}${X}(${lin(p, k * q)})`, (x) => k * gx(x) * (p * x + k * q), "Delte bare det første leddet på den felles faktoren. Begge leddene skal deles.");
      form(`${k}${X}(${lin(p, -q)})`, (x) => k * gx(x) * (p * x - q), "Fortegnsfeil i parentesen.");
      if (medX) form(`${k}x(${koef(p)}x^2${pm(q)}x)`, (x) => k * x * (p * x * x + q * x), "Satte $x$ utenfor, men delte ikke leddene i parentesen på $x$.");
      else if (p !== 1) form(`${k * p}(${lin(1, q)})`, (x) => k * p * (x + q), "Satte også tallet foran $x$ utenfor, men det går ikke opp i konstantleddet.");
      return ut;
    }
    const { a, r1, r2 } = o.fak;
    const fakt = (s, t) => `${koef(a)}${faktor(s)}${faktor(t)}`;
    form(fakt(-r1, -r2), (x) => a * (x + r1) * (x + r2), "Fortegnsfeil. Nullpunktet $x = r$ gir faktoren $(x - r)$.");
    form(fakt(r1, -r2), (x) => a * (x - r1) * (x + r2), "Fortegnsfeil i én av faktorene. Sjekk ved å gange ut.");
    if (a !== 1) form(`${faktor(r1)}${faktor(r2)}`, (x) => (x - r1) * (x - r2), "Glemte tallet foran $x^2$.");
    else form(fakt(-r1, r2), (x) => a * (x + r1) * (x - r2), "Fortegnsfeil i én av faktorene. Sjekk ved å gange ut.");
    return ut;
  },
  kontroller: ({ data: o }) => (likeFunksjoner((x) => verdi(o.p, x), o.f) ? [] : ["faktoriseringen stemmer ikke"]),
};
