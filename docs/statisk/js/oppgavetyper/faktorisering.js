// Oppgavetype: faktorisering.
// Felles faktor, x² + bx + c med heltallige nullpunkter, og ax² + bx + c med a ≠ 1.
// Oppgavene lages baklengs fra faktorene.

import { tex, koef, lin, texPoly, faktor, fraRotter, verdi, ggd, ikkeNull, likeFunksjoner } from "./hjelp.js";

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
    return o;
  }
  const a = variant === "medA" ? r.velg([2, 3, -1, -2, 5]) : 1;
  const r1 = ikkeNull(r, variant === "medA" ? -6 : -9, variant === "medA" ? 6 : 9);
  const r2 = ikkeNull(r, variant === "medA" ? -6 : -9, variant === "medA" ? 6 : 9);
  o.p = fraRotter(a, [r1, r2]);
  o.svarTex = texFaktorer(a, r1, r2);
  o.f = (x) => a * (x - r1) * (x - r2);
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
  kontroller: ({ data: o }) => (likeFunksjoner((x) => verdi(o.p, x), o.f) ? [] : ["faktoriseringen stemmer ikke"]),
};
