// Oppgavetype: rasjonale likninger og ulikheter (1T).
// (ax + b)/(x − p) = k, a/(x − p) = b/(x − q), (x − a)/(x − b) > 0 og (x + c)/(x − b) > k.
// Oppgavene lages baklengs fra hele tall. I ulikhetene er nullpunktet til nevneren aldri med.

import { tex, lin, faktor, ulike, nokkelTall, pm, P } from "./hjelp.js";
import { intervallNokkel } from "../sprint/retting.js";
import { losningsmengde, ulikhetTekst, ulikhetTex } from "./hjelp-fortegn.js";

const VARIANTER = [
  { verdi: "likning", tekst: "Brøk lik et tall" },
  { verdi: "toBroker", tekst: "To brøker som er like" },
  { verdi: "ulikhet", tekst: "Brøk større eller mindre enn 0" },
  { verdi: "ulikhetK", tekst: "Brøk større eller mindre enn et tall" },
];
const OP = [">", ">=", "<", "<="];
const OPTEX = { ">": ">", ">=": "\\geq", "<": "<", "<=": "\\leq" };
const MOTSATT = { ">": "<", ">=": "<=", "<": ">", "<=": ">=" };

export function lagOppgave(variant, r) {
  const o = { variant };
  const ikke0 = (a, b) => { let x; do x = r.heltall(a, b); while (x === 0); return x; };
  if (variant === "likning") {
    do { o.p = r.heltall(-5, 5); o.s = r.heltall(-6, 6); o.a = ikke0(-4, 4); o.k = ikke0(-4, 4); } while (o.s === o.p || o.a === o.k);
    o.b = o.k * (o.s - o.p) - o.a * o.s;
    return o;
  }
  if (variant === "toBroker") {
    for (;;) {
      [o.p, o.q] = ulike(r, -5, 5, 2);
      o.a = ikke0(-5, 5); o.b = ikke0(-5, 5);
      if (o.a === o.b) continue;
      o.s = (o.a * o.q - o.b * o.p) / (o.a - o.b);
      if (Number.isInteger(o.s) && o.s !== o.p && o.s !== o.q && Math.abs(o.s) <= 12) break;
    }
    return o;
  }
  o.op = r.velg(OP);
  if (variant === "ulikhet") {
    [o.t, o.n] = ulike(r, -6, 6, 2);   // nullpunktet til telleren og til nevneren
    o.losning = losningsmengde([o.t, o.n].sort((u, v) => u - v), o.op, [o.n]);
    return o;
  }
  // (x + c)/(x − n) op k  ⇔  (1 − k)(x − t)/(x − n) op 0
  do { [o.t, o.n] = ulike(r, -5, 5, 2); o.k = r.velg([-2, -1, 2, 3]); } while (false);
  o.c = o.t * (o.k - 1) - o.k * o.n;
  o.op2 = 1 - o.k > 0 ? o.op : MOTSATT[o.op];
  o.losning = losningsmengde([o.t, o.n].sort((u, v) => u - v), o.op2, [o.n]);
  return o;
}

const brok = (t, n) => `\\dfrac{${t}}{${n}}`;

export function tekster(o) {
  if (o.variant === "likning") {
    const v = brok(lin(o.a, o.b), lin(1, -o.p));
    return {
      instruks: "Løs likningen.", kort: tex(`${v} = ${o.k}`), tekst: `Løs likningen $${v} = ${o.k}$.`,
      svar: tex(`x = ${o.s}`),
      losning: [`$x \\neq ${o.p}$. Gang begge sider med $${faktor(o.p)}$: $${lin(o.a, o.b)} = ${o.k}${faktor(o.p)}$.`,
        `$${lin(o.a, o.b)} = ${lin(o.k, -o.k * o.p)}$ gir $${lin(o.a - o.k, 0)} = ${-o.k * o.p - o.b}$, så $x = ${o.s}$.`, `$x = ${o.s}$ er ikke $${o.p}$, så løsningen gjelder.`], plass: 3,
    };
  }
  if (o.variant === "toBroker") {
    const v = `${brok(o.a, lin(1, -o.p))} = ${brok(o.b, lin(1, -o.q))}`;
    return {
      instruks: "Løs likningen.", kort: tex(v), tekst: `Løs likningen $${v}$.`,
      svar: tex(`x = ${o.s}`),
      losning: [`$x \\neq ${o.p}$ og $x \\neq ${o.q}$. Gang kryss: $${o.a}${faktor(o.q)} = ${o.b}${faktor(o.p)}$.`,
        `$${lin(o.a, -o.a * o.q)} = ${lin(o.b, -o.b * o.p)}$ gir $${lin(o.a - o.b, 0)} = ${o.a * o.q - o.b * o.p}$, så $x = ${o.s}$.`], plass: 3,
    };
  }
  if (o.variant === "ulikhet") {
    const v = brok(lin(1, -o.t), lin(1, -o.n));
    return {
      instruks: "Løs ulikheten.", kort: tex(`${v} ${OPTEX[o.op]} 0`), tekst: `Løs ulikheten $${v} ${OPTEX[o.op]} 0$.`,
      svar: tex(ulikhetTex(o.losning)),
      losning: [`Telleren er null i $x = ${o.t}$, og nevneren i $x = ${o.n}$. Der er brøken ikke definert.`,
        `Fortegnsskjema: brøken er positiv for $x > ${Math.max(o.t, o.n)}$ og skifter fortegn i $x = ${o.t}$ og $x = ${o.n}$.`,
        `Løsningen er $${ulikhetTex(o.losning)}$. $x = ${o.n}$ er aldri med.`], plass: 4,
    };
  }
  const v = brok(lin(1, o.c), lin(1, -o.n)), samlet = brok(`${1 - o.k === 1 ? "" : 1 - o.k === -1 ? "-" : 1 - o.k}${faktor(o.t)}`, lin(1, -o.n));
  return {
    tekst: `Løs ulikheten $${v} ${OPTEX[o.op]} ${o.k}$.`,
    svar: tex(ulikhetTex(o.losning)),
    losning: [`Ikke gang med nevneren, for fortegnet til $${lin(1, -o.n)}$ kan skifte. Flytt over: $${v} - ${P(o.k)} ${OPTEX[o.op]} 0$.`,
      `Felles nevner: $\\dfrac{${lin(1, o.c)} ${o.k < 0 ? "+" : "-"} ${Math.abs(o.k)}${faktor(o.n)}}{${lin(1, -o.n)}} = ${samlet} ${OPTEX[o.op]} 0$.`,
      `Fortegnsskjema med $x = ${o.t}$ og $x = ${o.n}$ gir $${ulikhetTex(o.losning)}$. $x = ${o.n}$ er aldri med.`], plass: 4,
  };
}

export default {
  id: "rasjonale-likninger",
  tittel: "Rasjonale likninger og ulikheter",
  beskrivelse: "Løs likninger med x i nevneren, og løs rasjonale ulikheter med fortegnsskjema.",
  fag: ["1T"],
  tema: ["likninger", "funksjoner"],
  ressurser: ["rasjonale-funksjoner", "andregradsulikheter"],
  samles: true,
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["likning", "toBroker", "ulikhet", "ulikhetK"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    return { ...tekster(o), data: o };
  },
  sprint: ["likning"],
  fasit({ data: o }) {
    if (o.variant === "likning" || o.variant === "toBroker") return { type: "tall", verdier: [o.s], tekst: String(o.s) };
    return { type: "ulikhet", intervaller: o.losning, tekst: ulikhetTekst(o.losning) };
  },
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [];
    const tall = (v, t, hva, steg) => { if (Number.isFinite(v) && Math.abs(v - o.s) > 1e-9) ut.push({ svar: tex(`x = ${t}`), hva, steg: steg.map(tex), nokkel: nokkelTall([Math.round(v * 1e6) / 1e6]) }); };
    const brk = (t, n) => (Number.isInteger(t / n) ? String(t / n) : `\\dfrac{${n < 0 ? -t : t}}{${Math.abs(n)}}`);
    if (o.variant === "likning") {
      // Ganget bare x med k, ikke hele parentesen: ax + b = kx − p
      const v1 = (-o.p - o.b) / (o.a - o.k);
      tall(v1, brk(-o.p - o.b, o.a - o.k), `Ganget bare $x$ med $${o.k}$. Hele parentesen $${faktor(o.p)}$ skal ganges med $${o.k}$.`, [`${lin(o.a, o.b)} = ${o.k}x - ${P(o.p)}`]);
      const v2 = (o.k * o.p - o.b) / (o.a - o.k);
      tall(v2, brk(o.k * o.p - o.b, o.a - o.k), "Fortegnsfeil da du ganget ut parentesen.", [`${lin(o.a, o.b)} = ${lin(o.k, o.k * o.p)}`]);
      tall(o.p, String(o.p), `$x = ${o.p}$ gjør nevneren null, så det kan ikke være en løsning.`, [`x - ${P(o.p)} = 0`]);
    } else if (o.variant === "toBroker") {
      const v1 = (o.a * o.p - o.b * o.q) / (o.a - o.b);
      tall(v1, brk(o.a * o.p - o.b * o.q, o.a - o.b), "Ganget telleren med sin egen nevner. Gang kryss: telleren på hver side med nevneren på den andre.", [`${o.a}${faktor(o.p)} = ${o.b}${faktor(o.q)}`]);
      const v2 = (o.b * o.p - o.a * o.q) / (o.a - o.b);
      tall(v2, brk(o.b * o.p - o.a * o.q, o.a - o.b), "Fortegnsfeil da du samlet leddene.", [`${lin(o.a - o.b, 0)} = ${o.b * o.p - o.a * o.q}`]);
      tall(o.p, String(o.p), `$x = ${o.p}$ gjør en nevner null, så det kan ikke være en løsning.`, [`x = ${o.p}`]);
    } else {
      const ul = (liste, hva, steg) => { if (liste.length && intervallNokkel(liste) !== intervallNokkel(o.losning)) ut.push({ svar: tex(ulikhetTex(liste)), hva, steg: steg.map(tex), nokkel: intervallNokkel(liste) }); };
      const op = o.op2 || o.op, sort = [o.t, o.n].sort((u, v) => u - v);
      ul(losningsmengde(sort, op, []).map((i) => ({ ...i })), `Tok med $x = ${o.n}$. Der er nevneren null, så brøken er ikke definert.`, [`x = ${o.n} \\text{ er med}`]);
      ul(losningsmengde(sort, MOTSATT[op], [o.n]), "Valgte områdene med feil fortegn.", ["\\text{Fortegnet byttet}"]);
      if (o.variant === "ulikhetK") {
        // Ganget med nevneren som om den var positiv: x + c op k(x − n)
        const x0 = o.t, gt = (1 - o.k > 0) === (o.op[0] === ">");
        const l = [gt ? { lo: x0, loMed: o.op.length === 2, hi: Infinity, hiMed: false } : { lo: -Infinity, loMed: false, hi: x0, hiMed: o.op.length === 2 }];
        ul(l, `Ganget med $${lin(1, -o.n)}$ uten å vite fortegnet. Den kan være negativ, og da snur ulikheten. Flytt over og bruk fortegnsskjema.`, [`${lin(1, o.c)} ${OPTEX[o.op]} ${o.k}${faktor(o.n)}`]);
      }
    }
    return ut;
  },
  kontroller({ data: o }) {
    const feil = [];
    if (o.variant === "likning" && (o.a * o.s + o.b !== o.k * (o.s - o.p) || o.s === o.p)) feil.push("løsningen stemmer ikke");
    if (o.variant === "toBroker" && Math.abs(o.a * (o.s - o.q) - o.b * (o.s - o.p)) > 1e-9) feil.push("løsningen stemmer ikke");
    if (o.losning) {
      const f = o.variant === "ulikhet" ? (x) => (x - o.t) / (x - o.n) : (x) => (x + o.c) / (x - o.n) - o.k;
      for (const x of [-20, -5.5, -4.5, -3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 20, o.t, o.n]) {
        const v = f(x), def = x !== o.n;
        const skal = def && (o.op === ">" ? v > 0 : o.op === ">=" ? v >= -1e-12 : o.op === "<" ? v < 0 : v <= 1e-12);
        const er = o.losning.some((i) => (x > i.lo || (x === i.lo && i.loMed)) && (x < i.hi || (x === i.hi && i.hiMed)));
        if (skal !== er) { feil.push(`løsningsmengden stemmer ikke i x = ${x}`); break; }
      }
    }
    return feil;
  },
};
