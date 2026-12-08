// Oppgavetype: les av grafen.
// Grafen står i en figur. Eleven leser av punkter, nullpunkter, toppunkt og asymptoter,
// og finner funksjonsuttrykket, løsningen av en likning eller en gjennomsnittlig vekstfart.
// Alle punktene som skal leses av, ligger på hele tall i rutenettet.

import { tex, texBrok, texPoly, faktor, fraRotter, verdi, ikkeNull, pm, nesten, nokkelTall, nokkelUttrykk } from "./hjelp.js";

const VARIANTER = [
  { verdi: "lineaer", tekst: "Lineær funksjon: finn uttrykket" },
  { verdi: "andregrad", tekst: "Andregradsfunksjon: finn uttrykket" },
  { verdi: "likning", tekst: "Løs en likning grafisk" },
  { verdi: "vekstfart", tekst: "Gjennomsnittlig vekstfart" },
  { verdi: "rasjonal", tekst: "Rasjonal funksjon: asymptoter og uttrykk" },
];

/** ax + b i TeX, der a kan være en brøk dy/dx. */
function texLinje(dy, dx, b) {
  const a = texBrok(dy, dx);
  const ax = a === "1" ? "x" : a === "-1" ? "-x" : `${a}x`;
  return `${ax}${pm(b)}`;
}

/** Et vindu rundt punktene, med minst ±4 på begge aksene. */
function vindu(xs, ys) {
  const x0 = Math.min(-4, ...xs.map((x) => x - 1)), x1 = Math.max(4, ...xs.map((x) => x + 1));
  const y0 = Math.min(-4, ...ys.map((y) => y - 1)), y1 = Math.max(4, ...ys.map((y) => y + 1));
  return [x0, x1, y0, y1];
}

export function lagOppgave(variant, r) {
  const o = { variant };
  if (variant === "lineaer") {
    o.dx = r.velg([1, 1, 2, 3]);
    do o.dy = ikkeNull(r, -4, 4); while (o.dx > 1 && o.dy % o.dx === 0);
    o.b = r.heltall(-4, 4);
    o.a = o.dy / o.dx;
    // To gitterpunkter på linja: skjæringen med y-aksen og ett steg dx bortover
    o.punkt = [o.dx, o.b + o.dy];
    o.f = (x) => o.a * x + o.b;
    return o;
  }
  if (variant === "andregrad") {
    o.a = r.velg([1, -1]);
    const d = r.heltall(1, 3), h = r.heltall(-5 + d, 5 - d);
    [o.r1, o.r2] = [h - d, h + d];
    o.h = h; o.k = -o.a * d * d;
    o.p = fraRotter(o.a, [o.r1, o.r2]);
    o.f = (x) => verdi(o.p, x);
    return o;
  }
  if (variant === "likning" || variant === "vekstfart") {
    o.a = r.velg([1, -1]);
    o.h = r.heltall(-2, 2);
    o.k = o.a > 0 ? r.heltall(-5, -1) : r.heltall(1, 5);
    o.f = (x) => o.a * (x - o.h) ** 2 + o.k;
    o.p = [o.a * o.h * o.h + o.k, -2 * o.a * o.h, o.a];
    // To ulike heltall nær symmetrilinja, så punktene havner inne i vinduet
    do { o.x1 = o.h + r.heltall(-3, 2); o.x2 = o.h + r.heltall(-2, 3); } while (o.x1 >= o.x2 || Math.abs(o.f(o.x1)) > 7 || Math.abs(o.f(o.x2)) > 7);
    o.s = o.a * (o.x1 + o.x2 - 2 * o.h); // stigningstallet til linja gjennom de to punktene
    o.m = o.f(o.x1) - o.s * o.x1;
    // Linja g skal ikke ligge oppå x-aksen
    if (variant === "likning" && o.s === 0 && o.m === 0) return lagOppgave(variant, r);
    o.g = (x) => o.s * x + o.m;
    return o;
  }
  // Rasjonal: f(x) = (qx + b)/(x − p) = q + k/(x − p), med loddrett asymptote x = p og vannrett y = q
  o.k = ikkeNull(r, -3, 3);
  o.p = r.heltall(-3, 3);
  o.q = ikkeNull(r, -3, 3);
  o.b = o.k - o.q * o.p;
  o.punkt = [o.p + 1, o.q + o.k];
  o.f = (x) => (o.q * x + o.b) / (x - o.p);
  return o;
}

export function figur(o) {
  if (o.variant === "lineaer") {
    return {
      type: "graf", vindu: vindu([0, o.dx], [o.b, o.punkt[1]]), steg: [1, 1],
      kurver: [{ f: o.f, navn: "f" }],
      punkter: [{ x: 0, y: o.b }, { x: o.punkt[0], y: o.punkt[1] }],
      beskrivelse: `Grafen til en rett linje f gjennom punktene (0, ${o.b}) og (${o.punkt[0]}, ${o.punkt[1]}). Punktene er markert.`,
    };
  }
  if (o.variant === "andregrad") {
    const v = vindu([o.r1, o.r2], [o.k, 0]);
    return {
      type: "graf", vindu: v, steg: [1, v[3] - v[2] > 12 ? 2 : 1], rute: [1, 1],
      kurver: [{ f: o.f, navn: "f" }],
      punkter: [{ x: o.r1, y: 0 }, { x: o.r2, y: 0 }, { x: o.h, y: o.k }],
      beskrivelse: `Grafen til en andregradsfunksjon f med nullpunkter i x = ${o.r1} og x = ${o.r2} og ${o.a > 0 ? "bunnpunkt" : "toppunkt"} i (${o.h}, ${o.k}). Punktene er markert.`,
    };
  }
  if (o.variant === "likning" || o.variant === "vekstfart") {
    const ys = [o.f(o.x1), o.f(o.x2), o.k, o.f(o.h - 3), o.f(o.h + 3)].map((y) => Math.max(-8, Math.min(8, y)));
    const v = vindu([o.h - 3, o.h + 3], ys);
    const g = {
      type: "graf", vindu: v, steg: [1, v[3] - v[2] > 12 ? 2 : 1], rute: [1, 1],
      kurver: [{ f: o.f, navn: "f" }],
      punkter: [{ x: o.x1, y: o.f(o.x1) }, { x: o.x2, y: o.f(o.x2) }],
    };
    if (o.variant === "likning") {
      g.kurver.push({ f: o.g, navn: "g", stil: 2 });
      g.beskrivelse = `Grafene til andregradsfunksjonen f med ${o.a > 0 ? "bunnpunkt" : "toppunkt"} i (${o.h}, ${o.k}) og den rette linja g. De skjærer hverandre i (${o.x1}, ${o.f(o.x1)}) og (${o.x2}, ${o.f(o.x2)}).`;
    } else {
      g.beskrivelse = `Grafen til andregradsfunksjonen f med ${o.a > 0 ? "bunnpunkt" : "toppunkt"} i (${o.h}, ${o.k}). Punktene (${o.x1}, ${o.f(o.x1)}) og (${o.x2}, ${o.f(o.x2)}) er markert.`;
    }
    return g;
  }
  return {
    type: "graf", vindu: [o.p - 6, o.p + 6, o.q - 6, o.q + 6], steg: [2, 2], rute: [1, 1],
    kurver: [{ f: o.f, navn: "f" }],
    loddrette: [o.p], vannrette: [o.q],
    punkter: [{ x: o.punkt[0], y: o.punkt[1] }],
    beskrivelse: `Grafen til en rasjonal funksjon f med loddrett asymptote x = ${o.p} og vannrett asymptote y = ${o.q}. Asymptotene er stiplet. Punktet (${o.punkt[0]}, ${o.punkt[1]}) er markert.`,
  };
}

export function tekster(o) {
  switch (o.variant) {
    case "lineaer": return {
      tekst: "Figuren viser grafen til en lineær funksjon $f$. Finn funksjonsuttrykket.",
      svar: tex(`f(x) = ${texLinje(o.dy, o.dx, o.b)}`),
      losning: [`Grafen skjærer $y$-aksen i $(0, ${o.b})$, så $b = ${o.b}$.`, `Fra $(0, ${o.b})$ til $(${o.punkt[0]}, ${o.punkt[1]})$: $a = \\dfrac{\\Delta y}{\\Delta x} = \\dfrac{${o.dy}}{${o.dx}}${o.dx > 1 ? "" : ` = ${o.dy}`}$`, tex(`f(x) = ${texLinje(o.dy, o.dx, o.b)}`)],
    };
    case "andregrad": return {
      tekst: "Figuren viser grafen til en andregradsfunksjon $f$. Les av nullpunktene, og bruk dem til å finne funksjonsuttrykket.",
      svar: `Nullpunkter $x = ${o.r1}$ og $x = ${o.r2}$. $f(x) = ${texPoly(o.p)}$`,
      losning: [`Nullpunktene er $x = ${o.r1}$ og $x = ${o.r2}$, så $f(x) = a${faktor(o.r1)}${faktor(o.r2)}$.`, `${o.a > 0 ? "Bunnpunktet" : "Toppunktet"} er $(${o.h}, ${o.k})$: $a${faktor(o.r1).replace(/x/g, String(o.h))}${faktor(o.r2).replace(/x/g, String(o.h))} = ${o.k}$ gir $a = ${o.a}$.`, tex(`f(x) = ${o.a < 0 ? "-" : ""}${faktor(o.r1)}${faktor(o.r2)} = ${texPoly(o.p)}`)],
    };
    case "likning": return {
      tekst: "Figuren viser grafene til $f$ og $g$. Løs likningen $f(x) = g(x)$ grafisk.",
      svar: `$x = ${o.x1}$ og $x = ${o.x2}$`,
      losning: [`Grafene skjærer hverandre i $(${o.x1}, ${o.f(o.x1)})$ og $(${o.x2}, ${o.f(o.x2)})$.`, `Løsningen er $x = ${o.x1}$ og $x = ${o.x2}$.`],
    };
    case "vekstfart": return {
      tekst: `Figuren viser grafen til $f$. Finn den gjennomsnittlige vekstfarten til $f$ fra $x = ${o.x1}$ til $x = ${o.x2}$.`,
      svar: tex(String(o.s)),
      losning: [`Les av: $f(${o.x1}) = ${o.f(o.x1)}$ og $f(${o.x2}) = ${o.f(o.x2)}$.`, `$\\dfrac{f(${o.x2}) - f(${o.x1})}{${o.x2} - ${o.x1 < 0 ? `(${o.x1})` : o.x1}} = \\dfrac{${o.f(o.x2) - o.f(o.x1)}}{${o.x2 - o.x1}} = ${o.s}$`],
    };
    default: {
      const d = -o.p, [x1, y1] = o.punkt;
      const ftex = `f(x) = \\dfrac{${texLinje(o.q, 1, o.b)}}{${texLinje(1, 1, d)}}`;
      return {
        tekst: "Figuren viser grafen til $f(x) = \\dfrac{ax + b}{x + d}$. Bruk asymptotene og punktet i figuren til å finne $a$, $b$ og $d$.",
        svar: `Asymptoter $x = ${o.p}$ og $y = ${o.q}$. $${ftex}$`,
        losning: [
          `Den loddrette asymptoten er $x = ${o.p}$. Der er nevneren $x + d = 0$, så $d = ${d}$.`,
          `Den vannrette asymptoten er $y = ${o.q}$. Når $x$ blir stor, nærmer $f(x)$ seg $\\dfrac{a}{1} = a$, så $a = ${o.q}$.`,
          `Punktet $(${x1}, ${y1})$: $\\dfrac{${o.q} \\cdot ${x1 < 0 ? `(${x1})` : x1} + b}{${x1}${pm(d)}} = ${y1}$ gir $${o.q * x1} + b = ${y1 * (x1 + d)}$, så $b = ${o.b}$.`,
          tex(ftex),
        ],
      };
    }
  }
}

export default {
  id: "grafer",
  figurer: true, // noen av oppgavene har figur
  tittel: "Les av grafen",
  beskrivelse: "Finn funksjonsuttrykk, løs likninger og finn vekstfart ved å lese av en graf. Hver oppgave har en figur.",
  fag: ["1T"],
  tema: ["funksjoner"],
  ressurser: ["lineaer-funksjon", "andregradsfunksjonen", "rasjonale-funksjoner"],
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["lineaer", "andregrad", "likning"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    return { ...tekster(o), figur: figur(o), plass: 3, data: o };
  },
  sprint: ["lineaer", "likning", "vekstfart"],
  fasit({ data: o }) {
    if (o.variant === "lineaer") return { type: "uttrykk", f: (v) => o.f(v.x), tekst: texLinje(o.dy, o.dx, o.b) };
    if (o.variant === "andregrad") return { type: "uttrykk", f: (v) => o.f(v.x), tekst: texPoly(o.p) };
    if (o.variant === "likning") return { type: "tall", verdier: [o.x1, o.x2], flere: true, tekst: `x = ${o.x1} og x = ${o.x2}` };
    if (o.variant === "vekstfart") return { type: "tall", verdier: [o.s], tekst: String(o.s) };
    return { type: "uttrykk", f: (v) => o.f(v.x), tekst: `(${o.q}*x + (${o.b}))/(x - (${o.p}))` };
  },
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [];
    const uttr = (svar, f, hva, steg) => ut.push({ svar, hva, steg: [...steg, svar], nokkel: nokkelUttrykk(f) });
    const tall = (verdier, svar, hva, steg) => ut.push({ svar, hva, steg: [...steg, svar], nokkel: nokkelTall(verdier) });
    if (o.variant === "lineaer") {
      uttr(tex(`f(x) = ${texLinje(o.dx, o.dy, o.b)}`), (x) => (o.dx / o.dy) * x + o.b, "Delte endringen i $x$ på endringen i $y$. Stigningstallet er $\\dfrac{\\Delta y}{\\Delta x}$.", [`$a = \\dfrac{${o.dx}}{${o.dy}}$`]);
      uttr(tex(`f(x) = ${texLinje(-o.dy, o.dx, o.b)}`), (x) => -o.a * x + o.b, `Fortegnsfeil i stigningstallet. Linja ${o.a > 0 ? "stiger" : "synker"} mot høyre.`, [`$a = ${texBrok(-o.dy, o.dx)}$`]);
      const n = -o.b / o.a;
      if (o.b !== 0 && Number.isInteger(n)) uttr(tex(`f(x) = ${texLinje(o.dy, o.dx, n)}`), (x) => o.a * x + n, "Brukte skjæringen med $x$-aksen som konstantledd. Konstantleddet er der grafen skjærer $y$-aksen.", [`$b = ${n}$`]);
    } else if (o.variant === "andregrad") {
      const svar = (a, r1, r2) => `Nullpunkter $x = ${Math.min(r1, r2)}$ og $x = ${Math.max(r1, r2)}$. $f(x) = ${texPoly(fraRotter(a, [r1, r2]))}$`;
      uttr(svar(-o.a, o.r1, o.r2), (x) => -verdi(o.p, x), o.a < 0 ? "Glemte at $a = -1$. Grafen har toppunkt, så $a < 0$." : "Fortegnsfeil i $a$. Grafen har bunnpunkt, så $a > 0$.", [`$f(x) = ${o.a < 0 ? "" : "-"}${faktor(o.r1)}${faktor(o.r2)}$`]);
      uttr(svar(o.a, -o.r1, -o.r2), (x) => o.a * (x + o.r1) * (x + o.r2), "Fortegnsfeil i faktorene. Nullpunktet $x = r$ gir faktoren $(x - r)$.", [`$f(x) = ${o.a < 0 ? "-" : ""}${faktor(-o.r1)}${faktor(-o.r2)}$`]);
    } else if (o.variant === "likning") {
      const y1 = o.f(o.x1), y2 = o.f(o.x2);
      if (y1 !== y2) tall([y1, y2], `$x = ${Math.min(y1, y2)}$ og $x = ${Math.max(y1, y2)}$`, "Leste av $y$-verdiene. Løsningen er $x$-verdiene der grafene skjærer hverandre.", [`Skjæringspunktene er $(${o.x1}, ${y1})$ og $(${o.x2}, ${y2})$.`]);
      tall([o.x1], `$x = ${o.x1}$`, "Fant bare ett av skjæringspunktene.", [`Skjæringspunktet er $(${o.x1}, ${y1})$.`]);
    } else if (o.variant === "vekstfart") {
      const dy = o.f(o.x2) - o.f(o.x1), dx = o.x2 - o.x1;
      if (dy) tall([dx / dy], tex(texBrok(dx, dy)), "Delte endringen i $x$ på endringen i $y$.", [`$\\dfrac{${dx}}{${dy}}$`]);
      if (dx !== 1) tall([dy], tex(String(dy)), "Delte ikke på lengden av intervallet.", [`$f(${o.x2}) - f(${o.x1}) = ${dy}$`]);
      if (o.s) tall([-o.s], tex(String(-o.s)), "Trakk fra i feil rekkefølge i telleren.", [`$\\dfrac{f(${o.x1}) - f(${o.x2})}{${o.x2} - ${o.x1 < 0 ? `(${o.x1})` : o.x1}}$`]);
    } else {
      const [x1, y1] = o.punkt;
      const svar = (p, q, b, d) => `Asymptoter $x = ${p}$ og $y = ${q}$. $f(x) = \\dfrac{${texLinje(q, 1, b)}}{${texLinje(1, 1, d)}}$`;
      // d med feil fortegn: nevneren x − p, og b fra punktet
      const b1 = y1 * (x1 - o.p) - o.q * x1;
      if (o.p !== 0) uttr(svar(o.p, o.q, b1, o.p), (x) => (o.q * x + b1) / (x + o.p), "Fortegnsfeil i nevneren. Asymptoten $x = p$ gir nevneren $x - p$.", [`$d = ${o.p}$`]);
      const b2 = y1 * (x1 - o.q) - o.p * x1;
      if (o.p !== o.q && o.p !== 0) uttr(svar(o.q, o.p, b2, -o.q), (x) => (o.p * x + b2) / (x - o.q), "Byttet asymptotene. Den loddrette asymptoten er en $x$-verdi, den vannrette er en $y$-verdi.", [`$a = ${o.p}$ og $d = ${-o.q}$`]);
      if (o.b !== 0 && o.p !== 0) uttr(svar(o.p, o.q, 0, -o.p), (x) => (o.q * x) / (x - o.p), "Glemte å bruke punktet til å finne $b$.", [`$a = ${o.q}$ og $d = ${-o.p}$`]);
    }
    return ut;
  },
  kontroller(oppgave) {
    const o = oppgave.data, fig = oppgave.figur, feil = [];
    const [x0, x1, y0, y1] = fig.vindu;
    const inne = (x, y) => x > x0 && x < x1 && y > y0 && y < y1;
    for (const p of fig.punkter) {
      if (!Number.isInteger(p.x) || !Number.isInteger(p.y)) feil.push("et markert punkt ligger ikke på hele tall");
      if (!inne(p.x, p.y)) feil.push("et markert punkt er utenfor figuren");
      if (!nesten(fig.kurver[0].f(p.x), p.y) && !(o.variant === "rasjonal" && nesten(o.f(p.x), p.y))) feil.push("et markert punkt ligger ikke på grafen");
    }
    if (o.variant === "lineaer" && !nesten(o.f(o.punkt[0]), o.punkt[1])) feil.push("punktet ligger ikke på linja");
    if (o.variant === "andregrad") {
      if (o.f(o.r1) !== 0 || o.f(o.r2) !== 0) feil.push("nullpunktene stemmer ikke");
      if (o.f(o.h) !== o.k) feil.push("toppunktet stemmer ikke");
    }
    if (o.variant === "likning" && (o.f(o.x1) !== o.g(o.x1) || o.f(o.x2) !== o.g(o.x2))) feil.push("skjæringspunktene stemmer ikke");
    if (o.variant === "vekstfart" && (o.f(o.x2) - o.f(o.x1)) / (o.x2 - o.x1) !== o.s) feil.push("vekstfarten stemmer ikke");
    if (o.variant === "rasjonal") {
      if (!nesten(o.f(o.punkt[0]), o.punkt[1])) feil.push("punktet ligger ikke på grafen");
      if (!inne(...o.punkt)) feil.push("punktet er utenfor figuren");
    }
    return feil;
  },
};
