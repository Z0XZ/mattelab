// Oppgavetype: andregradsulikheter.
// Løs a(x − r1)(x − r2) > 0 (eller ≥, <, ≤), på faktorisert form, på standardform,
// eller med et tall på høyre side. Svaret står både som ulikhet og med intervaller.

import { tex, koef, texPoly, faktor, fraRotter, ulike } from "./hjelp.js";

const VARIANTER = [
  { verdi: "faktorisert", tekst: "Faktorisert form" },
  { verdi: "standard", tekst: "Standardform, 0 på høyre side" },
  { verdi: "flytt", tekst: "Tall på høyre side" },
];

const TEGN = { ">": ">", "≥": "\\geq", "<": "<", "≤": "\\leq" };

export function lagOppgave(variant, r) {
  const o = { variant };
  o.a = variant === "faktorisert" ? r.velg([1, 1, 2, -1]) : r.velg([1, 1, 1, -1, 2]);
  [o.r1, o.r2] = ulike(r, -6, 6, 2).sort((u, v) => u - v);
  o.tegn = r.velg(Object.keys(TEGN));
  o.p = fraRotter(o.a, [o.r1, o.r2]);
  const t = TEGN[o.tegn];
  if (variant === "faktorisert") o.ulikhet = `${koef(o.a)}${faktor(o.r1)}${faktor(o.r2)} ${t} 0`;
  else if (variant === "standard") o.ulikhet = `${texPoly(o.p)} ${t} 0`;
  else {
    // Flytt konstantleddet over: ax² + bx ⋚ −c
    o.ulikhet = `${texPoly([0, o.p[1], o.p[2]])} ${t} ${-o.p[0]}`;
  }
  const streng = o.tegn === ">" || o.tegn === "<";
  // Uttrykket er positivt utenfor nullpunktene når a > 0
  o.utenfor = (o.a > 0) === (o.tegn === ">" || o.tegn === "≥");
  const [lt, gt] = streng ? ["<", ">"] : ["\\leq", "\\geq"];
  // Åpne endepunkter med ⟨ ⟩, lukkede med [ ]
  const [v, h] = streng ? ["\\langle", "\\rangle"] : ["[", "]"];
  if (o.utenfor) {
    o.svarTex = `x ${lt} ${o.r1} \\lor x ${gt} ${o.r2}`;
    o.intervall = `x \\in \\langle \\leftarrow, ${o.r1} ${h} \\cup ${v} ${o.r2}, \\rightarrow \\rangle`;
  } else {
    o.svarTex = `${o.r1} ${lt} x ${lt} ${o.r2}`;
    o.intervall = `x \\in ${v} ${o.r1}, ${o.r2} ${h}`;
  }
  o.oppfylt = (x) => {
    const y = o.a * (x - o.r1) * (x - o.r2);
    return { ">": y > 0, "≥": y >= 0, "<": y < 0, "≤": y <= 0 }[o.tegn];
  };
  o.iSvaret = (x) => (o.utenfor
    ? (streng ? x < o.r1 || x > o.r2 : x <= o.r1 || x >= o.r2)
    : (streng ? x > o.r1 && x < o.r2 : x >= o.r1 && x <= o.r2));
  o.losning = [
    variant === "faktorisert" ? `Nullpunktene er $x = ${o.r1}$ og $x = ${o.r2}$.`
      : `Skriv på formen $${koef(o.a)}${faktor(o.r1)}${faktor(o.r2)} ${t} 0$. Nullpunktene er $x = ${o.r1}$ og $x = ${o.r2}$.`,
    `Fortegnslinja: uttrykket er ${o.a > 0 ? "positivt" : "negativt"} utenfor nullpunktene og ${o.a > 0 ? "negativt" : "positivt"} mellom dem.`,
  ];
  return o;
}

export default {
  id: "andregradsulikheter",
  tittel: "Andregradsulikheter",
  beskrivelse: "Løs andregradsulikheter med fortegnslinje. Svar som ulikhet og med intervaller.",
  fag: ["1T"],
  tema: ["likninger"],
  ressurser: ["andregradsulikheter", "likningssystemer-og-ulikheter"],
  samles: true,
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["faktorisert", "standard"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    const svar = `$${o.svarTex}$, altså $${o.intervall}$`;
    return { instruks: "Løs ulikhetene.", tekst: `Løs ulikheten $${o.ulikhet}$.`, kort: tex(o.ulikhet), svar, losning: [...o.losning, svar], plass: 3, data: o };
  },
  kontroller({ data: o }) {
    for (let x = -10; x <= 10; x += 0.25) if (o.oppfylt(x) !== o.iSvaret(x)) return [`svaret stemmer ikke i x = ${x}: ${o.ulikhet}`];
    return [];
  },
};
