// Oppgavetype: andregradsfunksjoner.
// Symmetrilinje og topp- eller bunnpunkt, nullpunkter og skjæring med y-aksen,
// og funksjonsuttrykket fra toppunkt eller nullpunkter og ett punkt til.
// Oppgavene lages fra toppunktformen a(x − h)² + k eller nullpunktsformen a(x − r1)(x − r2).

import { tex, koef, texPoly, faktor, fraRotter, verdi, ikkeNull, ulike, likeFunksjoner } from "./hjelp.js";

const VARIANTER = [
  { verdi: "toppunkt", tekst: "Symmetrilinje og topp- eller bunnpunkt" },
  { verdi: "nullpunkter", tekst: "Nullpunkter og skjæring med y-aksen" },
  { verdi: "fraToppunkt", tekst: "Finn uttrykket fra toppunkt og et punkt" },
  { verdi: "fraNullpunkter", tekst: "Finn uttrykket fra nullpunkter og et punkt" },
];

export function lagOppgave(variant, r) {
  const o = { variant };
  if (variant === "toppunkt" || variant === "fraToppunkt") {
    o.a = ikkeNull(r, -3, 3); o.h = r.heltall(-5, 5); o.k = r.heltall(-9, 9);
    o.p = [o.a * o.h * o.h + o.k, -2 * o.a * o.h, o.a];
    o.f = (x) => o.a * (x - o.h) ** 2 + o.k;
    o.navn = o.a > 0 ? "Bunnpunkt" : "Toppunkt";
    if (variant === "fraToppunkt") {
      const d = ikkeNull(r, -3, 3);
      o.punkt = [o.h + d, o.a * d * d + o.k];
    }
  } else {
    o.a = r.velg([1, 1, -1, 2, -2]);
    [o.r1, o.r2] = ulike(r, -6, 6, 2).sort((u, v) => u - v);
    o.p = fraRotter(o.a, [o.r1, o.r2]);
    o.f = (x) => o.a * (x - o.r1) * (x - o.r2);
    if (variant === "fraNullpunkter") {
      let x;
      do x = r.heltall(-6, 6); while (x === o.r1 || x === o.r2);
      o.punkt = [x, o.f(x)];
    }
  }
  return o;
}

export function tekster(o) {
  const f = `f(x) = ${texPoly(o.p)}`;
  switch (o.variant) {
    case "toppunkt": return {
      tekst: `Finn symmetrilinja og topp- eller bunnpunktet til $${f}$.`,
      svar: `Symmetrilinje $x = ${o.h}$. ${o.navn} $(${o.h}, ${o.k})$.`,
      losning: [`$x = -\\dfrac{b}{2a} = -\\dfrac{${o.p[1]}}{${2 * o.a}} = ${o.h}$`, `$f(${o.h}) = ${o.k}$. Siden $a ${o.a > 0 ? "> 0" : "< 0"}$, er det et ${o.navn.toLowerCase()}.`],
    };
    case "nullpunkter": return {
      tekst: `Finn nullpunktene og skjæringspunktet med $y$-aksen for $${f}$.`,
      svar: `Nullpunkter $x = ${o.r1}$ og $x = ${o.r2}$. Skjærer $y$-aksen i $(0, ${o.p[0]})$.`,
      losning: [`$${texPoly(o.p)} = 0$ gir $x = ${o.r1}$ eller $x = ${o.r2}$.`, `$f(0) = ${o.p[0]}$`],
    };
    case "fraToppunkt": return {
      tekst: `En andregradsfunksjon har ${o.navn.toLowerCase()} i $(${o.h}, ${o.k})$, og grafen går gjennom $(${o.punkt[0]}, ${o.punkt[1]})$. Finn $f(x)$.`,
      svar: tex(f),
      losning: [`$f(x) = a${faktor(o.h)}^2${o.k === 0 ? "" : ` ${o.k < 0 ? "-" : "+"} ${Math.abs(o.k)}`}$`, `Sett inn punktet: $a = ${o.a}$.`, tex(f)],
    };
    default: return {
      tekst: `En andregradsfunksjon har nullpunktene $x = ${o.r1}$ og $x = ${o.r2}$, og grafen går gjennom $(${o.punkt[0]}, ${o.punkt[1]})$. Finn $f(x)$.`,
      svar: tex(f),
      losning: [`$f(x) = a${faktor(o.r1)}${faktor(o.r2)}$`, `Sett inn punktet: $a = ${o.a}$.`, tex(`f(x) = ${koef(o.a)}${faktor(o.r1)}${faktor(o.r2)} = ${texPoly(o.p)}`)],
    };
  }
}

export default {
  id: "andregradsfunksjoner",
  tittel: "Andregradsfunksjoner",
  beskrivelse: "Finn symmetrilinje, topp- eller bunnpunkt og nullpunkter, og lag funksjonsuttrykket fra punkter.",
  fag: ["1T"],
  tema: ["funksjoner"],
  ressurser: ["andregradsfunksjonen", "andregradsfunksjoner"],
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["toppunkt", "nullpunkter"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    return { ...tekster(o), plass: o.variant.startsWith("fra") ? 4 : 3, data: o };
  },
  kontroller({ data: o }) {
    const feil = [];
    if (!likeFunksjoner((x) => verdi(o.p, x), o.f)) feil.push("polynomet stemmer ikke");
    if (o.h !== undefined && o.p[1] !== -2 * o.a * o.h) feil.push("symmetrilinja stemmer ikke");
    if (o.r1 !== undefined && (o.f(o.r1) !== 0 || o.f(o.r2) !== 0)) feil.push("nullpunktene stemmer ikke");
    if (o.punkt && verdi(o.p, o.punkt[0]) !== o.punkt[1]) feil.push("punktet ligger ikke på grafen");
    return feil;
  },
};
