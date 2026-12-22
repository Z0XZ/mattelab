// Oppgavetype: uttrykk, likning, identitet eller funksjon? (1T, kompetansemål 5)
// Eleven avgjør hva slags matematisk objekt det er. «Likning eller identitet?» har også likninger som ligner på identiteter,
// for eksempel 2(x + 3) = 2x + 3, som ikke har noen løsning.

import { tex, lin, pm, koef } from "./hjelp.js";

const VARIANTER = [
  { verdi: "fire", tekst: "Uttrykk, likning, identitet eller funksjon?" },
  { verdi: "likningIdentitet", tekst: "Likning eller identitet?" },
];

export const VALG = [
  { verdi: "uttrykk", ord: ["uttrykk"] },
  { verdi: "likning", ord: ["likning", "ligning"] },
  { verdi: "identitet", ord: ["identitet"] },
  { verdi: "funksjon", ord: ["funksjon"] },
];
const valgFasit = (riktig, valg = VALG) => ({ type: "valg", valg, riktig, tekst: riktig });
const TO = VALG.filter((v) => v.verdi === "likning" || v.verdi === "identitet");

/** Hvorfor det er det det er. */
const HVORFOR = {
  uttrykk: "Det er ikke noe likhetstegn, bare et regnestykke med $x$. Det er et uttrykk.",
  likning: "Det er et likhetstegn, men det stemmer bare for noen verdier av $x$ (eller ingen). Det er en likning.",
  identitet: "Likhetstegnet stemmer for alle verdier av $x$: gang ut, så blir sidene like. Det er en identitet.",
  funksjon: "Det gir én verdi for hver $x$, og har et navn som $f(x)$ eller $y$. Det er en funksjon.",
};

export function lagOppgave(variant, r) {
  const o = { variant };
  const ikke0 = (a, b) => { let x; do x = r.heltall(a, b); while (x === 0); return x; };
  const a = ikke0(-6, 6), b = ikke0(-6, 6), k = r.velg([2, 3, 4, 5, -2, -3]);
  const lager = {
    uttrykk: () => r.velg([
      `${lin(a, 0)} ${b < 0 ? "-" : "+"} ${koef(Math.abs(b))}x${pm(k)}`,
      `(x${pm(a)})^2`,
      `${k}(x${pm(a)}) + ${Math.abs(b)}x`,
      `\\dfrac{x^2${pm(a)}}{x${pm(b)}}`,
    ]),
    likning: () => r.velg([
      `${lin(k, a)} = ${k * b + a}`,
      `x^2 = ${a * a}`,
      `${k}(x${pm(a)}) = ${lin(1, b)}`,
      // Ligner på en identitet, men har ingen løsning
      `${k}(x${pm(a)}) = ${lin(k, a)}`,
      `(x${pm(a)})^2 = x^2 + ${a * a}`,
    ]),
    identitet: () => r.velg([
      `(x${pm(a)})^2 = x^2 ${2 * a < 0 ? "-" : "+"} ${Math.abs(2 * a)}x + ${a * a}`,
      `${k}(x${pm(a)}) = ${lin(k, k * a)}`,
      `(x${pm(a)})(x${pm(-a)}) = x^2 - ${a * a}`,
      `${lin(a, 0)} ${b < 0 ? "-" : "+"} ${koef(Math.abs(b))}x = ${lin(a + b, 0)}`,
    ]),
    funksjon: () => r.velg([`f(x) = ${lin(k, a)}`, `y = ${koef(k)}x^2${pm(a)}`, `g(t) = ${Math.abs(a) + 1} \\cdot ${Math.abs(k)}^t`]),
  };
  o.svar = variant === "fire" ? r.velg(["uttrykk", "likning", "identitet", "funksjon"]) : r.velg(["likning", "identitet"]);
  // «a x + b x = (a + b) x» med a + b = 0 er en grei identitet, men unngå «0x»
  do o.tekst = lager[o.svar](); while (/= 0x|^0x/.test(o.tekst));
  return o;
}

export default {
  id: "uttrykk-likning-identitet",
  tittel: "Uttrykk, likning, identitet eller funksjon?",
  beskrivelse: "Avgjør om noe er et algebraisk uttrykk, en likning, en identitet eller en funksjon, og begrunn svaret.",
  fag: ["1T"],
  tema: ["algebra", "likninger"],
  ressurser: ["uttrykk-likning-identitet-funksjon", "identiteter"],
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["fire", "likningIdentitet"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    const spm = o.variant === "fire" ? "Er dette et uttrykk, en likning, en identitet eller en funksjon? Begrunn svaret." : "Er dette en likning eller en identitet? Begrunn svaret.";
    return {
      instruks: spm, kort: tex(o.tekst), tekst: `${spm} $${o.tekst}$`,
      svar: o.svar[0].toUpperCase() + o.svar.slice(1) + ".", kortSvar: o.svar[0].toUpperCase() + o.svar.slice(1),
      losning: [HVORFOR[o.svar]], plass: 2, data: o,
    };
  },
  fasit: ({ data: o }) => valgFasit(o.svar, o.variant === "fire" ? VALG : TO),
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const andre = (o.variant === "fire" ? VALG : TO).map((v) => v.verdi).filter((v) => v !== o.svar);
    const hva = {
      uttrykk: { likning: "Det er ikke noe likhetstegn, så det kan ikke være en likning. Det er et uttrykk.", identitet: "En identitet har et likhetstegn. Her er det bare et uttrykk.", funksjon: "Et uttrykk blir en funksjon først når det får et navn, som $f(x) = \\ldots$." },
      likning: { uttrykk: "Det er et likhetstegn, så det er mer enn et uttrykk. Det er en likning.", identitet: "Sjekk om sidene er like for alle $x$. Gang ut: de er ikke like, så det er en likning.", funksjon: "Det er ikke en regel med navn som $f(x)$, men et krav som bare noen $x$ oppfyller. Det er en likning." },
      identitet: { uttrykk: "Det er et likhetstegn, så det er mer enn et uttrykk.", likning: "Gang ut: sidene er like for alle $x$. Da er det en identitet, ikke bare en likning.", funksjon: "Begge sider er like for alle $x$. Det er en identitet." },
      funksjon: { uttrykk: "Når uttrykket får et navn, som $f(x)$ eller $y$, er det en funksjon.", likning: "$f(x) = \\ldots$ er ikke en likning som skal løses, men en regel som gir én verdi for hver $x$.", identitet: "Det er ikke to uttrykk som er like for alle $x$, men en regel med et navn. Det er en funksjon." },
    }[o.svar];
    return andre.map((v) => ({ svar: v[0].toUpperCase() + v.slice(1), hva: hva[v], steg: [`Det er ${v === "uttrykk" ? "et" : "en"} ${v}.`], nokkel: "valg:" + v, som: valgFasit(v, o.variant === "fire" ? VALG : TO) }));
  },
  kontroller({ data: o }) {
    // Sjekk med tall: identiteter stemmer for alle x, likninger ikke
    const feil = [];
    if (!o.tekst.includes("=") && o.svar !== "uttrykk") feil.push("mangler likhetstegn");
    if (o.svar === "uttrykk" && o.tekst.includes("=")) feil.push("et uttrykk har likhetstegn");
    if (o.svar === "identitet" || o.svar === "likning") {
      const [v, h] = o.tekst.split("=").map((s) => s.replace(/\\dfrac\{([^}]*)\}\{([^}]*)\}/g, "(($1)/($2))").replace(/(\d)\s*x/g, "$1*x").replace(/\)\s*\(/g, ")*(").replace(/(\d)\s*\(/g, "$1*(").replace(/\^/g, "**"));
      const f = (s, x) => Function("x", `return ${s.replace(/x/g, "(x)")};`)(x);
      const like = [-2.3, 0.7, 1.9, 4.1].every((x) => Math.abs(f(v, x) - f(h, x)) < 1e-9);
      if (like !== (o.svar === "identitet")) feil.push(`${o.svar} stemmer ikke: ${o.tekst}`);
    }
    return feil;
  },
};
