// Oppgavetype: rasjonale funksjoner.
//
// Varianter:
//   asymptoter  – finn loddrett og vannrett asymptote til f(x) = (ax + b)/(cx + d)
//   nullpunkt   – definisjonsmengde, nullpunkt og skjæring med y-aksen
//   andregrad   – definisjonsmengde, nullpunkter og asymptoter når teller og/eller nevner er andregradsuttrykk
//   omskriv     – skriv f(x) = (ax + b)/(x + d) som h + k/(x − p) (bare R1)
//   fraGrafen   – finn a, b og d i (ax + b)/(x + d) fra asymptotene og et punkt
//   skra        – skrå asymptote til (x² + Bx + C)/(x − p) med polynomdivisjon
//
// I 1T står funksjonene alltid som én brøk, (ax + b)/(cx + d) eller med andregradsuttrykk.
// Teller og nevner har aldri felles nullpunkt, så ingen oppgaver krever grenseverdier.
//
// Oppgavene lages baklengs: Vi velger asymptotene og nullpunktet først og regner ut koeffisientene.
// Da går svarene opp, og fasiten er riktig per konstruksjon. kontroller() sjekker den numerisk.
// Tekstene er vanlig tekst med formler i $…$. Visningen tegner formlene.

import { texPoly, fraRotter, verdi, ulike, faktor } from "./hjelp.js";

const ggd = (a, b) => (b === 0 ? Math.abs(a) : ggd(b, a % b));

/** Brøken t/n forkortet, i TeX: 6/4 → \frac{3}{2}, −4/2 → −2. */
export function texBrok(t, n = 1) {
  if (n < 0) { t = -t; n = -n; }
  const g = ggd(t, n) || 1;
  t /= g; n /= g;
  if (n === 1) return String(t);
  return `${t < 0 ? "-" : ""}\\frac{${Math.abs(t)}}{${n}}`;
}

/** Tallet foran x: 1 → «», −1 → «−». */
const koef = (c) => (c === 1 ? "" : c === -1 ? "-" : String(c));
/** Ledd «+ q» eller «− q», tomt for q = 0. */
const pm = (q) => (q === 0 ? "" : ` ${q < 0 ? "-" : "+"} ${Math.abs(q)}`);
/** px + q i TeX. */
const lin = (p, q) => (p === 0 ? String(q) : `${koef(p)}x${pm(q)}`);
/** (x − p) i TeX. */
const xMinus = (p) => (p === 0 ? "x" : `x${pm(-p)}`);

/** Ren funksjon: lag en oppgave av en variant. r er en tilfeldighetsgenerator (se tilfeldig.js). */
export function lagOppgave(variant, r) {
  const ikkeNull = (a, b) => { let t; do t = r.heltall(a, b); while (t === 0); return t; };
  const o = { variant };
  if (variant === "andregrad") {
    // Nevneren: (x − p1)(x − p2), eller x² + k uten nullpunkter. Telleren: lineær eller andregrads,
    // med nullpunkter som ikke er nullpunkter i nevneren.
    o.form = r.velg(["lineaer", "andregrad", "andregrad", "utenLoddrett"]);
    if (o.form === "utenLoddrett") { o.nevnerRotter = []; o.nevner = [r.velg([1, 4, 9]), 0, 1]; }
    else { o.nevnerRotter = ulike(r, -4, 4, 2).sort((u, v) => u - v); o.nevner = fraRotter(1, o.nevnerRotter); }
    if (o.form === "lineaer") { o.a = ikkeNull(-3, 3); o.tellerRotter = ulike(r, -5, 5, 1, o.nevnerRotter); }
    else { o.a = r.velg([1, 1, 2, -1]); o.tellerRotter = ulike(r, -5, 5, 2, o.nevnerRotter).sort((u, v) => u - v); }
    o.teller = fraRotter(o.a, o.tellerRotter);
    o.vannrett = o.form === "lineaer" ? 0 : o.a;
    o.f = (x) => verdi(o.teller, x) / verdi(o.nevner, x);
    o.ftex = `\\dfrac{${texPoly(o.teller)}}{${texPoly(o.nevner)}}`;
    return o;
  }
  if (variant === "skra") {
    // f(x) = x + m + rest/(x − p) = (x² + Bx + C)/(x − p)
    o.p = r.heltall(-4, 4);
    o.m = r.heltall(-5, 5);
    o.rest = ikkeNull(-6, 6);
    o.B = o.m - o.p;
    o.C = o.rest - o.m * o.p;
    o.f = (x) => (x * x + o.B * x + o.C) / (x - o.p);
    o.teller = `x^2${o.B === 0 ? "" : ` ${o.B < 0 ? "-" : "+"} ${koef(Math.abs(o.B))}x`}${pm(o.C)}`;
    o.ftex = `\\dfrac{${o.teller}}{${xMinus(o.p)}}`;
    return o;
  }
  // f(x) = (ax + b)/(cx + d) med loddrett asymptote x = p, nullpunkt x = n og vannrett asymptote y = a/c
  o.c = variant === "asymptoter" || variant === "nullpunkt" ? r.velg([1, 1, 2]) : 1;
  o.p = r.heltall(-5, 5);
  o.a = ikkeNull(-4, 4);
  do o.n = r.heltall(-6, 6); while (o.n === o.p);
  o.b = -o.a * o.n;
  o.d = -o.c * o.p;
  o.f = (x) => (o.a * x + o.b) / (o.c * x + o.d);
  o.ftex = `\\dfrac{${lin(o.a, o.b)}}{${lin(o.c, o.d)}}`;
  // h + k/(x − p) når c = 1: k = b + ap
  o.k = o.b + o.a * o.p;
  if (variant === "fraGrafen") {
    // Et punkt med heltallig y: x1 − p deler k
    const delere = [];
    for (let s = 1; s <= Math.abs(o.k); s++) if (o.k % s === 0) delere.push(s, -s);
    const s = r.velg(delere.filter((t) => Math.abs(o.p + t) <= 8));
    o.x1 = o.p + s;
    o.y1 = o.a + o.k / s;
  }
  return o;
}

/** Oppgaveteksten, med formler i $…$. */
export function oppgavetekst(o) {
  const f = `$f(x) = ${o.ftex}$`;
  switch (o.variant) {
    case "asymptoter": return `Finn asymptotene til ${f}.`;
    case "andregrad": return `Funksjonen er ${f}. Finn definisjonsmengden, nullpunktene og asymptotene.`;
    case "nullpunkt": return `Funksjonen er ${f}. Finn definisjonsmengden, nullpunktet og skjæringspunktet med $y$-aksen.`;
    case "omskriv": return `Skriv ${f} på formen $f(x) = h + \\dfrac{k}{x - p}$. Hva er asymptotene?`;
    case "fraGrafen": return `Funksjonen $f(x) = \\dfrac{ax + b}{x + d}$ har loddrett asymptote $x = ${o.p}$ og vannrett asymptote $y = ${o.a}$. Grafen går gjennom punktet $(${o.x1}, ${o.y1})$. Finn $a$, $b$ og $d$.`;
    case "skra": return `Funksjonen er ${f}. Bruk polynomdivisjon til å finne den skrå asymptoten. Finn også den loddrette asymptoten.`;
  }
  return "";
}

const loddrett = (o) => `$x = ${o.p}$`;
const vannrett = (o) => `$y = ${texBrok(o.a, o.c)}$`;
const hk = (o) => `${o.a} ${o.k < 0 ? "-" : "+"} \\dfrac{${Math.abs(o.k)}}{${xMinus(o.p)}}`;
const skra = (o) => `y = x${pm(o.m)}`;

/** «x = 1 og x = −2» i TeX. */
const xListe = (liste) => liste.map((x) => `$x = ${x}$`).join(" og ");

/** Kort svar til fasiten. */
export function svar(o) {
  switch (o.variant) {
    case "andregrad": return `$D_f = ${o.nevnerRotter.length ? `\\mathbb{R} \\setminus \\{${o.nevnerRotter.join(", ")}\\}` : "\\mathbb{R}"}$. Nullpunkter: ${xListe(o.tellerRotter)}. `
      + `Loddrette asymptoter: ${o.nevnerRotter.length ? xListe(o.nevnerRotter) : "ingen"}. Vannrett asymptote: $y = ${o.vannrett}$.`;
    case "asymptoter": return `Loddrett: ${loddrett(o)}. Vannrett: ${vannrett(o)}.`;
    case "nullpunkt": return `$D_f = \\mathbb{R} \\setminus \\{${o.p}\\}$. Nullpunkt: $x = ${o.n}$. `
      + (o.p === 0 ? "Grafen skjærer ikke $y$-aksen." : `Skjærer $y$-aksen i $\\left(0, ${texBrok(o.b, o.d)}\\right)$.`);
    case "omskriv": return `$f(x) = ${hk(o)}$. Loddrett: ${loddrett(o)}. Vannrett: $y = ${o.a}$.`;
    case "fraGrafen": return `$a = ${o.a}$, $b = ${o.b}$, $d = ${o.d}$`;
    case "skra": return `Skrå: $${skra(o)}$. Loddrett: ${loddrett(o)}.`;
  }
  return "";
}

/** f(0) = b/d, og forkortet når det gir noe annet: −4/6 = −2/3. */
function fNull(o) {
  const raa = `\\dfrac{${o.b}}{${o.d}}`, ny = texBrok(o.b, o.d);
  return ny === `\\frac{${o.b}}{${o.d}}` ? raa : `${raa} = ${ny}`;
}

/** Løsningsforslag, ett avsnitt per steg. */
export function losning(o) {
  const ut = [];
  if (o.variant === "andregrad") {
    const [p1, p2] = o.nevnerRotter;
    ut.push(o.nevnerRotter.length
      ? `Nevneren: $${texPoly(o.nevner)} = ${[p1, p2].sort((u, v) => (u !== 0) - (v !== 0)).map((p) => faktor(p)).join("")} = 0$ gir ${xListe(o.nevnerRotter)}. Telleren er ikke null der, så $D_f = \\mathbb{R} \\setminus \\{${p1}, ${p2}\\}$, og ${xListe(o.nevnerRotter)} er loddrette asymptoter.`
      : `Nevneren $${texPoly(o.nevner)}$ er alltid positiv, så den er aldri null. $D_f = \\mathbb{R}$, og grafen har ingen loddrette asymptoter.`);
    ut.push(`Nullpunkter: telleren $${texPoly(o.teller)} = 0$ gir ${xListe(o.tellerRotter)}.`);
    ut.push(o.form === "lineaer"
      ? "Når $x$ blir stor, vokser nevneren med $x^2$ mye raskere enn telleren. Da nærmer $f(x)$ seg $0$, så $y = 0$ er vannrett asymptote."
      : `Når $x$ blir stor, er det $x^2$-leddene som betyr noe: $f(x) \\approx \\dfrac{${o.a === 1 ? "" : o.a === -1 ? "-" : o.a}x^2}{x^2} = ${o.a}$. Vannrett asymptote $y = ${o.a}$.`);
    return ut;
  }
  if (o.variant === "asymptoter" || o.variant === "nullpunkt") {
    ut.push(`Nevneren er null når $${lin(o.c, o.d)} = 0$, altså $x = ${o.p}$. Der er telleren $${o.a * o.p + o.b} \\neq 0$.`);
  }
  if (o.variant === "asymptoter") {
    ut.push("Når $x$ blir stor, betyr konstantleddene lite. Da nærmer $f(x)$ seg "
      + (o.c === 1 ? `$${o.a}$.` : `$\\dfrac{${o.a}}{${o.c}} = ${texBrok(o.a, o.c)}$.`));
    ut.push(svar(o));
  } else if (o.variant === "nullpunkt") {
    ut.push(`Nullpunkt: telleren er null når $${lin(o.a, o.b)} = 0$, altså $x = ${o.n}$.`);
    ut.push(o.p === 0 ? "$x = 0$ er ikke med i definisjonsmengden, så grafen skjærer ikke $y$-aksen."
      : `$f(0) = ${fNull(o)}$.`);
  } else if (o.variant === "omskriv") {
    ut.push(`$${lin(o.a, o.b)} = ${o.a}(${xMinus(o.p)})${pm(o.k)}$`);
    ut.push(`Da er $f(x) = ${hk(o)}$.`);
    ut.push(`Loddrett asymptote ${loddrett(o)}, vannrett asymptote $y = ${o.a}$.`);
  } else if (o.variant === "fraGrafen") {
    ut.push(`Loddrett asymptote $x = ${o.p}$ gir $d = ${o.d}$. Vannrett asymptote $y = ${o.a}$ gir $a = ${o.a}$.`);
    ut.push(`$${o.y1} = \\dfrac{${o.a} \\cdot ${o.x1 < 0 ? `(${o.x1})` : o.x1} + b}{${o.x1}${pm(o.d)}}$ gir $b = ${o.b}$.`);
  } else if (o.variant === "skra") {
    ut.push(`$(${o.teller}) : (${xMinus(o.p)}) = x${pm(o.m)}$ med rest $${o.rest}$.`);
    ut.push(`$f(x) = x${pm(o.m)} ${o.rest < 0 ? "-" : "+"} \\dfrac{${Math.abs(o.rest)}}{${xMinus(o.p)}}$. Brøken går mot null når $x$ blir stor.`);
    ut.push(svar(o));
  }
  return ut;
}

/** Kontroll for testene: sjekk svarene numerisk mot f. */
export function kontroller(o) {
  const feil = [];
  const f = o.f, nesten = (u, v) => Math.abs(u - v) < 1e-6 * (1 + Math.abs(v));
  if (o.variant === "andregrad") {
    for (const p of o.nevnerRotter) if (!(Math.abs(f(p + 1e-7)) > 1e4)) feil.push("ingen loddrett asymptote der nevneren er null");
    for (const n of o.tellerRotter) if (Math.abs(f(n)) > 1e-12) feil.push("et nullpunkt stemmer ikke");
    if (o.tellerRotter.some((n) => o.nevnerRotter.includes(n))) feil.push("teller og nevner har felles nullpunkt");
    if (Math.abs(f(1e6) - o.vannrett) > 1e-4) feil.push("vannrett asymptote stemmer ikke");
    if (!o.nevnerRotter.length && [-5, 0, 5].some((x) => verdi(o.nevner, x) <= 0)) feil.push("nevneren kan bli null");
    return feil;
  }
  // Loddrett asymptote: f blir stor nær x = p (telleren er ikke null der)
  if (!(Math.abs(f(o.p + 1e-7)) > 1e4)) feil.push("ingen loddrett asymptote i x = p");
  if (o.variant === "skra") {
    if (!(Math.abs(f(1e6) - (1e6 + o.m)) < 1e-4)) feil.push("skrå asymptote stemmer ikke");
    for (const x of [-3.3, 0.5, 7]) if (x !== o.p && !nesten(f(x), x + o.m + o.rest / (x - o.p))) feil.push("polynomdivisjonen stemmer ikke");
    return feil;
  }
  if (!nesten(f(1e9), o.a / o.c)) feil.push("vannrett asymptote stemmer ikke");
  if (Math.abs(f(o.n)) > 1e-12) feil.push("nullpunktet stemmer ikke");
  if (o.p !== 0 && !nesten(f(0), o.b / o.d)) feil.push("skjæring med y-aksen stemmer ikke");
  if (o.c === 1) for (const x of [-2.7, 0.3, 4.1]) if (!nesten(f(x), o.a + o.k / (x - o.p))) feil.push("h + k/(x − p) stemmer ikke");
  if (o.variant === "fraGrafen" && !nesten(f(o.x1), o.y1)) feil.push("punktet ligger ikke på grafen");
  if (o.variant === "fraGrafen" && !Number.isInteger(o.y1)) feil.push("punktet har ikke heltallig y");
  return feil;
}

// ------------------------------------------------------------------ oppgavetypen
const VARIANTER = [
  { verdi: "asymptoter", tekst: "Finn asymptotene" },
  { verdi: "nullpunkt", tekst: "Definisjonsmengde, nullpunkt og skjæring med y-aksen" },
  { verdi: "andregrad", tekst: "Andregradsuttrykk i teller eller nevner" },
  { verdi: "omskriv", tekst: "Skriv om til h + k/(x − p)", fag: ["R1"] },
  { verdi: "fraGrafen", tekst: "Finn uttrykket fra asymptotene og et punkt" },
  { verdi: "skra", tekst: "Skrå asymptote med polynomdivisjon" },
];

/** Brøk som tekst en elev kan skrive: «-2/3», «4». */
const brokTekst = (t, n) => { const g = ((a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; })(t, n) || 1; const [x, y] = [t / g * Math.sign(n), Math.abs(n) / g]; return y === 1 ? String(x) : `${x}/${y}`; };
const xer = (l) => l.map((x) => `x = ${x}`).join(" og ");
const tall = (verdier, ekstra = {}) => (verdier.length ? { type: "tall", verdier, ...(verdier.length > 1 ? { flere: true } : {}), ...ekstra } : { type: "tall", verdier: [], ingen: true, kanIngen: true });

/**
 * Fasiten. Asymptotene og a, b, d er tallpar. Oppgaver med flere svar er «deler»: delene finnes med ordene
 * (nullpunkt, y-aksen, loddrett, vannrett, skrå, f(x)). Definisjonsmengden står i svaret, men rettes ikke.
 */
export function fasitFor(o) {
  if (o.variant === "asymptoter") return { type: "par", navn: ["x", "y"], verdier: [o.p, o.a / o.c], tekst: `x = ${o.p}, y = ${brokTekst(o.a, o.c)}` };
  if (o.variant === "fraGrafen") return { type: "par", navn: ["a", "b", "d"], verdier: [o.a, o.b, o.d], tekst: `a = ${o.a}, b = ${o.b}, d = ${o.d}` };
  const nullp = (l) => ({ navn: l.length === 1 ? "Nullpunktet" : "Nullpunktene", ord: ["nullpunkt"], fasit: tall(l) });
  const loddrett = (l) => ({ navn: "Loddrett asymptote", ord: ["loddrett"], fasit: tall(l) });
  const vannrett = (y) => ({ navn: "Vannrett asymptote", ord: ["vannrett"], fasit: tall([y]) });
  if (o.variant === "nullpunkt") {
    if (o.p === 0) return { type: "tall", verdier: [o.n], tekst: `x = ${o.n}` };
    return { type: "deler", hjelp: "Skriv for eksempel: nullpunkt x = 5, skjærer y-aksen i (0, 5).",
      deler: [nullp([o.n]), { navn: "Skjæringen med y-aksen", ord: ["y-aksen", "skjær"], fasit: { type: "vektor", punkt: true, verdier: [0, o.b / o.d] } }],
      tekst: `nullpunkt x = ${o.n}, skjærer y-aksen i (0, ${brokTekst(o.b, o.d)})` };
  }
  if (o.variant === "andregrad") return { type: "deler", hjelp: "Skriv for eksempel: nullpunkter x = -5 og x = 0, loddrette asymptoter x = 1 og x = 3, vannrett asymptote y = 2.",
    deler: [nullp(o.tellerRotter), loddrett(o.nevnerRotter), vannrett(o.vannrett)],
    tekst: `nullpunkter ${xer(o.tellerRotter)}, loddrette asymptoter ${o.nevnerRotter.length ? xer(o.nevnerRotter) : "ingen"}, vannrett asymptote y = ${o.vannrett}` };
  if (o.variant === "omskriv") return { type: "deler", hjelp: "Skriv for eksempel: f(x) = 1 - 1/x, loddrett x = 0, vannrett y = 1.",
    deler: [{ navn: "Uttrykket", ord: ["f(x)"], fasit: { type: "uttrykk", f: (v) => o.a + o.k / (v.x - o.p), form: "kvotientRest" } }, loddrett([o.p]), vannrett(o.a)],
    tekst: `f(x) = ${o.a} ${o.k < 0 ? "-" : "+"} ${Math.abs(o.k)}/(${o.p === 0 ? "x" : `x ${o.p < 0 ? "+" : "-"} ${Math.abs(o.p)}`}), loddrett x = ${o.p}, vannrett y = ${o.a}` };
  if (o.variant === "skra") return { type: "deler", hjelp: "Skriv for eksempel: skrå y = x + 1, loddrett x = 0.",
    deler: [{ navn: "Skrå asymptote", ord: ["skrå", "skra"], fasit: { type: "uttrykk", f: (v) => v.x + o.m, form: "utvidet" } }, loddrett([o.p])],
    tekst: `skrå y = x${o.m === 0 ? "" : ` ${o.m < 0 ? "-" : "+"} ${Math.abs(o.m)}`}, loddrett x = ${o.p}` };
  return null;
}

export default {
  id: "rasjonale-funksjoner",
  tittel: "Rasjonale funksjoner",
  beskrivelse: "Asymptoter, definisjonsmengde og nullpunkter til rasjonale funksjoner på formen (ax + b)/(cx + d), også med andregradsuttrykk. Omskriving til h + k/(x − p) i R1.",
  fag: ["1T", "R1"],
  tema: ["funksjoner"],
  ressurser: ["rasjonale-funksjoner", "polynomdivisjon"],
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["asymptoter", "nullpunkt", "andregrad", "omskriv"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    return { tekst: oppgavetekst(o), svar: svar(o), losning: losning(o), plass: o.variant === "asymptoter" ? 2 : o.variant === "andregrad" ? 4 : 3, data: o };
  },
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [];
    // Feilsvarene lages med svar() fra en kopi av oppgaven med feil tall, så de får samme form som det riktige svaret
    // Asymptotene og a, b, d har tallpar som fasit, så nøkkelen er tallparet. De andre variantene sammenlignes som tekst.
    const parNokkel = (x) => (o.variant === "asymptoter" ? `par:${x.p};${Math.round((x.a / x.c) * 1e9) / 1e9}` : o.variant === "fraGrafen" ? `par:${x.a};${x.b};${x.d}` : null);
    const legg = (endring, hva, steg) => {
      const svarTekst = svar({ ...o, ...endring });
      // Svar med flere deler får en egen fasit for feilsvaret, så feilen kjennes igjen når eleven skriver den
      const ny = parNokkel(o) ? null : fasitFor({ ...o, ...endring });
      // Gir feilen det samme svaret i delene som rettes (for eksempel bare en annen definisjonsmengde), er den ikke med som egen fasit
      const som = ny && ny.tekst !== fasitFor(o).tekst ? ny : null;
      if (svarTekst !== svar(o)) ut.push({ svar: svarTekst, hva, steg: [...steg, svarTekst], nokkel: parNokkel({ ...o, ...endring }) || "s:" + svarTekst.replace(/\s/g, ""), ...(som ? { som } : {}) });
    };
    const f = `$f(x) = ${o.ftex}$`;
    switch (o.variant) {
      case "asymptoter":
        if (o.p !== 0) legg({ p: -o.p }, `Fortegnsfeil. Nevneren er null når $x = ${o.p}$.`, [f]);
        if (o.c !== 1) legg({ c: 1 }, "Glemte tallet foran $x$ i nevneren. Den vannrette asymptoten er $y = \\dfrac{a}{c}$.", [f]);
        legg({ a: o.c, c: o.a }, "Delte i feil rekkefølge. Den vannrette asymptoten er $y = \\dfrac{a}{c}$, tallet foran $x$ i telleren delt på tallet i nevneren.", [f]);
        break;
      case "nullpunkt":
        if (o.n !== 0) legg({ n: -o.n }, "Fortegnsfeil i nullpunktet. Telleren er null når $x = " + o.n + "$.", [f]);
        if (o.b !== 0 && o.p !== 0) legg({ b: o.d, d: o.b }, "Delte i feil rekkefølge. Skjæringen med $y$-aksen er $f(0) = \\dfrac{b}{d}$.", [f]);
        if (o.p !== 0) legg({ p: -o.p, d: -o.d }, "Fortegnsfeil i definisjonsmengden. Nevneren er null når $x = " + o.p + "$.", [f]);
        break;
      case "omskriv":
        legg({ k: -o.k }, "Fortegnsfeil i resten.", [f]);
        if (o.p !== 0) legg({ p: -o.p }, "Fortegnsfeil i nevneren.", [f]);
        if (o.k !== o.a) legg({ a: o.k, k: o.a }, "Byttet $h$ og $k$. $h$ er kvotienten, og $k$ er resten.", [f]);
        break;
      case "fraGrafen": {
        // d med feil fortegn, og b regnet ut fra punktet med den feile d
        legg({ d: o.p, b: o.y1 * (o.x1 + o.p) - o.a * o.x1 }, `Fortegnsfeil i nevneren. Asymptoten $x = ${o.p}$ gir $x + d = 0$, altså $d = ${-o.p}$.`, [`$d = ${o.p}$`]);
        legg({ b: o.y1 }, "Brukte $y$-verdien i punktet som $b$. Sett inn punktet og løs for $b$.", [`$b = ${o.y1}$`]);
        break;
      }
      case "skra":
        if (o.p !== 0) legg({ m: o.m - 2 * o.p, p: -o.p }, `Delte med $x ${o.p < 0 ? "-" : "+"} ${Math.abs(o.p)}$. Fortegnsfeil: den loddrette asymptoten er $x = ${o.p}$.`, [f]);
        if (o.m !== 0) legg({ m: 0 }, "Tok bare med $x$ fra polynomdivisjonen. Den skrå asymptoten er hele kvotienten.", [f]);
        if (o.p !== 0) legg({ p: -o.p }, "Fortegnsfeil i den loddrette asymptoten.", [f]);
        break;
      case "andregrad":
        if (o.nevnerRotter.length) legg({ nevnerRotter: o.tellerRotter.length === 2 ? o.tellerRotter : o.nevnerRotter, tellerRotter: o.tellerRotter.length === 2 ? o.nevnerRotter : o.tellerRotter }, "Byttet teller og nevner. Nullpunktene er der telleren er null, og asymptotene der nevneren er null.", [f]);
        legg({ vannrett: o.form === "lineaer" ? o.a : 0 }, o.form === "lineaer" ? "Telleren har lavere grad enn nevneren, så den vannrette asymptoten er $y = 0$." : "Telleren og nevneren har samme grad, så den vannrette asymptoten er forholdet mellom tallene foran $x^2$.", [f]);
        if (o.nevnerRotter.length) legg({ nevnerRotter: o.nevnerRotter.map((x) => -x).sort((u, v) => u - v) }, "Fortegnsfeil i nullpunktene til nevneren.", [f]);
        break;
    }
    return ut;
  },
  kontroller: (oppgave) => kontroller(oppgave.data),
  /** Fasit for asymptotene (x = p, y = a/c) og for a, b og d. De andre variantene har flere svar i én oppgave. */
  fasit: ({ data: o }) => fasitFor(o),
};
