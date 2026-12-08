// Oppgavetype: funksjoner fra en graf (1T).
// Tredjegradsfunksjoner fra nullpunktene, potensfunksjoner a · xᵇ fra to punkter, verdimengden til en
// andregradsfunksjon med avgrenset definisjonsmengde, og å kjenne igjen grafene til ulike funksjonstyper.

import { tex, texBrok, texPoly, faktor, fraRotter, verdi, ulike, nesten, nokkelUttrykk } from "./hjelp.js";

const parNokkel = (x, y) => `par:${[x, y].map((v) => String(Math.round(v * 1e6) / 1e6)).join(";")}`;
const tekstNokkel = (t) => "s:" + String(t).replace(/\s/g, "");

const VARIANTER = [
  { verdi: "polynom", tekst: "Tredjegradsfunksjon fra nullpunktene" },
  { verdi: "potens", tekst: "Potensfunksjon: finn a og b" },
  { verdi: "verdimengde", tekst: "Verdimengden når Df er gitt" },
  { verdi: "kjennIgjen", tekst: "Hvilken graf hører til hvilket uttrykk?" },
];

/** a og b i a · xᵇ, med x-verdien til det andre punktet. Da kan eleven se b uten logaritmer. */
const POTENS = [[2, 2], [3, 2], [-1, 2], [-2, 2], [0.5, 4], [-0.5, 4], [1.5, 4]];
/** Tall i TeX: 0,5 som brøk, ellers heltall eller desimaltall med komma. */
const texTall = (x) => (Number.isInteger(x) ? String(x) : Number.isInteger(x * 2) ? texBrok(x * 2, 2) : String(x).replace(".", "{,}"));
/** Tall i vanlig tekst med komma. */
const des = (x) => String(x).replace(".", ",").replace("-", "−");
/** Koeffisient foran en parentes i TeX: 1 → «», −1 → «−», 0,5 → ½. */
const koefTex = (a) => (a === 1 ? "" : a === -1 ? "-" : texTall(a));

// Funksjonstyper til «kjenn igjen». Hver gir uttrykket i TeX, funksjonen, et kjennetegn og en beskrivelse av grafen.
const FAMILIER = {
  lineaer(r) {
    const m = r.velg([1, 2, -1, -2, 0.5, -0.5]), c = r.heltall(-2, 2);
    return { tex: texPoly([c, m]).replace("0.5", "\\tfrac{1}{2}"), f: (x) => m * x + c, kjenn: "er en rett linje", grafen: `en rett linje som ${m > 0 ? "stiger" : "synker"}` };
  },
  andregrad(r) {
    const a = r.velg([1, -1]), h = r.heltall(-2, 2), k = a > 0 ? r.heltall(-4, -1) : r.heltall(1, 4);
    return { tex: texPoly([a * h * h + k, -2 * a * h, a]), f: (x) => a * (x - h) ** 2 + k, kjenn: `er en parabel som vender ${a > 0 ? "opp" : "ned"}`, grafen: `en parabel som vender ${a > 0 ? "opp" : "ned"}` };
  },
  eksponentiell(r) {
    const b = r.velg([2, 0.5]), c = r.velg([1, 2]);
    return { tex: `${c === 1 ? "" : `${c} \\cdot `}${b === 2 ? "2" : "0{,}5"}^x`, f: (x) => c * b ** x, kjenn: `${b > 1 ? "vokser" : "avtar"} raskere og raskere og nærmer seg $x$-aksen ${b > 1 ? "til venstre" : "til høyre"}`, grafen: `en kurve som ${b > 1 ? "vokser" : "avtar"} og nærmer seg x-aksen ${b > 1 ? "til venstre" : "til høyre"}` };
  },
  rasjonal(r) {
    // k/(x − p) + q skrevet som én brøk: (qx + k − qp)/(x − p)
    const p = r.heltall(-1, 1), k = r.velg([1, 2, -1, -2]), q = r.heltall(-1, 1);
    return { tex: `\\dfrac{${texPoly([k - q * p, q])}}{${texPoly([-p, 1])}}`, f: (x) => k / (x - p) + q, kjenn: `har en loddrett asymptote i $x = ${p}$`, grafen: `en kurve i to deler med en loddrett asymptote i x = ${p}` };
  },
  rot(r) {
    const c = r.velg([1, 2]), q = r.heltall(-2, 1);
    return { tex: `${c === 1 ? "" : c}\\sqrt{x}${q === 0 ? "" : ` ${q > 0 ? "+" : "-"} ${Math.abs(q)}`}`, f: (x) => (x < 0 ? NaN : c * Math.sqrt(x) + q), kjenn: `starter i $(0, ${q})$ og finnes bare for $x \\geq 0$`, grafen: `en kurve som starter i (0, ${des(q)}) og vokser stadig langsommere` };
  },
  tredjegrad(r) {
    const a = r.velg([1, -1]);
    return { tex: texPoly([0, -3 * a, 0, a]), f: (x) => a * (x ** 3 - 3 * x), kjenn: "har både et toppunkt og et bunnpunkt", grafen: "en kurve med et toppunkt og et bunnpunkt" };
  },
};

/** Stokk en liste. */
function stokk(r, liste) {
  const ut = [...liste];
  for (let i = ut.length - 1; i > 0; i--) { const j = r.heltall(0, i); [ut[i], ut[j]] = [ut[j], ut[i]]; }
  return ut;
}

export function lagOppgave(variant, r) {
  const o = { variant };
  if (variant === "polynom") {
    // f(x) = a(x − r1)(x − r2)(x − r3), og ett punkt til med hele tall som bestemmer a
    do {
      // Sortert, men med 0 først, så uttrykket blir x(x + 2)(x − 1)
      o.rotter = ulike(r, -3, 3, 3).sort((u, v) => (u !== 0) - (v !== 0) || u - v);
      o.a = r.velg([1, -1, 0.5, -0.5]);
      o.p = fraRotter(o.a, o.rotter);
      const kandidater = [0, -2, 2, -1, 1, 3, -3].filter((x) => !o.rotter.includes(x));
      o.px = kandidater[0];
      o.py = verdi(o.p, o.px);
    } while (!Number.isInteger(o.py) || Math.abs(o.py) > 9);
    o.f = (x) => verdi(o.p, x);
    return o;
  }
  if (variant === "potens") {
    do {
      [o.b, o.x2] = r.velg(POTENS);
      o.a = r.velg([1, 2, 3, 4, 6, 8]);
      o.y2 = o.a * o.x2 ** o.b;
    } while (!Number.isInteger(o.y2 * 2) || o.y2 > 16 || o.y2 < 0.5 || o.y2 === o.a);
    o.f = (x) => o.a * x ** o.b;
    return o;
  }
  if (variant === "verdimengde") {
    // f(x) = a(x − h)² + k på [p, q], med hele tall i endepunktene
    do {
      o.a = r.velg([1, -1, 0.5, -0.5]);
      o.h = r.heltall(-2, 2); o.k = r.heltall(-3, 3);
      o.dp = r.heltall(-4, 1); o.dq = r.heltall(o.dp + 2, 4);
      [o.dp, o.dq] = [o.h + o.dp, o.h + o.dq];
      o.f = (x) => o.a * (x - o.h) ** 2 + o.k;
    } while (![o.f(o.dp), o.f(o.dq)].every(Number.isInteger) || Math.max(Math.abs(o.f(o.dp)), Math.abs(o.f(o.dq))) > 8 || Math.abs(o.dp) > 5 || Math.abs(o.dq) > 5);
    const ys = [o.f(o.dp), o.f(o.dq)];
    if (o.h > o.dp && o.h < o.dq) ys.push(o.k);
    o.min = Math.min(...ys); o.max = Math.max(...ys);
    return o;
  }
  // Kjenn igjen: tre ulike funksjonstyper, uttrykkene i tilfeldig rekkefølge
  o.typer = stokk(r, Object.keys(FAMILIER)).slice(0, 3);
  o.funk = o.typer.map((t) => FAMILIER[t](r));
  o.rekke = stokk(r, [0, 1, 2]); // rekke[i] er grafen som uttrykk A, B, C hører til
  return o;
}

const NAVN = ["f", "g", "h"], BOKST = ["A", "B", "C"];

export function figur(o) {
  if (o.variant === "polynom") {
    let maks = 0;
    for (let x = Math.min(...o.rotter); x <= Math.max(...o.rotter); x += 0.05) maks = Math.max(maks, Math.abs(o.f(x)));
    const y = Math.min(10, Math.ceil(Math.max(maks, Math.abs(o.py), 3)) + 1);
    return {
      type: "graf", vindu: [-5, 5, -y, y], steg: [1, y > 6 ? 2 : 1], rute: [1, 1],
      kurver: [{ f: o.f, navn: "f" }],
      punkter: [...o.rotter.map((x) => ({ x, y: 0 })), { x: o.px, y: o.py, tekst: `(${o.px}, ${o.py})` }],
      beskrivelse: `Grafen til en tredjegradsfunksjon f. Den skjærer x-aksen i x = ${[...o.rotter].sort((u, v) => u - v).join(", x = ")}, og går gjennom punktet (${o.px}, ${o.py}), som er markert.`.replace(/-/g, "−"),
    };
  }
  if (o.variant === "potens") {
    const xmax = o.x2 + 1.5;
    const ymax = Math.max(o.a, o.y2, o.b > 0 ? o.f(xmax) : 0) * 1.15;
    return {
      type: "graf", vindu: [-0.5, xmax, -ymax * 0.08, ymax], steg: [1, null],
      kurver: [{ f: o.f, navn: "f", fra: o.b > 0 ? 0 : 0.03 }],
      punkter: [{ x: 1, y: o.a, tekst: `(1, ${des(o.a)})` }, { x: o.x2, y: o.y2, tekst: `(${o.x2}, ${des(o.y2)})` }],
      beskrivelse: `Grafen til en potensfunksjon f for x > 0. Den går gjennom punktene (1, ${des(o.a)}) og (${o.x2}, ${des(o.y2)}), som er markert.`,
    };
  }
  if (o.variant === "verdimengde") {
    const ys = [o.min, o.max];
    return {
      type: "graf", vindu: [Math.min(-1, o.dp - 1), Math.max(1, o.dq + 1), Math.min(-1, Math.floor(ys[0]) - 1), Math.max(1, Math.ceil(ys[1]) + 1)], steg: [1, 1],
      kurver: [{ f: o.f, navn: "f", fra: o.dp, til: o.dq }],
      punkter: [{ x: o.dp, y: o.f(o.dp) }, { x: o.dq, y: o.f(o.dq) }],
      beskrivelse: `Grafen til en andregradsfunksjon f, tegnet fra x = ${o.dp} til x = ${o.dq}. Den starter i (${o.dp}, ${des(o.f(o.dp))}) og slutter i (${o.dq}, ${des(o.f(o.dq))}). Parabelen vender ${o.a > 0 ? "opp" : "ned"} med ${o.a > 0 ? "bunnpunkt" : "toppunkt"} i (${o.h}, ${o.k}).`.replace(/-/g, "−"),
    };
  }
  return {
    type: "graf", vindu: [-5, 5, -5, 5], steg: [1, 1],
    kurver: o.funk.map((fu, i) => ({ f: fu.f, navn: NAVN[i], stil: i + 1 })),
    beskrivelse: `Grafene til tre funksjoner. ${o.funk.map((fu, i) => `${NAVN[i]} er ${fu.grafen}.`).join(" ")}`,
  };
}

export function tekster(o) {
  if (o.variant === "polynom") {
    const [r1, r2, r3] = o.rotter;
    const uttrykk = `${koefTex(o.a)}${faktor(r1)}${faktor(r2)}${faktor(r3)}`;
    const k = (o.px - r1) * (o.px - r2) * (o.px - r3);
    return {
      tekst: "Figuren viser grafen til en tredjegradsfunksjon $f$. Bruk nullpunktene og det markerte punktet til å finne et uttrykk for $f(x)$.",
      svar: tex(`f(x) = ${uttrykk}`),
      losning: [
        `Nullpunktene er ${[...o.rotter].sort((u, v) => u - v).map((x) => `$x = ${x}$`).join(", ").replace(/, ([^,]*)$/, " og $1")}, så $f(x) = a${faktor(r1)}${faktor(r2)}${faktor(r3)}$.`,
        `Punktet $(${o.px}, ${o.py})$ gir $a \\cdot ${k < 0 ? `(${k})` : k} = ${o.py}$, så $a = ${texTall(o.a)}$.`,
        tex(`f(x) = ${uttrykk}`),
      ],
    };
  }
  if (o.variant === "potens") {
    const q = o.y2 / o.a;
    return {
      tekst: "Figuren viser grafen til potensfunksjonen $f(x) = a \\cdot x^b$ for $x > 0$. Bruk punktene til å finne $a$ og $b$.",
      svar: tex(`a = ${texTall(o.a)}, \\; b = ${texTall(o.b)}`),
      losning: [
        `$f(1) = a \\cdot 1^b = a$, så $a = ${texTall(o.a)}$.`,
        `$f(${o.x2}) = ${texTall(o.a)} \\cdot ${o.x2}^b = ${texTall(o.y2)}$ gir $${o.x2}^b = ${texTall(q)}$.`,
        `Siden $${o.x2}^{${texTall(o.b)}} = ${texTall(q)}$, er $b = ${texTall(o.b)}$.`,
      ],
    };
  }
  if (o.variant === "verdimengde") {
    const inne = o.h > o.dp && o.h < o.dq;
    return {
      tekst: `Figuren viser grafen til $f$ med definisjonsmengden $D_f = [${o.dp}, ${o.dq}]$. Finn verdimengden $V_f$.`,
      svar: tex(`V_f = [${texTall(o.min)}, ${texTall(o.max)}]`),
      losning: [
        `Endepunktene er $(${o.dp}, ${texTall(o.f(o.dp))})$ og $(${o.dq}, ${texTall(o.f(o.dq))})$.`,
        inne ? `${o.a > 0 ? "Bunnpunktet" : "Toppunktet"} $(${o.h}, ${o.k})$ ligger inne i $D_f$, så $${o.k}$ er ${o.a > 0 ? "den minste" : "den største"} verdien.` : `${o.a > 0 ? "Bunnpunktet" : "Toppunktet"} ligger ikke inne i $D_f$, så den minste og den største verdien er i endepunktene.`,
        `Den minste verdien er $${texTall(o.min)}$ og den største er $${texTall(o.max)}$, så $V_f = [${texTall(o.min)}, ${texTall(o.max)}]$.`,
      ],
      plass: 2,
    };
  }
  // Kjenn igjen
  const linjer = o.rekke.map((g, i) => `${BOKST[i]}: $${o.funk[g].tex}$`);
  const hvem = NAVN.map((n, g) => `$${n}$: ${BOKST[o.rekke.indexOf(g)]}`);
  return {
    tekst: `Figuren viser grafene til $f$, $g$ og $h$. Hvilket uttrykk hører til hvilken graf?\n${linjer.join("\n")}`,
    svar: hvem.join(", "),
    losning: NAVN.map((n, g) => `Grafen til $${n}$ ${o.funk[g].kjenn}, så $${n}$ hører til ${BOKST[o.rekke.indexOf(g)]}.`),
  };
}

export default {
  id: "funksjonsgraf",
  figurer: true, // alle oppgavene har figur
  tittel: "Funksjoner fra graf",
  beskrivelse: "Finn uttrykket til tredjegrads- og potensfunksjoner fra grafen, finn verdimengden når definisjonsmengden er gitt, og kjenn igjen grafene til ulike funksjonstyper.",
  fag: ["1T"],
  tema: ["funksjoner"],
  ressurser: ["funksjonstyper", "polynomer-fra-nullpunkter", "polynomfunksjoner", "potensfunksjoner"],
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["polynom", "potens", "verdimengde", "kjennIgjen"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    return { plass: 3, ...tekster(o), figur: figur(o), data: o };
  },
  sprint: ["potens"],
  fasit({ data: o }) {
    if (o.variant === "polynom") {
      const ledd = o.rotter.map((x) => (x === 0 ? "x" : `(x${x < 0 ? "+" : "-"}${Math.abs(x)})`)).join("*");
      return { type: "uttrykk", f: (v) => verdi(o.p, v.x), tekst: `${o.a}*${ledd}` };
    }
    if (o.variant === "potens") return { type: "par", navn: ["a", "b"], verdier: [o.a, o.b], tekst: `a = ${o.a}, b = ${o.b}` };
    return null;
  },
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [];
    const legg = (svar, hva, steg, nokkel) => ut.push({ svar, hva, steg: [...steg, svar], nokkel: nokkel || tekstNokkel(svar) });
    if (o.variant === "polynom") {
      const [r1, r2, r3] = o.rotter, pent = (a) => [1, -1, 2, -2, 0.5, -0.5, 3, -3].includes(a);
      const form = (a, s) => tex(`f(x) = ${koefTex(a)}${s.map((x) => faktor(x)).join("")}`);
      if (o.a !== 1) legg(form(1, o.rotter), "Glemte å bruke punktet til å finne $a$.", [`$f(x) = ${faktor(r1)}${faktor(r2)}${faktor(r3)}$`], nokkelUttrykk((x) => (x - r1) * (x - r2) * (x - r3)));
      const k = (o.px + r1) * (o.px + r2) * (o.px + r3);
      if (k !== 0 && pent(o.py / k)) legg(form(o.py / k, [-r1, -r2, -r3]), "Fortegnsfeil i faktorene. Nullpunktet $x = r$ gir faktoren $(x - r)$.", [`$f(x) = a${faktor(-r1)}${faktor(-r2)}${faktor(-r3)}$`], nokkelUttrykk((x) => (o.py / k) * (x + r1) * (x + r2) * (x + r3)));
      legg(form(-o.a, o.rotter), "Fortegnsfeil da du løste for $a$.", [`$a = ${texTall(-o.a)}$`], nokkelUttrykk((x) => -verdi(o.p, x)));
    } else if (o.variant === "potens") {
      const par = (a, b, hva, steg) => legg(tex(`a = ${texTall(a)}, \\; b = ${texTall(b)}`), hva, steg, parNokkel(a, b));
      par(o.a, -o.b, `Fortegnsfeil i eksponenten. Grafen ${o.b > 0 ? "stiger" : "synker"}, så $b ${o.b > 0 ? ">" : "<"} 0$.`, [`$b = ${texTall(-o.b)}$`]);
      par(o.y2, o.b, `Brukte feil punkt for $a$. $a$ er funksjonsverdien i $x = 1$.`, [`$a = ${texTall(o.y2)}$`]);
      const q = o.y2 / o.a;
      if (q !== o.b) par(o.a, q, `Satte $b$ lik $${o.x2}^b$. Finn eksponenten $b$ som gir $${o.x2}^b = ${texTall(q)}$.`, [`$${o.x2}^b = ${texTall(q)}$`]);
    } else if (o.variant === "verdimengde") {
      const vf = (a, b) => tex(`V_f = [${texTall(a)}, ${texTall(b)}]`);
      const ender = [o.f(o.dp), o.f(o.dq)];
      if (Math.min(...ender) !== o.min || Math.max(...ender) !== o.max) legg(vf(Math.min(...ender), Math.max(...ender)), `Brukte bare endepunktene. ${o.a > 0 ? "Bunnpunktet" : "Toppunktet"} ligger inne i definisjonsmengden.`, [`$f(${o.dp}) = ${texTall(ender[0])}$ og $f(${o.dq}) = ${texTall(ender[1])}$`]);
      legg(vf(o.dp, o.dq), "Skrev definisjonsmengden. Verdimengden er $y$-verdiene grafen har.", [`$D_f = [${o.dp}, ${o.dq}]$`]);
      if (o.dp !== o.min || o.dq !== o.max) legg(vf(Math.min(o.dp, o.min), Math.max(o.dq, o.max)), "Blandet $x$- og $y$-verdier.", [`$x$ fra $${o.dp}$ til $${o.dq}$, $y$ fra $${texTall(o.min)}$ til $${texTall(o.max)}$`]);
    } else {
      // Kjenn igjen: bytt to av bokstavene
      const svar = (rekke) => NAVN.map((n, g) => `$${n}$: ${BOKST[rekke.indexOf(g)]}`).join(", ");
      for (const [i, j] of [[0, 1], [1, 2]]) {
        const r = [...o.rekke];
        [r[i], r[j]] = [r[j], r[i]];
        const g = r[i];
        legg(svar(r), `Byttet to av uttrykkene. Grafen til $${NAVN[g]}$ ${o.funk[g].kjenn}, så $${NAVN[g]}$ hører til ${BOKST[o.rekke.indexOf(g)]}.`, [svar(r)]);
      }
    }
    return ut;
  },
  kontroller(oppgave) {
    const o = oppgave.data, fig = oppgave.figur, feil = [];
    const [x0, x1, y0, y1] = fig.vindu;
    for (const p of fig.punkter || []) if (!(p.x >= x0 && p.x <= x1 && p.y > y0 && p.y < y1)) feil.push("et punkt er utenfor figuren");
    if (o.variant === "polynom") {
      for (const x of o.rotter) if (!nesten(o.f(x) + 1, 1)) feil.push("et nullpunkt stemmer ikke");
      if (o.p[3] !== o.a) feil.push("a stemmer ikke");
    }
    if (o.variant === "potens") {
      if (!nesten(o.f(1), o.a) || !nesten(o.f(o.x2), o.y2)) feil.push("punktene ligger ikke på grafen");
    }
    if (o.variant === "verdimengde") {
      let lo = Infinity, hi = -Infinity;
      for (let x = o.dp; x <= o.dq + 1e-9; x += 0.01) { lo = Math.min(lo, o.f(x)); hi = Math.max(hi, o.f(x)); }
      if (!nesten(lo, o.min, 1e-3) || !nesten(hi, o.max, 1e-3)) feil.push("verdimengden stemmer ikke");
    }
    if (o.variant === "kjennIgjen") {
      if (new Set(o.typer).size !== 3) feil.push("to grafer har samme type");
      if (new Set(o.rekke).size !== 3) feil.push("rekkefølgen er feil");
      // Hver graf må synes i figuren
      for (const fu of o.funk) {
        let synlig = 0;
        for (let x = -5; x <= 5; x += 0.1) { const y = fu.f(x); if (Number.isFinite(y) && y > -5 && y < 5) synlig++; }
        if (synlig < 15) feil.push("en graf synes nesten ikke");
      }
    }
    return feil;
  },
};
