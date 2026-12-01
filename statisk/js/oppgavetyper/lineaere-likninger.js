// Oppgavetype: lineære likninger.
// Fra ax + b = c til likninger med parenteser og brøker. Løsningen velges først,
// så den er alltid et heltall.

import { tex, koef, pm, lin, ikkeNull } from "./hjelp.js";

const VARIANTER = [
  { verdi: "enkel", tekst: "ax + b = c" },
  { verdi: "beggeSider", tekst: "x på begge sider" },
  { verdi: "parentes", tekst: "Med parenteser" },
  { verdi: "brok", tekst: "Med brøker" },
];

const lcm = (a, b) => { let m = a; while (m % b) m += a; return m; };

export function lagOppgave(variant, r) {
  const o = { variant };
  let s;
  if (variant === "enkel") {
    s = r.heltall(-9, 9);
    // Tallet foran x er aldri ±1, så det blir alltid to steg
    const a = ikkeNull(r, -9, 9), b = ikkeNull(r, -12, 12);
    const aa = Math.abs(a) === 1 ? a * r.heltall(2, 9) : a;
    o.uttrykk = `${lin(aa, b)} = ${aa * s + b}`;
    o.v = (x) => aa * x + b; o.h = () => aa * s + b;
  } else if (variant === "beggeSider") {
    s = r.heltall(-9, 9);
    let a, c;
    do { a = ikkeNull(r, -6, 9); c = ikkeNull(r, -6, 9); } while (a === c);
    const b = r.heltall(-12, 12), d = (a - c) * s + b;
    o.uttrykk = `${lin(a, b)} = ${lin(c, d)}`;
    o.v = (x) => a * x + b; o.h = (x) => c * x + d;
  } else if (variant === "parentes") {
    s = r.heltall(-8, 8);
    let a, d;
    do { a = ikkeNull(r, -5, 6); d = ikkeNull(r, -5, 6); } while (a === d);
    const b = ikkeNull(r, -6, 6), e = ikkeNull(r, -6, 6);
    const c = d * (s + e) - a * (s + b);
    o.uttrykk = `${koef(a)}(x${pm(b)})${pm(c)} = ${koef(d)}(x${pm(e)})`;
    o.v = (x) => a * (x + b) + c; o.h = (x) => d * (x + e);
  } else {
    let p, t;
    do { p = r.heltall(2, 6); t = r.heltall(2, 6); } while (p === t);
    s = lcm(p, t) * ikkeNull(r, -3, 3);
    const q = r.heltall(-9, 9), u = s / p + q - s / t;
    o.uttrykk = `\\dfrac{x}{${p}}${pm(q)} = \\dfrac{x}{${t}}${pm(u)}`;
    o.v = (x) => x / p + q; o.h = (x) => x / t + u;
    o.fellesnevner = lcm(p, t);
  }
  o.s = s;
  return o;
}

export default {
  id: "lineaere-likninger",
  tittel: "Lineære likninger",
  beskrivelse: "Løs likninger av første grad, med x på begge sider, parenteser og brøker.",
  fag: ["1T"],
  tema: ["likninger"],
  ressurser: ["likningssett"],
  samles: true,
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["beggeSider", "parentes", "brok"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    const losning = [];
    if (o.fellesnevner) losning.push(`Gang begge sider med fellesnevneren $${o.fellesnevner}$.`);
    else if (o.variant === "parentes") losning.push("Løs opp parentesene først.");
    losning.push("Samle $x$-leddene på én side og tallene på den andre.", tex(`x = ${o.s}`));
    return { instruks: "Løs likningene.", tekst: `Løs likningen $${o.uttrykk}$.`, kort: tex(o.uttrykk), svar: tex(`x = ${o.s}`), losning, plass: 2, data: o };
  },
  sprint: true,
  fasit: ({ data: o }) => ({ type: "tall", verdier: [o.s], tekst: `x = ${o.s}` }),
  kontroller({ data: o }) {
    const feil = [];
    if (Math.abs(o.v(o.s) - o.h(o.s)) > 1e-9) feil.push("løsningen stemmer ikke");
    if (Math.abs(o.v(o.s + 1) - o.h(o.s + 1)) < 1e-9) feil.push("likningen har ikke én løsning");
    return feil;
  },
};
