// Oppgavetype: korte spørsmål om funksjoner, til hoderegning.
// 1T: stigningstall, funksjonsverdi, nullpunkt, toppunkt eller bunnpunkt, symmetrilinje og toppunktsform.
// R1: verdien av en omvendt funksjon og definisjonsmengden til ln og kvadratrot.

import { tex, texPoly, lin, pm, P, verdi, ikkeNull, nesten } from "./hjelp.js";
import { hode, ordvalg, tallFeil, vektorFeil } from "./hjelp-hode.js";
import { intervallNokkel } from "../sprint/retting.js";

const VARIANTER = [
  { verdi: "stigningstall", tekst: "Stigningstallet til en linje", fag: ["1T"] },
  { verdi: "funksjonsverdi", tekst: "Regn ut en funksjonsverdi", fag: ["1T"] },
  { verdi: "nullpunkt", tekst: "Nullpunktet til en linje", fag: ["1T"] },
  { verdi: "ekstremal", tekst: "Toppunkt, bunnpunkt eller ingen av delene?", fag: ["1T"] },
  { verdi: "symmetri", tekst: "Symmetrilinja til en parabel", fag: ["1T"] },
  { verdi: "toppunktsform", tekst: "Les av punktet fra a(x − h)² + k", fag: ["1T"] },
  { verdi: "omvendt", tekst: "Verdien av en omvendt funksjon", fag: ["R1"] },
  { verdi: "definisjonsmengde", tekst: "Definisjonsmengden til ln og kvadratrot", fag: ["R1"] },
];
const PUNKT = [{ verdi: "toppunkt", ord: ["topp"] }, { verdi: "bunnpunkt", ord: ["bunn"] }, { verdi: "ingen av delene", ord: ["ingen", "verken", "hverken"] }];
/** Linja med leddene i tilfeldig rekkefølge: 3x − 2 eller −2 + 3x. */
const linje = (a, b, snu) => (snu && b ? `${b}${a < 0 ? " - " : " + "}${lin(Math.abs(a), 0)}` : lin(a, b));

const LAG = {
  stigningstall(r) {
    const a = ikkeNull(r, -6, 6), b = ikkeNull(r, -9, 9);
    return {
      tekst: `Hva er stigningstallet til linja $y = ${linje(a, b, r.tall() < 0.6)}$?`, svar: tex(String(a)),
      losning: ["Stigningstallet er tallet foran $x$."],
      fasit: { type: "tall", verdier: [a], tekst: String(a) },
      feil: [
        tallFeil(b, "Dette er konstantleddet. Stigningstallet er tallet foran $x$."),
        tallFeil(-a, "Mistet fortegnet. Minus foran leddet med $x$ hører med til stigningstallet."),
        tallFeil(-b, "Dette er konstantleddet med feil fortegn. Stigningstallet er tallet foran $x$."),
      ],
      stemmer: nesten(a * 1 + b - b, a),
    };
  },
  funksjonsverdi(r) {
    const a = r.velg([1, 1, 2, -1]), c = ikkeNull(r, -6, 6), x0 = r.velg([-1, -2, -3, -4, 2, 3]), p = [c, 0, a], svar = verdi(p, x0);
    return {
      tekst: `Vi har $f(x) = ${texPoly(p)}$. Hva er $f(${x0})$?`, svar: tex(`f(${x0}) = ${svar}`),
      losning: [`$f(${x0}) = ${a === 1 ? "" : a === -1 ? "-" : `${a} \\cdot `}${P(x0)}^2${pm(c)} = ${a * x0 * x0}${pm(c)} = ${svar}$`],
      fasit: { type: "tall", verdier: [svar], tekst: String(svar) },
      feil: [
        tallFeil(-a * x0 * x0 + c, x0 < 0 ? `$(${x0})^2$ er positivt.` : "Fortegnsfeil foran kvadratet."),
        tallFeil(a * 2 * x0 + c, `Ganget med 2 i stedet for å kvadrere. $${P(x0)}^2 = ${x0 * x0}$.`),
        tallFeil(a * x0 * x0 - c, "Fortegnsfeil i konstantleddet."),
        tallFeil(a * x0 * x0, "Glemte konstantleddet."),
      ],
      stemmer: nesten(a * x0 * x0 + c, svar),
    };
  },
  nullpunkt(r) {
    const a = r.velg([2, 3, 4, 5, -2, -3]), x0 = ikkeNull(r, -6, 6), b = -a * x0;
    return {
      tekst: `Hva er nullpunktet til $f(x) = ${lin(a, b)}$?`, svar: tex(`x = ${x0}`),
      losning: [tex(`${lin(a, b)} = 0`), tex(`x = ${x0}`)],
      fasit: { type: "tall", verdier: [x0], tekst: `x = ${x0}` },
      feil: [
        tallFeil(-x0, "Fortegnsfeil da du løste likningen.", [], (x) => `x = ${x}`),
        tallFeil(b, "Dette er skjæringen med $y$-aksen. Nullpunktet er der $f(x) = 0$.", [], (x) => `x = ${x}`),
        tallFeil(-b, `Glemte å dele på $${a}$.`, [], (x) => `x = ${x}`),
      ],
      stemmer: a * x0 + b === 0,
    };
  },
  ekstremal(r) {
    const a = ikkeNull(r, -4, 4), b = ikkeNull(r, -6, 6), c = ikkeNull(r, -8, 8), rett = r.tall() < 0.25;
    const riktig = rett ? "ingen av delene" : a > 0 ? "bunnpunkt" : "toppunkt", snu = !rett && r.tall() < 0.5;
    const kv = `${Math.abs(a) === 1 ? "" : Math.abs(a)}x^2`, uttrykk = rett ? lin(b, c) : snu ? `${c}${pm(b).replace(/\d+$/, (t) => (t === "1" ? "" : t))}x ${a < 0 ? "-" : "+"} ${kv}` : texPoly([c, b, a]);
    return {
      tekst: `Har grafen til $f(x) = ${uttrykk}$ et toppunkt, et bunnpunkt eller ingen av delene?`,
      ...ordvalg(PUNKT, riktig, {
        toppunkt: rett ? "Grafen er en rett linje, så den har ikke noe toppunkt." : "Tallet foran $x^2$ er positivt, så grafen vender opp og har et bunnpunkt.",
        bunnpunkt: rett ? "Grafen er en rett linje, så den har ikke noe bunnpunkt." : "Tallet foran $x^2$ er negativt, så grafen vender ned og har et toppunkt.",
        "ingen av delene": "Grafen til en andregradsfunksjon er en parabel. Den har alltid et toppunkt eller et bunnpunkt.",
      }),
      losning: [rett ? "Grafen er en rett linje." : `Tallet foran $x^2$ er ${a > 0 ? "positivt, så grafen vender opp" : "negativt, så grafen vender ned"}.`],
      stemmer: (() => { const f = (x) => (rett ? b * x + c : a * x * x + b * x + c), k = f(3) - 2 * f(0) + f(-3); return riktig === (k > 0 ? "bunnpunkt" : k < 0 ? "toppunkt" : "ingen av delene"); })(),
    };
  },
  symmetri(r) {
    const a = r.velg([1, 1, 1, -1, 2]), h = ikkeNull(r, -5, 5), c = r.heltall(-6, 6), b = -2 * a * h;
    return {
      tekst: `Hva er symmetrilinja til grafen til $f(x) = ${texPoly([c, b, a])}$?`, svar: tex(`x = ${h}`),
      losning: [`$x = -\\dfrac{b}{2a} = -\\dfrac{${b}}{${2 * a}} = ${h}$`],
      fasit: { type: "tall", verdier: [h], tekst: `x = ${h}` },
      feil: [
        tallFeil(-h, "Glemte minustegnet i $x = -\\dfrac{b}{2a}$.", [], (x) => `x = ${x}`),
        tallFeil(2 * h, "Delte på $a$ og ikke på $2a$.", [], (x) => `x = ${x}`),
        tallFeil(-2 * h, "Glemte både minustegnet og 2-tallet i $x = -\\dfrac{b}{2a}$.", [], (x) => `x = ${x}`),
      ],
      stemmer: nesten(verdi([c, b, a], h + 1.3), verdi([c, b, a], h - 1.3)),
    };
  },
  toppunktsform(r) {
    const a = r.velg([1, 1, 2, 3, -1, -2]), h = ikkeNull(r, -6, 6);
    let k; do k = ikkeNull(r, -6, 6); while (Math.abs(k) === Math.abs(h));
    const navn = a > 0 ? "bunnpunktet" : "toppunktet", f = (x) => a * (x - h) ** 2 + k;
    return {
      tekst: `Hva er ${navn} til $f(x) = ${a === 1 ? "" : a === -1 ? "-" : a}(x${pm(-h)})^2${pm(k)}$?`, svar: tex(`(${h}, ${k})`),
      losning: [`Parentesen er null når $x = ${h}$. Da er $f(${h}) = ${k}$.`],
      fasit: { type: "vektor", punkt: true, verdier: [h, k], tekst: `(${h}, ${k})` },
      feil: [
        vektorFeil(-h, k, `Fortegnsfeil i $x$. Parentesen $(x${pm(-h)})$ er null når $x = ${h}$.`, true),
        vektorFeil(h, -k, "Fortegnsfeil i $y$. Konstanten til slutt er $y$-verdien, med det fortegnet den har.", true),
        vektorFeil(k, h, "Byttet $x$ og $y$.", true),
      ],
      stemmer: f(h) === k && [0.5, -0.5].every((d) => (f(h + d) - k) * a > 0),
    };
  },
  omvendt(r) {
    const a = r.heltall(1, 9); let b; do b = r.heltall(2, 12); while (b === a);
    return {
      tekst: `Funksjonen $f$ har en omvendt funksjon $f^{-1}$, og $f(${a}) = ${b}$. Hva er $f^{-1}(${b})$?`, svar: tex(`f^{-1}(${b}) = ${a}`),
      losning: [`$f$ sender $${a}$ til $${b}$. Da sender $f^{-1}$ $${b}$ tilbake til $${a}$.`],
      fasit: { type: "tall", verdier: [a], tekst: String(a) },
      feil: [
        { ...tallFeil(1 / b, "Regnet $\\dfrac{1}{f}$. $f^{-1}$ er den omvendte funksjonen, ikke én delt på $f$."), svar: tex(`\\frac{1}{${b}}`), steg: [tex(`\\frac{1}{${b}}`)] },
        tallFeil(-a, "Minustegnet i $f^{-1}$ er ikke et fortegn. Det betyr omvendt funksjon."),
        tallFeil(b, `$${b}$ er verdien av $f$. Den omvendte funksjonen går tilbake til $x$.`),
      ],
      stemmer: (() => { const par = new Map([[a, b]]); return [...par].find(([, y]) => y === b)[0] === a; })(),
    };
  },
  definisjonsmengde(r) {
    const h = ikkeNull(r, -9, 9), ln = r.tall() < 0.5, uttrykk = ln ? `\\ln(x${pm(-h)})` : `\\sqrt{x${pm(-h)}}`;
    const omr = (lo, med) => [{ lo, loMed: med, hi: Infinity, hiMed: false }];
    const galt = (lo, med, hva) => { const svar = tex(`x ${med ? "\\geq" : ">"} ${lo}`); return { svar, hva, steg: [svar], nokkel: intervallNokkel(omr(lo, med)) }; };
    const f = (x) => (ln ? Math.log(x - h) : Math.sqrt(x - h));
    return {
      tekst: `For hvilke $x$ er $f(x) = ${uttrykk}$ definert?`, svar: tex(`x ${ln ? ">" : "\\geq"} ${h}`),
      losning: [ln ? `Logaritmen finnes bare for positive tall: $x${pm(-h)} > 0$.` : `Det som står under rottegnet, kan ikke være negativt: $x${pm(-h)} \\geq 0$.`],
      fasit: { type: "ulikhet", intervaller: omr(h, !ln), tekst: `x ${ln ? ">" : ">="} ${h}` },
      feil: [
        galt(h, ln, ln ? "$\\ln 0$ finnes ikke, så endepunktet er ikke med." : "$\\sqrt{0} = 0$, så endepunktet er med."),
        galt(-h, !ln, "Fortegnsfeil da du løste ulikheten."),
        galt(0, !ln, "Det er hele uttrykket inni som må være " + (ln ? "positivt" : "null eller positivt") + ", ikke bare $x$."),
      ],
      stemmer: Number.isFinite(f(h + 0.01)) && Number.isNaN(f(h - 0.01)) && Number.isFinite(f(h)) === !ln,
    };
  },
};

export default {
  id: "funksjoner-i-hodet",
  tittel: "Funksjoner i hodet",
  beskrivelse: "Korte spørsmål om linjer og parabler (1T), omvendte funksjoner og definisjonsmengder (R1).",
  fag: ["1T", "R1"],
  tema: ["funksjoner"],
  ressurser: ["lineaer-funksjon", "andregradsfunksjonen", "omvendte-funksjoner"],
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: VARIANTER.map((v) => v.verdi) },
  ],
  ...hode(LAG, ["stigningstall", "funksjonsverdi", "nullpunkt", "symmetri", "toppunktsform", "omvendt"]),
};
