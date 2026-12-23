// Oppgavetype: korte spørsmål om den deriverte, til hoderegning.
// Deriver ett ledd, verdien av den deriverte i et punkt, og hva fortegnet til den deriverte sier om grafen.

import { tex, texPoly, deriver, verdi, ikkeNull, nesten, nokkelUttrykk } from "./hjelp.js";
import { hode, ordvalg, tallFeil } from "./hjelp-hode.js";

const VARIANTER = [
  { verdi: "ledd", tekst: "Deriver ett ledd" },
  { verdi: "verdi", tekst: "Verdien av den deriverte i et punkt" },
  { verdi: "tolk", tekst: "Hva sier fortegnet til den deriverte?" },
  { verdi: "stigning", tekst: "Stiger eller synker grafen i punktet?" },
];
const RETNING = [{ verdi: "stiger", ord: ["stig", "vokse", "øke"] }, { verdi: "synker", ord: ["synk", "avta", "minke"] }, { verdi: "flat", ord: ["flat", "vannrett", "verken", "hverken", "ingen"] }];
const FLAT = "flat";
const retning = (d) => (d > 0 ? "stiger" : d < 0 ? "synker" : FLAT);
const monom = (a, n) => [...Array(n).fill(0), a];
const numerisk = (p, x) => (verdi(p, x + 1e-4) - verdi(p, x - 1e-4)) / 2e-4;
const HVA = {
  stiger: "Grafen stiger bare der den deriverte er positiv.",
  synker: "Grafen synker bare der den deriverte er negativ.",
  [FLAT]: "Grafen er flat (vannrett tangent) bare der den deriverte er null.",
};

const LAG = {
  ledd(r) {
    const a = r.velg([2, 3, 4, 5, 6, -2, -3, -4]), n = r.heltall(2, 5), p = monom(a, n), d = deriver(p);
    const galt = (q, hva) => ({ svar: tex(texPoly(q)), hva, steg: [tex(`f'(x) = ${texPoly(q)}`)], nokkel: nokkelUttrykk((x) => verdi(q, x)) });
    return {
      tekst: `Deriver $f(x) = ${texPoly(p)}$.`, svar: tex(`f'(x) = ${texPoly(d)}`),
      losning: [`Gang med eksponenten, og gjør eksponenten én mindre: $${a} \\cdot ${n} = ${a * n}$ og $${n} - 1 = ${n - 1}$.`],
      fasit: { type: "uttrykk", f: (v) => verdi(d, v.x), tekst: `${a * n}x^${n - 1}` },
      feil: [
        galt(monom(a, n - 1), "Glemte å gange med eksponenten."),
        galt(monom(a * n, n), "Glemte å gjøre eksponenten én mindre."),
        galt(monom(a * (n - 1), n - 1), "Ganget med den nye eksponenten. Du skal gange med den gamle."),
      ],
      stemmer: [-1.2, 0.8, 1.5].every((x) => nesten(verdi(d, x), numerisk(p, x), 1e-5)),
    };
  },
  verdi(r) {
    const a = r.velg([1, 1, 2, 3, -1, -2]), b = r.velg([0, 0, 1, 2, 3, 4, -2, -3]), x0 = ikkeNull(r, -4, 5), p = [0, b, a], d = deriver(p), svar = verdi(d, x0);
    return {
      tekst: `Vi har $f(x) = ${texPoly(p)}$. Hva er $f'(${x0})$?`, svar: tex(`f'(${x0}) = ${svar}`),
      losning: [tex(`f'(x) = ${texPoly(d)}`), tex(`f'(${x0}) = ${svar}`)],
      fasit: { type: "tall", verdier: [svar], tekst: String(svar) },
      feil: [
        tallFeil(verdi(p, x0), "Regnet ut $f$, ikke den deriverte $f'$.", [tex(`f(${x0}) = ${verdi(p, x0)}`)]),
        tallFeil(a * x0 + b, `Glemte å gange med eksponenten. $${texPoly([0, 0, a])}$ blir $${texPoly([0, 2 * a])}$.`, [tex(`f'(x) = ${texPoly([b, a])}`)]),
        tallFeil(-svar, "Fortegnsfeil da du satte inn i den deriverte.", [tex(`f'(x) = ${texPoly(d)}`)]),
        tallFeil(2 * a, `Glemte å sette inn $x = ${x0}$.`, [tex(`f'(x) = ${texPoly(d)}`)]),
      ],
      stemmer: nesten(svar, numerisk(p, x0), 1e-5),
    };
  },
  tolk(r) {
    const x0 = r.heltall(-5, 5), d = r.velg([0, 0, 1, 2, 3, 4, -1, -2, -3, -4]), y0 = r.heltall(-5, 5);
    // Halvparten av gangene står også funksjonsverdien der. Den har ikke noe å si for svaret.
    const medVerdi = r.tall() < 0.5, v = ordvalg(RETNING, retning(d), HVA);
    return {
      tekst: `Vi vet at ${medVerdi ? `$f(${x0}) = ${y0}$ og ` : ""}$f'(${x0}) = ${d}$. Stiger grafen til $f$, synker den, eller er den flat når $x = ${x0}$?`, ...v,
      losning: [d === 0 ? "Den deriverte er null, så tangenten er vannrett. Grafen er flat akkurat der." : `Den deriverte er ${d > 0 ? "positiv, så grafen stiger" : "negativ, så grafen synker"}.`],
      stemmer: (v.fasit.riktig === "stiger") === d > 0 && (v.fasit.riktig === "synker") === d < 0,
    };
  },
  stigning(r) {
    const a = r.velg([1, 1, -1]), topp = ikkeNull(r, -4, 4), x0 = topp + r.velg([0, 1, 2, -1, -2]), p = [0, -2 * a * topp, a], d = verdi(deriver(p), x0);
    return {
      tekst: `Stiger grafen til $f(x) = ${texPoly(p)}$, synker den, eller er den flat når $x = ${x0}$?`, ...ordvalg(RETNING, retning(d), HVA),
      losning: [tex(`f'(x) = ${texPoly(deriver(p))}`), `$f'(${x0}) = ${d}$, så grafen ${d ? retning(d) : "er flat der"}.`],
      stemmer: retning(Math.round(numerisk(p, x0) * 1e4)) === retning(d),
    };
  },
};

export default {
  id: "derivert-i-hodet",
  tittel: "Den deriverte i hodet",
  beskrivelse: "Korte spørsmål: deriver ett ledd, finn verdien av den deriverte, og avgjør om grafen stiger eller synker.",
  fag: ["1T", "R1"],
  tema: ["derivasjon"],
  ressurser: ["sekant-tangent", "stigningstallfunksjonen", "funksjon-og-derivert"],
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["ledd", "verdi", "tolk", "stigning"] },
  ],
  ...hode(LAG, ["ledd", "verdi"]),
};
