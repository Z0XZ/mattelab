// Oppgavetype: stigningstall og konstantledd ved regning.
//
// Nivå 1: to punkter, heltallig stigningstall. Nivå 2: to punkter, stigningstall som brøk eller desimaltall.
// Nivå 3: fra en verditabell der x ikke starter på 0 og ikke øker med 1. Nivå 4: fra en tekst, med en prediksjon til slutt.
//
// Oppgavene lages baklengs: Vi velger a og b først og regner ut punktene. Da er fasiten riktig per konstruksjon.
// Øvingen (ovelser/stigningstall.js) og oppgavegeneratoren bruker begge denne fila.

import { tall } from "../felles.js";
import { nokkelUttrykk } from "./hjelp.js";

/** Tall i TeX: heltall, eller brøk med nevner 2, 3 eller 4. Ellers desimaltall med komma. */
export function texBrok(x) {
  for (const n of [1, 2, 3, 4]) {
    const t = Math.round(x * n);
    if (Math.abs(t / n - x) < 1e-9) return n === 1 ? String(t) : `${t < 0 ? "-" : ""}\\frac{${Math.abs(t)}}{${n}}`;
  }
  return tall(x, 4).replace(",", "{,}").replace("−", "-");
}

export const SITUASJONER = [
  { navn: "basseng", a: [2, 3, 4, 5, 6, 8], b: [20, 40, 50, 60, 80, 100], xs: [2, 3, 4, 5, 6, 8, 10],
    tekst: (o) => `Et basseng fylles med vann. Etter ${o.x1} minutter er det ${o.y1} liter i bassenget. Etter ${o.x2} minutter er det ${o.y2} liter.`,
    x: "minutter", y: "liter", aBetyr: "liter vann som renner inn per minutt", bBetyr: "liter vann i bassenget før vi startet å måle", sporsmalX: [15, 20, 30] },
  { navn: "lys", a: [-0.5, -1, -1.5, -2, -2.5], b: [15, 20, 24, 25, 30], xs: [1, 2, 3, 4],
    tekst: (o) => `Et stearinlys brenner. Etter ${o.x1} ${o.x1 === 1 ? "time" : "timer"} er lyset ${tall(o.y1, 2)} cm høyt. Etter ${o.x2} timer er det ${tall(o.y2, 2)} cm høyt.`,
    x: "timer", y: "cm", aBetyr: "endringen i høyde per time (lyset blir kortere)", bBetyr: "høyden i cm da lyset ble tent", sporsmalX: [5, 6] },
  { navn: "abonnement", a: [10, 15, 20, 25, 30], b: [99, 149, 199, 249], xs: [2, 4, 5, 8, 10, 12],
    tekst: (o) => `Et mobilabonnement har en fast månedspris og en pris per GB. En måned med ${o.x1} GB koster ${o.y1} kr. En måned med ${o.x2} GB koster ${o.y2} kr.`,
    x: "GB", y: "kr", aBetyr: "prisen per GB", bBetyr: "den faste månedsprisen", sporsmalX: [15, 20] },
];

/** Ren funksjon: lag en oppgave på et nivå. r er en tilfeldighetsgenerator fra lagTilfeldig(). */
export function lagOppgave(niva, r) {
  const fortegn = () => (r.tall() < 0.5 ? -1 : 1);
  const o = { niva };
  if (niva === 1 || niva === 2) {
    if (niva === 1) {
      o.a = fortegn() * r.heltall(1, 5);
      o.x1 = r.heltall(-5, 3);
      o.x2 = o.x1 + r.heltall(1, 5);
    } else {
      const [t, n] = r.velg([[1, 2], [3, 2], [5, 2], [1, 4], [3, 4], [2, 3], [4, 3]]);
      o.a = fortegn() * t / n;
      o.x1 = n * r.heltall(-3, 1);
      o.x2 = o.x1 + n * r.heltall(1, 3);
    }
    o.b = r.heltall(-8, 8);
  } else if (niva === 3) {
    o.d = r.velg([2, 3, 5]);
    o.a = fortegn() * r.velg([1, 2, 3, 4, 0.5, 1.5]);
    if (!Number.isInteger(o.a * o.d)) o.d = 2;
    o.b = r.heltall(-10, 10);
    o.x1 = r.velg([-4, -2, 1, 2, 3, 4]);
    o.x2 = o.x1 + o.d;
    o.tabellX = [0, 1, 2, 3].map((i) => o.x1 + i * o.d);
  } else {
    const s = r.velg(SITUASJONER);
    o.situasjon = s;
    o.a = r.velg(s.a);
    o.b = r.velg(s.b);
    // Første punkt er aldri det største, så det alltid finnes et større andre punkt
    const i1 = Math.floor(r.tall() * (s.xs.length - 1));
    o.x1 = s.xs[i1];
    o.x2 = s.xs[i1 + 1 + Math.floor(r.tall() * (s.xs.length - 1 - i1))];
    o.X = r.velg(s.sporsmalX);
    o.fX = o.a * o.X + o.b;
  }
  const f = (x) => o.a * x + o.b;
  o.y1 = f(o.x1);
  o.y2 = f(o.x2);
  o.dx = o.x2 - o.x1;
  o.dy = o.y2 - o.y1;
  if (o.tabellX) o.tabellY = o.tabellX.map(f);
  // Svarene steg for steg, i samme rekkefølge som feltene (brukes også av testene)
  o.svar = [[o.dx, o.dy], [o.a], [o.b]];
  if (niva === 3) o.svar = [[o.dy], [o.a], [o.b]];
  if (niva === 4) o.svar.push([o.fX]);
  return o;
}

export function texLinje(a, b) {
  const at = a === 1 ? "" : a === -1 ? "-" : texBrok(a);
  const bt = b === 0 ? "" : ` ${b < 0 ? "-" : "+"} ${texBrok(Math.abs(b))}`;
  return `f(x) = ${at}x${bt}`;
}

export const P = (x) => texBrok(x).replace(/^(-.*)$/, "($1)");

/** Oppgaveteksten, med formler i $…$. Verditabellen er en TeX-tabell. */
export function oppgavetekst(o) {
  if (o.niva === 3) {
    const kol = "c".repeat(o.tabellX.length);
    const rad = (l) => l.map(texBrok).join(" & ");
    return "En lineær funksjon har denne verditabellen. Finn funksjonsuttrykket.\n"
      + `$$\\begin{array}{c|${kol}} x & ${rad(o.tabellX)} \\\\ \\hline f(x) & ${rad(o.tabellY)} \\end{array}$$`;
  }
  if (o.niva === 4) {
    return `${o.situasjon.tekst(o)} Lag en lineær modell $f(x) = ax + b$, der $x$ er ${o.situasjon.x} og $f(x)$ er ${o.situasjon.y}. `
      + `Forklar hva $a$ og $b$ betyr. Regn ut $f(${o.X})$.`;
  }
  return `En rett linje går gjennom punktene $(${texBrok(o.x1)}, ${texBrok(o.y1)})$ og $(${texBrok(o.x2)}, ${texBrok(o.y2)})$. Finn funksjonsuttrykket $f(x) = ax + b$.`;
}

/** Løsningsforslag, ett avsnitt per steg. */
export function losning(o) {
  const ut = [];
  ut.push(`$a = \\dfrac{\\Delta y}{\\Delta x} = \\dfrac{${texBrok(o.y2)} - ${P(o.y1)}}{${texBrok(o.x2)} - ${P(o.x1)}} = \\dfrac{${texBrok(o.dy)}}{${texBrok(o.dx)}} = ${texBrok(o.a)}$`);
  ut.push(`$${texBrok(o.y1)} = ${texBrok(o.a)} \\cdot ${P(o.x1)} + b$ gir $b = ${texBrok(o.b)}$.`);
  ut.push(`$${texLinje(o.a, o.b)}$`);
  if (o.niva === 4) {
    ut.push(`$a$ er ${o.situasjon.aBetyr}, og $b$ er ${o.situasjon.bBetyr}.`);
    ut.push(`$f(${o.X}) = ${texBrok(o.a)} \\cdot ${o.X} ${o.b < 0 ? "-" : "+"} ${texBrok(Math.abs(o.b))} = ${texBrok(o.fX)}$`);
  }
  return ut;
}

// ------------------------------------------------------------------ oppgavetypen
const NIVAER = [
  { verdi: 1, tekst: "To punkter, heltallig stigningstall" },
  { verdi: 2, tekst: "To punkter, stigningstall som brøk" },
  { verdi: 3, tekst: "Fra en verditabell" },
  { verdi: 4, tekst: "Fra en tekst, med modell" },
];

export default {
  id: "stigningstall",
  tittel: "Stigningstall og konstantledd",
  beskrivelse: "Finn funksjonsuttrykket til en lineær funksjon fra to punkter, en verditabell eller en tekst.",
  fag: ["1T"],
  tema: ["funksjoner"],
  ovelse: "stigningstall-og-konstantledd",
  innstillinger: [
    { id: "nivaer", type: "flervalg", tittel: "Nivåer", valg: NIVAER, standard: [1, 2, 3] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.nivaer), r);
    let svar = `$${texLinje(o.a, o.b)}$`;
    if (o.niva === 4) svar += `, og $f(${o.X}) = ${texBrok(o.fX)}$ ${o.situasjon.y}`;
    return { tekst: oppgavetekst(o), svar, losning: losning(o), plass: o.niva === 4 ? 4 : 3, data: o };
  },
  sprint: [1, 2],
  fasit: ({ data: o }) => (o.niva === 4 ? null : { type: "uttrykk", f: (v) => o.a * v.x + o.b, form: "utvidet", tekst: texLinje(o.a, o.b) }),
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [];
    // Samme form som det riktige svaret. På nivå 4 kommer prediksjonen fra den feile linja.
    const svarFor = (a, b) => `$${texLinje(a, b)}$` + (o.niva === 4 ? `, og $f(${o.X}) = ${texBrok(a * o.X + b)}$ ${o.situasjon.y}` : "");
    const legg = (a, b, hva, steg) => { if (Number.isFinite(a) && Number.isFinite(b) && a !== 0) ut.push({ svar: svarFor(a, b), hva, steg: [...steg, svarFor(a, b)], nokkel: o.niva === 4 ? "s:" + svarFor(a, b).replace(/\s/g, "") : nokkelUttrykk((x) => a * x + b) }); };
    const { dx, dy, x1, y1 } = o;
    if (dy) legg(dx / dy, y1 - (dx / dy) * x1, "Delte endringen i $x$ på endringen i $y$. Stigningstallet er $\\dfrac{\\Delta y}{\\Delta x}$.", [`$a = \\dfrac{${dx}}{${dy}}$`]);
    if (o.niva === 3 && dx !== 1) legg(dy, y1 - dy * x1, `Glemte å dele på $\\Delta x = ${dx}$. Tabellen øker ikke med 1.`, [`$a = ${dy}$`]);
    if (x1 !== 0) legg(o.a, y1, "Brukte $y$-verdien i punktet som konstantledd. Konstantleddet er $y$-verdien der $x = 0$.", [`$a = ${texBrok(o.a)}$`, `$b = ${texBrok(y1)}$`]);
    if (o.a * x1 !== 0) legg(o.a, y1 + o.a * x1, "Fortegnsfeil da du regnet ut $b$. Fra $y_1 = a x_1 + b$ blir $b = y_1 - a x_1$.", [`$a = ${texBrok(o.a)}$`, `$b = ${texBrok(y1)} + ${o.a * x1 < 0 ? `(${texBrok(o.a * x1)})` : texBrok(o.a * x1)}$`]);
    return ut;
  },
  kontroller({ data: o }) {
    const f = (x) => o.a * x + o.b, feil = [];
    if (Math.abs(f(o.x1) - o.y1) > 1e-9 || Math.abs(f(o.x2) - o.y2) > 1e-9) feil.push("punktene ligger ikke på linja");
    if (o.tabellY && o.tabellY.some((y, k) => Math.abs(y - f(o.tabellX[k])) > 1e-9)) feil.push("tabellen stemmer ikke");
    if (o.niva === 4 && Math.abs(f(o.X) - o.fX) > 1e-9) feil.push("prediksjonen stemmer ikke");
    return feil;
  },
};
