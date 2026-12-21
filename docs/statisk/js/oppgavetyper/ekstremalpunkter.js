// Oppgavetype: topp- og bunnpunkter med den deriverte.
// Tredjegradsfunksjoner med f′(x) = 3a(x − r1)(x − r2), der r1 og r2 er hele tall med r1 + r2 partall.
// Da blir alle koeffisientene og alle funksjonsverdiene hele tall.

import { tex, texPoly, fraRotter, verdi, deriver, ulike, faktor, koef, likeFunksjoner, nokkelTall, texDes } from "./hjelp.js";

const VARIANTER = [
  { verdi: "nullpunkter", tekst: "Finn der den deriverte er null" },
  { verdi: "punkter", tekst: "Finn topp- og bunnpunktet" },
  { verdi: "monotoni", tekst: "Når vokser og avtar funksjonen?" },
];

/** Fasit for topp- og bunnpunktet: «toppunkt (1, 3), bunnpunkt (3, -1)». */
export const punktFasit = (topp, bunn) => ({ type: "deler", hjelp: "Skriv for eksempel: toppunkt (1, 3), bunnpunkt (3, -1).",
  deler: [{ navn: "Toppunkt", ord: ["topp"], fasit: { type: "vektor", punkt: true, verdier: topp } }, { navn: "Bunnpunkt", ord: ["bunn"], fasit: { type: "vektor", punkt: true, verdier: bunn } }],
  tekst: `toppunkt (${topp[0]}, ${topp[1]}), bunnpunkt (${bunn[0]}, ${bunn[1]})` });

/** Fasit for hvor f vokser og avtar, når f′(x) = 3a(x − r1)(x − r2) med r1 < r2. */
export function monotoniFasit(a, r1, r2) {
  const ytre = [{ lo: -Infinity, loMed: false, hi: r1, hiMed: false }, { lo: r2, loMed: false, hi: Infinity, hiMed: false }];
  const indre = [{ lo: r1, loMed: false, hi: r2, hiMed: false }];
  const [v, av] = a > 0 ? [ytre, indre] : [indre, ytre];
  const t = (l) => (l.length === 2 ? `x < ${r1} eller x > ${r2}` : `${r1} < x < ${r2}`);
  return { type: "deler", hjelp: "Skriv for eksempel: vokser for x < 1 eller x > 3, avtar for 1 < x < 3.",
    deler: [{ navn: "Vokser", ord: ["vokser", "øker", "stiger"], fasit: { type: "ulikhet", intervaller: v } }, { navn: "Avtar", ord: ["avtar", "synker", "minker"], fasit: { type: "ulikhet", intervaller: av } }],
    tekst: `vokser for ${t(v)}, avtar for ${t(av)}` };
}

export function lagOppgave(variant, r) {
  const o = { variant };
  o.a = r.velg([1, -1]);
  do [o.r1, o.r2] = ulike(r, -4, 4, 2).sort((u, v) => u - v); while ((o.r1 + o.r2) % 2 !== 0);
  o.c = r.heltall(-5, 5);
  // f(x) = a x³ − (3a/2)(r1 + r2) x² + 3a r1 r2 x + c
  o.p = [o.c, 3 * o.a * o.r1 * o.r2, (-3 * o.a * (o.r1 + o.r2)) / 2, o.a];
  o.d = deriver(o.p);
  o.y1 = verdi(o.p, o.r1); o.y2 = verdi(o.p, o.r2);
  // Positiv a: toppunkt i den minste x-verdien. Negativ a: bunnpunkt der.
  o.topp = o.a > 0 ? [o.r1, o.y1] : [o.r2, o.y2];
  o.bunn = o.a > 0 ? [o.r2, o.y2] : [o.r1, o.y1];
  return o;
}

export function tekster(o) {
  const f = `f(x) = ${texPoly(o.p)}`;
  const fd = `f'(x) = ${texPoly(o.d)} = ${koef(3 * o.a)}${faktor(o.r1)}${faktor(o.r2)}`;
  switch (o.variant) {
    case "nullpunkter": return {
      instruks: "Finn $x$-verdiene der $f'(x) = 0$.", kort: tex(f),
      tekst: `Finn $x$-verdiene der $f'(x) = 0$ for $${f}$.`,
      svar: `$x = ${o.r1}$ og $x = ${o.r2}$`,
      losning: [tex(fd), `$f'(x) = 0$ gir $x = ${o.r1}$ eller $x = ${o.r2}$.`], plass: 3,
    };
    case "punkter": return {
      tekst: `Finn toppunktet og bunnpunktet til $${f}$.`,
      svar: `Toppunkt $(${o.topp[0]}, ${o.topp[1]})$, bunnpunkt $(${o.bunn[0]}, ${o.bunn[1]})$.`,
      losning: [tex(fd), `$f'(x) = 0$ gir $x = ${o.r1}$ eller $x = ${o.r2}$.`,
        `Fortegnet til $f'$ skifter fra ${o.a > 0 ? "+ til −" : "− til +"} i $x = ${o.r1}$ og fra ${o.a > 0 ? "− til +" : "+ til −"} i $x = ${o.r2}$.`,
        `$f(${o.r1}) = ${o.y1}$ og $f(${o.r2}) = ${o.y2}$.`,
        `Toppunkt $(${o.topp[0]}, ${o.topp[1]})$, bunnpunkt $(${o.bunn[0]}, ${o.bunn[1]})$.`], plass: 4,
    };
    default: {
      const vokser = o.a > 0 ? `$x < ${o.r1}$ og $x > ${o.r2}$` : `$${o.r1} < x < ${o.r2}$`;
      const avtar = o.a > 0 ? `$${o.r1} < x < ${o.r2}$` : `$x < ${o.r1}$ og $x > ${o.r2}$`;
      return {
        tekst: `Finn ut for hvilke $x$ funksjonen $${f}$ vokser, og for hvilke den avtar.`,
        svar: `Vokser for ${vokser}. Avtar for ${avtar}.`,
        losning: [tex(fd), `Fortegnslinja til $f'$ har nullpunkter i $x = ${o.r1}$ og $x = ${o.r2}$, og $f'(x) ${o.a > 0 ? ">" : "<"} 0$ når $x$ er stor.`, `$f$ vokser for ${vokser} og avtar for ${avtar}.`], plass: 4,
      };
    }
  }
}

export default {
  id: "ekstremalpunkter",
  tittel: "Topp- og bunnpunkter",
  beskrivelse: "Bruk den deriverte til å finne topp- og bunnpunkter og hvor en tredjegradsfunksjon vokser og avtar.",
  fag: ["1T", "R1"],
  tema: ["derivasjon"],
  ressurser: ["funksjon-og-derivert", "polynomfunksjoner"],
  samles: true,
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["nullpunkter", "punkter"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    return { ...tekster(o), data: o };
  },
  sprint: ["nullpunkter"],
  fasit({ data: o }) {
    if (o.variant === "nullpunkter") return { type: "tall", verdier: [o.r1, o.r2], flere: true, tekst: `x = ${o.r1} og x = ${o.r2}` };
    if (o.variant === "punkter") return punktFasit(o.topp, o.bunn);
    return monotoniFasit(o.a, o.r1, o.r2);
  },
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [], f = (x) => verdi(o.p, x);
    const legg = (svar, hva, steg, nokkel) => ut.push({ svar, hva, steg, nokkel: nokkel || "s:" + svar.replace(/\s/g, "") });
    const fd = `$f'(x) = ${texPoly(o.d)}$`;
    if (o.variant === "nullpunkter") {
      legg(`$x = ${-o.r2}$ og $x = ${-o.r1}$`, "Fortegnsfeil. Faktoren $(x - r)$ gir $x = r$.", [`$f'(x) = ${koef(3 * o.a)}${faktor(-o.r1)}${faktor(-o.r2)}$`], nokkelTall([-o.r1, -o.r2]));
      // Deriverte uten å gange med eksponenten: a x² + b x + c
      const [C, B, A] = [o.p[1], o.p[2], o.p[3]], D = B * B - 4 * A * C;
      if (D > 0) { const v = [(-B - Math.sqrt(D)) / (2 * A), (-B + Math.sqrt(D)) / (2 * A)].sort((s, t) => s - t), t = (x) => (Number.isInteger(x) ? String(x) : `${texDes(x, 2)}`); legg(`$x ${v.every(Number.isInteger) ? "=" : "\\approx"} ${t(v[0])}$ og $x ${v.every(Number.isInteger) ? "=" : "\\approx"} ${t(v[1])}$`, "Glemte å gange med eksponenten da du deriverte.", [`$f'(x) = ${texPoly([C, B, A])}$`], nokkelTall(v)); }
    } else if (o.variant === "punkter") {
      legg(`Toppunkt $(${o.bunn[0]}, ${o.bunn[1]})$, bunnpunkt $(${o.topp[0]}, ${o.topp[1]})$.`, "Byttet toppunkt og bunnpunkt. Sjekk fortegnet til $f'$ på hver side.", [fd, `$f(${o.r1}) = ${o.y1}$ og $f(${o.r2}) = ${o.y2}$.`]);
      ut[ut.length - 1].som = punktFasit(o.bunn, o.topp);
      legg(`Toppunkt $(${o.topp[0]}, 0)$, bunnpunkt $(${o.bunn[0]}, 0)$.`, "Brukte $f'(x) = 0$ som $y$-verdi. $y$-verdien er $f(x)$.", [fd, `$f'(${o.r1}) = 0$ og $f'(${o.r2}) = 0$.`]);
      ut[ut.length - 1].som = punktFasit([o.topp[0], 0], [o.bunn[0], 0]);
      legg(`Toppunkt $(${-o.topp[0]}, ${f(-o.topp[0])})$, bunnpunkt $(${-o.bunn[0]}, ${f(-o.bunn[0])})$.`, "Fortegnsfeil i nullpunktene til $f'$.", [`$f'(x) = ${koef(3 * o.a)}${faktor(-o.r1)}${faktor(-o.r2)}$`]);
      ut[ut.length - 1].som = punktFasit([-o.topp[0], f(-o.topp[0])], [-o.bunn[0], f(-o.bunn[0])]);
    } else {
      const ytre = `$x < ${o.r1}$ og $x > ${o.r2}$`, indre = `$${o.r1} < x < ${o.r2}$`;
      const [vokser, avtar] = o.a > 0 ? [ytre, indre] : [indre, ytre];
      legg(`Vokser for ${avtar}. Avtar for ${vokser}.`, "Byttet vokser og avtar. $f$ vokser der $f'(x) > 0$.", [fd]);
      ut[ut.length - 1].som = monotoniFasit(-o.a, o.r1, o.r2);
      const ytre2 = `$x < ${-o.r2}$ og $x > ${-o.r1}$`, indre2 = `$${-o.r2} < x < ${-o.r1}$`;
      // Med symmetriske nullpunkter (−r og r) gir fortegnsfeilen det riktige svaret
      if (o.r1 + o.r2 !== 0) {
        legg(`Vokser for ${o.a > 0 ? ytre2 : indre2}. Avtar for ${o.a > 0 ? indre2 : ytre2}.`, "Fortegnsfeil i nullpunktene til $f'$.", [`$f'(x) = ${koef(3 * o.a)}${faktor(-o.r1)}${faktor(-o.r2)}$`]);
        ut[ut.length - 1].som = monotoniFasit(o.a, -o.r2, -o.r1);
      }
    }
    return ut;
  },
  kontroller({ data: o }) {
    const feil = [];
    if (!o.p.every(Number.isInteger)) feil.push("koeffisientene er ikke hele tall");
    if (verdi(o.d, o.r1) !== 0 || verdi(o.d, o.r2) !== 0) feil.push("f′ er ikke null i r1 og r2");
    if (!likeFunksjoner((x) => verdi(o.d, x), (x) => verdi(fraRotter(3 * o.a, [o.r1, o.r2]), x))) feil.push("f′ er ikke 3a(x − r1)(x − r2)");
    // Toppunktet er høyere enn punktene rett ved siden av, bunnpunktet lavere
    const f = (x) => verdi(o.p, x), h = 1e-3;
    if (!(f(o.topp[0]) > f(o.topp[0] - h) && f(o.topp[0]) > f(o.topp[0] + h))) feil.push("toppunktet er ikke et toppunkt");
    if (!(f(o.bunn[0]) < f(o.bunn[0] - h) && f(o.bunn[0]) < f(o.bunn[0] + h))) feil.push("bunnpunktet er ikke et bunnpunkt");
    if (f(o.topp[0]) !== o.topp[1] || f(o.bunn[0]) !== o.bunn[1]) feil.push("funksjonsverdiene stemmer ikke");
    return feil;
  },
};
