// Oppgavetype: drøfting av funksjoner med eˣ og ln x, vendepunkter og krumning (R1, kompetansemål 5).
// Topp- eller bunnpunktet til (x + p)eˣ, (x + p)e⁻ˣ, x − a ln x, ln x / x og x ln x, med eksakte koordinater,
// og vendepunktet og krumningen til tredjegradsfunksjoner med den andrederiverte.

import { tex, texPoly, verdi, deriver, P, pm } from "./hjelp.js";
import { intervallNokkel } from "../sprint/retting.js";

const VARIANTER = [
  { verdi: "vendepunkt", tekst: "Vendepunktet til en tredjegradsfunksjon" },
  { verdi: "krumning", tekst: "Hvor vender grafen den hule siden opp?" },
  { verdi: "eksp", tekst: "Ekstremalpunkt med eˣ" },
  { verdi: "ln", tekst: "Ekstremalpunkt med ln x" },
];
const TYPE = [{ verdi: "toppunkt", ord: ["topp"] }, { verdi: "bunnpunkt", ord: ["bunn"] }];

/** Fasit for ett ekstremalpunkt: punktet (eksakt) og om det er topp- eller bunnpunkt. */
export const ekstremFasit = (x, y, yTekst, type) => ({ type: "deler", hjelp: "Skriv for eksempel: bunnpunkt (2, 2 - 2ln(2)).",
  deler: [{ navn: "Punktet", ord: [], fasit: { type: "vektor", punkt: true, verdier: [x, y] } }, { navn: "Typen", ord: [], fasit: { type: "valg", valg: TYPE, riktig: type } }],
  tekst: `${type} (${x}, ${yTekst})` });

/** «e^(−2)» som tekst, «1» når eksponenten er 0. */
const eT = (n) => (n === 0 ? "1" : n === 1 ? "e" : `e^(${n})`);
const eTex = (n) => (n === 0 ? "1" : n === 1 ? "e" : `e^{${n}}`);

export function lagOppgave(variant, r) {
  const o = { variant };
  if (variant === "vendepunkt" || variant === "krumning") {
    o.m = r.heltall(-3, 3);
    o.p = [r.heltall(-5, 5), r.heltall(-6, 6), -3 * o.m, 1];      // x³ − 3m x² + c x + d, vendepunkt i x = m
    if (r.heltall(0, 1)) o.p = o.p.map((c) => -c);
    o.d2 = deriver(deriver(o.p));
    o.vx = o.m; o.vy = verdi(o.p, o.m);
    return o;
  }
  if (variant === "eksp") {
    o.p = r.heltall(-3, 3);
    o.minus = r.heltall(0, 1) === 1;   // (x + p)e^(−x) har toppunkt, (x + p)e^x har bunnpunkt
    o.x0 = o.minus ? 1 - o.p : -(o.p + 1);
    o.y0 = o.minus ? Math.exp(-o.x0) : -Math.exp(o.x0);
    o.yT = o.minus ? eT(-o.x0) : `-${eT(o.x0)}`;
    o.yTex = o.minus ? eTex(-o.x0) : `-${eTex(o.x0)}`;
    o.type = o.minus ? "toppunkt" : "bunnpunkt";
    return o;
  }
  o.fam = r.velg(["xMinusLn", "xMinusLn", "lnDelt", "xLn"]);
  if (o.fam === "xMinusLn") {
    o.a = r.heltall(1, 4);
    o.x0 = o.a; o.y0 = o.a - o.a * Math.log(o.a); o.type = "bunnpunkt";
    o.yT = o.a === 1 ? "1" : `${o.a} - ${o.a}ln(${o.a})`; o.yTex = o.a === 1 ? "1" : `${o.a} - ${o.a}\\ln ${o.a}`;
  } else if (o.fam === "lnDelt") {
    o.x0 = Math.E; o.y0 = 1 / Math.E; o.type = "toppunkt"; o.xT = "e"; o.yT = "1/e"; o.yTex = "\\frac{1}{e}";
  } else {
    o.x0 = 1 / Math.E; o.y0 = -1 / Math.E; o.type = "bunnpunkt"; o.xT = "1/e"; o.yT = "-1/e"; o.yTex = "-\\frac{1}{e}";
  }
  return o;
}

function fTex(o) {
  if (o.variant === "vendepunkt" || o.variant === "krumning") return texPoly(o.p);
  if (o.variant === "eksp") return `(x${pm(o.p)})e^{${o.minus ? "-x" : "x"}}`;
  return { xMinusLn: `x - ${o.a === 1 ? "" : o.a}\\ln x`, lnDelt: "\\dfrac{\\ln x}{x}", xLn: "x \\ln x" }[o.fam];
}
/** Der grafen vender den hule siden opp (opp) eller ned, med grensen x = g. */
const krumning = (o, opp, g) => [opp ? { lo: g, loMed: false, hi: Infinity, hiMed: false } : { lo: -Infinity, loMed: false, hi: g, hiMed: false }];
const xTex = (o) => (o.fam === "lnDelt" ? "e" : o.fam === "xLn" ? "\\frac{1}{e}" : String(o.x0));

export function tekster(o) {
  const f = `f(x) = ${fTex(o)}`;
  if (o.variant === "vendepunkt") return {
    tekst: `Finn vendepunktet til grafen til $${f}$.`, instruks: "Finn vendepunktet.", kort: tex(f),
    svar: tex(`(${o.vx}, ${o.vy})`),
    losning: [`$f'(x) = ${texPoly(deriver(o.p))}$ og $f''(x) = ${texPoly(o.d2)}$.`, `$f''(x) = 0$ gir $x = ${o.vx}$, og $f''$ skifter fortegn der.`, `$f(${o.vx}) = ${o.vy}$, så vendepunktet er $(${o.vx}, ${o.vy})$.`], plass: 3,
  };
  if (o.variant === "krumning") {
    const opp = o.d2[1] > 0;
    return {
      tekst: `For hvilke $x$ vender grafen til $${f}$ den hule siden opp?`,
      svar: tex(opp ? `x > ${o.vx}` : `x < ${o.vx}`),
      losning: [`$f''(x) = ${texPoly(o.d2)}$.`, `Grafen vender den hule siden opp der $f''(x) > 0$, altså for $${opp ? `x > ${o.vx}` : `x < ${o.vx}`}$.`], plass: 3,
    };
  }
  const losning = o.variant === "eksp"
    ? [`Produktregelen: $f'(x) = e^{${o.minus ? "-x" : "x"}} ${o.minus ? "-" : "+"} (x${pm(o.p)})e^{${o.minus ? "-x" : "x"}} = ${o.minus ? `(${1 - o.p === 0 ? "" : 1 - o.p} - x)` : `(x${pm(o.p + 1)})`}e^{${o.minus ? "-x" : "x"}}$.`.replace("( - x)", "(-x)"),
      `$e^{${o.minus ? "-x" : "x"}} > 0$, så $f'(x) = 0$ bare når $x = ${o.x0}$. Fortegnet til $f'$ skifter fra ${o.minus ? "+ til −" : "− til +"}, så det er et ${o.type}.`,
      `$f(${o.x0}) = ${o.yTex}$, så ${o.type}et er $(${o.x0}, ${o.yTex})$.`]
    : [{ xMinusLn: `$f'(x) = 1 - \\dfrac{${o.a}}{x} = 0$ gir $x = ${o.a}$. $f'$ skifter fra − til +.`, lnDelt: "$f'(x) = \\dfrac{1 - \\ln x}{x^2} = 0$ gir $\\ln x = 1$, så $x = e$. $f'$ skifter fra + til −.", xLn: "$f'(x) = \\ln x + 1 = 0$ gir $\\ln x = -1$, så $x = \\frac{1}{e}$. $f'$ skifter fra − til +." }[o.fam],
      `$f(${xTex(o)}) = ${o.yTex}$, så ${o.type}et er $(${xTex(o)}, ${o.yTex})$.`];
  return {
    tekst: `Funksjonen er $${f}$${o.variant === "ln" ? " for $x > 0$" : ""}. Finn ekstremalpunktet, og avgjør om det er et toppunkt eller et bunnpunkt. Gi eksakte svar.`,
    svar: `${o.type[0].toUpperCase() + o.type.slice(1)} $(${o.variant === "ln" ? xTex(o) : o.x0}, ${o.yTex})$.`,
    losning, plass: 4,
  };
}

export default {
  id: "drofting",
  tittel: "Drøfting med eˣ, ln x og vendepunkter",
  beskrivelse: "Finn topp- og bunnpunkter til funksjoner med eˣ og ln x, og vendepunkter og krumning med den andrederiverte.",
  fag: ["R1"],
  tema: ["derivasjon"],
  ressurser: ["funksjon-og-derivert", "derivasjon-av-eksponential-og-logaritmefunksjoner"],
  samles: true,
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["vendepunkt", "krumning", "eksp", "ln"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    return { ...tekster(o), data: o };
  },
  fasit({ data: o }) {
    if (o.variant === "vendepunkt") return { type: "vektor", punkt: true, verdier: [o.vx, o.vy], tekst: `(${o.vx}, ${o.vy})` };
    if (o.variant === "krumning") return { type: "ulikhet", intervaller: krumning(o, o.d2[1] > 0, o.vx), tekst: o.d2[1] > 0 ? `x > ${o.vx}` : `x < ${o.vx}` };
    return { ...ekstremFasit(o.x0, o.y0, o.yT, o.type), tekst: `${o.type} (${o.xT || o.x0}, ${o.yT})` };
  },
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [], stor = (t) => t[0].toUpperCase() + t.slice(1);
    if (o.variant === "vendepunkt") {
      const v = (x, hva, steg) => { const y = verdi(o.p, x); if (x !== o.vx) ut.push({ svar: tex(`(${x}, ${y})`), hva, steg: steg.map(tex), nokkel: `vektor:${x};${y}` }); };
      v(-o.vx, "Fortegnsfeil da du løste $f''(x) = 0$.", [`${texPoly(o.d2)} = 0`, `x = ${-o.vx}`]);
      if (Number.isInteger(o.vx / 2)) v(o.vx / 2, "Glemte en faktor 2 da du deriverte $x^2$-leddet. $(x^2)'' = 2$.", [`f''(x) = ${texPoly([o.p[2], 6 * o.p[3]])}`]);
      if (o.vy !== 0) ut.push({ svar: tex(`(${o.vx}, 0)`), hva: "Brukte $f''(x) = 0$ som $y$-verdi. $y$-verdien er $f(x)$.", steg: [tex(`f''(${o.vx}) = 0`)], nokkel: `vektor:${o.vx};0` });
      return ut;
    }
    if (o.variant === "krumning") {
      const opp = o.d2[1] > 0, riktig = intervallNokkel(krumning(o, opp, o.vx));
      const ul = (l, t, hva) => { if (intervallNokkel(l) !== riktig) ut.push({ svar: tex(t), hva, steg: [tex(`f''(x) = ${texPoly(o.d2)}`)], nokkel: intervallNokkel(l) }); };
      ul(krumning(o, !opp, o.vx), opp ? `x < ${o.vx}` : `x > ${o.vx}`, "Byttet om. Grafen vender den hule siden opp der $f''(x) > 0$.");
      ul(krumning(o, opp, -o.vx), opp ? `x > ${-o.vx}` : `x < ${-o.vx}`, "Fortegnsfeil da du løste $f''(x) = 0$.");
      ul(krumning(o, !opp, -o.vx), opp ? `x < ${-o.vx}` : `x > ${-o.vx}`, "Fortegnsfeil, og byttet om hvor grafen vender den hule siden opp.");
      return ut;
    }
    const xT = o.variant === "ln" ? xTex(o) : String(o.x0);
    const legg = (svar, hva, steg, som) => ut.push({ svar, hva, steg: steg.map(tex), nokkel: "s:" + svar.replace(/\s/g, ""), som });
    const annen = o.type === "toppunkt" ? "bunnpunkt" : "toppunkt";
    legg(`${stor(annen)} $(${xT}, ${o.yTex})$.`, `Det er et ${o.type}. Sjekk fortegnet til $f'$ på hver side.`, [`f'(${xT}) = 0`], ekstremFasit(o.x0, o.y0, o.yT, annen));
    if (o.variant === "eksp") {
      const x1 = -o.x0, y1 = (x1 + o.p) * Math.exp(o.minus ? -x1 : x1);
      if (x1 !== o.x0) legg(`${stor(o.type)} $x = ${x1}$.`, "Fortegnsfeil da du løste $f'(x) = 0$.", [`x = ${x1}`], ekstremFasit(x1, y1, String(y1), o.type));
      legg(`${stor(o.type)} $(${o.x0}, 0)$.`, "Brukte $f'(x) = 0$ som $y$-verdi. $y$-verdien er $f(x)$.", [`f'(${o.x0}) = 0`], ekstremFasit(o.x0, 0, "0", o.type));
    } else if (o.fam === "xMinusLn") {
      if (o.a !== 1) legg(`Bunnpunkt $x = \\frac{1}{${o.a}}$.`, `Løste $1 - \\dfrac{${o.a}}{x} = 0$ feil. Gang med $x$: $x - ${o.a} = 0$.`, [`x = \\frac{1}{${o.a}}`], ekstremFasit(1 / o.a, 1 / o.a + o.a * Math.log(o.a), `1/${o.a} + ${o.a}ln(${o.a})`, "bunnpunkt"));
      legg(`Bunnpunkt $(${o.a}, ${o.a})$.`, `Glemte $\\ln ${o.a}$ da du regnet ut $f(${o.a})$.`, [`f(${o.a}) = ${o.a}`], ekstremFasit(o.a, o.a, String(o.a), "bunnpunkt"));
      if (o.a === 1) ut.pop();
    } else if (o.fam === "lnDelt") {
      legg("Toppunkt $(1, 0)$.", "Satte $\\ln x = 0$. Den deriverte er $\\dfrac{1 - \\ln x}{x^2}$, så det er $\\ln x = 1$.", ["\\ln x = 0"], ekstremFasit(1, 0, "0", "toppunkt"));
    } else {
      legg("Bunnpunkt $(e, e)$.", "Fortegnsfeil: $\\ln x + 1 = 0$ gir $\\ln x = -1$.", ["\\ln x = 1"], ekstremFasit(Math.E, Math.E, "e", "bunnpunkt"));
    }
    return ut;
  },
  kontroller({ data: o }) {
    const feil = [];
    if (o.variant === "vendepunkt" || o.variant === "krumning") {
      if (verdi(o.d2, o.vx) !== 0) feil.push("f″ er ikke null i vendepunktet");
      if (verdi(o.p, o.vx) !== o.vy) feil.push("y-verdien stemmer ikke");
    } else {
      const f = o.variant === "eksp" ? (x) => (x + o.p) * Math.exp(o.minus ? -x : x) : { xMinusLn: (x) => x - o.a * Math.log(x), lnDelt: (x) => Math.log(x) / x, xLn: (x) => x * Math.log(x) }[o.fam];
      const h = 1e-4, x = o.x0;
      if (Math.abs(f(x) - o.y0) > 1e-9) feil.push("y-verdien stemmer ikke");
      const topp = f(x) > f(x - h) && f(x) > f(x + h), bunn = f(x) < f(x - h) && f(x) < f(x + h);
      if ((o.type === "toppunkt" && !topp) || (o.type === "bunnpunkt" && !bunn)) feil.push("typen stemmer ikke");
    }
    return feil;
  },
};
