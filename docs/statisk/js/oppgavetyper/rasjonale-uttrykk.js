// Oppgavetype: rasjonale uttrykk.
// Forkort brøker med polynomer, og trekk sammen to brøker med x i nevneren.
// Oppgavene lages baklengs fra faktorene.

import { tex, koef, pm, lin, texPoly, faktor, fraRotter, verdi, ggd, ikkeNull, ulike, likeFunksjoner } from "./hjelp.js";

const VARIANTER = [
  { verdi: "forkort", tekst: "Forkort" },
  { verdi: "sammen", tekst: "Trekk sammen til én brøk" },
];

export function lagOppgave(variant, r) {
  const o = { variant };
  if (variant === "forkort") {
    const [r1, r2] = ulike(r, -6, 6, 2);
    const k = r.velg([1, 1, 2, 3]), m = r.velg([1, 1, 2, 3]);
    o.teller = fraRotter(k, [r1, r2]);
    o.nevner = fraRotter(m, [r1]);
    const g = ggd(k, m), kk = k / g, mm = m / g;
    const del = r2 === 0 ? "x" : `x${pm(-r2)}`;
    o.svarTex = mm === 1 ? (kk === 1 ? del : `${kk}${faktor(r2)}`) : `\\dfrac{${kk === 1 ? del : `${kk}${faktor(r2)}`}}{${mm}}`;
    o.uttrykk = `\\dfrac{${texPoly(o.teller)}}{${texPoly(o.nevner)}}`;
    o.f = (x) => verdi(o.teller, x) / verdi(o.nevner, x);
    o.g = (x) => (k * (x - r2)) / m;
    o.losning = [`$\\dfrac{${koef(k)}${faktor(r1)}${faktor(r2)}}{${koef(m)}${faktor(r1)}} = ${o.svarTex}$, når $x \\neq ${r1}$.`];
    return o;
  }
  const [p, q] = ulike(r, -5, 5, 2);
  const a = ikkeNull(r, -5, 5), b = ikkeNull(r, -5, 5);
  // a/(x − p) + b/(x − q) = ((a + b)x − (aq + bp)) / ((x − p)(x − q))
  const brok = (t, s, forst) => `${t < 0 ? "-" : forst ? "" : "+"} \\dfrac{${Math.abs(t)}}{${lin(1, -s)}}`;
  o.uttrykk = `${brok(a, p, true)} ${brok(b, q, false)}`;
  o.tellerP = [-(a * q + b * p), a + b];
  o.svarTex = `\\dfrac{${texPoly(o.tellerP)}}{${faktor(p)}${faktor(q)}}`;
  o.f = (x) => a / (x - p) + b / (x - q);
  o.g = (x) => verdi(o.tellerP, x) / ((x - p) * (x - q));
  o.losning = [
    `Fellesnevner $${faktor(p)}${faktor(q)}$.`,
    `$\\dfrac{${a}${faktor(q)} ${b < 0 ? "-" : "+"} ${Math.abs(b)}${faktor(p)}}{${faktor(p)}${faktor(q)}} = ${o.svarTex}$`,
  ];
  return o;
}

export default {
  id: "rasjonale-uttrykk",
  tittel: "Rasjonale uttrykk",
  beskrivelse: "Forkort brøker med polynomer, og trekk sammen brøker med x i nevneren.",
  fag: ["1T"],
  tema: ["algebra"],
  ressurser: ["rasjonale-funksjoner-og-polynomdivisjon", "faktorisering"],
  samles: true,
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["forkort"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    const instruks = o.variant === "forkort" ? "Forkort." : "Trekk sammen til én brøk.";
    return {
      instruks, tekst: `${instruks.replace(".", "")}: $${o.uttrykk}$.`, kort: tex(o.uttrykk), svar: tex(o.svarTex),
      losning: o.losning, plass: 2, data: o,
    };
  },
  kontroller: ({ data: o }) => (likeFunksjoner(o.f, o.g) ? [] : ["omformingen stemmer ikke"]),
};
