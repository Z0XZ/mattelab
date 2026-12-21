// Oppgavetype: omvendte funksjoner (R1).
// Den omvendte til en lineær funksjon, f⁻¹(c) for en tredjegradsfunksjon som alltid vokser,
// den omvendte til funksjoner med eˣ og ln x, og den deriverte av den omvendte funksjonen: g′(f(x₀)) = 1/f′(x₀).
// Tallene velges så svarene blir hele tall eller enkle brøker.

import { tex, texPoly, verdi, deriver, texBrok, nokkelTall, nokkelUttrykk, P, pm } from "./hjelp.js";

const VARIANTER = [
  { verdi: "lineaer", tekst: "Den omvendte til en lineær funksjon" },
  { verdi: "verdi", tekst: "Finn f⁻¹(c)" },
  { verdi: "eksp", tekst: "Den omvendte til funksjoner med eˣ og ln x" },
  { verdi: "derivert", tekst: "Den deriverte av den omvendte funksjonen" },
];

const finv = "f^{-1}";
/** x − b i tekst: «x - 3», «x + 3», «x». */
const xMinus = (b) => `x${pm(-b)}`;

export function lagOppgave(variant, r) {
  const o = { variant };
  if (variant === "lineaer") {
    o.a = r.velg([-5, -4, -3, -2, 2, 3, 4, 5]);
    o.b = r.velg([-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]);
    o.g = (x) => (x - o.b) / o.a;
    return o;
  }
  if (variant === "verdi" || variant === "derivert") {
    // f(x) = x³ + px + q med p > 0 vokser alltid, så den har en omvendt funksjon
    o.pp = r.heltall(1, 4);
    o.q = r.heltall(-5, 5);
    o.poly = [o.q, o.pp, 0, 1];
    do o.n = r.heltall(-2, 2); while (variant === "verdi" && verdi(o.poly, o.n) === o.n);
    o.c = verdi(o.poly, o.n);
    o.d = deriver(o.poly);
    o.fd = verdi(o.d, o.n);
    o.fasit = variant === "verdi" ? o.n : 1 / o.fd;
    return o;
  }
  // eksp: f(x) = e^(kx) + b eller f(x) = a ln x + c
  o.form = r.velg(["e", "ln"]);
  if (o.form === "e") {
    o.k = r.heltall(1, 3);
    o.b = r.velg([-3, -2, -1, 1, 2, 3]);
    o.g = (x) => Math.log(x - o.b) / o.k;
  } else {
    o.a = r.heltall(1, 3);
    o.c = r.velg([-3, -2, -1, 1, 2, 3]);
    o.g = (x) => Math.exp((x - o.c) / o.a);
  }
  return o;
}

/** f(x) i TeX. */
function fTex(o) {
  if (o.variant === "lineaer") return `${o.a}x${pm(o.b)}`;
  if (o.variant === "eksp") return o.form === "e" ? `e^{${o.k === 1 ? "" : o.k}x}${pm(o.b)}` : `${o.a === 1 ? "" : o.a}\\ln x${pm(o.c)}`;
  return texPoly(o.poly);
}

/** Svaret f⁻¹(x) i TeX og som tekst en elev kan skrive. */
function gSvar(o) {
  if (o.variant === "lineaer") {
    const t = o.a < 0 ? `-\\dfrac{${xMinus(o.b)}}{${-o.a}}` : `\\dfrac{${xMinus(o.b)}}{${o.a}}`;
    return { tex: t, tekst: `(${xMinus(o.b)})/(${o.a})` };
  }
  if (o.form === "e") return { tex: o.k === 1 ? `\\ln(${xMinus(o.b)})` : `\\dfrac{\\ln(${xMinus(o.b)})}{${o.k}}`, tekst: o.k === 1 ? `ln(${xMinus(o.b)})` : `ln(${xMinus(o.b)})/${o.k}` };
  const eks = o.a === 1 ? xMinus(o.c) : `\\frac{${xMinus(o.c)}}{${o.a}}`;
  return { tex: `e^{${eks}}`, tekst: o.a === 1 ? `e^(${xMinus(o.c)})` : `e^((${xMinus(o.c)})/${o.a})` };
}

export function tekster(o) {
  const f = `f(x) = ${fTex(o)}`;
  if (o.variant === "lineaer" || o.variant === "eksp") {
    const g = gSvar(o);
    const losning = o.variant === "lineaer"
      ? [`Skriv $y = ${o.a}x${pm(o.b)}$, og løs for $x$: $${o.a}x = y${pm(-o.b)}$, så $x = \\dfrac{y${pm(-o.b)}}{${o.a}}$.`, `Bytt navn på variablene: $${finv}(x) = ${g.tex}$.`, `Kontroll: $f\\big(${finv}(x)\\big) = ${o.a} \\cdot \\dfrac{${xMinus(o.b)}}{${o.a}}${pm(o.b)} = x$.`]
      : o.form === "e"
        ? [`Skriv $y = e^{${o.k === 1 ? "" : o.k}x}${pm(o.b)}$. Isoler potensen: $e^{${o.k === 1 ? "" : o.k}x} = y${pm(-o.b)}$.`, `Ta $\\ln$ på begge sider: $${o.k === 1 ? "" : o.k}x = \\ln(y${pm(-o.b)})$.`, `$${finv}(x) = ${g.tex}$, definert for $x > ${o.b}$.`]
        : [`Skriv $y = ${o.a === 1 ? "" : o.a}\\ln x${pm(o.c)}$. Isoler logaritmen: $\\ln x = ${o.a === 1 ? `y${pm(-o.c)}` : `\\dfrac{y${pm(-o.c)}}{${o.a}}`}$.`, "Opphøy $e$ i begge sider: $x = e^{\\ln x}$.", `$${finv}(x) = ${g.tex}$.`];
    return {
      instruks: `Finn den omvendte funksjonen $${finv}$.`, kort: tex(f),
      tekst: `Finn den omvendte funksjonen $${finv}(x)$ til $${f}$.`,
      svar: tex(`${finv}(x) = ${g.tex}`), losning, plass: 3,
    };
  }
  if (o.variant === "verdi") {
    return {
      tekst: `Funksjonen $${f}$ vokser hele tiden, så den har en omvendt funksjon $${finv}$. Finn $${finv}(${o.c})$.`,
      svar: tex(`${finv}(${o.c}) = ${o.n}`),
      losning: [`$${finv}(${o.c})$ er den $x$-verdien som gir $f(x) = ${o.c}$.`, `Prøv små heltall: $f(${o.n}) = ${P(o.n)}^3 + ${o.pp === 1 ? "" : `${o.pp} \\cdot `}${P(o.n)}${pm(o.q)} = ${o.c}$.`, `Altså er $${finv}(${o.c}) = ${o.n}$.`], plass: 2,
    };
  }
  return {
    tekst: `Funksjonen $${f}$ vokser hele tiden, så den har en omvendt funksjon $g$. Finn $g'(${o.c})$.`,
    svar: tex(`g'(${o.c}) = ${texBrok(1, o.fd)}`),
    losning: [`$g\\big(f(x)\\big) = x$. Kjerneregelen gir $g'\\big(f(x)\\big) \\cdot f'(x) = 1$, så $g'\\big(f(x)\\big) = \\dfrac{1}{f'(x)}$.`,
      `$f(${o.n}) = ${o.c}$, så $g(${o.c}) = ${o.n}$.`, `$f'(x) = ${texPoly(o.d)}$ gir $f'(${o.n}) = ${o.fd}$.`, `$g'(${o.c}) = \\dfrac{1}{f'(${o.n})} = ${texBrok(1, o.fd)}$.`], plass: 3,
  };
}

export default {
  id: "omvendte-funksjoner",
  tittel: "Omvendte funksjoner",
  beskrivelse: "Finn den omvendte funksjonen til lineære funksjoner og funksjoner med eˣ og ln x, regn ut f⁻¹(c), og deriver den omvendte funksjonen.",
  fag: ["R1"],
  tema: ["funksjoner", "derivasjon"],
  ressurser: ["omvendte-funksjoner", "omvendte-funksjoner-og-deriverte"],
  samles: true,
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["lineaer", "verdi", "eksp", "derivert"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    return { ...tekster(o), data: o };
  },
  sprint: ["lineaer"],
  fasit({ data: o }) {
    if (o.variant === "verdi") return { type: "tall", verdier: [o.n], tekst: String(o.n) };
    if (o.variant === "derivert") return { type: "tall", verdier: [1 / o.fd], tekst: `1/${o.fd}` };
    const g = gSvar(o);
    // Punkter der f⁻¹ er definert
    const punkter = o.form === "e" ? [0.3, 0.9, 1.7, 2.6, 4.1].map((d) => o.b + d) : undefined;
    return { type: "uttrykk", f: (v) => o.g(v.x), ...(punkter ? { punkter } : {}), tekst: g.tekst };
  },
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [];
    const uttrykk = (t, fn, hva, steg) => ut.push({ svar: tex(`${finv}(x) = ${t}`), hva, steg: steg.map(tex), nokkel: nokkelUttrykk(fn) });
    const tall = (v, t, hva, steg) => { if (Number.isFinite(v) && Math.abs(v - o.fasit) > 1e-9) ut.push({ svar: tex(t), hva, steg: steg.map(tex), nokkel: nokkelTall([v]) }); };
    const ikkeBrok = "Den omvendte funksjonen er ikke $\\dfrac{1}{f(x)}$. Den går baklengs: løs $y = f(x)$ for $x$.";
    if (o.variant === "lineaer") {
      const { a, b } = o;
      uttrykk(`\\dfrac{x${pm(b)}}{${a}}`, (x) => (x + b) / a, `Fortegnsfeil da du flyttet $${b}$ over. $y = ${a}x${pm(b)}$ gir $${a}x = y${pm(-b)}$.`, [`${a}x = y${pm(b)}`]);
      uttrykk(`\\dfrac{x}{${a}}${pm(-b)}`, (x) => x / a - b, `Delte bare $x$ på $${a}$. Hele $x${pm(-b)}$ må deles på $${a}$.`, [`x = \\dfrac{y}{${a}}${pm(-b)}`]);
      uttrykk(`\\dfrac{1}{${fTex(o)}}`, (x) => 1 / (a * x + b), ikkeBrok, [`${finv}(x) = \\dfrac{1}{f(x)}`]);
    } else if (o.variant === "eksp" && o.form === "e") {
      const { k, b } = o, kk = k === 1 ? "" : k;
      uttrykk(k === 1 ? `\\ln x${pm(-b)}` : `\\dfrac{\\ln x}{${k}}${pm(-b)}`, (x) => Math.log(x) / k - b, `Tok $\\ln$ før du flyttet $${b}$ over. Isoler $e^{${kk}x}$ først.`, [`${kk}x = \\ln y${pm(-b)}`]);
      uttrykk(k === 1 ? `\\ln(x${pm(b)})` : `\\dfrac{\\ln(x${pm(b)})}{${k}}`, (x) => Math.log(x + b) / k, `Fortegnsfeil da du flyttet $${b}$ over.`, [`e^{${kk}x} = y${pm(b)}`]);
      if (k !== 1) uttrykk(`${k}\\ln(${xMinus(b)})`, (x) => k * Math.log(x - b), `Ganget med $${k}$ i stedet for å dele. $${k}x = \\ln(y${pm(-b)})$ gir $x = \\dfrac{\\ln(y${pm(-b)})}{${k}}$.`, [`x = ${k}\\ln(y${pm(-b)})`]);
      uttrykk(`\\dfrac{1}{${fTex(o)}}`, (x) => 1 / (Math.exp(k * x) + b), ikkeBrok, [`${finv}(x) = \\dfrac{1}{f(x)}`]);
    } else if (o.variant === "eksp") {
      const { a, c } = o, aa = a === 1 ? "" : a;
      uttrykk(a === 1 ? `e^{x${pm(c)}}` : `e^{\\frac{x${pm(c)}}{${a}}}`, (x) => Math.exp((x + c) / a), `Fortegnsfeil da du flyttet $${c}$ over.`, [`${aa}\\ln x = y${pm(c)}`]);
      if (a !== 1) uttrykk(`\\dfrac{e^{${xMinus(c)}}}{${a}}`, (x) => Math.exp(x - c) / a, `Delte $e^{${xMinus(c)}}$ på $${a}$. Det er eksponenten som skal deles: $\\ln x = \\dfrac{y${pm(-c)}}{${a}}$.`, [`${a}x = e^{y${pm(-c)}}`]);
      uttrykk(a === 1 ? `e^{x}${pm(-c)}` : `e^{\\frac{x}{${a}}}${pm(-c)}`, (x) => Math.exp(x / a) - c, `Opphøyde $e$ før du flyttet $${c}$ over. Isoler $\\ln x$ først.`, [`x = e^{${a === 1 ? "y" : `\\frac{y}{${a}}`}}${pm(-c)}`]);
      uttrykk(`\\dfrac{1}{${fTex(o)}}`, (x) => 1 / (a * Math.log(x) + c), ikkeBrok, [`${finv}(x) = \\dfrac{1}{f(x)}`]);
    } else if (o.variant === "verdi") {
      tall(verdi(o.poly, o.c), String(verdi(o.poly, o.c)), `Regnet ut $f(${o.c})$. $${finv}(${o.c})$ er $x$-verdien der $f(x) = ${o.c}$.`, [`f(${o.c}) = ${verdi(o.poly, o.c)}`]);
      if (o.c !== 0) tall(1 / o.c, texBrok(1, o.c), `$${finv}(${o.c})$ er ikke $\\dfrac{1}{${o.c}}$. Den omvendte funksjonen går baklengs.`, [`${finv}(${o.c}) = \\dfrac{1}{${o.c}}`]);
      tall(-o.n, String(-o.n), "Fortegnsfeil da du prøvde deg fram.", [`f(${-o.n}) = ${o.c}`]);
    } else {
      tall(o.fd, String(o.fd), `Brukte $f'(${o.n})$. Den omvendte funksjonen har den omvendte stigningen: $g'(${o.c}) = \\dfrac{1}{f'(${o.n})}$.`, [`g'(${o.c}) = f'(${o.n}) = ${o.fd}`]);
      const fy = verdi(o.d, o.c);
      if (fy !== 0) tall(1 / fy, texBrok(1, fy), `Satte inn $${o.c}$ i $f'$. Du må sette inn $x$-verdien $g(${o.c}) = ${o.n}$.`, [`g'(${o.c}) = \\dfrac{1}{f'(${o.c})} = \\dfrac{1}{${fy}}`]);
      tall(-1 / o.fd, texBrok(-1, o.fd), "Fortegnsfeil. $f$ vokser, så $g$ vokser også, og $g'$ er positiv.", [`g'(${o.c}) = -\\dfrac{1}{f'(${o.n})}`]);
    }
    return ut;
  },
  kontroller({ data: o }) {
    const feil = [];
    if (o.variant === "lineaer") {
      for (const x of [-2, 0.5, 3]) if (Math.abs(o.a * o.g(x) + o.b - x) > 1e-9) feil.push("f(f⁻¹(x)) er ikke x");
    } else if (o.variant === "eksp") {
      const f = o.form === "e" ? (x) => Math.exp(o.k * x) + o.b : (x) => o.a * Math.log(x) + o.c;
      for (const x of [0.4, 1.3, 2.2]) if (Math.abs(o.g(f(x)) - x) > 1e-9) feil.push("f⁻¹(f(x)) er ikke x");
    } else {
      if (verdi(o.poly, o.n) !== o.c) feil.push("f(n) er ikke c");
      if (o.pp <= 0) feil.push("f vokser ikke hele tiden");
      if (o.variant === "derivert" && Math.abs(o.fasit * verdi(o.d, o.n) - 1) > 1e-12) feil.push("g′ er ikke 1/f′");
    }
    return feil;
  },
};
