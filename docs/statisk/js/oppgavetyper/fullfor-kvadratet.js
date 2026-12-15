// Oppgavetype: fullfør kvadratet.
//
// Skriv x² + bx + c som (x + p)² + q. Nivå 1: b er et partall. Nivå 2: b er et oddetall (brøker).
// Nivå 3: løs likningen. Nivå 4: a er ikke 1, så a må settes utenfor først.
//
// Oppgavene lages baklengs fra svaret: Vi velger p og q (og a), og regner ut b og c.
// Da er fasiten riktig per konstruksjon. Øvingen (ovelser/fullfor-kvadratet.js) og
// oppgavegeneratoren bruker begge denne fila.

import { texBrok } from "./stigningstall.js";
import { tall } from "../felles.js";
import { nokkelUttrykk, nokkelTall } from "./hjelp.js";

/** Ren funksjon: lag en oppgave på et nivå. r er en tilfeldighetsgenerator fra lagTilfeldig(). */
export function lagOppgave(niva, r) {
  const fortegn = () => (r.tall() < 0.5 ? -1 : 1);
  let a = 1, p, q, c;
  if (niva === 1) {
    p = fortegn() * r.heltall(1, 6);
    q = r.heltall(-20, 20);
  } else if (niva === 2) {
    p = fortegn() * r.velg([0.5, 1.5, 2.5, 3.5]);
    c = r.heltall(-10, 10);
    q = c - p * p;
  } else if (niva === 3) {
    p = fortegn() * r.heltall(1, 5);
    const type = r.tall();
    if (type < 0.5) q = -(r.heltall(1, 5) ** 2);                       // pene løsninger
    else if (type < 0.75) q = -r.velg([2, 3, 5, 6, 7, 8, 10, 11, 12, 13]); // løsninger med rot
    else q = r.heltall(1, 9);                                           // ingen løsning
  } else {
    a = r.velg([2, 3]);
    p = fortegn() * r.heltall(1, 4);
    q = r.heltall(-15, 15);
  }
  const b = 2 * a * p;
  c = a * p * p + q;
  const o = { niva, a, b, c, p, q, h: p, h2: p * p };
  if (niva === 3) {
    o.ingenLosning = q > 0;
    o.losninger = q > 0 ? [] : [-p - Math.sqrt(-q), -p + Math.sqrt(-q)];
  }
  return o;
}

/** ax² + bx + c i TeX. */
export function texAndregrad(a, b, c) {
  const ledd = (k, v, forst) => {
    if (k === 0) return "";
    const t = Math.abs(k) === 1 && v ? "" : texBrok(Math.abs(k));
    return (forst ? (k < 0 ? "-" : "") : k < 0 ? " - " : " + ") + t + v;
  };
  return ledd(a, "x^2", true) + ledd(b, "x", false) + ledd(c, "", false);
}

export function texKvadrat(a, p, q) {
  const indre = `(x ${p < 0 ? "-" : "+"} ${texBrok(Math.abs(p))})^2`;
  const qt = q === 0 ? "" : ` ${q < 0 ? "-" : "+"} ${texBrok(Math.abs(q))}`;
  return (a === 1 ? "" : `${a}`) + indre + qt;
}

/** Desimaltall i TeX med komma: 1,27. */
const texDes = (x) => tall(x, 2).replace(",", "{,}").replace("−", "-");

/** Løsningene av (x + p)² + q = 0 i TeX, eller null når likningen ikke har løsning. */
export function texLosninger(o) {
  if (o.q > 0) return null;
  const s = Math.sqrt(-o.q);
  if (Number.isInteger(s)) return `x = ${-o.p - s} \\lor x = ${-o.p + s}`;
  return `x = ${-o.p} \\pm \\sqrt{${-o.q}}`
    + ` \\quad (x \\approx ${texDes(o.losninger[0])} \\lor x \\approx ${texDes(o.losninger[1])})`;
}

/** Oppgaveteksten, med formler i $…$. */
export function oppgavetekst(o) {
  const uttrykk = texAndregrad(o.a, o.b, o.c);
  if (o.niva === 3) return `Løs likningen $${uttrykk} = 0$ ved å fullføre kvadratet.`;
  return `Skriv $${uttrykk}$ på formen $${o.a === 1 ? "" : "a"}(x + p)^2 + q$.`;
}

// ------------------------------------------------------------------ oppgavetypen
const NIVAER = [
  { verdi: 1, tekst: "b er et partall" },
  { verdi: 2, tekst: "b er et oddetall (brøk)" },
  { verdi: 3, tekst: "Løs en likning" },
  { verdi: 4, tekst: "a er ikke 1" },
];

export default {
  id: "fullfor-kvadratet",
  tittel: "Fullfør kvadratet",
  beskrivelse: "Skriv andregradsuttrykk på formen (x + p)² + q, og løs likninger ved å fullføre kvadratet.",
  fag: ["1T"],
  tema: ["algebra", "likninger"],
  ovelse: "fullfor-kvadratet",
  innstillinger: [
    { id: "nivaer", type: "flervalg", tittel: "Nivåer", valg: NIVAER, standard: [1, 2] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.nivaer), r);
    const form = `$${texAndregrad(o.a, o.b, o.c)} = ${texKvadrat(o.a, o.p, o.q)}$`;
    const losning = [
      `Halvparten av tallet foran $x$${o.a === 1 ? "" : " inne i parentesen"} er $${texBrok(o.h)}$, og kvadratet er $${texBrok(o.h2)}$.`,
      form,
    ];
    let svar = form;
    if (o.niva === 3) {
      const l = texLosninger(o);
      svar = l ? `$${l}$` : "Ingen løsning";
      losning.push(l ? `$${texKvadrat(1, o.p, 0)} = ${-o.q}$ gir $${l}$.` : `$${texKvadrat(1, o.p, 0)} = ${-o.q}$. Et kvadrat kan ikke være negativt, så likningen har ingen løsning.`);
    }
    return { tekst: oppgavetekst(o), svar, losning, plass: o.niva === 3 ? 3 : 2, data: o };
  },
  /**
   * Fasit: (x + p)² + q som uttrykk der x bare står én gang (ellers er kvadratet ikke fullført),
   * og løsningene av likningen på nivå 3.
   */
  fasit({ data: o }) {
    // Halve og kvarte tall som brøk: 2,5 → 5/2, −1,25 → −5/4
    const brok = (x) => { for (const n of [1, 2, 4]) if (Number.isInteger(Math.round(x * n * 1e9) / 1e9)) { const t = Math.round(x * n); return n === 1 ? String(t) : `${t}/${n}`; } return String(x); };
    if (o.niva === 3) {
      if (o.ingenLosning) return { type: "tall", verdier: [], ingen: true, kanIngen: true, flere: true, tekst: "ingen" };
      const s = Math.sqrt(-o.q), hel = Number.isInteger(s);
      const tekst = hel ? `x = ${-o.p - s} og x = ${-o.p + s}` : `x = ${-o.p} - sqrt(${-o.q}) og x = ${-o.p} + sqrt(${-o.q})`;
      return { type: "tall", verdier: o.losninger, kanIngen: true, flere: true, tekst };
    }
    const indre = `(x ${o.p < 0 ? "-" : "+"} ${brok(Math.abs(o.p))})^2`, q = o.q === 0 ? "" : ` ${o.q < 0 ? "-" : "+"} ${brok(Math.abs(o.q))}`;
    return { type: "uttrykk", f: (v) => o.a * (v.x + o.p) ** 2 + o.q, form: "forenklet", formMelding: `Uttrykket er likt, men skriv det på formen ${o.a === 1 ? "" : "a"}(x + p)^2 + q.`, tekst: `${o.a === 1 ? "" : o.a}${indre}${q}` };
  },
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [], a = o.a, p = o.p, c = o.c, uttr = texAndregrad(o.a, o.b, o.c);
    if (o.niva === 3) {
      const leggL = (verdier, t, hva) => ut.push({ svar: t, hva, steg: [`$${uttr} = 0$`, `$${texKvadrat(1, p, 0)} = ${-o.q}$`, t], nokkel: verdier === "ingen" ? "ingen" : nokkelTall(verdier) });
      if (o.q < 0) {
        const s = Math.sqrt(-o.q), hel = Number.isInteger(s);
        leggL([-p + s], hel ? `$x = ${-p + s}$` : `$x = ${-p} + \\sqrt{${-o.q}}$`, "Glemte den negative roten. $u^2 = d$ gir $u = \\pm\\sqrt{d}$.");
        leggL([p - s, p + s], hel ? `$x = ${p - s} \\lor x = ${p + s}$` : `$x = ${p} \\pm \\sqrt{${-o.q}}$`, "Fortegnsfeil. $(x + p)^2 = d$ gir $x = -p \\pm \\sqrt{d}$.");
        if (-o.q !== 1) leggL([-p - o.q, -p + o.q].sort((u, v) => u - v), `$x = ${-p + o.q} \\lor x = ${-p - o.q}$`, "Glemte å ta kvadratroten.");
      } else {
        const s = Math.sqrt(o.q), hel = Number.isInteger(s);
        leggL([-p - s, -p + s], hel ? `$x = ${-p - s} \\lor x = ${-p + s}$` : `$x = ${-p} \\pm \\sqrt{${o.q}}$`, "Glemte fortegnet. $(x + p)^2 = -q$ er negativt, og et kvadrat kan ikke være negativt.");
      }
      return ut;
    }
    const legg = (pp, qq, hva) => ut.push({ svar: `$${uttr} = ${texKvadrat(a, pp, qq)}$`, hva, steg: [`$${uttr} = ${texKvadrat(a, pp, qq)}$`], nokkel: nokkelUttrykk((x) => a * (x + pp) ** 2 + qq) });
    legg(p, c, "Glemte å trekke fra kvadratet av halve tallet foran $x$.");
    legg(-p, o.q, "Fortegnsfeil i parentesen. Tallet i parentesen har samme fortegn som tallet foran $x$.");
    if (a === 1) legg(2 * p, c - 4 * p * p, "Brukte hele tallet foran $x$ i parentesen. Det skal være halvparten.");
    else legg(p, c - p * p, `Glemte å gange $p^2$ med $${a}$ da du trakk fra.`);
    legg(p, c + p * p, "La til kvadratet i stedet for å trekke det fra.");
    return ut;
  },
  kontroller({ data: o }) {
    const feil = [];
    for (const x of [-2.5, -1, 0, 0.7, 3]) {
      if (Math.abs(o.a * x * x + o.b * x + o.c - (o.a * (x + o.p) ** 2 + o.q)) > 1e-9) { feil.push("identiteten stemmer ikke"); break; }
    }
    if (o.niva === 3) for (const x of o.losninger) if (Math.abs(x * x + o.b * x + o.c) > 1e-9) feil.push("løsningen stemmer ikke");
    return feil;
  },
};
