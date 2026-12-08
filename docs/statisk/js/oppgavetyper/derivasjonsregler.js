// Oppgavetype: derivasjonsregler.
//
// Lager funksjoner som skal deriveres, sammen med en mal for f′ med tomme bokser (A, B, C),
// fasiten til boksene og den deriverte på ryddig form. Øvingen (ovelser/derivasjonsregler.js)
// og oppgavegeneratoren bruker begge denne fila.
//
// Nivå 1: potens- og sumregelen. Nivå 2: kjerneregelen. Nivå 3: eksponential- og logaritmefunksjoner.
// Nivå 4: produktregelen. Nivå 5: brøkregelen. Nivå 6: blandet.
//
// Tekstene er vanlig tekst med formler i $…$, ikke HTML. Visningen tegner formlene.
// Testene sjekker at f′ med fasiten, og den ryddige f′, stemmer med en numerisk derivert av f.

import { texPoly } from "../utforskere/polynom-matte.js";
import { nokkelUttrykk } from "./hjelp.js";

/** Formel i teksten. Visningen tegner den. */
const tex = (s) => `$${s}$`;
/** Tallet foran et ledd: 1 → «», −1 → «−». */
const koef = (c) => (c === 1 ? "" : c === -1 ? "-" : String(c));
/** Potens, uten eksponent 1. */
const pot = (grunntall, e) => (e === 1 ? grunntall : `${grunntall}^{${e}}`);
/** Brøken t/n ganger 1/nevner, forkortet: brokTex(3, 2, "x") gir 3/(2x). */
function brokTex(t, n, nevner) {
  const fortegn = t < 0 ? "-" : "";
  if (t % n === 0) return `${fortegn}\\dfrac{${Math.abs(t / n)}}{${nevner}}`;
  return `${fortegn}\\dfrac{${Math.abs(t)}}{${n}${nevner}}`;
}

export const B = (n) => `\\boxed{\\,\\mathsf{${n}}\\,}`;

/**
 * Malen med tallene satt inn i boksene, på ryddig form: «+ −3» blir «− 3», 1x blir x, ledd med 0 forsvinner.
 * Polynomer skrives med texPoly. Brukes til feilsvarene i flervalg.
 */
export function fyllMal(o, svar) {
  if (o.type === "potens" && o.variant <= 2) return texPoly([svar[2], svar[1], svar[0]]);
  // Tallene settes inn med merker « », så bare de innsatte tallene ryddes
  let i = 0;
  let s = o.mal.replace(/\\boxed\{\\,\\mathsf\{[A-Z]\}\\,\}/g, () => `«${texTall(svar[i++])}»`);
  s = s.replace(/\\dfrac\{«(-?)\\tfrac\{(\d+)\}\{2\}»\}\{/g, (_, m, t) => `${m}\\dfrac{${t}}{2`);
  s = s.replace(/\\dfrac\{«-([^»]+)»\}/g, "-\\dfrac{«$1»}");
  s = s.replace(/ \+ «0»(x(\^\{[^}]*\})?)?(?![\d.])/g, "").replace(/«0»(x(\^\{[^}]*\})?)? \+ /g, "").replace(/\(«0» \+ /g, "(");
  s = s.replace(/\+ -/g, "- ").replace(/\+ «-/g, "- «").replace(/«1»(?=[a-z(\\])/g, "").replace(/«-1»(?=[a-z(\\])/g, "-");
  return s.replace(/[«»]/g, "");
}

/** Ledd «+ q» eller «− q» i TeX, tomt for q = 0. */
const pm = (q) => (q === 0 ? "" : ` ${q < 0 ? "-" : "+"} ${Math.abs(q)}`);
/** px + q i TeX. */
const lin = (p, q) => `${p === 1 ? "" : p === -1 ? "-" : p}x${pm(q)}`;
/** Brøk i TeX for et tall med nevner 1 eller 2. */
export const texTall = (x) => (Number.isInteger(x) ? String(x) : `${x < 0 ? "-" : ""}\\tfrac{${Math.abs(x * 2)}}{2}`);

const NAVN = { 1: "potens", 2: "kjerne", 3: "ekspln", 4: "produkt", 5: "brok" };

/** Ren funksjon: lag en oppgave på et nivå. r er en tilfeldighetsgenerator fra lagTilfeldig(). */
export function lagOppgave(niva, r, fastVariant = null) {
  const ikkeNull = (a, b) => { let t; do t = r.heltall(a, b); while (t === 0); return t; };
  const type = niva === 6 ? NAVN[r.heltall(1, 5)] : NAVN[niva];
  // Variant trekkes alltid, så ?frø= gir de samme oppgavene som før
  const trukket = r.heltall(1, 3);
  const variant = fastVariant ?? trukket;
  const o = { niva, type, variant };

  if (type === "potens") {
    if (variant <= 2) {
      const k = [r.heltall(-9, 9), r.heltall(-6, 6), ikkeNull(-5, 5), ikkeNull(-3, 3)];
      o.ftex = texPoly(k);
      o.f = (x) => k[0] + k[1] * x + k[2] * x * x + k[3] * x ** 3;
      o.mal = `${B("A")}x^2 + ${B("B")}x + ${B("C")}`;
      o.svar = [3 * k[3], 2 * k[2], k[1]];
      o.df = ([A, Bv, C]) => (x) => A * x * x + Bv * x + C;
      o.dftex = texPoly([k[1], 2 * k[2], 3 * k[3]]);
      o.feil = [{ svar: [k[3], k[2], k[1]], melding: `Husk å gange med eksponenten: ${tex("(x^n)' = n \\cdot x^{n-1}")}. For eksempel blir ${tex("x^3")} til ${tex("3x^2")}.` }];
      o.hint = `Deriver ledd for ledd med ${tex("(x^n)' = n x^{n-1}")}. Konstantleddet forsvinner.`;
    } else {
      // Potenser med negativ eller brøk-eksponent: a/x + b√x
      const a = ikkeNull(-6, 6), b = 2 * ikkeNull(-3, 3);
      o.ftex = `\\dfrac{${a}}{x} ${b < 0 ? "-" : "+"} ${Math.abs(b)}\\sqrt{x}`;
      o.f = (x) => a / x + b * Math.sqrt(x);
      o.mal = `\\dfrac{${B("A")}}{x^2} + \\dfrac{${B("B")}}{\\sqrt{x}}`;
      o.svar = [-a, b / 2];
      o.df = ([A, Bv]) => (x) => A / (x * x) + Bv / Math.sqrt(x);
      o.dftex = `${a > 0 ? "-" : ""}\\dfrac{${Math.abs(a)}}{x^2} ${b < 0 ? "-" : "+"} \\dfrac{${Math.abs(b / 2)}}{\\sqrt{x}}`;
      o.feil = [{ svar: [a, b / 2], melding: `Sjekk fortegnet: ${tex("\\frac{1}{x} = x^{-1}")}, så den deriverte er ${tex("-1 \\cdot x^{-2} = -\\frac{1}{x^2}")}.` }];
      o.hint = `Skriv om til potenser: ${tex("\\frac{1}{x} = x^{-1}")} og ${tex("\\sqrt{x} = x^{\\frac{1}{2}}")}. Bruk så ${tex("(x^n)' = n x^{n-1}")}.`;
      o.punkter = [0.5, 1, 2, 3.7];
    }
  } else if (type === "kjerne") {
    if (variant === 1) {
      const p = ikkeNull(-4, 4), q = r.heltall(-5, 5), n = r.heltall(2, 5);
      o.ftex = `(${lin(p, q)})^{${n}}`;
      o.f = (x) => (p * x + q) ** n;
      o.mal = `${B("A")}(${lin(p, q)})^{${n - 1}}`;
      o.svar = [n * p];
      o.df = ([A]) => (x) => A * (p * x + q) ** (n - 1);
      o.dftex = `${n * p}${pot(`(${lin(p, q)})`, n - 1)}`;
      o.feil = [{ svar: [n], melding: `Du har glemt den indre deriverte. Kjernen er ${tex(`u = ${lin(p, q)}`)}, og ${tex(`u' = ${p}`)}. Gang med den.` }];
      o.hint = `Kjernen er ${tex(`u = ${lin(p, q)}`)}. Da er ${tex(`f'(x) = ${n}u^{${n - 1}} \\cdot u'`)}.`;
    } else if (variant === 2) {
      const q = ikkeNull(-5, 5), n = r.heltall(2, 4);
      o.ftex = `(x^2${pm(q)})^{${n}}`;
      o.f = (x) => (x * x + q) ** n;
      o.mal = `${B("A")}x(x^2${pm(q)})^{${n - 1}}`;
      o.svar = [2 * n];
      o.df = ([A]) => (x) => A * x * (x * x + q) ** (n - 1);
      o.dftex = `${2 * n}x${pot(`(x^2${pm(q)})`, n - 1)}`;
      o.feil = [{ svar: [n], melding: `Du har glemt den indre deriverte. Kjernen er ${tex(`u = x^2${pm(q)}`)}, og ${tex("u' = 2x")}.` }];
      o.hint = `Kjernen er ${tex(`u = x^2${pm(q)}`)}, med ${tex("u' = 2x")}. Da er ${tex(`f'(x) = ${n}u^{${n - 1}} \\cdot 2x`)}.`;
    } else {
      const p = ikkeNull(-6, 6), q = r.heltall(1, 9);
      o.ftex = `\\sqrt{${lin(p, q)}}`;
      o.f = (x) => Math.sqrt(p * x + q);
      o.mal = `\\dfrac{${B("A")}}{\\sqrt{${lin(p, q)}}}`;
      o.svar = [p / 2];
      o.df = ([A]) => (x) => A / Math.sqrt(p * x + q);
      o.dftex = brokTex(p, 2, `\\sqrt{${lin(p, q)}}`);
      o.feil = [{ svar: [0.5], melding: `Du har glemt den indre deriverte. Kjernen er ${tex(`u = ${lin(p, q)}`)}, og ${tex(`u' = ${p}`)}.` }];
      o.hint = `${tex("(\\sqrt{u})' = \\dfrac{1}{2\\sqrt{u}} \\cdot u'")}. Du kan skrive brøk som 3/2.`;
      o.punkter = [0, 0.05, -0.05];
    }
  } else if (type === "ekspln") {
    if (variant === 1) {
      const a = ikkeNull(-5, 5), k = ikkeNull(-4, 4);
      o.ftex = `${a === 1 ? "" : a === -1 ? "-" : a}e^{${k === 1 ? "" : k === -1 ? "-" : k}x}`;
      o.f = (x) => a * Math.exp(k * x);
      o.mal = `${B("A")}e^{${k === 1 ? "" : k === -1 ? "-" : k}x}`;
      o.svar = [a * k];
      o.df = ([A]) => (x) => A * Math.exp(k * x);
      o.dftex = `${koef(a * k)}e^{${koef(k)}x}`;
      o.feil = [{ svar: [a], melding: `Du har glemt den indre deriverte. Eksponenten ${tex(`u = ${k}x`)} har ${tex(`u' = ${k}`)}.` }];
      o.hint = `${tex("(e^{kx})' = k e^{kx}")}, etter kjerneregelen.`;
    } else if (variant === 2) {
      const a = ikkeNull(-6, 6);
      o.ftex = `${a === 1 ? "" : a === -1 ? "-" : a}\\ln x`;
      o.f = (x) => a * Math.log(x);
      o.mal = `\\dfrac{${B("A")}}{x}`;
      o.svar = [a];
      o.df = ([A]) => (x) => A / x;
      o.dftex = brokTex(a, 1, "x");
      o.feil = [];
      o.hint = `${tex("(\\ln x)' = \\dfrac{1}{x}")}. Tallet foran blir stående.`;
      o.punkter = [0.5, 1, 2, 4];
    } else {
      const p = ikkeNull(-5, 5), q = r.heltall(1, 6);
      o.ftex = `\\ln(${lin(p, q)})`;
      o.f = (x) => Math.log(p * x + q);
      o.mal = `\\dfrac{${B("A")}}{${lin(p, q)}}`;
      o.svar = [p];
      o.df = ([A]) => (x) => A / (p * x + q);
      o.dftex = brokTex(p, 1, lin(p, q));
      o.feil = [{ svar: [1], melding: `Du har glemt den indre deriverte. Kjernen er ${tex(`u = ${lin(p, q)}`)}, og ${tex(`u' = ${p}`)}.` }];
      o.hint = `${tex("(\\ln u)' = \\dfrac{u'}{u}")}.`;
      o.punkter = [0, 0.05, -0.05];
    }
  } else if (type === "produkt") {
    if (variant === 1) {
      const n = r.heltall(1, 3);
      o.ftex = `x${n === 1 ? "" : `^{${n}}`}e^x`;
      o.f = (x) => x ** n * Math.exp(x);
      o.mal = n === 1 ? `(${B("A")} + ${B("B")}x)e^x` : `(${B("A")}x^{${n - 1}} + ${B("B")}x^{${n}})e^x`;
      o.svar = [n, 1];
      o.df = ([A, Bv]) => (x) => (A * x ** (n - 1) + Bv * x ** n) * Math.exp(x);
      o.dftex = `\\left(${texPoly(Array.from({ length: n + 1 }, (_, i) => (i === n ? 1 : i === n - 1 ? n : 0)))}\\right)e^x`;
      o.feil = [{ svar: [n, 0], melding: `Produktregelen er ${tex("(uv)' = u'v + uv'")}. Du har bare tatt med ${tex("u'v")}. Hva med ${tex("u \\cdot v'")}?` }];
      o.hint = `${tex(`u = x${n === 1 ? "" : `^{${n}}`}`)} og ${tex("v = e^x")}. Da er ${tex(`u' = ${n === 1 ? "1" : `${n}x${n === 2 ? "" : `^{${n - 1}}`}`}`)} og ${tex("v' = e^x")}.`;
    } else if (variant === 2) {
      const a = ikkeNull(-4, 4);
      o.ftex = `${a === 1 ? "" : a === -1 ? "-" : a}x\\ln x`;
      o.f = (x) => a * x * Math.log(x);
      o.mal = `${B("A")}\\ln x + ${B("B")}`;
      o.svar = [a, a];
      o.df = ([A, Bv]) => (x) => A * Math.log(x) + Bv;
      o.dftex = `${koef(a)}\\ln x${pm(a)}`;
      o.feil = [{ svar: [a, 0], melding: `Produktregelen har to ledd. Du mangler ${tex("u \\cdot v' = x \\cdot \\frac{1}{x}")}.` }];
      o.hint = `${tex(`u = ${a === 1 ? "" : a === -1 ? "-" : a}x`)} og ${tex("v = \\ln x")}. Bruk ${tex("(uv)' = u'v + uv'")}.`;
      o.punkter = [0.5, 1, 2, 4];
    } else {
      const a = ikkeNull(-3, 3), b = r.heltall(-4, 4), c = ikkeNull(-3, 3), d = r.heltall(-4, 4);
      o.ftex = `(${lin(a, b)})(${lin(c, d)})`;
      o.f = (x) => (a * x + b) * (c * x + d);
      o.mal = `${B("A")}x + ${B("B")}`;
      o.svar = [2 * a * c, a * d + b * c];
      o.df = ([A, Bv]) => (x) => A * x + Bv;
      o.dftex = texPoly([a * d + b * c, 2 * a * c]);
      o.feil = [{ svar: [0, a * c], melding: `Den deriverte av et produkt er ikke produktet av de deriverte. Bruk ${tex("(uv)' = u'v + uv'")}.` }];
      o.hint = `${tex(`u = ${lin(a, b)}`)} og ${tex(`v = ${lin(c, d)}`)}. Eller gang ut parentesene først.`;
    }
  } else {
    if (variant <= 2) {
      let a, b, c, d;
      do { a = ikkeNull(-3, 3); b = r.heltall(-5, 5); c = ikkeNull(-2, 2); d = r.heltall(-5, 5); } while (a * d - b * c === 0);
      o.ftex = `\\dfrac{${lin(a, b)}}{${lin(c, d)}}`;
      o.f = (x) => (a * x + b) / (c * x + d);
      o.mal = `\\dfrac{${B("A")}}{(${lin(c, d)})^2}`;
      o.svar = [a * d - b * c];
      o.df = ([A]) => (x) => A / (c * x + d) ** 2;
      o.dftex = brokTex(a * d - b * c, 1, `(${lin(c, d)})^2`);
      o.feil = [{ svar: [b * c - a * d], melding: `Sjekk rekkefølgen i telleren: ${tex("\\left(\\dfrac{u}{v}\\right)' = \\dfrac{u'v - uv'}{v^2}")}. Det er ${tex("u'v")} først.` }];
      o.hint = `${tex(`u = ${lin(a, b)}`)} og ${tex(`v = ${lin(c, d)}`)}. Regn ut ${tex("u'v - uv'")}, og se at x-leddene forsvinner.`;
      o.punkter = [-d / c + 0.5, -d / c + 1.5, -d / c - 1.3];
    } else {
      const q = r.heltall(1, 4);
      o.ftex = `\\dfrac{x}{x^2 + ${q}}`;
      o.f = (x) => x / (x * x + q);
      o.mal = `\\dfrac{${B("A")} + ${B("B")}x^2}{(x^2 + ${q})^2}`;
      o.svar = [q, -1];
      o.df = ([A, Bv]) => (x) => (A + Bv * x * x) / (x * x + q) ** 2;
      o.dftex = `\\dfrac{${q} - x^2}{(x^2 + ${q})^2}`;
      o.feil = [{ svar: [q, 1], melding: `Sjekk fortegnet: ${tex(`u'v - uv' = 1 \\cdot (x^2 + ${q}) - x \\cdot 2x`)}.` }, { svar: [-q, 1], melding: `Sjekk rekkefølgen i telleren: Det er ${tex("u'v - uv'")}, ikke ${tex("uv' - u'v")}.` }];
      o.hint = `${tex("u = x")} og ${tex(`v = x^2 + ${q}`)}. Regn ut ${tex("u'v - uv'")}.`;
    }
  }
  o.punkter ||= [-1.3, 0.4, 1.7];
  return o;
}

/** Malen med fasiten satt inn i boksene, i TeX. */
export function texMalMedSvar(o) {
  return o.mal.replace(/\\boxed\{\\,\\mathsf\{([ABC])\}\\,\}/g, (_, n) => `{${texTall(o.svar["ABC".indexOf(n)])}}`);
}

/** Kontroll for testene: f′ fra fasiten stemmer med en numerisk derivert av f. Gir en liste med feil. */
export function kontroller(o) {
  const d = o.df(o.svar);
  for (const x of o.punkter) {
    const h = 1e-5, num = (o.f(x + h) - o.f(x - h)) / (2 * h);
    if (!Number.isFinite(num) || Math.abs(num - d(x)) > 1e-4 * (1 + Math.abs(num))) return [`${o.type}${o.variant} ${o.ftex} x=${x}`];
  }
  return [];
}

// ------------------------------------------------------------------ oppgavetypen
const REGLER = [
  { verdi: "polynom", tekst: "Polynomer", fag: ["1T", "R1"], niva: 1, varianter: [1, 2] },
  { verdi: "potens", tekst: "Negative eksponenter og kvadratrot", fag: ["R1"], niva: 1, varianter: [3] },
  { verdi: "kjerne", tekst: "Kjerneregelen", fag: ["R1"], niva: 2 },
  { verdi: "ekspln", tekst: "Eksponential- og logaritmefunksjoner", fag: ["R1"], niva: 3 },
  { verdi: "produkt", tekst: "Produktregelen", fag: ["R1"], niva: 4 },
  { verdi: "brok", tekst: "Brøkregelen", fag: ["R1"], niva: 5 },
];

export default {
  id: "derivasjonsregler",
  tittel: "Derivasjonsregler",
  beskrivelse: "Deriver polynomer, kjerner, eksponential- og logaritmefunksjoner, produkter og brøker.",
  fag: ["1T", "R1"],
  tema: ["derivasjon"],
  ovelse: "derivasjonsregler",
  felles: "Deriver funksjonene.",
  innstillinger: [
    { id: "regler", type: "flervalg", tittel: "Regler", valg: REGLER, standard: ["polynom", "kjerne", "ekspln", "produkt", "brok"] },
    { id: "mal", type: "avpaa", tittel: "Vis malen med bokser (A, B, C)", standard: false },
  ],
  lag(r, innst) {
    const valgt = r.velg(innst.regler);
    const regel = REGLER.find((x) => x.verdi === valgt);
    const variant = regel.varianter ? r.velg(regel.varianter) : r.heltall(1, 3);
    const o = lagOppgave(regel.niva, r, variant);
    const f = `f(x) = ${o.ftex}`;
    const mal = `f'(x) = ${o.mal}`;
    return {
      tekst: `Deriver ${tex(f)}.` + (innst.mal ? ` Fyll inn tallene i boksene:\n${tex(mal)}` : ""),
      kort: tex(f) + (innst.mal ? `\n${tex(mal)}` : ""),
      svar: tex(`f'(x) = ${o.dftex}`),
      losning: [o.hint, tex(`f'(x) = ${o.dftex}`)],
      plass: innst.mal ? 1 : 2,
      data: o,
    };
  },
  sprint: true,
  fasit: ({ data: o }) => ({ type: "uttrykk", f: (v) => o.df(o.svar)(v.x), punkter: o.punkter, tekst: o.dftex }),
  kontroller: (oppgave) => kontroller(oppgave.data),
  /**
   * Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. Bygger på feilene i
   * lagOppgave() (de samme som øvingen gir tilbakemelding på), og en fortegnsfeil i første ledd.
   */
  feil({ data: o }) {
    const ut = [];
    const legg = (svar, hva) => {
      const tekst = `f'(x) = ${fyllMal(o, svar)}`;
      ut.push({ svar: tex(tekst), hva, steg: [tex(`f(x) = ${o.ftex}`), tex(tekst)], nokkel: nokkelUttrykk(o.df(svar)) });
    };
    for (const f of o.feil) legg(f.svar, f.melding);
    if (o.svar[0]) legg([-o.svar[0], ...o.svar.slice(1)], "Fortegnsfeil i det første leddet.");
    // a/x + b√x: glemte ½ fra (√x)' = 1/(2√x)
    if (o.type === "potens" && o.variant > 2) legg([o.svar[0], 2 * o.svar[1]], "Glemte $\\tfrac{1}{2}$. $(\\sqrt{x})' = \\dfrac{1}{2\\sqrt{x}}$.");
    return ut;
  },
};
