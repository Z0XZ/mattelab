// Oppgavetype: logaritmer, eksponentiallikninger og logaritmelikninger (R1).
// Regning med lg og ln uten hjelpemidler, og likninger med eksakte svar som ln 3 eller e².

import { tex, texBrok, ikkeNull, ulike, pm, nesten } from "./hjelp.js";

const VARIANTER = [
  { verdi: "regn", tekst: "Regn ut lg og ln" },
  { verdi: "regler", tekst: "Bruk regnereglene for logaritmer" },
  { verdi: "eksp10", tekst: "Likninger med 10 som grunntall" },
  { verdi: "ekspE", tekst: "Likninger med e" },
  { verdi: "log", tekst: "Logaritmelikninger" },
  { verdi: "andregrad", tekst: "Andregradslikninger i eˣ" },
];

/** 10ⁿ som tall i TeX: 1000, 0{,}01. */
const tiPotens = (n) => (n >= 0 ? String(10 ** n) : `0{,}${"0".repeat(-n - 1)}1`);
/** Faktorpar p · q = 10ᵏ uten 1 og 10ᵏ. */
const PAR = { 1: [[2, 5]], 2: [[2, 50], [4, 25], [5, 20]], 3: [[2, 500], [4, 250], [5, 200], [8, 125], [20, 50], [25, 40]] };

export function lagOppgave(variant, r) {
  const o = { variant };
  if (variant === "regn") {
    o.form = r.velg(["lg", "lg", "ln", "lnBrok"]);
    o.n = o.form === "lg" ? r.heltall(-3, 4) : ikkeNull(r, -4, 4);
    o.fasit = o.n;
  } else if (variant === "regler") {
    o.form = r.velg(["sum", "differanse", "potens"]);
    o.k = r.heltall(1, 3);
    if (o.form === "sum") { [o.p, o.q] = r.velg(PAR[o.k]); o.fasit = o.k; }
    else if (o.form === "differanse") { o.p = r.velg([2, 3, 4, 5, 6, 8]); o.q = o.p * 10 ** o.k; o.fasit = o.k; }
    else {
      // 2 lg 5 + lg 4 = lg 100 = 2, og 3 lg 2 + lg 125 = lg 1000 = 3
      [o.p, o.q, o.c] = r.velg([[2, 5, 4], [2, 50, 4], [3, 2, 125], [2, 2, 25]]);
      o.fasit = Math.round(Math.log10(o.q ** o.p * o.c));
    }
  } else if (variant === "eksp10") {
    // 10^(px + q) = 10ⁿ med x helt tall. Velg n og regn ut q, så q havner mellom −4 og 4.
    do {
      o.p = r.velg([1, 2, 3]); o.x = r.heltall(-2, 3); o.n = r.heltall(-3, 4);
      o.q = o.n - o.p * o.x;
    } while (Math.abs(o.q) > 4 || (o.p === 1 && o.q === 0));
    o.fasit = o.x;
  } else if (variant === "ekspE") {
    o.a = r.velg([1, 2, 3, 5]); o.b = r.velg([1, 2, 3]); o.m = r.heltall(2, 9);
    o.c = o.a * o.m;
    o.fasit = Math.log(o.m) / o.b;
  } else if (variant === "log") {
    o.form = r.velg(["ln", "lg"]);
    if (o.form === "ln") { o.k = ikkeNull(r, -3, 3); o.fasit = Math.exp(o.k); }
    else {
      o.n = r.heltall(1, 2); o.p = r.velg([1, 2, 3, 4, 5]);
      do o.q = r.heltall(-9, 9); while ((10 ** o.n - o.q) % o.p !== 0 || o.q === 0);
      o.fasit = (10 ** o.n - o.q) / o.p;
    }
  } else {
    // e^{2x} − (m + n) eˣ + m n = 0 gir eˣ = m eller eˣ = n
    [o.m, o.n] = ulike(r, 1, 6, 2).sort((u, v) => u - v);
    o.fasit = [Math.log(o.m), Math.log(o.n)];
  }
  return o;
}

const lnTex = (m, b = 1) => (m === 1 ? "0" : b === 1 ? `\\ln ${m}` : `\\dfrac{\\ln ${m}}{${b}}`);

export function tekster(o) {
  switch (o.variant) {
    case "regn": {
      const u = o.form === "lg" ? `\\lg ${tiPotens(o.n)}` : o.form === "ln" ? `\\ln e^{${o.n}}` : (o.n < 0 ? `\\ln \\dfrac{1}{e^{${-o.n}}}` : `\\ln \\sqrt{e^{${2 * o.n}}}`);
      const steg = o.form === "lg" ? `\\lg 10^{${o.n}} = ${o.n}` : o.form === "ln" ? `\\ln e^{${o.n}} = ${o.n}` : (o.n < 0 ? `\\ln e^{${o.n}} = ${o.n}` : `\\ln e^{${o.n}} = ${o.n}`);
      return { instruks: "Regn ut uten hjelpemidler.", kort: tex(u), tekst: `Regn ut $${u}$ uten hjelpemidler.`, svar: tex(`${u} = ${o.fasit}`), losning: [tex(steg)], plass: 1 };
    }
    case "regler": {
      const u = o.form === "sum" ? `\\lg ${o.p} + \\lg ${o.q}` : o.form === "differanse" ? `\\lg ${o.q} - \\lg ${o.p}` : `${o.p} \\lg ${o.q} + \\lg ${o.c}`;
      const steg = o.form === "sum" ? `\\lg (${o.p} \\cdot ${o.q}) = \\lg ${o.p * o.q}` : o.form === "differanse" ? `\\lg \\dfrac{${o.q}}{${o.p}} = \\lg ${o.q / o.p}` : `\\lg (${o.q}^{${o.p}} \\cdot ${o.c}) = \\lg ${o.q ** o.p * o.c}`;
      return { instruks: "Regn ut uten hjelpemidler.", kort: tex(u), tekst: `Regn ut $${u}$ uten hjelpemidler.`, svar: tex(`${u} = ${o.fasit}`), losning: [tex(`${u} = ${steg} = ${o.fasit}`)], plass: 1 };
    }
    case "eksp10": {
      const venstre = `10^{${o.p === 1 ? "x" : `${o.p}x`}${pm(o.q)}}`;
      const l = `${venstre} = ${tiPotens(o.n)}`;
      return {
        instruks: "Løs likningen.", kort: tex(l), tekst: `Løs likningen $${l}$.`, svar: tex(`x = ${o.x}`),
        losning: [tex(`${venstre} = 10^{${o.n}}`), tex(`${o.p === 1 ? "x" : `${o.p}x`}${pm(o.q)} = ${o.n}`), tex(`x = ${o.x}`)], plass: 2,
      };
    }
    case "ekspE": {
      const venstre = `${o.a === 1 ? "" : o.a}e^{${o.b === 1 ? "" : o.b}x}`;
      const l = `${venstre} = ${o.c}`;
      return {
        instruks: "Løs likningen. Gi eksakt svar.", kort: tex(l), tekst: `Løs likningen $${l}$. Gi eksakt svar.`, svar: tex(`x = ${lnTex(o.m, o.b)}`),
        losning: [...(o.a === 1 ? [] : [tex(`e^{${o.b === 1 ? "" : o.b}x} = ${o.m}`)]), tex(`${o.b === 1 ? "" : o.b}x = \\ln ${o.m}`), tex(`x = ${lnTex(o.m, o.b)}`)], plass: 2,
      };
    }
    case "log": {
      if (o.form === "ln") {
        const l = `\\ln x = ${o.k}`;
        return { instruks: "Løs likningen. Gi eksakt svar.", kort: tex(l), tekst: `Løs likningen $${l}$. Gi eksakt svar.`, svar: tex(`x = e^{${o.k}}`), losning: [tex(`x = e^{${o.k}}`)], plass: 1 };
      }
      const inni = `${o.p === 1 ? "" : o.p}x${pm(o.q)}`;
      const l = `\\lg(${inni}) = ${o.n}`;
      return {
        instruks: "Løs likningen.", kort: tex(l), tekst: `Løs likningen $${l}$.`, svar: tex(`x = ${texBrok(10 ** o.n - o.q, o.p)}`),
        losning: [tex(`${inni} = 10^{${o.n}} = ${10 ** o.n}`), tex(`x = ${texBrok(10 ** o.n - o.q, o.p)}`)], plass: 2,
      };
    }
    default: {
      const l = `e^{2x} - ${o.m + o.n}e^{x} + ${o.m * o.n} = 0`;
      return {
        instruks: "Løs likningen. Gi eksakte svar.", kort: tex(l), tekst: `Løs likningen $${l}$. Gi eksakte svar.`,
        svar: `$x = ${lnTex(o.m)}$ og $x = ${lnTex(o.n)}$`,
        losning: [`Sett $u = e^{x}$: $u^2 - ${o.m + o.n}u + ${o.m * o.n} = 0$ gir $u = ${o.m}$ eller $u = ${o.n}$.`, `$e^{x} = ${o.m}$ gir $x = ${lnTex(o.m)}$, og $e^{x} = ${o.n}$ gir $x = ${lnTex(o.n)}$.`], plass: 3,
      };
    }
  }
}

export default {
  id: "logaritmer",
  tittel: "Logaritmer og eksponentiallikninger",
  beskrivelse: "Regn med lg og ln uten hjelpemidler, og løs eksponentiallikninger og logaritmelikninger med eksakte svar.",
  fag: ["R1"],
  tema: ["logaritmer"],
  samles: true,
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["regn", "regler", "eksp10", "ekspE"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    return { ...tekster(o), data: o };
  },
  sprint: ["regn", "regler", "eksp10", "ekspE", "log"],
  fasit({ data: o }) {
    if (o.variant === "andregrad") return { type: "tall", verdier: o.fasit, flere: true, desimaler: 2, tekst: `x = ${o.m === 1 ? "0" : `ln ${o.m}`} og x = ln ${o.n}` };
    if (o.variant === "ekspE" || (o.variant === "log" && o.form === "ln")) return { type: "tall", verdier: [o.fasit], desimaler: 2, tekst: o.variant === "ekspE" ? `ln(${o.m})/${o.b}` : `e^${o.k}` };
    return { type: "tall", verdier: [o.fasit], tekst: String(o.fasit) };
  },
  kontroller({ data: o }) {
    const feil = [];
    const verdi = {
      regn: () => (o.form === "lg" ? Math.log10(10 ** o.n) : o.form === "ln" ? Math.log(Math.E ** o.n) : o.n < 0 ? Math.log(1 / Math.E ** -o.n) : Math.log(Math.sqrt(Math.E ** (2 * o.n)))),
      regler: () => (o.form === "sum" ? Math.log10(o.p) + Math.log10(o.q) : o.form === "differanse" ? Math.log10(o.q) - Math.log10(o.p) : o.p * Math.log10(o.q) + Math.log10(o.c)),
      eksp10: () => (Math.log10(10 ** o.n) - o.q) / o.p,
      ekspE: () => Math.log(o.c / o.a) / o.b,
      log: () => (o.form === "ln" ? Math.E ** o.k : (10 ** o.n - o.q) / o.p),
    }[o.variant];
    if (verdi && !nesten(verdi(), o.fasit, 1e-9)) feil.push("svaret stemmer ikke");
    if (["regn", "regler", "eksp10"].includes(o.variant) && !Number.isInteger(o.fasit)) feil.push("svaret er ikke et helt tall");
    if (o.variant === "regler" && o.form === "sum" && o.p * o.q !== 10 ** o.k) feil.push("produktet er ikke en tierpotens");
    if (o.variant === "log" && o.form === "lg" && o.p * o.fasit + o.q <= 0) feil.push("logaritmen er ikke definert");
    if (o.variant === "andregrad") {
      for (const x of o.fasit) if (Math.abs(Math.exp(2 * x) - (o.m + o.n) * Math.exp(x) + o.m * o.n) > 1e-9) feil.push("en løsning passer ikke i likningen");
    }
    return feil;
  },
};
