// Oppgavetype: korte spørsmål om vekstfaktor og eksponentiell vekst, til hoderegning.

import { tex, nesten } from "./hjelp.js";
import { des, hode, tallFeil } from "./hjelp-hode.js";

const VARIANTER = [
  { verdi: "faktor", tekst: "Fra prosent til vekstfaktor" },
  { verdi: "prosent", tekst: "Fra vekstfaktor til prosent" },
  { verdi: "start", tekst: "Startverdien i en modell" },
  { verdi: "gjentatt", tekst: "Dobling og halvering" },
];
const PROSENT = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 25, 30, 40];

const LAG = {
  faktor(r) {
    const p = r.velg(PROSENT), opp = r.tall() < 0.5, f = (100 + (opp ? p : -p)) / 100;
    return {
      tekst: `En størrelse ${opp ? "øker" : "synker"} med $${p}\\,\\%$. Hva er vekstfaktoren?`, svar: tex(des(f)),
      losning: [`${opp ? "Etter økningen er det" : "Det er igjen"} $${opp ? 100 + p : 100 - p}\\,\\%$, og det er $${des(f)}$.`],
      fasit: { type: "tall", verdier: [f], tekst: String(f).replace(".", ",") },
      feil: [
        tallFeil((100 + (opp ? -p : p)) / 100, opp ? "Dette er vekstfaktoren når størrelsen synker." : "Dette er vekstfaktoren når størrelsen øker."),
        tallFeil(p / 100, `Tok bare med endringen. Vekstfaktoren er ${opp ? "$1$ pluss" : "$1$ minus"} endringen.`),
        ...(p < 10 ? [tallFeil((10 + (opp ? p : -p)) / 10, `$${p}\\,\\%$ er $${des(p / 100)}$, ikke $${des(p / 10)}$.`)] : []),
      ],
      stemmer: nesten(200 * f, 200 + (opp ? 1 : -1) * (200 * p) / 100),
    };
  },
  prosent(r) {
    const p = r.velg(PROSENT), opp = r.tall() < 0.5, f = (100 + (opp ? p : -p)) / 100, tekst = des(f);
    return {
      tekst: `Vekstfaktoren er $${tekst}$. Hvor mange prosent ${opp ? "øker" : "synker"} størrelsen med?`, svar: tex(`${p}\\,\\%`),
      losning: [`$${tekst}$ er $${opp ? 100 + p : 100 - p}\\,\\%$. Endringen fra $100\\,\\%$ er $${p}\\,\\%$.`],
      fasit: { type: "tall", verdier: [p], tekst: `${p} %` },
      feil: [
        tallFeil(opp ? 100 + p : 100 - p, opp ? "Dette er hvor mange prosent det blir i alt, ikke økningen." : "Dette er hvor mange prosent som er igjen, ikke nedgangen.", [], (x) => `${des(x)}\\,\\%`),
        tallFeil(p % 10 ? p * 10 : p / 10, "Flyttet kommaet feil. $0{,}01$ er $1\\,\\%$.", [], (x) => `${des(x)}\\,\\%`),
        tallFeil(p / 100, "Dette er endringen som desimaltall. Gang med 100 for å få prosent.", [], (x) => `${des(x)}\\,\\%`),
      ],
      stemmer: nesten(100 * Math.abs(f - 1), p),
    };
  },
  start(r) {
    const a = 10 * r.heltall(2, 90), p = r.velg([2, 3, 5, 8, 10, 20]), opp = r.tall() < 0.5, f = (100 + (opp ? p : -p)) / 100;
    return {
      tekst: `En modell er $N(t) = ${a} \\cdot ${des(f)}^t$. Hva er $N(0)$?`, svar: tex(`N(0) = ${a}`),
      losning: [`$${des(f)}^0 = 1$, så $N(0) = ${a} \\cdot 1 = ${a}$.`],
      fasit: { type: "tall", verdier: [a], tekst: String(a) },
      feil: [
        tallFeil(0, "Et tall opphøyd i null er $1$, ikke $0$."),
        tallFeil(Math.round(a * f * 100) / 100, "Dette er $N(1)$, verdien etter én periode."),
        tallFeil(1, `$${des(f)}^0 = 1$, men du må også gange med $${a}$.`),
      ],
      stemmer: nesten(a * f ** 0, a),
    };
  },
  gjentatt(r) {
    const opp = r.tall() < 0.6, n = r.velg([2, 3, 3, 4]), slutt = opp ? null : 5 * r.heltall(1, 6), a = opp ? 10 * r.heltall(1, 6) : slutt * 2 ** n, svar = opp ? a * 2 ** n : slutt;
    return {
      tekst: opp ? `En bakteriekultur har $${a}$ bakterier. Antallet dobles hver time. Hvor mange er det etter $${n}$ timer?`
        : `En mengde på $${a}$ mg halveres hver time. Hvor mange mg er igjen etter $${n}$ timer?`,
      svar: tex(String(svar)),
      losning: [`$${[...Array(n + 1)].map((_, i) => (opp ? a * 2 ** i : a / 2 ** i)).join(" \\to ")}$`],
      fasit: { type: "tall", verdier: [svar], tekst: String(svar) },
      feil: opp ? [
        tallFeil(a * 2 * n, `Ganget med $2 \\cdot ${n}$. Dobling $${n}$ ganger er å gange med $2^${n} = ${2 ** n}$.`),
        tallFeil(a * 2 ** (n - 1), "Doblet én gang for lite."),
        tallFeil(a * 2 ** (n + 1), "Doblet én gang for mye."),
      ] : [
        tallFeil(a / 2 ** (n - 1), "Halverte én gang for lite."),
        tallFeil(a / 2 ** (n + 1), "Halverte én gang for mye."),
        ...(a % (2 * n) ? [] : [tallFeil(a / (2 * n), `Delte på $2 \\cdot ${n}$. Halvering $${n}$ ganger er å dele på $2^${n} = ${2 ** n}$.`)]), // bare når svaret blir et helt tall
        tallFeil(0, "Halvparten halveres på nytt hver time, så det blir aldri null."),
      ],
      stemmer: nesten([...Array(n)].reduce((s) => (opp ? s + s : s / 2), a), svar),
    };
  },
};

export default {
  id: "vekst-i-hodet",
  tittel: "Vekstfaktor i hodet",
  beskrivelse: "Korte spørsmål: vekstfaktor og prosent, startverdi, dobling og halvering.",
  fag: ["1T"],
  tema: ["vekst"],
  ressurser: ["vekst", "eksponentialfunksjoner"],
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["faktor", "prosent", "start", "gjentatt"] },
  ],
  ...hode(LAG, ["faktor", "prosent", "start"]),
};
