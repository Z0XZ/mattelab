// Oppgavetype: kvadratsetningene.
// Gang ut med første og andre kvadratsetning og konjugatsetningen, faktoriser baklengs,
// og hoderegning som 51² og 49 · 51. Korte oppgaver som passer til sprintark.

import { tex, koef, texPoly, gang, verdi, likeFunksjoner, nokkelTall, nokkelUttrykk } from "./hjelp.js";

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
      Object.assign(o, { m, d, kvadrat: true });
    } else {
      const d = r.heltall(1, 4);
      o.uttrykk = `${m - d} \\cdot ${m + d}`;
      o.verdi = m * m - d * d;
      o.losning = `$(${m} - ${d})(${m} + ${d}) = ${m * m} - ${d * d} = ${o.verdi}$`;
      o.kontroll = (m - d) * (m + d);
      Object.assign(o, { m, d, kvadrat: false });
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
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [];
    if (o.variant === "hode") {
      const { m, d } = o, tegn = d < 0 ? "-" : "+";
      const tall = (v, hva, steg) => ut.push({ svar: tex(String(v)), hva, steg: [tex(steg)], nokkel: nokkelTall([v]) });
      if (o.kvadrat) {
        tall(m * m + d * d, "Glemte dobbeltleddet. $(a + b)^2 = a^2 + 2ab + b^2$, ikke $a^2 + b^2$.", `(${m} ${tegn} ${Math.abs(d)})^2 = ${m * m} + ${d * d} = ${m * m + d * d}`);
        tall(m * m + m * d + d * d, "Glemte 2-tallet i dobbeltleddet $2ab$.", `(${m} ${tegn} ${Math.abs(d)})^2 = ${m * m} ${tegn} ${Math.abs(m * d)} + ${d * d} = ${m * m + m * d + d * d}`);
        tall(m * m - d * d, "Brukte konjugatsetningen. Her er begge faktorene like, så det er en kvadratsetning.", `(${m} ${tegn} ${Math.abs(d)})^2 = ${m * m} - ${d * d} = ${m * m - d * d}`);
      } else {
        tall(m * m + d * d, "Fortegnsfeil. $(a - b)(a + b) = a^2 - b^2$.", `(${m} - ${d})(${m} + ${d}) = ${m * m} + ${d * d} = ${m * m + d * d}`);
        if (d !== 1) tall(m * m - d, "Glemte å kvadrere det andre tallet.", `(${m} - ${d})(${m} + ${d}) = ${m * m} - ${d} = ${m * m - d}`);
        tall(m * m - 2 * m * d + d * d, "Brukte andre kvadratsetning. Faktorene er ulike, så det er konjugatsetningen.", `(${m} - ${d})(${m} + ${d}) = ${m * m} - ${2 * m * d} + ${d * d} = ${m * m - 2 * m * d + d * d}`);
      }
      return ut;
    }
    const { a, b } = o, ax = `${koef(a)}x`;
    if (o.variant === "baklengs") {
      const polynom = texPoly(o.p);
      const form = (t, f, hva) => ut.push({ svar: tex(t), hva, steg: [tex(`${polynom} = ${t}`)], nokkel: nokkelUttrykk(f) });
      const pluss = [`(${ax} + ${b})^2`, (x) => (a * x + b) ** 2], minus = [`(${ax} - ${b})^2`, (x) => (a * x - b) ** 2], konj = [`(${ax} + ${b})(${ax} - ${b})`, (x) => (a * x) ** 2 - b * b];
      if (o.type === "pluss") { form(...minus, "Fortegnsfeil. Midtleddet er positivt, så det er $(a + b)^2$."); form(...konj, "Brukte konjugatsetningen. Midtleddet viser at det er en kvadratsetning."); }
      if (o.type === "minus") { form(...pluss, "Fortegnsfeil. Midtleddet er negativt, så det er $(a - b)^2$."); form(...konj, "Brukte konjugatsetningen. Midtleddet viser at det er en kvadratsetning."); }
      if (o.type === "konjugat") { form(...minus, "Uttrykket har ikke midtledd, så det er konjugatsetningen: $(a + b)(a - b)$."); form(...pluss, "Uttrykket har ikke midtledd, og $(a + b)^2$ gir et positivt konstantledd."); }
      if (b > 1 && o.type !== "konjugat") form(`(${ax} ${o.type === "minus" ? "-" : "+"} ${b * b})^2`, (x) => (a * x + (o.type === "minus" ? -1 : 1) * b * b) ** 2, "Tok ikke kvadratroten av konstantleddet.");
      return ut;
    }
    const poly = (p, hva) => ut.push({ svar: tex(texPoly(p)), hva, steg: [tex(`${o.uttrykk} = ${texPoly(p)}`)], nokkel: nokkelUttrykk((x) => verdi(p, x)) });
    if (o.variant === "pluss") {
      poly([b * b, 0, a * a], "Glemte dobbeltleddet. $(a + b)^2 = a^2 + 2ab + b^2$, ikke $a^2 + b^2$.");
      poly([b * b, a * b, a * a], "Glemte 2-tallet i dobbeltleddet $2ab$.");
      if (a !== 1) poly([b * b, 2 * a * b, a], `Kvadrerte ikke tallet foran $x$. $(${a}x)^2 = ${a * a}x^2$.`);
      else if (b !== 1) poly([b, 2 * b, 1], "Kvadrerte ikke konstantleddet.");
    } else if (o.variant === "minus") {
      poly([-b * b, 0, a * a], "Glemte dobbeltleddet. $(a - b)^2 = a^2 - 2ab + b^2$, ikke $a^2 - b^2$.");
      poly([-b * b, -2 * a * b, a * a], "Fortegnsfeil på siste ledd. $(-b)^2 = +b^2$.");
      poly([b * b, -a * b, a * a], "Glemte 2-tallet i dobbeltleddet $2ab$.");
    } else {
      poly([b * b, 0, a * a], "Fortegnsfeil. $(a + b)(a - b) = a^2 - b^2$.");
      poly([b * b, -2 * a * b, a * a], "Brukte andre kvadratsetning. Faktorene er ulike, så det er konjugatsetningen.");
      if (a !== 1) poly([-b * b, 0, a], `Kvadrerte ikke tallet foran $x$. $(${a}x)^2 = ${a * a}x^2$.`);
      else if (b !== 1) poly([-b, 0, 1], "Kvadrerte ikke konstantleddet.");
    }
    return ut;
  },
  kontroller({ data: o }) {
    if (o.variant === "hode") return o.verdi === o.kontroll ? [] : ["hoderegningen stemmer ikke"];
    return likeFunksjoner((x) => verdi(o.p, x), o.f) ? [] : ["polynomet stemmer ikke"];
  },
};
