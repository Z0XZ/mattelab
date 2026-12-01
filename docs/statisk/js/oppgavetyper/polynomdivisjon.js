// Oppgavetype: polynomdivisjon.
// Del med (x − a), med og uten rest, og faktoriser et tredjegradspolynom når ett nullpunkt er gitt.
// Oppgavene lages baklengs: Vi velger kvotienten og resten først.

import { tex, texPoly, faktor, gang, fraRotter, verdi, ikkeNull, ulike, likeFunksjoner } from "./hjelp.js";

const VARIANTER = [
  { verdi: "andregrad", tekst: "Andregradspolynom, uten rest" },
  { verdi: "utenRest", tekst: "Tredjegradspolynom, uten rest" },
  { verdi: "medRest", tekst: "Med rest" },
  { verdi: "faktoriser", tekst: "Faktoriser når ett nullpunkt er gitt" },
];

export function lagOppgave(variant, r) {
  const o = { variant };
  if (variant === "faktoriser") {
    o.rotter = ulike(r, -5, 5, 3).sort((u, v) => u - v);
    o.gitt = r.velg(o.rotter);
    o.p = fraRotter(1, o.rotter);
    o.svarTex = o.rotter.map((t) => faktor(t)).join("");
    const rest = o.rotter.filter((t) => t !== o.gitt);
    o.losning = [
      `$P(${o.gitt}) = 0$, så $${faktor(o.gitt)}$ er en faktor.`,
      `$(${texPoly(o.p)}) : ${faktor(o.gitt)} = ${texPoly(fraRotter(1, rest))}$`,
      `$${texPoly(fraRotter(1, rest))} = ${rest.map((t) => faktor(t)).join("")}$, så $P(x) = ${o.svarTex}$.`,
    ];
    return o;
  }
  o.a = ikkeNull(r, -4, 4);
  o.kvotient = variant === "andregrad" ? [r.heltall(-6, 6), 1] : [r.heltall(-6, 6), r.heltall(-6, 6), 1];
  o.rest = variant === "medRest" ? ikkeNull(r, -9, 9) : 0;
  o.p = gang(o.kvotient, [-o.a, 1]);
  o.p[0] += o.rest;
  const q = texPoly(o.kvotient);
  o.svarTex = o.rest === 0 ? q : `${q} ${o.rest < 0 ? "-" : "+"} \\dfrac{${Math.abs(o.rest)}}{${texPoly([-o.a, 1])}}`;
  o.uttrykk = `(${texPoly(o.p)}) : (${texPoly([-o.a, 1])})`;
  o.losning = [`$${o.uttrykk} = ${q}$` + (o.rest ? ` med rest $${o.rest}$.` : "."), `Kontroll: $(${q})(${texPoly([-o.a, 1])})${o.rest ? ` ${o.rest < 0 ? "-" : "+"} ${Math.abs(o.rest)}` : ""} = ${texPoly(o.p)}$`];
  return o;
}

export default {
  id: "polynomdivisjon",
  tittel: "Polynomdivisjon",
  beskrivelse: "Del polynomer med (x − a), med og uten rest, og faktoriser tredjegradspolynomer.",
  fag: ["1T"],
  tema: ["algebra", "funksjoner"],
  ressurser: ["polynomdivisjon", "rasjonale-funksjoner-og-polynomdivisjon"],
  samles: true,
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["andregrad", "utenRest", "medRest"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    if (o.variant === "faktoriser") {
      return {
        tekst: `Vis at $x = ${o.gitt}$ er et nullpunkt for $P(x) = ${texPoly(o.p)}$. Faktoriser $P(x)$ så langt som mulig.`,
        svar: tex(`P(x) = ${o.svarTex}`), losning: o.losning, plass: 4, data: o,
      };
    }
    return {
      instruks: "Utfør polynomdivisjonen.", tekst: `Utfør polynomdivisjonen $${o.uttrykk}$.`, kort: tex(o.uttrykk),
      svar: tex(o.svarTex), losning: o.losning, plass: 3, data: o,
    };
  },
  sprint: ["andregrad", "utenRest"],
  fasit: ({ data: o }) => (o.variant === "andregrad" || o.variant === "utenRest"
    ? { type: "uttrykk", f: (v) => verdi(o.kvotient, v.x), form: "utvidet", tekst: texPoly(o.kvotient) } : null),
  kontroller({ data: o }) {
    if (o.variant === "faktoriser") {
      return verdi(o.p, o.gitt) === 0 && likeFunksjoner((x) => verdi(o.p, x), (x) => o.rotter.reduce((s, t) => s * (x - t), 1)) ? [] : ["faktoriseringen stemmer ikke"];
    }
    const f = (x) => verdi(o.p, x) / (x - o.a), g = (x) => verdi(o.kvotient, x) + o.rest / (x - o.a);
    return likeFunksjoner(f, g) ? [] : ["divisjonen stemmer ikke"];
  },
};
