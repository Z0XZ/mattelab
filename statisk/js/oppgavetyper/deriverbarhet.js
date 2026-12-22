// Oppgavetype: den deriverte i et punkt og deriverbarhet (R1).
// Numerisk derivasjon med en liten h, den deriverte fra definisjonen, deriverte fra venstre og høyre for en delt funksjon,
// og en delt funksjon som skal gjøres kontinuerlig og deriverbar. Tallene er hele, så svarene blir enkle.

import { tex, texPoly, verdi, deriver, nokkelTall, P, pm, koef } from "./hjelp.js";

const VARIANTER = [
  { verdi: "numerisk", tekst: "Numerisk derivasjon med en liten h" },
  { verdi: "definisjon", tekst: "Den deriverte fra definisjonen" },
  { verdi: "ensidige", tekst: "Deriverte fra venstre og høyre" },
  { verdi: "delt", tekst: "Gjør en delt funksjon deriverbar" },
];

const rund = (x, d) => Math.round(x * 10 ** d) / 10 ** d;
/** Desimaltall med komma i TeX. */
const des = (x, d = 3) => String(rund(x, d)).replace(".", "{,}");
/** mx + q som tekst og TeX. */
const linje = (m, q) => (m === 0 ? String(q) : `${koef(m)}x${pm(q)}`);
/** «3h + », «-h + », «» (når tallet er 0), foran h². */
const hLedd = (k) => (k === 0 ? "" : `${koef(k)}h + `);
/** Den delte funksjonen i TeX. */
const delt = (venstre, hoyre, a) => `$$f(x) = \\begin{cases} ${venstre} & \\text{for } x < ${a} \\\\ ${hoyre} & \\text{for } x \\geq ${a} \\end{cases}$$`;

export function lagOppgave(variant, r) {
  const o = { variant };
  const ikke0 = (a, b) => { let x; do x = r.heltall(a, b); while (x === 0); return x; };
  if (variant === "numerisk") {
    o.p = [r.heltall(-5, 5), r.heltall(-4, 4), ikke0(-2, 2), r.velg([0, 0, 1])];
    o.a = r.heltall(-2, 2);
    o.h = r.velg([0.1, 0.01]);
    o.fasit = (verdi(o.p, o.a + o.h) - verdi(o.p, o.a)) / o.h;
    o.eksakt = verdi(deriver(o.p), o.a);
    return o;
  }
  if (variant === "definisjon") {
    o.b = r.heltall(-6, 6); o.c = r.heltall(-5, 5);
    o.p = [o.c, o.b, 1];
    o.a = r.heltall(-3, 3);
    o.fasit = 2 * o.a + o.b;
    return o;
  }
  // f(x) = x² + bx + c for x < a og mx + q for x ≥ a
  o.a = r.heltall(-2, 2);
  o.b = r.heltall(-4, 4);
  o.c = r.heltall(-3, 3);
  o.venstre = [o.c, o.b, 1];
  o.dv = 2 * o.a + o.b;                 // den deriverte fra venstre
  o.ya = verdi(o.venstre, o.a);
  if (variant === "ensidige") {
    // Kontinuerlig i a. Halvparten av gangene er f deriverbar der.
    o.m = r.velg([o.dv, ikke0(-4, 4)]);
    o.q = o.ya - o.m * o.a;
    return o;
  }
  o.m = o.dv;
  o.q = o.ya - o.m * o.a;
  return o;
}

export function tekster(o) {
  if (o.variant === "numerisk") {
    const f = `f(x) = ${texPoly(o.p)}`, h = des(o.h, 2);
    return {
      tekst: `Gitt $${f}$. Finn en tilnærming til $f'(${o.a})$ med $\\dfrac{f(${o.a} + h) - f(${o.a})}{h}$ og $h = ${h}$. Gi svaret med tre desimaler.`,
      svar: tex(`f'(${o.a}) \\approx ${des(o.fasit)}`),
      losning: [`$f(${des(o.a + o.h, 2)}) \\approx ${des(verdi(o.p, o.a + o.h), 4)}$ og $f(${o.a}) = ${verdi(o.p, o.a)}$.`,
        `$\\dfrac{${des(verdi(o.p, o.a + o.h), 4)} - ${P(verdi(o.p, o.a))}}{${h}} \\approx ${des(o.fasit)}$.`,
        `Den deriverte er $f'(${o.a}) = ${o.eksakt}$. Tilnærmingen blir bedre jo mindre $h$ er.`], plass: 3,
    };
  }
  if (o.variant === "definisjon") {
    const f = `f(x) = ${texPoly(o.p)}`;
    return {
      tekst: `Bruk definisjonen $f'(a) = \\lim\\limits_{h \\to 0} \\dfrac{f(a + h) - f(a)}{h}$ til å finne $f'(${o.a})$ for $${f}$.`,
      svar: tex(`f'(${o.a}) = ${o.fasit}`),
      losning: [`$f(${o.a} + h) - f(${o.a}) = (${o.a} + h)^2${o.b === 0 ? "" : ` ${o.b < 0 ? "-" : "+"} ${Math.abs(o.b)}(${o.a} + h)`} - \\big(${P(o.a)}^2${o.b === 0 ? "" : ` ${o.b < 0 ? "-" : "+"} ${Math.abs(o.b)} \\cdot ${P(o.a)}`}\\big) = ${hLedd(o.fasit)}h^2$.`,
        `Del på $h$: $${o.fasit} + h$.`, `Når $h \\to 0$, blir $f'(${o.a}) = ${o.fasit}$.`], plass: 4,
    };
  }
  const f = delt(texPoly(o.venstre), o.variant === "ensidige" ? linje(o.m, o.q) : "mx + q", o.a);
  if (o.variant === "ensidige") {
    const deriverbar = o.m === o.dv;
    return {
      tekst: `Funksjonen er ${f} Finn den deriverte fra venstre og fra høyre i $x = ${o.a}$. Er $f$ deriverbar i $x = ${o.a}$?`,
      svar: `Fra venstre: $${o.dv}$. Fra høyre: $${o.m}$. ${deriverbar ? "De er like, så $f$ er deriverbar" : "De er ulike, så $f$ er ikke deriverbar"} i $x = ${o.a}$.`,
      losning: [`Fra venstre: $(${texPoly(o.venstre)})' = ${texPoly(deriver(o.venstre))}$, som er $${o.dv}$ i $x = ${o.a}$.`, `Fra høyre: $(${linje(o.m, o.q)})' = ${o.m}$.`,
        `$f$ er kontinuerlig i $x = ${o.a}$, fordi begge uttrykkene gir $${o.ya}$ der. ${deriverbar ? "De deriverte er også like, så $f$ er deriverbar der." : "Men de deriverte er ulike, så grafen har en knekk, og $f$ er ikke deriverbar der."}`], plass: 4,
    };
  }
  return {
    tekst: `Funksjonen er ${f} Bestem $m$ og $q$ slik at $f$ er deriverbar i $x = ${o.a}$.`,
    svar: tex(`m = ${o.m}, \\; q = ${o.q}`),
    losning: [`Deriverbar: de deriverte fra venstre og høyre må være like. $(${texPoly(o.venstre)})' = ${texPoly(deriver(o.venstre))}$ gir $m = ${o.dv}$.`,
      `Kontinuerlig: $${o.a === 0 ? "q" : `${o.m} \\cdot ${P(o.a)} + q`} = ${o.ya}$, så $q = ${o.q}$.`], plass: 4,
  };
}

/** Fasit for de deriverte fra venstre og høyre. */
export const ensidigFasit = (v, h) => ({ type: "deler", hjelp: "Skriv for eksempel: fra venstre 2, fra høyre -1.",
  deler: [{ navn: "Fra venstre", ord: ["venstre"], fasit: { type: "tall", verdier: [v] } }, { navn: "Fra høyre", ord: ["høyre", "hoyre"], fasit: { type: "tall", verdier: [h] } }],
  tekst: `fra venstre ${v}, fra høyre ${h}` });

export default {
  id: "deriverbarhet",
  tittel: "Den deriverte i et punkt og deriverbarhet",
  beskrivelse: "Finn den deriverte i et punkt numerisk og fra definisjonen, og avgjør om en delt funksjon er deriverbar.",
  fag: ["R1"],
  tema: ["derivasjon", "grenseverdier"],
  ressurser: ["kontinuitet-og-deriverbarhet", "definisjonen-av-den-deriverte"],
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["numerisk", "definisjon", "ensidige", "delt"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    return { ...tekster(o), data: o };
  },
  fasit({ data: o }) {
    if (o.variant === "numerisk") return { type: "tall", verdier: [o.fasit], margin: 0.0005, tekst: String(rund(o.fasit, 3)) };
    if (o.variant === "definisjon") return { type: "tall", verdier: [o.fasit], tekst: String(o.fasit) };
    if (o.variant === "ensidige") return ensidigFasit(o.dv, o.m);
    return { type: "par", navn: ["m", "q"], verdier: [o.m, o.q], tekst: `m = ${o.m}, q = ${o.q}` };
  },
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [];
    const tall = (v, t, hva, steg, toleranse = 0.001) => { if (Number.isFinite(v) && Math.abs(v - o.fasit) > toleranse) ut.push({ svar: tex(t), hva, steg: steg.map(tex), nokkel: nokkelTall([rund(v, 6)]) }); };
    if (o.variant === "numerisk") {
      const fa = verdi(o.p, o.a), fah = verdi(o.p, o.a + o.h);
      tall(fah - fa, des(fah - fa, 4), "Glemte å dele på $h$.", [`f(${des(o.a + o.h, 2)}) - f(${o.a}) \\approx ${des(fah - fa, 4)}`]);
      tall((fa - fah) / o.h, des((fa - fah) / o.h), "Trakk fra i feil rekkefølge. Det er $f(a + h) - f(a)$ i telleren.", [`\\dfrac{f(${o.a}) - f(${des(o.a + o.h, 2)})}{${des(o.h, 2)}}`]);
      tall(fah / o.h, des(fah / o.h), "Glemte å trekke fra $f(a)$.", [`\\dfrac{f(${des(o.a + o.h, 2)})}{${des(o.h, 2)}}`]);
    } else if (o.variant === "definisjon") {
      tall(2 * o.a, String(2 * o.a), "Glemte leddet $bx$. Ta med alle leddene i $f(a + h) - f(a)$.", [`f(${o.a} + h) - f(${o.a}) = ${hLedd(2 * o.a)}h^2`]);
      tall(o.a + o.b, String(o.a + o.b), "Glemte at $(a + h)^2 = a^2 + 2ah + h^2$. Dobbeltleddet gir $2a$.", [`(${o.a} + h)^2 = ${P(o.a)}^2 + h^2`]);
      tall(verdi(o.p, o.a), String(verdi(o.p, o.a)), `Regnet ut $f(${o.a})$. Den deriverte er grenseverdien av stigningen.`, [`f(${o.a}) = ${verdi(o.p, o.a)}`]);
    } else if (o.variant === "ensidige") {
      const legg = (v, h, hva, steg) => { if (v !== o.dv || h !== o.m) ut.push({ svar: `Fra venstre: $${v}$. Fra høyre: $${h}$.`, hva, steg: steg.map(tex), nokkel: `s:${v};${h}`, som: ensidigFasit(v, h) }); };
      legg(o.m, o.dv, "Byttet venstre og høyre. Fra venstre gjelder uttrykket for $x < a$.", [`f'(${o.a}^-) = ${o.m}`]);
      legg(o.ya, o.ya, `Satte inn $x = ${o.a}$ i funksjonsuttrykkene. Du må derivere først.`, [`f(${o.a}) = ${o.ya}`]);
      legg(2 * o.a, o.m, "Glemte leddet $bx$ da du deriverte.", [`f'(${o.a}^-) = 2 \\cdot ${P(o.a)}`]);
    } else {
      const legg = (m, q, hva, steg) => { if (m !== o.m || q !== o.q) ut.push({ svar: tex(`m = ${m}, \\; q = ${q}`), hva, steg: steg.map(tex), nokkel: `par:${m};${q}` }); };
      legg(o.ya, o.ya - o.ya * o.a, `Brukte funksjonsverdien $${o.ya}$ som $m$. $m$ er den deriverte fra venstre.`, [`m = f(${o.a}) = ${o.ya}`]);
      legg(o.m, o.ya + o.m * o.a, "Fortegnsfeil da du regnet ut $q$.", [`q = ${o.ya} + ${P(o.m)} \\cdot ${P(o.a)}`]);
      legg(2 * o.a, o.ya - 2 * o.a * o.a, "Glemte leddet $bx$ da du deriverte.", [`m = 2 \\cdot ${P(o.a)}`]);
    }
    return ut;
  },
  kontroller({ data: o }) {
    const feil = [];
    if (o.variant === "numerisk" && Math.abs(o.fasit - o.eksakt) > 1) feil.push("tilnærmingen er for langt fra den deriverte");
    if (o.variant === "definisjon" && verdi(deriver(o.p), o.a) !== o.fasit) feil.push("f′(a) stemmer ikke");
    if (o.variant === "ensidige" || o.variant === "delt") {
      if (o.m * o.a + o.q !== o.ya) feil.push("f er ikke kontinuerlig");
      if (o.variant === "delt" && o.m !== verdi(deriver(o.venstre), o.a)) feil.push("f er ikke deriverbar");
    }
    return feil;
  },
};
