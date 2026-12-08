// Oppgavetype: likninger, likningssett og ulikheter løst grafisk (1T).
// To linjer som skjærer hverandre i et gitterpunkt, en parabel og en linje som skjærer hverandre
// i to gitterpunkter, og ulikheter som f(x) ≤ g(x) og f(x) > 0 lest av grafene.
// Oppgavene lages baklengs fra skjæringspunktene, så fasiten er riktig per konstruksjon.

import { tex, texPoly, koef, pm, ulike, verdi, fraRotter, nesten, nokkelTall } from "./hjelp.js";

const VARIANTER = [
  { verdi: "sett", tekst: "Likningssett med to linjer" },
  { verdi: "linjeParabel", tekst: "Likningen f(x) = g(x)" },
  { verdi: "ulikhet", tekst: "Ulikheten f(x) ≤ g(x)" },
  { verdi: "fortegn", tekst: "Ulikheten f(x) > 0" },
];

// Normalvektorer (a, b) til linjene ax + by = c. b er aldri 0, så linjene kan tegnes som funksjoner.
const NORMALER = [[1, 1], [1, -1], [2, -1], [2, 1], [1, 2], [1, -2], [3, -1], [3, 1], [0, 1], [1, 3]];
const TEGN = { "<": "<", "≤": "\\leq", ">": ">", "≥": "\\geq" };

/** ax + by = c i TeX. */
function texLinje(a, b, c) {
  const x = a === 0 ? "" : `${koef(a)}x`;
  const y = x ? ` ${b < 0 ? "-" : "+"} ${Math.abs(b) === 1 ? "" : Math.abs(b)}y` : `${koef(b)}y`;
  return `${x}${y} = ${c}`;
}

/** Løsningen av en ulikhet med nullpunkter r1 < r2: som ulikhet og som intervall. */
function intervall(r1, r2, utenfor, streng) {
  const [lt, gt] = streng ? ["<", ">"] : ["\\leq", "\\geq"];
  const [v, h] = streng ? ["\\langle", "\\rangle"] : ["[", "]"];
  if (utenfor) return { ulikhet: `x ${lt} ${r1} \\lor x ${gt} ${r2}`, mengde: `x \\in \\langle \\leftarrow, ${r1} ${h} \\cup ${v} ${r2}, \\rightarrow \\rangle` };
  return { ulikhet: `${r1} ${lt} x ${lt} ${r2}`, mengde: `x \\in ${v} ${r1}, ${r2} ${h}` };
}

export function lagOppgave(variant, r) {
  const o = { variant };
  if (variant === "sett") {
    // Skjæringspunktet først, så to linjer gjennom det som ikke er parallelle
    o.x0 = r.heltall(-3, 3); o.y0 = r.heltall(-3, 3);
    let n1, n2;
    do {
      n1 = r.velg(NORMALER).map((t, i) => (i === 0 && r.heltall(0, 1) ? -t : t));
      n2 = r.velg(NORMALER).map((t, i) => (i === 0 && r.heltall(0, 1) ? -t : t));
    } while (n1[0] * n2[1] === n2[0] * n1[1]);
    o.linjer = [n1, n2].map(([a, b]) => ({ a, b, c: a * o.x0 + b * o.y0 }));
    return o;
  }
  // Parabel f og linje g som skjærer hverandre i x1 og x2: f(x) − g(x) = a(x − x1)(x − x2)
  do {
    [o.x1, o.x2] = ulike(r, -3, 3, 2).sort((u, v) => u - v);
    o.a = r.velg([1, -1]);
    if (variant === "fortegn") { o.m = 0; o.c = 0; o.a = r.velg([1, -1, 0.5, -0.5]); }
    else { o.m = r.velg([-2, -1, 0, 1, 2]); o.c = r.heltall(-2, 2); }
    o.g = [o.c, o.m];
    o.p = fraRotter(o.a, [o.x1, o.x2]).map((k, i) => k + (o.g[i] || 0));
    o.y1 = verdi(o.g, o.x1); o.y2 = verdi(o.g, o.x2);
  } while (Math.abs(o.y1) > 5 || Math.abs(o.y2) > 5 || (variant === "fortegn" && o.x2 - o.x1 < 2));
  o.f = (x) => verdi(o.p, x);
  if (variant === "ulikhet" || variant === "fortegn") {
    o.tegn = variant === "ulikhet" ? r.velg(["≤", "<", "≥", ">"]) : r.velg([">", "≥", "<", "≤"]);
    // f − g har samme fortegn som a utenfor skjæringspunktene
    const storre = o.tegn === ">" || o.tegn === "≥";
    o.utenfor = (o.a > 0) === storre;
    o.streng = o.tegn === "<" || o.tegn === ">";
    Object.assign(o, intervall(o.x1, o.x2, o.utenfor, o.streng));
    o.oppfylt = (x) => {
      const d = o.f(x) - verdi(o.g, x);
      return { ">": d > 1e-12, "≥": d > -1e-12, "<": d < -1e-12, "≤": d < 1e-12 }[o.tegn];
    };
    o.iSvaret = (x) => (o.utenfor
      ? (o.streng ? x < o.x1 || x > o.x2 : x <= o.x1 || x >= o.x2)
      : (o.streng ? x > o.x1 && x < o.x2 : x >= o.x1 && x <= o.x2));
  }
  return o;
}

export function figur(o) {
  if (o.variant === "sett") {
    const [l1, l2] = o.linjer;
    return {
      type: "graf", vindu: [-6, 6, -6, 6], steg: [1, 1],
      kurver: o.linjer.map((l, i) => ({ f: (x) => (l.c - l.a * x) / l.b, navn: i ? "l₂" : "l₁", stil: i + 1 })),
      beskrivelse: `To rette linjer l₁ og l₂ i et koordinatsystem med ruter. Linja l₁ har likningen ${texLinje(l1.a, l1.b, l1.c)}, og linja l₂ har likningen ${texLinje(l2.a, l2.b, l2.c)}. Linjene skjærer hverandre i punktet (${o.x0}, ${o.y0}).`.replace(/-/g, "−"),
    };
  }
  const ys = [o.y1, o.y2, o.f((o.x1 + o.x2) / 2)];
  const vindu = [-6, 6, Math.max(-9, Math.min(-4, ...ys.map((y) => Math.floor(y) - 2))), Math.min(9, Math.max(4, ...ys.map((y) => Math.ceil(y) + 2)))];
  const apen = o.a > 0 ? "opp" : "ned";
  if (o.variant === "fortegn") {
    return {
      type: "graf", vindu, steg: [1, 1],
      kurver: [{ f: o.f, navn: "f" }],
      beskrivelse: `Grafen til en andregradsfunksjon f. Parabelen vender ${apen} og skjærer x-aksen i x = ${o.x1} og x = ${o.x2}.`,
    };
  }
  return {
    type: "graf", vindu, steg: [1, 1],
    kurver: [{ f: o.f, navn: "f" }, { f: (x) => verdi(o.g, x), navn: "g", stil: 2 }],
    beskrivelse: `Grafen til en andregradsfunksjon f, som er en parabel som vender ${apen}, og en rett linje g. Grafene skjærer hverandre i (${o.x1}, ${o.y1}) og (${o.x2}, ${o.y2}).`,
  };
}

export function tekster(o) {
  if (o.variant === "sett") {
    const [l1, l2] = o.linjer;
    const t1 = texLinje(l1.a, l1.b, l1.c), t2 = texLinje(l2.a, l2.b, l2.c);
    return {
      tekst: `Figuren viser linjene $l_1: ${t1}$ og $l_2: ${t2}$. Bruk figuren til å løse likningssettet.`,
      svar: tex(`x = ${o.x0}, \\; y = ${o.y0}`),
      losning: [
        `Linjene skjærer hverandre i punktet $(${o.x0}, ${o.y0})$.`,
        `Sjekk i $l_1$: $${l1.a * o.x0 + l1.b * o.y0} = ${l1.c}$, og i $l_2$: $${l2.a * o.x0 + l2.b * o.y0} = ${l2.c}$.`,
        tex(`x = ${o.x0}, \\; y = ${o.y0}`),
      ],
    };
  }
  const fTex = texPoly(o.p).replace(/(\d)\.(\d)/g, "$1{,}$2");
  const gTex = texPoly(o.g);
  if (o.variant === "linjeParabel") {
    return {
      tekst: `Figuren viser grafene til $f(x) = ${fTex}$ og $g(x) = ${gTex}$. Løs likningen $f(x) = g(x)$ grafisk.`,
      svar: `$x = ${o.x1}$ og $x = ${o.x2}$`,
      losning: [
        `Grafene skjærer hverandre i $(${o.x1}, ${o.y1})$ og $(${o.x2}, ${o.y2})$.`,
        `Sjekk: $f(${o.x1}) = ${o.f(o.x1)} = g(${o.x1})$ og $f(${o.x2}) = ${o.f(o.x2)} = g(${o.x2})$.`,
        `Løsningene er $x = ${o.x1}$ og $x = ${o.x2}$.`,
      ],
    };
  }
  const t = TEGN[o.tegn];
  const svar = `$${o.ulikhet}$, altså $${o.mengde}$`;
  if (o.variant === "fortegn") {
    const over = o.tegn === ">" || o.tegn === "≥";
    return {
      tekst: `Figuren viser grafen til en andregradsfunksjon $f$. Bruk grafen til å løse ulikheten $f(x) ${t} 0$.`,
      svar,
      losning: [
        `Grafen skjærer $x$-aksen i $x = ${o.x1}$ og $x = ${o.x2}$.`,
        `Vi ser etter der grafen ligger ${over ? "over" : "under"} $x$-aksen${o.streng ? "" : ", eller på den"}. Det er ${o.utenfor ? "utenfor" : "mellom"} nullpunktene.`,
        svar,
      ],
    };
  }
  const under = o.tegn === "<" || o.tegn === "≤";
  return {
    tekst: `Figuren viser grafene til $f$ og $g$. Bruk figuren til å løse ulikheten $f(x) ${t} g(x)$.`,
    svar,
    losning: [
      `Grafene skjærer hverandre i $x = ${o.x1}$ og $x = ${o.x2}$.`,
      `Vi ser etter der grafen til $f$ ligger ${under ? "under" : "over"} grafen til $g$${o.streng ? "" : ", eller skjærer den"}. Det er ${o.utenfor ? "utenfor" : "mellom"} skjæringspunktene.`,
      svar,
    ],
  };
}

export default {
  id: "likningergraf",
  figurer: true, // alle oppgavene har figur
  tittel: "Likninger og ulikheter grafisk",
  beskrivelse: "Løs likningssett, likninger og ulikheter ved å lese av grafer: skjæringspunkter mellom linjer, mellom en parabel og en linje, og hvor en graf ligger over en annen.",
  fag: ["1T"],
  tema: ["likninger"],
  ressurser: ["likningssystemer-og-ulikheter", "likningssett", "andregradsulikheter"],
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["sett", "linjeParabel", "ulikhet", "fortegn"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    return { ...tekster(o), figur: figur(o), plass: o.variant === "sett" ? 2 : 3, data: o };
  },
  sprint: ["sett", "linjeParabel"],
  fasit({ data: o }) {
    if (o.variant === "sett") return { type: "par", navn: ["x", "y"], verdier: [o.x0, o.y0], tekst: `x = ${o.x0}, y = ${o.y0}` };
    if (o.variant === "linjeParabel") return { type: "tall", verdier: [o.x1, o.x2], flere: true, tekst: `x = ${o.x1} og x = ${o.x2}` };
    return null;
  },
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [];
    const legg = (svar, hva, steg, nokkel) => ut.push({ svar, hva, steg: [...steg, svar], nokkel: nokkel || "s:" + svar.replace(/\s/g, "") });
    if (o.variant === "sett") {
      const par = (x, y, hva, steg) => legg(tex(`x = ${x}, \\; y = ${y}`), hva, steg, `par:${[x, y].map((v) => String(Math.round(v * 1e6) / 1e6)).join(";")}`);
      if (o.x0 !== o.y0) par(o.y0, o.x0, "Byttet $x$ og $y$. Punktet $(a, b)$ har $x = a$ og $y = b$.", [`Skjæringspunktet er $(${o.x0}, ${o.y0})$.`]);
      const [l1] = o.linjer;
      if (l1.b !== 0 && Number.isInteger(l1.c / l1.b) && !(o.x0 === 0 && o.y0 === l1.c / l1.b)) par(0, l1.c / l1.b, "Leste av der den ene linja skjærer $y$-aksen. Løsningen er der linjene skjærer hverandre.", [`$l_1$ skjærer $y$-aksen i $(0, ${l1.c / l1.b})$.`]);
    } else if (o.variant === "linjeParabel") {
      if (o.y1 !== o.y2) legg(`$x = ${Math.min(o.y1, o.y2)}$ og $x = ${Math.max(o.y1, o.y2)}$`, "Leste av $y$-verdiene. Løsningen er $x$-verdiene der grafene skjærer hverandre.", [`Skjæringspunktene er $(${o.x1}, ${o.y1})$ og $(${o.x2}, ${o.y2})$.`], nokkelTall([o.y1, o.y2]));
      legg(`$x = ${o.x2}$`, "Fant bare ett av skjæringspunktene.", [`Skjæringspunktet er $(${o.x2}, ${o.y2})$.`], nokkelTall([o.x2]));
    } else if (o.variant === "ulikhet" || o.variant === "fortegn") {
      const svar = (u, s) => { const i = intervall(o.x1, o.x2, u, s); return `$${i.ulikhet}$, altså $${i.mengde}$`; };
      const hva = o.variant === "fortegn" ? `Valgte feil område. Se etter der grafen ligger ${o.tegn === ">" || o.tegn === "≥" ? "over" : "under"} $x$-aksen.` : "Valgte feil område. Se etter hvilken graf som ligger øverst.";
      legg(svar(!o.utenfor, o.streng), hva, [`Skjæringspunktene er $x = ${o.x1}$ og $x = ${o.x2}$.`]);
      legg(svar(o.utenfor, !o.streng), o.streng ? "Tok med endepunktene. Med $<$ eller $>$ er de ikke med." : "Glemte endepunktene. Med $\\leq$ eller $\\geq$ er de med.", [`Skjæringspunktene er $x = ${o.x1}$ og $x = ${o.x2}$.`]);
    }
    return ut;
  },
  kontroller(oppgave) {
    const o = oppgave.data, feil = [];
    const [x0, x1, y0, y1] = oppgave.figur.vindu;
    if (o.variant === "sett") {
      for (const l of o.linjer) if (l.a * o.x0 + l.b * o.y0 !== l.c) feil.push("punktet ligger ikke på linjene");
      const [l1, l2] = o.linjer;
      if (l1.a * l2.b === l2.a * l1.b) feil.push("linjene er parallelle");
      if (!(o.x0 > x0 && o.x0 < x1 && o.y0 > y0 && o.y0 < y1)) feil.push("skjæringspunktet er utenfor figuren");
      return feil;
    }
    for (const x of [o.x1, o.x2]) if (!nesten(o.f(x), verdi(o.g, x))) feil.push("grafene skjærer ikke hverandre der");
    for (const [x, y] of [[o.x1, o.y1], [o.x2, o.y2]]) if (!(y > y0 && y < y1 && x > x0 && x < x1)) feil.push("et skjæringspunkt er utenfor figuren");
    if (!o.p.every((k) => Number.isInteger(k * 2))) feil.push("f har rare koeffisienter");
    if (o.oppfylt) for (let x = -8; x <= 8; x += 0.25) if (o.oppfylt(x) !== o.iSvaret(x)) { feil.push(`svaret stemmer ikke i x = ${x}`); break; }
    return feil;
  },
};
