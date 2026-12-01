// mattelab.no – tolker for matematiske uttrykk som elevene skriver.
//
// Godtar det elever vanligvis skriver: 2x^2 - 3x + 1, (x+3)(x-5), 3x(2x+1), x², a⁻⁴,
// √3/2, sqrt(x), ln x, e^(2x), 1,5 (desimalkomma), 1/2x, −, ·, ×, :.
// Godtar også TeX: \frac{1}{2}, \dfrac{a}{b}, \sqrt{3}, x^{2}, \cdot, \ln x, \left( \right).
//
// tolk(tekst) gir et uttrykkstre, eller kaster Uttrykksfeil med en kort forklaring.
// regn(tre, variabler) regner ut verdien. tilTex(tre) gir TeX til forhåndsvisning.
// Fila har ingen avhengigheter og bruker ikke siden (DOM).

export class Uttrykksfeil extends Error {}

const HEVET = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-" };
const FUNKSJONER = ["sqrt", "ln", "frac"];

/** Gjør teksten om til en enkel standardform før tolkingen. */
export function normaliser(tekst) {
  let s = String(tekst);
  s = s.replace(/\\left|\\right/g, "").replace(/\\[,;: !]/g, " ").replace(/\\(?:d|t)?frac/g, " frac ").replace(/\\sqrt/g, " sqrt ")
    .replace(/\\ln/g, " ln ").replace(/\\cdot|\\times/g, "*").replace(/\\pi/g, "π").replace(/\^\s*\{?\\circ\}?|°/g, "");
  s = s.replace(/\{,\}/g, ".").replace(/(\d),(?=\d)/g, "$1.");
  s = s.replace(/[−–]/g, "-").replace(/[·×⋅∙]/g, "*").replace(/[:÷]/g, "/").replace(/√/g, " sqrt ");
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, (m) => `^(${[...m].map((c) => HEVET[c]).join("")})`);
  s = s.replace(/[{[]/g, "(").replace(/[}\]]/g, ")");
  return s;
}

/** Del teksten i tegn: tall, navn, funksjoner og operatorer. */
function tegn(s) {
  const ut = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    const tall = s.slice(i).match(/^(\d+\.?\d*|\.\d+)/);
    if (tall) { ut.push({ t: "tall", v: Number(tall[1]) }); i += tall[1].length; continue; }
    const ord = s.slice(i).match(/^[a-zA-Zπ]+/);
    if (ord) {
      // Kjente funksjoner først, ellers én bokstav om gangen (xy = x · y)
      let w = ord[0];
      while (w.length) {
        const f = FUNKSJONER.find((n) => w.startsWith(n));
        if (f) { ut.push({ t: "fn", v: f }); w = w.slice(f.length); }
        else if (w.startsWith("pi")) { ut.push({ t: "navn", v: "π" }); w = w.slice(2); }
        else { ut.push({ t: "navn", v: w[0] }); w = w.slice(1); }
      }
      i += ord[0].length;
      continue;
    }
    if ("+-*/^()".includes(c)) { ut.push({ t: c }); i++; continue; }
    throw new Uttrykksfeil(`Forstår ikke tegnet «${c}».`);
  }
  return ut;
}

/** Tolk teksten til et uttrykkstre. */
export function tolk(tekst) {
  const s = normaliser(tekst);
  const t = tegn(s);
  if (!t.length) throw new Uttrykksfeil("Svaret er tomt.");
  let i = 0;
  const se = () => t[i];
  const ta = (type) => { if (se()?.t !== type) throw new Uttrykksfeil(type === ")" ? "Mangler en sluttparentes." : "Uttrykket er ikke ferdig."); return t[i++]; };
  const starterFaktor = (x) => x && (x.t === "tall" || x.t === "navn" || x.t === "fn" || x.t === "(");

  function sum() {
    let a = produkt();
    while (se() && (se().t === "+" || se().t === "-")) { const op = t[i++].t; a = { t: "op", op, a, b: produkt() }; }
    return a;
  }
  function produkt() {
    let a = fortegn();
    for (;;) {
      if (se() && (se().t === "*" || se().t === "/")) { const op = t[i++].t; a = { t: "op", op, a, b: fortegn() }; }
      else if (starterFaktor(se())) a = { t: "op", op: "*", a, b: potens(), implisitt: true };
      else return a;
    }
  }
  function fortegn() {
    if (se()?.t === "-") { i++; return { t: "neg", a: fortegn() }; }
    if (se()?.t === "+") { i++; return fortegn(); }
    return potens();
  }
  function potens() {
    const a = atom();
    if (se()?.t === "^") { i++; return { t: "op", op: "^", a, b: fortegn() }; }
    return a;
  }
  function atom() {
    const x = t[i++];
    if (!x) throw new Uttrykksfeil("Uttrykket er ikke ferdig.");
    if (x.t === "tall") return { t: "tall", v: x.v };
    if (x.t === "navn") return { t: "navn", v: x.v };
    if (x.t === "(") { const a = sum(); ta(")"); return { t: "parentes", a }; }
    if (x.t === "fn") {
      if (x.v === "frac") { const a = atom(), b = atom(); return { t: "op", op: "/", a, b, brok: true }; }
      return { t: "fn", f: x.v, a: potens() };
    }
    throw new Uttrykksfeil(x.t === ")" ? "Det er en sluttparentes for mye." : `«${x.t}» står på feil plass.`);
  }
  const tre = sum();
  if (i < t.length) throw new Uttrykksfeil(t[i].t === ")" ? "Det er en sluttparentes for mye." : "Forstår ikke hele svaret.");
  return tre;
}

/** Regn ut verdien. Ukjente bokstaver gir NaN. e og π er konstanter når de ikke er variabler. */
export function regn(n, v = {}) {
  switch (n.t) {
    case "tall": return n.v;
    case "navn": return n.v in v ? v[n.v] : n.v === "e" ? Math.E : n.v === "π" ? Math.PI : NaN;
    case "parentes": return regn(n.a, v);
    case "neg": return -regn(n.a, v);
    case "fn": { const a = regn(n.a, v); return n.f === "sqrt" ? Math.sqrt(a) : Math.log(a); }
    default: {
      const a = regn(n.a, v), b = regn(n.b, v);
      return n.op === "+" ? a + b : n.op === "-" ? a - b : n.op === "*" ? a * b : n.op === "/" ? a / b : a ** b;
    }
  }
}

/** Bokstavene som brukes i uttrykket. */
export function navn(n, ut = new Set()) {
  if (n.t === "navn") ut.add(n.v);
  for (const k of ["a", "b"]) if (n[k]) navn(n[k], ut);
  return ut;
}

/** Hvor mange ganger hver bokstav står i uttrykket. */
export function telling(n, ut = {}) {
  if (n.t === "navn") ut[n.v] = (ut[n.v] || 0) + 1;
  for (const k of ["a", "b"]) if (n[k]) telling(n[k], ut);
  return ut;
}

const uten = (n) => (n.t === "parentes" ? uten(n.a) : n);
/** Har uttrykket en sum eller differanse på øverste nivå (inni parenteser telles også)? */
export function erSum(n) { n = uten(n); return n.t === "op" && (n.op === "+" || n.op === "-"); }

/** Er uttrykket faktorisert: et produkt eller en potens på øverste nivå, ikke en sum? */
export function erFaktorisert(n) {
  n = uten(n);
  if (n.t === "neg") return erFaktorisert(n.a);
  return n.t === "op" && (n.op === "*" || n.op === "^");
}

/** Er uttrykket ganget ut: ingen produkter eller potenser av summer? */
export function erUtvidet(n) {
  n = uten(n);
  if (n.t === "op" && (n.op === "*" || n.op === "/") && (erSum(n.a) || erSum(n.b))) return false;
  if (n.t === "op" && n.op === "^" && erSum(n.a)) return false;
  return ["a", "b"].every((k) => !n[k] || erUtvidet(n[k]));
}

// ---------------------------------------------------------------- TeX til forhåndsvisning

const PRI = { "+": 1, "-": 1, "*": 2, "/": 2, neg: 2, "^": 3 };
const tallTex = (v) => String(v).replace(".", "{,}");

/** Uttrykkstreet i TeX. */
export function tilTex(n) {
  switch (n.t) {
    case "tall": return tallTex(n.v);
    case "navn": return n.v === "π" ? "\\pi" : n.v;
    case "parentes": return `\\left(${tilTex(n.a)}\\right)`;
    case "neg": return `-${pakk(n.a, 2)}`;
    case "fn": return n.f === "sqrt" ? `\\sqrt{${tilTex(uten(n.a))}}` : `\\ln ${pakk(n.a, 3)}`;
    default: {
      if (n.op === "/") return `\\frac{${tilTex(uten(n.a))}}{${tilTex(uten(n.b))}}`;
      if (n.op === "^") return `{${pakk(n.a, 4)}}^{${tilTex(uten(n.b))}}`;
      if (n.op === "*") {
        const a = pakk(n.a, 2), b = pakk(n.b, 2);
        // Gangetegn bare mellom to tall
        const tydelig = /\d$/.test(a) && /^[\d.]/.test(b);
        return `${a}${tydelig ? " \\cdot " : " "}${b}`;
      }
      return `${pakk(n.a, 1)} ${n.op} ${pakk(n.b, n.op === "-" ? 2 : 1)}`;
    }
  }
}

function pakk(n, min) {
  const p = n.t === "op" ? PRI[n.op] : n.t === "neg" ? PRI.neg : 9;
  const s = tilTex(n);
  return p < min && n.t !== "parentes" ? `\\left(${s}\\right)` : s;
}
