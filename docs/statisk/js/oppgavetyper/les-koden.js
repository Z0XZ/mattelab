// Oppgavetype: hva skriver programmet ut? (1T, kompetansemål 1: algoritmisk tenking og programmering)
// Korte Python-program med en funksjon, en for-løkke, en while-løkke og en tallfølge. Eleven følger koden og finner
// tallet som skrives ut. Svaret regnes ut ved å kjøre den samme algoritmen her.

import { tex, nokkelTall } from "./hjelp.js";

const VARIANTER = [
  { verdi: "funksjon", tekst: "En funksjon" },
  { verdi: "sum", tekst: "En for-løkke som summerer" },
  { verdi: "while", tekst: "En while-løkke" },
  { verdi: "folge", tekst: "En tallfølge" },
];

/** Kode som TeX: hver linje i \texttt, med innrykk. */
export function kodeTex(linjer) {
  const esc = (s) => s.replace(/\\/g, "\\textbackslash ").replace(/([#%&_{}$])/g, "\\$1").replace(/ /g, "\\ ");
  return "$$\\begin{array}{l}" + linjer.map((l) => {
    const inn = l.match(/^ */)[0].length / 4;
    return "\\quad".repeat(inn) + `\\texttt{${esc(l.trim())}}`;
  }).join(" \\\\ ") + "\\end{array}$$";
}

export function lagOppgave(variant, r) {
  const o = { variant };
  const ikke0 = (a, b) => { let x; do x = r.heltall(a, b); while (x === 0); return x; };
  if (variant === "funksjon") {
    o.a = ikke0(-3, 4); o.b = r.heltall(-6, 6); o.c = r.heltall(-9, 9); o.x = r.heltall(-3, 4);
    o.kode = ["def f(x):", `    return ${o.a}*x**2 + ${o.b}*x + ${o.c}`.replace("+ -", "- "), "", `print(f(${o.x}))`];
    o.svar = o.a * o.x ** 2 + o.b * o.x + o.c;
    return o;
  }
  if (variant === "sum") {
    o.n = r.heltall(3, 6); o.k = r.heltall(2, 5); o.kvadrat = r.heltall(0, 1) === 1;
    o.kode = ["s = 0", `for i in range(1, ${o.n + 1}):`, o.kvadrat ? "    s = s + i**2" : `    s = s + ${o.k}*i`, "print(s)"];
    o.ledd = Array.from({ length: o.n }, (_, i) => (o.kvadrat ? (i + 1) ** 2 : o.k * (i + 1)));
    o.svar = o.ledd.reduce((s, v) => s + v, 0);
    return o;
  }
  if (variant === "while") {
    o.start = r.velg([1, 2, 3, 5]); o.q = r.velg([2, 3]); o.grense = r.velg([50, 100, 200, 500, 1000]);
    o.kode = [`x = ${o.start}`, "n = 0", `while x < ${o.grense}:`, `    x = ${o.q}*x`, "    n = n + 1", "print(n)"];
    let x = o.start, n = 0; o.verdier = [x];
    while (x < o.grense) { x *= o.q; n++; o.verdier.push(x); }
    o.svar = n; o.slutt = x;
    return o;
  }
  // folge: x = a, gjenta m ganger: x = p*x + d
  o.a = r.heltall(-2, 4); o.p = r.velg([2, 3, -1]); o.d = r.heltall(-3, 3); o.m = r.heltall(3, 5);
  o.kode = [`x = ${o.a}`, `for i in range(${o.m}):`, `    x = ${o.p}*x + ${o.d}`.replace("+ -", "- "), "print(x)"];
  let x = o.a; o.verdier = [x];
  for (let i = 0; i < o.m; i++) { x = o.p * x + o.d; o.verdier.push(x); }
  o.svar = x;
  return o;
}

export function tekster(o) {
  const kode = kodeTex(o.kode);
  const losning = {
    funksjon: () => [`$f(${o.x}) = ${o.a} \\cdot (${o.x})^2 ${o.b < 0 ? "-" : "+"} ${Math.abs(o.b)} \\cdot (${o.x}) ${o.c < 0 ? "-" : "+"} ${Math.abs(o.c)} = ${o.svar}$. Legg merke til at $\\texttt{**}$ betyr «opphøyd i».`],
    sum: () => [`Løkka går for $i = 1, 2, \\ldots, ${o.n}$. $\\texttt{range(1, ${o.n + 1})}$ stopper før $${o.n + 1}$.`, `$s = ${o.ledd.join(" + ")} = ${o.svar}$.`],
    while: () => [`$x$ blir ${(o.verdier || []).join(", ")}. Løkka stopper når $x \\geq ${o.grense}$.`, `$n$ teller hvor mange ganger løkka gikk: $n = ${o.svar}$.`],
    folge: () => [`$x$ blir ${(o.verdier || []).join(", ")}. $\\texttt{range(${o.m})}$ gir ${o.m} runder.`, `Programmet skriver ut $${o.svar}$.`],
  }[o.variant]();
  return { tekst: `Hva skriver programmet ut? ${kode}`, svar: tex(String(o.svar)), losning, plass: 2 };
}

export default {
  id: "les-koden",
  tittel: "Hva skriver programmet ut?",
  beskrivelse: "Følg korte Python-program med funksjoner, løkker og tallfølger, og finn ut hva de skriver ut.",
  fag: ["1T"],
  tema: ["algebra", "funksjoner"],
  ressurser: ["halveringsmetoden"],
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["funksjon", "sum", "while", "folge"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    return { ...tekster(o), data: o };
  },
  fasit: ({ data: o }) => ({ type: "tall", verdier: [o.svar], tekst: String(o.svar) }),
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [];
    const t = (v, hva, steg) => { if (Number.isFinite(v) && v !== o.svar && !ut.some((x) => x.verdi === v)) ut.push({ verdi: v, svar: tex(String(v)), hva, steg: steg.map(tex), nokkel: nokkelTall([v]) }); };
    if (o.variant === "funksjon") {
      t(o.a * o.x * 2 + o.b * o.x + o.c, "Leste $\\texttt{**}$ som ganging. $\\texttt{x**2}$ betyr $x^2$.", [`${o.a} \\cdot ${o.x} \\cdot 2 + ${o.b} \\cdot ${o.x} + ${o.c}`]);
      t(-o.a * o.x ** 2 + o.b * o.x + o.c, "Fortegnsfeil i $x^2$. Et negativt tall i andre er positivt.", [`${o.a} \\cdot (-${o.x * o.x}) + ${o.b} \\cdot ${o.x} + ${o.c}`]);
      t((o.a * o.x) ** 2 + o.b * o.x + o.c, "Opphøyde hele leddet. Bare $x$ skal opphøyes.", [`(${o.a} \\cdot ${o.x})^2 + ${o.b} \\cdot ${o.x} + ${o.c}`]);
    } else if (o.variant === "sum") {
      const neste = o.kvadrat ? (o.n + 1) ** 2 : o.k * (o.n + 1);
      t(o.svar + neste, `Tok med $i = ${o.n + 1}$. $\\texttt{range(1, ${o.n + 1})}$ stopper før $${o.n + 1}$.`, [`s = ${[...o.ledd, neste].join(" + ")}`]);
      t(o.svar - o.ledd[0], "Startet på $i = 2$. $\\texttt{range(1, ...)}$ starter på $1$.", [`s = ${o.ledd.slice(1).join(" + ")}`]);
      t(o.ledd[o.ledd.length - 1], "Svarte med det siste leddet. $s$ er summen av alle leddene.", [`s = ${o.ledd[o.ledd.length - 1]}`]);
    } else if (o.variant === "while") {
      t(o.slutt, "Svarte med $x$. Programmet skriver ut $n$, antall runder.", [`x = ${o.slutt}`]);
      t(o.svar - 1, `Stoppet én runde for tidlig. Løkka går så lenge $x < ${o.grense}$.`, [`n = ${o.svar - 1}`]);
      t(o.svar + 1, "Telte én runde for mye.", [`n = ${o.svar + 1}`]);
    } else {
      const v = o.verdier;
      t(v[v.length - 2], `Gjorde én runde for lite. $\\texttt{range(${o.m})}$ gir ${o.m} runder.`, [`x = ${v.slice(0, -1).join(", ")}`]);
      t(o.p * v[v.length - 1] + o.d, "Gjorde én runde for mye.", [`x = ${v.join(", ")}, ${o.p * v[v.length - 1] + o.d}`]);
      let x = o.a; for (let i = 0; i < o.m; i++) x = o.p * (x + o.d);
      t(x, "Regnet $p \\cdot (x + d)$. Python ganger først og legger til etterpå.", [`x = ${o.p}(x + ${o.d})`]);
    }
    return ut.map(({ verdi, ...f }) => f);
  },
  kontroller({ data: o }) {
    // Kjør koden på nytt som JavaScript, oversatt linje for linje
    const feil = [];
    const js = o.kode.filter(Boolean).map((l) => l.replace(/\*\*/g, "**")).join("\n");
    if (o.variant === "funksjon" && o.svar !== o.a * o.x ** 2 + o.b * o.x + o.c) feil.push("f(x) stemmer ikke");
    if (o.variant === "sum" && o.svar !== o.ledd.reduce((s, v) => s + v, 0)) feil.push("summen stemmer ikke");
    if (o.variant === "while" && !(o.slutt >= o.grense && o.slutt / o.q < o.grense)) feil.push("løkka stopper feil");
    if (!js) feil.push("ingen kode");
    return feil;
  },
};
