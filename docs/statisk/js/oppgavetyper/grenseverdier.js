// Oppgavetype: grenseverdier og kontinuitet (R1).
// Grenseverdier der telleren og nevneren begge går mot null (faktoriser og forkort), grenseverdier når
// x går mot uendelig, og en konstant som gjør en delt funksjon kontinuerlig.

import { tex, texBrok, texPoly, fraRotter, verdi, faktor, ikkeNull, ulike, pm, nesten, nokkelTall } from "./hjelp.js";

const VARIANTER = [
  { verdi: "forkort", tekst: "0/0: faktoriser og forkort" },
  { verdi: "uendelig", tekst: "Når x går mot uendelig" },
  { verdi: "kontinuitet", tekst: "Gjør en delt funksjon kontinuerlig" },
];

export function lagOppgave(variant, r) {
  const o = { variant };
  if (variant === "forkort") {
    // (x − a)(x − b) / (x − a) → a − b, eller k(x − a)(x − b) / ((x − a)(x − c)) → k(a − b)/(a − c)
    o.form = r.velg(["lineaer", "lineaer", "brok"]);
    [o.a, o.b, o.c] = ulike(r, -5, 5, 3);
    o.teller = fraRotter(1, [o.a, o.b]);
    o.nevner = o.form === "lineaer" ? [-o.a, 1] : fraRotter(1, [o.a, o.c]);
    o.fasit = o.form === "lineaer" ? o.a - o.b : (o.a - o.b) / (o.a - o.c);
    o.t = o.a - o.b; o.n = o.form === "lineaer" ? 1 : o.a - o.c;
    return o;
  }
  if (variant === "uendelig") {
    // Graden i telleren: lik, lavere eller høyere enn i nevneren
    o.form = r.velg(["lik", "lik", "lavere", "hoyere"]);
    const gradN = 2, gradT = o.form === "lik" ? 2 : o.form === "lavere" ? 1 : 3;
    o.teller = Array.from({ length: gradT + 1 }, (_, i) => (i === gradT ? ikkeNull(r, -6, 6) : r.heltall(-5, 5)));
    o.nevner = Array.from({ length: gradN + 1 }, (_, i) => (i === gradN ? ikkeNull(r, -4, 4) : r.heltall(-5, 5)));
    if (o.form === "lik") o.fasit = o.teller[gradT] / o.nevner[gradN];
    else if (o.form === "lavere") o.fasit = 0;
    else o.fasit = null;
    return o;
  }
  // f(x) = x² + k for x < a, og px + m for x ≥ a. Finn m.
  o.a = r.heltall(-3, 3); o.k = r.heltall(-5, 5); o.p = ikkeNull(r, -4, 4);
  o.fasit = o.a * o.a + o.k - o.p * o.a;
  return o;
}

export function tekster(o) {
  if (o.variant === "forkort") {
    const g = `\\lim_{x \\to ${o.a}} \\dfrac{${texPoly(o.teller)}}{${texPoly(o.nevner)}}`;
    const svar = texBrok(o.t, o.n);
    return {
      instruks: "Finn grenseverdien.", kort: tex(g), tekst: `Finn grenseverdien $${g}$.`,
      svar: tex(`${g} = ${svar}`),
      losning: [`Telleren og nevneren går begge mot $0$. Faktoriser:`,
        tex(o.form === "lineaer" ? `\\dfrac{${faktor(o.a)}${faktor(o.b)}}{${faktor(o.a).replace(/^\(|\)$/g, "")}} = ${faktor(o.b).replace(/^\(|\)$/g, "")}` : `\\dfrac{${faktor(o.a)}${faktor(o.b)}}{${faktor(o.a)}${faktor(o.c)}} = \\dfrac{${faktor(o.b).replace(/^\(|\)$/g, "")}}{${faktor(o.c).replace(/^\(|\)$/g, "")}}`),
        `Sett inn $x = ${o.a}$: grenseverdien er $${svar}$.`],
      plass: 2,
    };
  }
  if (o.variant === "uendelig") {
    const g = `\\lim_{x \\to \\infty} \\dfrac{${texPoly(o.teller)}}{${texPoly(o.nevner)}}`;
    const gT = o.teller.length - 1, gN = o.nevner.length - 1;
    const svar = o.fasit === null ? "Grenseverdien eksisterer ikke." : tex(`${g} = ${texBrok(o.teller[gT], o.nevner[gN])}`);
    const del = `Del teller og nevner med $x^{${gN}}$.`;
    const forklaring = o.form === "lik" ? `Leddene med $\\tfrac{1}{x}$ går mot $0$, så grenseverdien er $\\dfrac{${o.teller[gT]}}{${o.nevner[gN]}} = ${texBrok(o.teller[gT], o.nevner[gN])}$.`
      : o.form === "lavere" ? "Telleren går mot $0$ og nevneren mot et tall som ikke er $0$, så grenseverdien er $0$."
        : "Telleren vokser over alle grenser, mens nevneren går mot et tall. Grenseverdien eksisterer ikke.";
    return {
      instruks: "Finn grenseverdien, om den finnes.", kort: tex(g), tekst: `Finn grenseverdien $${g}$, om den finnes.`,
      svar: o.fasit === null ? svar : (o.fasit === 0 ? tex(`${g} = 0`) : svar), losning: [del, forklaring], plass: 2,
    };
  }
  const f = `f(x) = \\begin{cases} x^2${pm(o.k)} & \\text{for } x < ${o.a} \\\\ ${o.p === 1 ? "" : o.p === -1 ? "-" : o.p}x + m & \\text{for } x \\geq ${o.a} \\end{cases}`;
  return {
    tekst: `Bestem $m$ slik at funksjonen er kontinuerlig:\n$$${f}$$`,
    svar: tex(`m = ${o.fasit}`),
    losning: [`Grafen må henge sammen i $x = ${o.a}$: $${o.a < 0 ? `(${o.a})` : o.a}^2${pm(o.k)} = ${o.p}\\cdot ${o.a < 0 ? `(${o.a})` : o.a} + m$`, tex(`${o.a * o.a + o.k} = ${o.p * o.a} + m`), tex(`m = ${o.fasit}`)],
    plass: 3,
  };
}

export default {
  id: "grenseverdier",
  tittel: "Grenseverdier og kontinuitet",
  beskrivelse: "Finn grenseverdier ved å forkorte og når x går mot uendelig, og bestem en konstant så en delt funksjon blir kontinuerlig.",
  fag: ["R1"],
  tema: ["grenseverdier"],
  ressurser: ["kontinuitet", "rasjonale-funksjoner"],
  samles: true,
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["forkort", "uendelig", "kontinuitet"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    return { ...tekster(o), data: o };
  },
  sprint: ["forkort", "uendelig"],
  fasit: ({ data: o }) => (o.fasit === null ? { type: "tall", verdier: [], ingen: true, kanIngen: true, tekst: "ingen" }
    : { type: "tall", verdier: [o.fasit], kanIngen: o.variant === "uendelig", tekst: o.variant === "forkort" ? `${o.t}/${o.n}` : String(o.fasit) }),
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [];
    const tall = (t, n, hva, steg = []) => { if (n !== 0 && Number.isFinite(t / n)) ut.push({ svar: tex((o.variant === "kontinuitet" ? "m = " : "") + texBrok(t, n)), hva, steg: steg.map(tex), nokkel: nokkelTall([t / n]) }); };
    const ingen = (hva, steg = []) => // Uten punktum, som det riktige svaret i flervalg (kortSvar fjerner punktumet)
      ut.push({ svar: "Grenseverdien eksisterer ikke", hva, steg: [...steg.map(tex), "Grenseverdien eksisterer ikke."], nokkel: "ingen" });
    if (o.variant === "forkort") {
      ingen("Satte inn og fikk $\\tfrac{0}{0}$. Det betyr ikke at grenseverdien mangler, men at du må faktorisere og forkorte.", [`\\dfrac{${verdi(o.teller, o.a)}}{${verdi(o.nevner, o.a)}}`]);
      tall(0, 1, "Regnet $\\tfrac{0}{0} = 0$. Faktoriser og forkort i stedet.", [`\\dfrac{0}{0} = 0`]);
      const Pa = (x) => (x < 0 ? `(${x})` : String(x));
      tall(-o.t, o.n, "Fortegnsfeil da du satte inn etter forkortingen. Faktoren $(x - b)$ gir $a - b$ når $x = a$.",
        [o.form === "lineaer" ? `${o.b} - ${Pa(o.a)} = ${o.b - o.a}` : `\\dfrac{${o.b} - ${Pa(o.a)}}{${o.a} - ${Pa(o.c)}} = ${texBrok(o.b - o.a, o.a - o.c)}`]);
    } else if (o.variant === "uendelig") {
      const gT = o.teller.length - 1, gN = o.nevner.length - 1, tT = o.teller[gT], nN = o.nevner[gN];
      if (o.form !== "lik") tall(tT, nN, "Delte tallene foran de høyeste potensene, men gradene er ulike.", [`\\dfrac{${tT}}{${nN}}`]);
      if (o.nevner[0] !== 0) tall(o.teller[0], o.nevner[0], "Delte konstantleddene. Når $x$ blir stor, er det leddene med høyest grad som teller.", [`\\dfrac{${o.teller[0]}}{${o.nevner[0]}}`]);
      if (o.form !== "hoyere") ingen("Trodde at $\\tfrac{\\infty}{\\infty}$ betyr at grenseverdien ikke finnes. Del teller og nevner med den høyeste potensen i nevneren.", ["\\dfrac{\\infty}{\\infty}"]);
      if (o.form !== "lavere") tall(0, 1, "Trodde at alle brøker går mot null når $x$ blir stor.", ["\\text{Brøken går mot } 0"]);
    } else {
      const P = (x) => (x < 0 ? `(${x})` : String(x));
      tall(o.a * o.a + o.k + o.p * o.a, 1, "Fortegnsfeil da du flyttet leddet over.", [`m = ${o.a * o.a + o.k} + ${P(o.p * o.a)}`]);
      if (o.a < 0) tall(-(o.a * o.a) + o.k - o.p * o.a, 1, `Regnet $${P(o.a)}^2$ som negativt. $${P(o.a)}^2 = ${o.a * o.a}$.`, [`${P(o.a)}^2${pm(o.k)} = ${-(o.a * o.a) + o.k}`]);
      tall(o.k, 1, "Satte inn $x = 0$ i stedet for punktet der funksjonen deles.", [`m = ${o.k}`]);
    }
    return ut;
  },
  kontroller({ data: o }) {
    const feil = [];
    if (o.variant === "forkort") {
      if (verdi(o.teller, o.a) !== 0 || verdi(o.nevner, o.a) !== 0) feil.push("telleren og nevneren er ikke begge null");
      const h = 1e-6, q = (x) => verdi(o.teller, x) / verdi(o.nevner, x);
      if (!nesten((q(o.a - h) + q(o.a + h)) / 2, o.fasit, 1e-5)) feil.push("grenseverdien stemmer ikke");
    } else if (o.variant === "uendelig") {
      const q = (x) => verdi(o.teller, x) / verdi(o.nevner, x);
      if (o.fasit === null) { if (Math.abs(q(1e6)) < 1e4) feil.push("uttrykket har en grenseverdi"); }
      else if (Math.abs(q(1e7) - o.fasit) > 1e-4) feil.push("grenseverdien stemmer ikke");
    } else {
      if (o.a * o.a + o.k !== o.p * o.a + o.fasit) feil.push("funksjonen er ikke kontinuerlig");
    }
    return feil;
  },
};
