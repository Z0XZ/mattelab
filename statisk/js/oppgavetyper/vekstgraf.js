// Oppgavetype: vekstmodeller fra en graf (1T og R1).
// Eksponentiell modell f(x) = a · bˣ fra punkter på grafen, prosentvis vekst i en praktisk situasjon,
// doblings- og halveringstid, og logistisk vekst f(x) = K / (1 + c · e^(−rx)) med bæreevne K (bare R1).

import { tex, texDes, nesten } from "./hjelp.js";

const avr6 = (x) => String(Math.round(x * 1e6) / 1e6);

const VARIANTER = [
  { verdi: "eksponentiell", tekst: "Finn a og b i a · bˣ" },
  { verdi: "prosent", tekst: "Prosentvis vekst i en praktisk situasjon" },
  { verdi: "dobling", tekst: "Doblings- og halveringstid" },
  { verdi: "bareevne", tekst: "Logistisk vekst: bæreevnen", fag: ["R1"] },
  { verdi: "logistisk", tekst: "Logistisk vekst: finn K og c", fag: ["R1"] },
];

// Prosentvis vekst: startverdi og vekstfaktor som gir hele tall etter 1 og 2 tidsenheter
const PROSENT = [
  { tekst: "Grafen viser verdien $V(t)$ av en bil i tusen kroner, $t$ år etter at den ble kjøpt ny.", fn: "V", ord: "verdien", per: "per år", par: [[250, 0.8], [400, 0.8], [500, 0.8], [400, 0.9], [500, 0.9], [400, 0.75]] },
  { tekst: "Grafen viser antall innbyggere $N(t)$ i tusen i en by, $t$ år etter 2020.", fn: "N", ord: "antall innbyggere", per: "per år", par: [[100, 1.1], [400, 1.1], [200, 1.2], [125, 1.2], [64, 1.25]] },
  { tekst: "Grafen viser hvor mange milligram $M(t)$ av et legemiddel som er igjen i blodet, $t$ timer etter at det ble tatt.", fn: "M", ord: "mengden", per: "per time", par: [[500, 0.8], [400, 0.75], [400, 0.5], [800, 0.5], [500, 0.9]] },
];

// a og b som gir hele tall i x = 0, 1 og 2
const EKSP = [[1, 2], [2, 2], [3, 2], [5, 2], [1, 3], [2, 3], [8, 0.5], [16, 0.5], [32, 0.5], [4, 1.5], [16, 0.75]];
// K og c der f(0) = K / (1 + c) er et helt tall
const LOGISTISK = [[20, 1], [20, 3], [20, 4], [20, 9], [50, 1], [50, 4], [50, 9], [100, 1], [100, 3], [100, 4], [100, 9], [200, 1], [200, 3], [200, 4], [200, 9]];

/** Tall til figuren og teksten: 0,5 med komma. */
const des = (x) => String(x).replace(".", ",");

export function lagOppgave(variant, r) {
  const o = { variant };
  if (variant === "eksponentiell") {
    [o.a, o.b] = r.velg(EKSP);
    o.f = (x) => o.a * o.b ** x;
    o.punkter = [0, 1, 2].map((x) => [x, o.f(x)]);
  } else if (variant === "prosent") {
    o.sit = r.heltall(0, PROSENT.length - 1);
    [o.a, o.b] = r.velg(PROSENT[o.sit].par);
    o.f = (x) => o.a * o.b ** x;
    o.punkter = [0, 1, 2].map((x) => [x, Math.round(o.f(x) * 1e9) / 1e9]);
    o.pst = Math.round(Math.abs(o.b - 1) * 100);
  } else if (variant === "dobling") {
    o.form = r.velg(["dobling", "halvering"]);
    o.T = r.heltall(2, 5);
    o.a = o.form === "dobling" ? r.velg([2, 3, 5, 10]) : r.velg([8, 16, 40, 80]);
    o.f = (x) => o.a * (o.form === "dobling" ? 2 : 0.5) ** (x / o.T);
    o.punkter = [0, o.T, 2 * o.T].map((x) => [x, o.f(x)]);
  } else {
    [o.K, o.c] = r.velg(LOGISTISK);
    o.r = r.velg([0.5, 1]);
    o.f = (x) => o.K / (1 + o.c * Math.exp(-o.r * x));
    o.f0 = o.K / (1 + o.c);
  }
  return o;
}

export function figur(o) {
  if (o.variant === "eksponentiell") {
    const ymax = Math.max(...o.punkter.map((p) => p[1]), o.f(3));
    return {
      type: "graf", vindu: [-1.5, 4, -ymax * 0.1, ymax * 1.15], steg: [1, null],
      kurver: [{ f: o.f, navn: "f" }],
      punkter: o.punkter.map(([x, y]) => ({ x, y, tekst: `(${x}, ${des(y)})` })),
      beskrivelse: `Grafen til en eksponentiell funksjon f gjennom punktene ${o.punkter.map(([x, y]) => `(${x}, ${des(y)})`).join(", ")}. Punktene er markert med koordinatene.`,
    };
  }
  if (o.variant === "prosent") {
    const S = PROSENT[o.sit];
    const ymax = Math.max(o.a, o.f(6)) * 1.15;
    return {
      type: "graf", vindu: [-0.6, 6.8, -ymax * 0.06, ymax], steg: [1, null], akser: ["t", S.fn],
      kurver: [{ f: o.f, navn: S.fn, fra: 0 }],
      punkter: o.punkter.slice(0, 2).map(([x, y]) => ({ x, y, tekst: `(${x}, ${y})` })),
      beskrivelse: `Grafen til en eksponentiell modell ${S.fn} som ${o.b > 1 ? "vokser" : "avtar"}. Punktene ${o.punkter.slice(0, 2).map(([x, y]) => `(${x}, ${y})`).join(" og ")} er markert med koordinatene.`,
    };
  }
  if (o.variant === "dobling") {
    const ymax = Math.max(o.a, o.f(0)) * (o.form === "dobling" ? 4.6 : 1.15);
    return {
      type: "graf", vindu: [-1, 2 * o.T + 1.5, -ymax * 0.08, ymax], steg: [1, o.form === "dobling" ? o.a : o.a / 4],
      kurver: [{ f: o.f, navn: "f" }],
      punkter: o.punkter.map(([x, y]) => ({ x, y })),
      beskrivelse: `Grafen til en eksponentielt ${o.form === "dobling" ? "voksende" : "avtagende"} funksjon f. Den går gjennom ${o.punkter.map(([x, y]) => `(${x}, ${des(y)})`).join(", ")}, og punktene er markert.`,
    };
  }
  // Logistisk: x til grafen nesten har nådd K
  const xmax = Math.ceil(Math.log(o.c / 0.03) / o.r);
  const g = {
    type: "graf", vindu: [-1, xmax, -o.K * 0.08, o.K * 1.2], steg: [xmax > 10 ? 2 : 1, o.K / 5],
    kurver: [{ f: o.f, navn: "f" }],
    vannrette: [o.K],
    beskrivelse: `Grafen til en logistisk funksjon f som vokser mot den stiplede linja y = ${o.K}.`,
  };
  if (o.variant === "logistisk") {
    g.punkter = [{ x: 0, y: o.f0, tekst: `(0, ${des(o.f0)})` }];
    g.beskrivelse += ` Punktet (0, ${des(o.f0)}) er markert.`;
  }
  return g;
}

export function tekster(o) {
  if (o.variant === "eksponentiell") {
    const ftex = `f(x) = ${o.a === 1 ? "" : `${o.a} \\cdot `}${des(o.b).replace(",", "{,}")}^x`;
    return {
      tekst: "Figuren viser grafen til $f(x) = a \\cdot b^x$. Bruk punktene til å finne $a$ og $b$.",
      svar: tex(ftex),
      losning: [`$f(0) = a = ${o.a}$`, `$f(1) = a \\cdot b = ${des(o.f(1)).replace(",", "{,}")}$ gir $b = \\dfrac{${des(o.f(1)).replace(",", "{,}")}}{${o.a}} = ${des(o.b).replace(",", "{,}")}$.`, tex(ftex)],
    };
  }
  if (o.variant === "prosent") {
    const S = PROSENT[o.sit], opp = o.b > 1, bt = des(o.b).replace(",", "{,}"), rt = des(o.pst / 100).replace(",", "{,}");
    return {
      tekst: `${S.tekst} Hvor mange prosent ${opp ? "øker" : "synker"} ${S.ord} med ${S.per}?`,
      svar: `${S.ord[0].toUpperCase() + S.ord.slice(1)} ${opp ? "øker" : "synker"} med $${o.pst}\\,\\%$ ${S.per}.`,
      losning: [
        `Vekstfaktoren er $b = \\dfrac{${o.punkter[1][1]}}{${o.punkter[0][1]}} = ${bt}$.`,
        `$${bt} = 1 ${opp ? "+" : "-"} ${rt}$, så ${S.ord} ${opp ? "øker" : "synker"} med $${o.pst}\\,\\%$ ${S.per}.`,
      ],
    };
  }
  if (o.variant === "dobling") {
    const ord = o.form === "dobling" ? "doblingstiden" : "halveringstiden";
    return {
      tekst: `Figuren viser en eksponentiell modell $f$. Finn ${ord}.`,
      svar: `${ord[0].toUpperCase() + ord.slice(1)} er $${o.T}$.`,
      losning: [`$f(0) = ${o.a}$.`, `$f(x) = ${o.form === "dobling" ? 2 * o.a : des(o.a / 2).replace(",", "{,}")}$ når $x = ${o.T}$, så ${ord} er $${o.T}$.`, `Sjekk: Etter $${2 * o.T}$ er verdien $${des(o.f(2 * o.T)).replace(",", "{,}")}$.`],
    };
  }
  const modell = `f(x) = \\dfrac{K}{1 + c \\cdot e^{-${o.r === 1 ? "" : texDes(o.r, 1)}x}}`;
  if (o.variant === "bareevne") return {
    tekst: `Figuren viser en logistisk modell $${modell}$. Hva er bæreevnen $K$?`,
    svar: tex(`K = ${o.K}`),
    losning: [`Grafen nærmer seg den vannrette linja $y = ${o.K}$ når $x$ blir stor.`, `Bæreevnen er $K = ${o.K}$.`],
  };
  return {
    tekst: `Figuren viser en logistisk modell $${modell}$. Bruk figuren til å finne $K$ og $c$.`,
    svar: tex(`K = ${o.K}, \\; c = ${o.c}`),
    losning: [`Grafen nærmer seg $y = ${o.K}$, så $K = ${o.K}$.`, `$f(0) = \\dfrac{${o.K}}{1 + c} = ${o.f0}$ gir $1 + c = ${1 + o.c}$, så $c = ${o.c}$.`],
  };
}

export default {
  id: "vekstgraf",
  figurer: true, // alle oppgavene har figur
  tittel: "Vekstmodeller fra graf",
  beskrivelse: "Les av grafer til eksponentielle og logistiske modeller: a og b i a · bˣ, prosentvis vekst, doblings- og halveringstid, og i R1 bæreevne og konstanten c.",
  fag: ["1T", "R1"],
  tema: ["vekst"],
  ressurser: ["vekst", "modellering-og-regresjon"],
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["eksponentiell", "prosent", "dobling", "logistisk"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    return { ...tekster(o), figur: figur(o), plass: 3, data: o };
  },
  sprint: ["eksponentiell", "dobling", "bareevne"],
  fasit({ data: o }) {
    if (o.variant === "eksponentiell") return { type: "uttrykk", f: (v) => o.f(v.x), tekst: `${o.a}*${o.b}^x` };
    if (o.variant === "prosent") return { type: "tall", verdier: [o.pst], tekst: String(o.pst) };
    if (o.variant === "dobling") return { type: "tall", verdier: [o.T], tekst: String(o.T) };
    if (o.variant === "bareevne") return { type: "tall", verdier: [o.K], tekst: String(o.K) };
    return { type: "par", navn: ["K", "c"], verdier: [o.K, o.c], tekst: `K = ${o.K}, c = ${o.c}` };
  },
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [];
    const legg = (svar, hva, steg, nokkel) => ut.push({ svar, hva, steg: [...steg, svar], nokkel });
    const t = (x) => des(Math.round(x * 1000) / 1000).replace(",", "{,}");
    if (o.variant === "eksponentiell") {
      const modell = (a, b, hva, steg) => { if (a > 0 && b > 0 && b !== 1) legg(tex(`f(x) = ${a === 1 ? "" : `${t(a)} \\cdot `}${t(b)}^x`), hva, steg, `u:${[-2.3, -0.7, 0.4, 1.3, 2.9].map((x) => avr6(a * b ** x)).join(";")}`); };
      const f1 = o.f(1);
      modell(o.b, o.a, "Byttet $a$ og $b$. $a$ er startverdien $f(0)$, og $b$ er vekstfaktoren.", [`$a = ${t(o.b)}$ og $b = ${t(o.a)}$`]);
      modell(o.a, f1 - o.a, "Brukte forskjellen $f(1) - f(0)$ som vekstfaktor. Vekstfaktoren er forholdet $\\dfrac{f(1)}{f(0)}$.", [`$b = ${t(f1)} - ${t(o.a)} = ${t(f1 - o.a)}$`]);
      modell(f1, o.b, "Brukte $f(1)$ som startverdi. $a$ er $f(0)$.", [`$a = ${t(f1)}$`]);
    } else if (o.variant === "prosent") {
      const S = PROSENT[o.sit], opp = o.b > 1;
      const setning = (op, p) => `${S.ord[0].toUpperCase() + S.ord.slice(1)} ${op ? "øker" : "synker"} med $${t(p)}\\,\\%$ ${S.per}.`;
      const bt = t(o.b);
      legg(setning(opp, Math.round(o.b * 100)), "Brukte vekstfaktoren som prosent. Vekstfaktoren $" + bt + "$ betyr en endring på $" + o.pst + "\\,\\%$.", [`$b = ${bt}$`], `t:${Math.round(o.b * 100)}`);
      legg(setning(!opp, o.pst), `Byttet økning og nedgang. Vekstfaktoren er ${opp ? "større" : "mindre"} enn 1.`, [`$b = ${bt}$`], "s:" + setning(!opp, o.pst).replace(/\s/g, ""));
      const diff = Math.abs(o.punkter[1][1] - o.punkter[0][1]);
      if (diff !== o.pst) legg(setning(opp, diff), "Brukte forskjellen mellom verdiene som prosent. Prosent er endringen delt på startverdien.", [`$${t(o.punkter[1][1])} - ${t(o.punkter[0][1])} = ${t(o.punkter[1][1] - o.punkter[0][1])}$`], `t:${avr6(diff)}`);
    } else if (o.variant === "dobling") {
      const ord = o.form === "dobling" ? "doblingstiden" : "halveringstiden", Ord = ord[0].toUpperCase() + ord.slice(1);
      const tid = (v, hva, steg) => legg(`${Ord} er $${t(v)}$.`, hva, steg, `t:${avr6(v)}`);
      tid(2 * o.T, `Leste av der verdien er ${o.form === "dobling" ? "firedoblet" : "en firedel"}. ${Ord} er tiden til verdien er ${o.form === "dobling" ? "doblet" : "halvert"} én gang.`, [`$f(${2 * o.T}) = ${t(o.f(2 * o.T))}$`]);
      tid(o.f(o.T), "Svarte med $y$-verdien. Tiden står på $x$-aksen.", [`$f(${o.T}) = ${t(o.f(o.T))}$`]);
    } else if (o.variant === "bareevne") {
      const k = (v, hva) => legg(tex(`K = ${t(v)}`), hva, [`Grafen starter i $${t(o.f0)}$ og nærmer seg $y = ${o.K}$.`], `t:${avr6(v)}`);
      k(o.f0, "Leste av startverdien $f(0)$. Bæreevnen er verdien grafen nærmer seg når $x$ blir stor.");
      k(o.K / 2, "Leste av der grafen vokser raskest. Det skjer ved halve bæreevnen.");
    } else {
      const par = (K, c, hva, steg) => legg(tex(`K = ${t(K)}, \\; c = ${t(c)}`), hva, steg, `par:${avr6(K)};${avr6(c)}`);
      par(o.K, o.f0, "Brukte startverdien som $c$. Løs $f(0) = \\dfrac{K}{1 + c}$ for $c$.", [`$f(0) = ${t(o.f0)}$`]);
      par(o.K, o.K / o.f0, "Glemte å trekke fra 1. $\\dfrac{K}{1 + c} = f(0)$ gir $1 + c = \\dfrac{K}{f(0)}$.", [`$c = \\dfrac{${o.K}}{${t(o.f0)}}$`]);
      if (o.f0 !== o.K) par(o.f0, o.c, "Brukte startverdien som bæreevne. $K$ er verdien grafen nærmer seg.", [`$K = ${t(o.f0)}$`]);
    }
    return ut;
  },
  kontroller(oppgave) {
    const o = oppgave.data, fig = oppgave.figur, feil = [];
    const [x0, x1, y0, y1] = fig.vindu;
    for (const p of fig.punkter || []) {
      if (!(p.x > x0 && p.x < x1 && p.y > y0 && p.y < y1)) feil.push("et punkt er utenfor figuren");
      if (!nesten(o.f(p.x), p.y)) feil.push("et punkt ligger ikke på grafen");
    }
    if (o.variant === "prosent") {
      if (!o.punkter.every(([, y]) => Number.isInteger(y))) feil.push("punktene har ikke hele tall");
      if (!nesten(o.punkter[1][1] / o.punkter[0][1], 1 + (o.b > 1 ? 1 : -1) * o.pst / 100)) feil.push("prosenten stemmer ikke");
    }
    if (o.variant === "eksponentiell" && !o.punkter.every(([, y]) => Number.isInteger(y * 4))) feil.push("punktene har for mange desimaler");
    if (o.variant === "dobling") {
      const k = o.form === "dobling" ? 2 : 0.5;
      if (!nesten(o.f(o.T), k * o.a)) feil.push("doblings- eller halveringstiden stemmer ikke");
    }
    if (o.variant === "logistisk" || o.variant === "bareevne") {
      if (!Number.isInteger(o.f0)) feil.push("f(0) er ikke et helt tall");
      if (!(o.f(x1) > 0.95 * o.K && o.f(x1) < o.K)) feil.push("grafen når ikke nær bæreevnen");
    }
    return feil;
  },
};
