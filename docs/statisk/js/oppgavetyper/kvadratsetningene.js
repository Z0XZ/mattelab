// Oppgavetype: kvadratsetningene.
// Gang ut med første og andre kvadratsetning og konjugatsetningen, faktoriser baklengs,
// og hoderegning som 51² og 49 · 51. Korte oppgaver som passer til sprintark.

import { tex, koef, texPoly, gang, verdi, likeFunksjoner } from "./hjelp.js";

const VARIANTER = [
  { verdi: "pluss", tekst: "Første: (a + b)²" },
  { verdi: "minus", tekst: "Andre: (a − b)²" },
  { verdi: "konjugat", tekst: "Konjugat: (a + b)(a − b)" },
  { verdi: "baklengs", tekst: "Faktoriser baklengs" },
  { verdi: "hode", tekst: "Hoderegning: 51², 49 · 51" },
];

/** (ax ± b)² eller (ax + b)(ax − b): uttrykket i TeX, polynomet og en funksjon for kontroll. */
function setning(type, a, b) {
  const ax = `${koef(a)}x`;
  if (type === "pluss") return { uttrykk: `(${ax} + ${b})^2`, p: gang([b, a], [b, a]), f: (x) => (a * x + b) ** 2 };
  if (type === "minus") return { uttrykk: `(${ax} - ${b})^2`, p: gang([-b, a], [-b, a]), f: (x) => (a * x - b) ** 2 };
  return { uttrykk: `(${ax} + ${b})(${ax} - ${b})`, p: gang([b, a], [-b, a]), f: (x) => (a * x + b) * (a * x - b) };
}

export function lagOppgave(variant, r) {
  const o = { variant };
  if (variant === "hode") {
    const m = r.velg([20, 30, 40, 50, 60, 70, 80, 90, 100]);
    if (r.tall() < 0.5) {
      const d = r.heltall(1, 3) * r.velg([-1, 1]);
      o.uttrykk = `${m + d}^2`;
      o.verdi = (m + d) ** 2;
      o.losning = `$(${m} ${d < 0 ? "-" : "+"} ${Math.abs(d)})^2 = ${m * m} ${d < 0 ? "-" : "+"} ${2 * m * Math.abs(d)} + ${d * d} = ${o.verdi}$`;
      o.kontroll = (m + d) * (m + d);
    } else {
      const d = r.heltall(1, 4);
      o.uttrykk = `${m - d} \\cdot ${m + d}`;
      o.verdi = m * m - d * d;
      o.losning = `$(${m} - ${d})(${m} + ${d}) = ${m * m} - ${d * d} = ${o.verdi}$`;
      o.kontroll = (m - d) * (m + d);
    }
    return o;
  }
  const type = variant === "baklengs" ? r.velg(["pluss", "minus", "konjugat"]) : variant;
  const a = r.velg([1, 1, 1, 2, 3]), b = r.heltall(1, 9);
  Object.assign(o, setning(type, a, b), { type, a, b });
  return o;
}

export default {
  id: "kvadratsetningene",
  tittel: "Kvadratsetningene",
  beskrivelse: "Gang ut og faktoriser med kvadratsetningene og konjugatsetningen, og regn 51² i hodet.",
  fag: ["1T"],
  tema: ["algebra"],
  ressurser: ["kvadratsetningene"],
  samles: true,
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["pluss", "minus", "konjugat"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    if (o.variant === "hode") {
      return { instruks: "Regn ut uten kalkulator.", tekst: `Regn ut $${o.uttrykk}$ uten kalkulator.`, kort: tex(o.uttrykk), svar: tex(String(o.verdi)), losning: [o.losning], plass: 1, data: o };
    }
    const polynom = texPoly(o.p);
    if (o.variant === "baklengs") {
      return { instruks: "Faktoriser.", tekst: `Faktoriser $${polynom}$.`, kort: tex(polynom), svar: tex(o.uttrykk), losning: [tex(`${polynom} = ${o.uttrykk}`)], plass: 1, data: o };
    }
    return { instruks: "Gang ut.", tekst: `Gang ut $${o.uttrykk}$.`, kort: tex(o.uttrykk), svar: tex(polynom), losning: [tex(`${o.uttrykk} = ${polynom}`)], plass: 1, data: o };
  },
  sprint: true,
  fasit({ data: o }) {
    if (o.variant === "hode") return { type: "tall", verdier: [o.verdi], tekst: String(o.verdi) };
    if (o.variant === "baklengs") return { type: "uttrykk", f: (v) => o.f(v.x), form: "faktorisert", tekst: o.uttrykk };
    return { type: "uttrykk", f: (v) => verdi(o.p, v.x), form: "utvidet", tekst: texPoly(o.p) };
  },
  kontroller({ data: o }) {
    if (o.variant === "hode") return o.verdi === o.kontroll ? [] : ["hoderegningen stemmer ikke"];
    return likeFunksjoner((x) => verdi(o.p, x), o.f) ? [] : ["polynomet stemmer ikke"];
  },
};
