// Oppgavetype: parameterframstillinger av linjer (R1).
// Linja gjennom to punkter (mange svar er riktige, se fasittypen «linje» i sprint/retting.js),
// skjæring med en akse, farten til en gjenstand som beveger seg langs en linje, og skjæringen mellom to linjer.
// Oppgavene lages baklengs fra heltall, så svarene blir hele tall.

import { tex, nokkelTall, P } from "./hjelp.js";

const VARIANTER = [
  { verdi: "fraPunkter", tekst: "Linja gjennom to punkter" },
  { verdi: "aksen", tekst: "Skjæring med en akse" },
  { verdi: "bevegelse", tekst: "Farten til en gjenstand i bevegelse" },
  { verdi: "skjaering", tekst: "Skjæringen mellom to linjer" },
];

/** «1 + 2t», «3 - t», «4», «-2t». */
export function koord(a, u, p = "t") {
  const ledd = u === 0 ? "" : `${Math.abs(u) === 1 ? "" : Math.abs(u)}${p}`;
  if (a === 0) return u === 0 ? "0" : `${u < 0 ? "-" : ""}${ledd}`;
  return u === 0 ? String(a) : `${a} ${u < 0 ? "-" : "+"} ${ledd}`;
}
/** Parameterframstillingen i TeX og som tekst. */
const framstilling = (A, u, p = "t") => ({ tex: `x = ${koord(A[0], u[0], p)}, \\; y = ${koord(A[1], u[1], p)}`, tekst: `x = ${koord(A[0], u[0], p)}, y = ${koord(A[1], u[1], p)}` });
/** Fasit for linja gjennom A med retning u. */
export const linjeFasit = (A, u) => ({ type: "linje", punkt: A, retning: u, tekst: framstilling(A, u).tekst });
const kryss = (a, b) => a[0] * b[1] - a[1] * b[0];
/** Er linjene (A, u) og (B, w) den samme linja? */
const sammeLinje = (A, u, B, w) => kryss(u, w) === 0 && kryss([B[0] - A[0], B[1] - A[1]], u) === 0;
const punkt = (x, y) => `(${x}, ${y})`;

export function lagOppgave(variant, r) {
  const o = { variant };
  const ikke0 = (a, b) => { let x; do x = r.heltall(a, b); while (x === 0); return x; };
  if (variant === "fraPunkter") {
    o.A = [r.heltall(-5, 5), r.heltall(-5, 5)];
    do o.B = [r.heltall(-5, 5), r.heltall(-5, 5)]; while (o.B[0] === o.A[0] && o.B[1] === o.A[1]);
    o.u = [o.B[0] - o.A[0], o.B[1] - o.A[1]];
    return o;
  }
  if (variant === "aksen") {
    o.akse = r.velg(["x", "y"]);
    o.u = [ikke0(-3, 3), ikke0(-3, 3)];
    o.ts = ikke0(-3, 3);
    // Linja treffer aksen når t = ts
    const fri = r.heltall(-4, 4);
    o.A = o.akse === "x" ? [fri, -o.u[1] * o.ts] : [-o.u[0] * o.ts, fri];
    o.S = [o.A[0] + o.u[0] * o.ts, o.A[1] + o.u[1] * o.ts];
    return o;
  }
  if (variant === "bevegelse") {
    const [a, b] = r.velg([[3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [12, 5]]);
    o.u = [a * r.velg([1, -1]), b * r.velg([1, -1])];
    o.A = [r.heltall(-10, 10), r.heltall(-10, 10)];
    o.fasit = Math.hypot(a, b);
    o.ting = r.velg([["En båt", "båten"], ["Et skip", "skipet"], ["En drone", "dronen"]]);
    return o;
  }
  // skjaering: to linjer som skjærer hverandre i S, ℓ når t = t0 og m når s = s0
  o.S = [r.heltall(-4, 4), r.heltall(-4, 4)];
  do { o.u = [r.heltall(-3, 3), r.heltall(-3, 3)]; o.w = [r.heltall(-3, 3), r.heltall(-3, 3)]; }
  while (kryss(o.u, o.w) === 0 || (o.u[0] === 0 && o.u[1] === 0) || (o.w[0] === 0 && o.w[1] === 0));
  o.t0 = ikke0(-2, 2);
  do o.s0 = ikke0(-2, 2); while (o.s0 === o.t0);
  o.A = [o.S[0] - o.u[0] * o.t0, o.S[1] - o.u[1] * o.t0];
  o.B = [o.S[0] - o.w[0] * o.s0, o.S[1] - o.w[1] * o.s0];
  return o;
}

export function tekster(o) {
  if (o.variant === "fraPunkter") {
    const f = framstilling(o.A, o.u);
    return {
      instruks: "Finn en parameterframstilling for linja gjennom punktene.", kort: `$A${punkt(...o.A)}$ og $B${punkt(...o.B)}$`,
      tekst: `Linja $\\ell$ går gjennom punktene $A${punkt(...o.A)}$ og $B${punkt(...o.B)}$. Finn en parameterframstilling for $\\ell$.`,
      svar: `$${f.tex}$`,
      losning: [`En retningsvektor er $\\overrightarrow{AB} = [${o.B[0]} - ${P(o.A[0])}, ${o.B[1]} - ${P(o.A[1])}] = [${o.u[0]}, ${o.u[1]}]$.`, `Med $A$ som startpunkt er $\\ell: \\; ${f.tex}$.`, "Andre svar er også riktige, for eksempel med $B$ som startpunkt eller en annen retningsvektor som er parallell med $\\overrightarrow{AB}$."], plass: 3,
    };
  }
  if (o.variant === "aksen") {
    const f = framstilling(o.A, o.u), [k, i] = o.akse === "x" ? ["y", 1] : ["x", 0];
    return {
      tekst: `Linja $\\ell$ er gitt ved $${f.tex}$. Finn skjæringspunktet mellom $\\ell$ og $${o.akse}$-aksen.`,
      svar: tex(punkt(...o.S)),
      losning: [`På $${o.akse}$-aksen er $${k} = 0$: $${koord(o.A[i], o.u[i])} = 0$ gir $t = ${o.ts}$.`, `Sett inn $t = ${o.ts}$: $x = ${o.A[0]} + ${P(o.u[0])} \\cdot ${P(o.ts)} = ${o.S[0]}$ og $y = ${o.A[1]} + ${P(o.u[1])} \\cdot ${P(o.ts)} = ${o.S[1]}$.`, `Skjæringspunktet er $${punkt(...o.S)}$.`], plass: 3,
    };
  }
  if (o.variant === "bevegelse") {
    const f = framstilling(o.A, o.u);
    return {
      tekst: `${o.ting[0]} beveger seg langs en rett linje. Etter $t$ timer er posisjonen $${f.tex}$, der $x$ og $y$ er i kilometer. Hvor stor fart har ${o.ting[1]}?`,
      svar: `$${o.fasit}$ km/h`,
      losning: [`Fartsvektoren er retningsvektoren $[${o.u[0]}, ${o.u[1]}]$: så mange kilometer flytter ${o.ting[1]} seg i hver retning per time.`, `Farten er lengden: $\\sqrt{${P(o.u[0])}^2 + ${P(o.u[1])}^2} = \\sqrt{${o.fasit ** 2}} = ${o.fasit}$ km/h.`], plass: 2,
    };
  }
  const l = framstilling(o.A, o.u, "t"), m = framstilling(o.B, o.w, "s");
  return {
    tekst: `Linjene $\\ell: \\; ${l.tex}$ og $m: \\; ${m.tex}$ er gitt. Finn skjæringspunktet mellom linjene.`,
    svar: tex(punkt(...o.S)),
    losning: [`Sett koordinatene like, med ulike parametre: $${koord(o.A[0], o.u[0], "t")} = ${koord(o.B[0], o.w[0], "s")}$ og $${koord(o.A[1], o.u[1], "t")} = ${koord(o.B[1], o.w[1], "s")}$.`,
      `Likningssettet gir $t = ${o.t0}$ og $s = ${o.s0}$.`, `Sett $t = ${o.t0}$ inn i $\\ell$: skjæringspunktet er $${punkt(...o.S)}$.`], plass: 4,
  };
}

export default {
  id: "parameterframstilling",
  tittel: "Parameterframstilling av linjer",
  beskrivelse: "Finn en parameterframstilling for en linje, skjæringen med aksene og mellom to linjer, og farten til en gjenstand som beveger seg langs en linje.",
  fag: ["R1"],
  tema: ["vektorer"],
  ressurser: ["vektorer"],
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["fraPunkter", "aksen", "bevegelse", "skjaering"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    return { ...tekster(o), data: o };
  },
  fasit({ data: o }) {
    if (o.variant === "fraPunkter") return linjeFasit(o.A, o.u);
    if (o.variant === "bevegelse") return { type: "tall", verdier: [o.fasit], tekst: String(o.fasit) };
    return { type: "vektor", punkt: true, verdier: o.S, tekst: punkt(...o.S) };
  },
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [];
    const vek = (p, hva, steg) => { if (p.every(Number.isFinite) && (p[0] !== o.S[0] || p[1] !== o.S[1])) ut.push({ svar: tex(punkt(...p)), hva, steg: steg.map(tex), nokkel: `vektor:${p[0]};${p[1]}` }); };
    if (o.variant === "fraPunkter") {
      const linje = (A, u, hva, steg) => {
        if ((u[0] === 0 && u[1] === 0) || sammeLinje(A, u, o.A, o.u)) return;
        const f = framstilling(A, u);
        ut.push({ svar: `$${f.tex}$`, hva, steg: steg.map(tex), nokkel: "s:" + f.tekst.replace(/\s/g, ""), som: linjeFasit(A, u) });
      };
      linje(o.A, [o.A[0] + o.B[0], o.A[1] + o.B[1]], "La sammen koordinatene. Retningsvektoren er $\\overrightarrow{AB} = [x_B - x_A, y_B - y_A]$.", [`\\overrightarrow{AB} = [${o.A[0]} + ${P(o.B[0])}, ${o.A[1]} + ${P(o.B[1])}]`]);
      linje(o.u, o.A, "Byttet punktet og retningsvektoren. Tallene uten $t$ er et punkt på linja, og tallene foran $t$ er retningsvektoren.", [`\\overrightarrow{AB} = [${o.u[0]}, ${o.u[1]}]`, `${framstilling(o.u, o.A).tex}`]);
      linje(o.A, [o.u[1], o.u[0]], "Byttet koordinatene i retningsvektoren.", [`\\overrightarrow{AB} = [${o.u[1]}, ${o.u[0]}]`]);
    } else if (o.variant === "aksen") {
      const i = o.akse === "x" ? 1 : 0, j = 1 - i;
      ut.push({ svar: tex(`t = ${o.ts}`), hva: `Svarte med parameterverdien. Sett $t = ${o.ts}$ inn i $x$ og $y$ for å finne punktet.`, steg: [tex(`${koord(o.A[i], o.u[i])} = 0`), tex(`t = ${o.ts}`)], nokkel: nokkelTall([o.ts]) });
      const t2 = -o.ts;
      vek([o.A[0] + o.u[0] * t2, o.A[1] + o.u[1] * t2].map((v, k) => (k === i ? 0 : v)), "Fortegnsfeil da du løste likningen.", [`${koord(o.A[i], o.u[i])} = 0`, `t = ${t2}`]);
      // Satte den andre koordinaten lik null
      const t3 = -o.A[j] / o.u[j];
      if (Number.isInteger(t3)) { const p = [o.A[0] + o.u[0] * t3, o.A[1] + o.u[1] * t3]; vek(p, `Satte $${o.akse} = 0$. På $${o.akse}$-aksen er det ${o.akse === "x" ? "$y$" : "$x$"} som er $0$.`, [`${koord(o.A[j], o.u[j])} = 0`, `t = ${t3}`]); }
    } else if (o.variant === "bevegelse") {
      const [a, b] = o.u.map(Math.abs);
      const tall = (v, t, hva, steg) => { if (v !== o.fasit) ut.push({ svar: `$${t}$ km/h`, hva, steg: steg.map(tex), nokkel: nokkelTall([v]) }); };
      tall(a + b, String(a + b), "La sammen fartskomponentene. Farten er lengden av fartsvektoren: $\\sqrt{v_x^2 + v_y^2}$.", [`${a} + ${b} = ${a + b}`]);
      tall(a * a + b * b, String(a * a + b * b), "Glemte kvadratroten.", [`${P(o.u[0])}^2 + ${P(o.u[1])}^2 = ${a * a + b * b}`]);
      tall(Math.max(a, b), String(Math.max(a, b)), "Brukte bare den største komponenten av fartsvektoren.", [`v = ${Math.max(a, b)}`]);
    } else {
      ut.push({ svar: tex(`t = ${o.t0}, \\; s = ${o.s0}`), hva: "Svarte med parameterverdiene. Sett $t$ inn i $\\ell$ for å finne punktet.", steg: [tex(`t = ${o.t0}`), tex(`s = ${o.s0}`)], nokkel: nokkelTall([o.t0, o.s0]) });
      vek([o.B[0] + o.w[0] * o.t0, o.B[1] + o.w[1] * o.t0], "Satte $t$-verdien inn i linja $m$. Den hører til $\\ell$.", [`t = ${o.t0}`, `x = ${o.B[0]} + ${P(o.w[0])} \\cdot ${P(o.t0)}`]);
      vek([o.A[0] - o.u[0] * o.t0, o.A[1] - o.u[1] * o.t0], "Fortegnsfeil i parameteren.", [`t = ${-o.t0}`]);
    }
    return ut;
  },
  kontroller({ data: o }) {
    const feil = [];
    if (o.variant === "fraPunkter" && (o.A[0] + o.u[0] !== o.B[0] || o.A[1] + o.u[1] !== o.B[1])) feil.push("B ligger ikke på linja");
    if (o.variant === "aksen" && o.S[o.akse === "x" ? 1 : 0] !== 0) feil.push("punktet ligger ikke på aksen");
    if (o.variant === "bevegelse" && Math.hypot(...o.u) !== o.fasit) feil.push("farten stemmer ikke");
    if (o.variant === "skjaering") {
      if (o.A[0] + o.u[0] * o.t0 !== o.S[0] || o.A[1] + o.u[1] * o.t0 !== o.S[1]) feil.push("S ligger ikke på ℓ");
      if (o.B[0] + o.w[0] * o.s0 !== o.S[0] || o.B[1] + o.w[1] * o.s0 !== o.S[1]) feil.push("S ligger ikke på m");
      if (kryss(o.u, o.w) === 0) feil.push("linjene er parallelle");
    }
    return feil;
  },
};
