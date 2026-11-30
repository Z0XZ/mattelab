// Oppgavetype: rasjonale funksjoner.
//
// Varianter:
//   asymptoter  – finn loddrett og vannrett asymptote til f(x) = (ax + b)/(cx + d)
//   nullpunkt   – definisjonsmengde, nullpunkt og skjæring med y-aksen
//   omskriv     – skriv f(x) = (ax + b)/(x + d) som h + k/(x − p)
//   fraGrafen   – finn a, b og d i (ax + b)/(x + d) fra asymptotene og et punkt
//   skra        – skrå asymptote til (x² + Bx + C)/(x − p) med polynomdivisjon
//
// Oppgavene lages baklengs: Vi velger asymptotene og nullpunktet først og regner ut koeffisientene.
// Da går svarene opp, og fasiten er riktig per konstruksjon. kontroller() sjekker den numerisk.
// Tekstene er vanlig tekst med formler i $…$. Visningen tegner formlene.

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

/** Kort svar til fasiten. */
export function svar(o) {
  switch (o.variant) {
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
  { verdi: "omskriv", tekst: "Skriv om til h + k/(x − p)" },
  { verdi: "fraGrafen", tekst: "Finn uttrykket fra asymptotene og et punkt" },
  { verdi: "skra", tekst: "Skrå asymptote med polynomdivisjon" },
];

export default {
  id: "rasjonale-funksjoner",
  tittel: "Rasjonale funksjoner",
  beskrivelse: "Asymptoter, definisjonsmengde, nullpunkt og omskriving av rasjonale funksjoner.",
  fag: ["1T", "R1"],
  tema: ["funksjoner"],
  ressurser: ["rasjonale-funksjoner", "polynomdivisjon"],
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["asymptoter", "nullpunkt", "omskriv"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    return { tekst: oppgavetekst(o), svar: svar(o), losning: losning(o), plass: o.variant === "asymptoter" ? 2 : 3, data: o };
  },
  kontroller: (oppgave) => kontroller(oppgave.data),
};
