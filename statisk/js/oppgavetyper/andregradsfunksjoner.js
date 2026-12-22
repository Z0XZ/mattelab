// Oppgavetype: andregradsfunksjoner.
// Symmetrilinje og topp- eller bunnpunkt, nullpunkter og skjæring med y-aksen,
// og funksjonsuttrykket fra toppunkt eller nullpunkter og ett punkt til.
// Oppgavene lages fra toppunktformen a(x − h)² + k eller nullpunktsformen a(x − r1)(x − r2).

import { tex, koef, texPoly, faktor, fraRotter, verdi, ikkeNull, ulike, likeFunksjoner, nokkelUttrykk } from "./hjelp.js";

const tekstNokkel = (t) => "s:" + String(t).replace(/\s/g, "");

const VARIANTER = [
  { verdi: "toppunkt", tekst: "Symmetrilinje og topp- eller bunnpunkt" },
  { verdi: "nullpunkter", tekst: "Nullpunkter og skjæring med y-aksen" },
  { verdi: "fraToppunkt", tekst: "Finn uttrykket fra toppunkt og et punkt" },
  { verdi: "fraNullpunkter", tekst: "Finn uttrykket fra nullpunkter og et punkt" },
];

/** Fasit for nullpunktene og skjæringen med y-aksen: «nullpunkter x = 1 og x = 5, skjærer y-aksen i (0, -5)». */
export const nullFasit = (r1, r2, c, punkt = [0, c]) => ({ type: "deler", hjelp: "Skriv for eksempel: nullpunkter x = 1 og x = 5, skjærer y-aksen i (0, -5).",
  deler: [{ navn: "Nullpunktene", ord: ["nullpunkt"], fasit: { type: "tall", verdier: [r1, r2], flere: true } },
    { navn: "Skjæringen med y-aksen", ord: ["y-aksen", "skjær"], fasit: { type: "vektor", punkt: true, verdier: punkt } }],
  tekst: `nullpunkter x = ${r1} og x = ${r2}, skjærer y-aksen i (${punkt[0]}, ${punkt[1]})` });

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
  /**
   * Fasit: topp- eller bunnpunktet som punkt, og uttrykket når det skal finnes. Nullpunktene og skjæringen med
   * y-aksen er to svar i én oppgave, så den varianten har ingen automatisk fasit.
   */
  fasit({ data: o }) {
    if (o.variant === "toppunkt") return { type: "vektor", verdier: [o.h, o.k], punkt: true, tekst: `(${o.h}, ${o.k})` };
    if (o.variant === "nullpunkter") return nullFasit(o.r1, o.r2, o.p[0]);
    return { type: "uttrykk", f: (v) => o.f(v.x), tekst: texPoly(o.p).replace(/[{}]/g, "") };
  },
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [];
    const legg = (svar, hva, steg, nokkel) => ut.push({ svar, hva, steg, nokkel: nokkel || tekstNokkel(svar) });
    if (o.variant === "toppunkt") {
      const punkt = (h, navn) => `Symmetrilinje $x = ${h}$. ${navn} $(${h}, ${o.f(h)})$.`;
      const b = o.p[1], a2 = 2 * o.a;
      // Feil punkt: nøkkelen er punktet, så det kjennes igjen når eleven skriver (x, y)
      if (o.h !== 0) {
        legg(punkt(-o.h, o.navn), "Glemte minustegnet i $x = -\\dfrac{b}{2a}$.", [`$x = \\dfrac{${b}}{${a2}} = ${-o.h}$`, `$f(${-o.h}) = ${o.f(-o.h)}$`], `vektor:${-o.h};${o.f(-o.h)}`);
        legg(punkt(2 * o.h, o.navn), "Delte på $a$ i stedet for $2a$.", [`$x = -\\dfrac{${b}}{${o.a}} = ${2 * o.h}$`, `$f(${2 * o.h}) = ${o.f(2 * o.h)}$`], `vektor:${2 * o.h};${o.f(2 * o.h)}`);
      }
      legg(punkt(o.h, o.navn === "Bunnpunkt" ? "Toppunkt" : "Bunnpunkt"), `Valgte feil type punkt. Når $a ${o.a > 0 ? "> 0" : "< 0"}$, har grafen ${o.navn.toLowerCase()}.`, [`$x = ${o.h}$ og $f(${o.h}) = ${o.k}$`, `Siden $a ${o.a > 0 ? "> 0" : "< 0"}$, er det et ${o.navn === "Bunnpunkt" ? "toppunkt" : "bunnpunkt"}.`]);
    } else if (o.variant === "nullpunkter") {
      const tekst = (s1, s2, y) => `Nullpunkter $x = ${Math.min(s1, s2)}$ og $x = ${Math.max(s1, s2)}$. Skjærer $y$-aksen i $(0, ${y})$.`;
      // Med symmetriske nullpunkter (−r og r) gir fortegnsfeilen det riktige svaret
      if (o.r1 + o.r2 !== 0) { legg(tekst(-o.r1, -o.r2, o.p[0]), "Fortegnsfeil i nullpunktene. Faktoren $(x - r)$ gir $x = r$.", [`$${koef(o.a)}${faktor(-o.r1)}${faktor(-o.r2)} = 0$`]); ut[ut.length - 1].som = nullFasit(-o.r2, -o.r1, o.p[0]); }
      if (o.a !== 1 && o.p[0] !== 0 && o.p[0] % o.a === 0) { legg(tekst(o.r1, o.r2, o.p[0] / o.a), "Delte konstantleddet på $a$. Skjæringen med $y$-aksen er $f(0)$, som er konstantleddet.", [`$f(0) = \\dfrac{${o.p[0]}}{${o.a}}$`]); ut[ut.length - 1].som = nullFasit(o.r1, o.r2, o.p[0] / o.a); }
      if (o.p[0] !== 0) { legg(`Nullpunkter $x = ${o.r1}$ og $x = ${o.r2}$. Skjærer $y$-aksen i $(${o.p[0]}, 0)$.`, "Byttet koordinatene. Punktet på $y$-aksen har $x = 0$.", [`$f(0) = ${o.p[0]}$`]); ut[ut.length - 1].som = nullFasit(o.r1, o.r2, 0, [o.p[0], 0]); }
    } else if (o.variant === "fraToppunkt") {
      const [x0, y0] = o.punkt, form = (a, h) => `f(x) = ${texPoly([a * h * h + o.k, -2 * a * h, a])}`;
      const legg2 = (a, h, hva, steg) => { if (Number.isInteger(a) && a !== 0) legg(tex(form(a, h)), hva, steg, nokkelUttrykk((x) => a * (x - h) ** 2 + o.k)); };
      if (x0 + o.h !== 0 && o.h !== 0) legg2((y0 - o.k) / (x0 + o.h) ** 2, -o.h, "Fortegnsfeil i parentesen. Toppunktet $(h, k)$ gir $(x - h)^2$.", [`$f(x) = a${faktor(-o.h)}^2${o.k === 0 ? "" : ` ${o.k < 0 ? "-" : "+"} ${Math.abs(o.k)}`}$`]);
      if (o.k !== 0) { const a = y0 / (x0 - o.h) ** 2; if (Number.isInteger(a) && a !== 0) legg(tex(`f(x) = ${texPoly(fraRotter(a, [o.h, o.h]))}`), "Glemte $k$ da du satte inn punktet.", [`$${y0} = a \\cdot (${x0} - ${o.h < 0 ? `(${o.h})` : o.h})^2$`], nokkelUttrykk((x) => a * (x - o.h) ** 2)); }
      legg2(-o.a, o.h, "Fortegnsfeil da du løste for $a$.", [`$a = ${-o.a}$`]);
    } else {
      const [x0, y0] = o.punkt;
      const form = (a, r1, r2) => tex(`f(x) = ${texPoly(fraRotter(a, [r1, r2]))}`);
      if (o.a !== 1) legg(form(1, o.r1, o.r2), "Glemte å finne $a$. Punktet bestemmer tallet foran.", [`$f(x) = ${faktor(o.r1)}${faktor(o.r2)}$`], nokkelUttrykk((x) => (x - o.r1) * (x - o.r2)));
      const d = (x0 + o.r1) * (x0 + o.r2);
      if (d !== 0 && Number.isInteger(y0 / d) && y0 / d !== 0) legg(form(y0 / d, -o.r1, -o.r2), "Fortegnsfeil i faktorene. Nullpunktet $x = r$ gir faktoren $(x - r)$.", [`$f(x) = a${faktor(-o.r1)}${faktor(-o.r2)}$`], nokkelUttrykk((x) => (y0 / d) * (x + o.r1) * (x + o.r2)));
      legg(form(-o.a, o.r1, o.r2), "Fortegnsfeil da du løste for $a$.", [`$a = ${-o.a}$`], nokkelUttrykk((x) => -o.a * (x - o.r1) * (x - o.r2)));
    }
    // Feilsvar som har samme verdi som det riktige, siles bort her (nullpunktvarianten har ingen automatisk fasit)
    const rett = nokkelUttrykk(o.f);
    return ut.filter((f) => f.nokkel !== rett);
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
