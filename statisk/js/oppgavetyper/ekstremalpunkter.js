// Oppgavetype: topp- og bunnpunkter med den deriverte.
// Tredjegradsfunksjoner med f′(x) = 3a(x − r1)(x − r2), der r1 og r2 er hele tall med r1 + r2 partall.
// Da blir alle koeffisientene og alle funksjonsverdiene hele tall.

import { tex, texPoly, fraRotter, verdi, deriver, ulike, faktor, koef, likeFunksjoner } from "./hjelp.js";

const VARIANTER = [
  { verdi: "nullpunkter", tekst: "Finn der den deriverte er null" },
  { verdi: "punkter", tekst: "Finn topp- og bunnpunktet" },
  { verdi: "monotoni", tekst: "Når vokser og avtar funksjonen?" },
];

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
  fasit: ({ data: o }) => (o.variant === "nullpunkter" ? { type: "tall", verdier: [o.r1, o.r2], flere: true, tekst: `x = ${o.r1} og x = ${o.r2}` } : null),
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
