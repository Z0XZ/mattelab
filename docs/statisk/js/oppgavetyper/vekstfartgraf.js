// Oppgavetype: gjennomsnittlig og momentan vekstfart fra en graf i en praktisk situasjon (1T).
// Grafen er en andregradsfunksjon A(x − h)² + k. Sekanten eller tangenten er tegnet, og punktene
// eleven trenger, er markert med koordinater. Svarene har enhet og tolkes i situasjonen.

import { tex, texDes, nesten } from "./hjelp.js";

const avr6 = (x) => String(Math.round(x * 1e6) / 1e6);

const VARIANTER = [
  { verdi: "gjennomsnittlig", tekst: "Gjennomsnittlig vekstfart fra en sekant" },
  { verdi: "momentan", tekst: "Momentan vekstfart fra en tangent" },
  { verdi: "tangentlikning", tekst: "Likningen til tangenten" },
  { verdi: "null", tekst: "Når er vekstfarten null?" },
];

// Situasjonene. A, h og k velges så alle punktene som markeres, har hele tall.
const SITUASJONER = {
  temperatur: {
    akser: ["t", "T"], fn: "T", xmax: 12, bunn: 4, steg: [2, 5], rute: [1, 1], topp: true,
    lag: (r) => ({ A: r.velg([-0.25, -0.5]), h: r.velg([6, 7, 8]), k: r.heltall(16, 24) }),
    tekst: "Grafen viser temperaturen $T(t)$ i °C en dag i juni, der $t$ er antall timer etter kl. 06.00.",
    enhet: "°C per time", fraTil: (a, b) => `fra kl. ${String(6 + a).padStart(2, "0")}.00 til kl. ${String(6 + b).padStart(2, "0")}.00`,
    tolk: (s) => `temperaturen ${s > 0 ? "stiger" : "synker"} med ${des(Math.abs(s))} °C per time`,
    null: (h) => `Da er temperaturen høyest, kl. ${String(6 + h).padStart(2, "0")}.00.`,
    beskriv: "temperaturen T i grader målt mot tiden t i timer",
  },
  besokende: {
    akser: ["t", "B"], fn: "B", xmax: 10, steg: [1, 200], rute: [1, 100], topp: true,
    lag: (r) => ({ A: r.velg([-20, -40]), h: r.velg([4, 5]), k: r.velg([800, 1000, 1200]) }),
    tekst: "Grafen viser hvor mange besøkende $B(t)$ det er i en fornøyelsespark $t$ timer etter at parken åpnet.",
    enhet: "besøkende per time", fraTil: (a, b) => `fra ${a} til ${b} timer etter åpning`,
    tolk: (s) => `antallet besøkende ${s > 0 ? "øker" : "synker"} med ${des(Math.abs(s))} per time`,
    null: (h) => `Da er det flest besøkende i parken, ${h} timer etter åpning.`,
    beskriv: "antall besøkende B målt mot tiden t i timer",
  },
  basseng: {
    akser: ["t", "V"], fn: "V", xmax: 10, steg: [2, 500], rute: [1, 250], topp: false,
    lag: (r) => ({ A: r.velg([20, 30, 40]), h: 10, k: 0 }),
    tekst: "Et basseng tømmes. Grafen viser hvor mange liter vann $V(t)$ det er i bassenget $t$ minutter etter at tømmingen startet.",
    enhet: "liter per minutt", fraTil: (a, b) => `fra ${a} til ${b} minutter etter at tømmingen startet`,
    tolk: (s) => `vannmengden ${s > 0 ? "øker" : "synker"} med ${des(Math.abs(s))} liter per minutt`,
    beskriv: "vannmengden V i liter målt mot tiden t i minutter",
  },
};

/** Tall med komma i vanlig tekst. */
const des = (x) => String(Math.round(x * 100) / 100).replace(".", ",").replace("-", "−");
/** Tall i TeX: helt tall, eller med én eller to desimaler. */
const texT = (x) => (Number.isInteger(x) ? String(x) : texDes(x, Number.isInteger(x * 10) ? 1 : 2));

export function lagOppgave(variant, r) {
  const o = { variant };
  o.sit = variant === "null" ? r.velg(["temperatur", "besokende"]) : r.velg(Object.keys(SITUASJONER));
  const S = SITUASJONER[o.sit];
  // Nye parametre til grafen holder seg over bunnen i begge ender (4 °C for temperaturen)
  do {
    Object.assign(o, S.lag(r));
    o.f = (x) => o.A * (x - o.h) ** 2 + o.k;
  } while (Math.min(o.f(0), o.f(S.xmax)) < (S.bunn || 0));
  o.ok = (x) => Number.isInteger(o.f(x)) && o.f(x) >= 0;
  if (variant === "gjennomsnittlig") {
    do { o.x1 = r.heltall(0, S.xmax - 3); o.x2 = o.x1 + r.heltall(3, 6); }
    while (o.x2 > S.xmax || !o.ok(o.x1) || !o.ok(o.x2) || !Number.isInteger(((o.f(o.x2) - o.f(o.x1)) / (o.x2 - o.x1)) * 10) || o.f(o.x2) === o.f(o.x1));
    o.y1 = o.f(o.x1); o.y2 = o.f(o.x2);
    o.s = (o.y2 - o.y1) / (o.x2 - o.x1);
  } else if (variant === "momentan" || variant === "tangentlikning") {
    // Tangenten i x0, og ett punkt til på tangenten med hele tall
    let n = 0;
    do {
      o.x0 = r.heltall(1, S.xmax - 1); o.d = r.velg([-4, -3, 3, 4]);
      o.x2 = o.x0 + o.d;
      o.s = 2 * o.A * (o.x0 - o.h);
      o.y0 = o.f(o.x0); o.y2 = o.y0 + o.s * o.d;
      n++;
    } while (n < 500 && (o.s === 0 || o.x2 < 0 || o.x2 > S.xmax || !o.ok(o.x0) || !Number.isInteger(o.y2) || o.y2 < 0 || o.y2 > Math.max(o.k, o.f(0), o.f(S.xmax)) * 1.1
      || !Number.isInteger(o.s * 10) || (variant === "tangentlikning" && !Number.isInteger((o.y0 - o.s * o.x0) * 10))));
    o.b = o.y0 - o.s * o.x0;
  }
  return o;
}

export function figur(o) {
  const S = SITUASJONER[o.sit];
  const ymax = Math.max(o.k, o.f(0), o.f(S.xmax));
  const g = {
    type: "graf", vindu: [-0.6, S.xmax + 0.8, -ymax * 0.06, ymax * 1.18], steg: S.steg, rute: S.rute, akser: S.akser,
    kurver: [{ f: o.f, navn: S.fn, fra: 0, til: S.xmax }],
  };
  const start = `Grafen viser ${S.beskriv}, for t fra 0 til ${S.xmax}.`;
  if (o.variant === "gjennomsnittlig") {
    g.punkter = [[o.x1, o.y1], [o.x2, o.y2]].map(([x, y]) => ({ x, y, tekst: `(${x}, ${y})` }));
    g.streker = [{ fra: [o.x1, o.y1], til: [o.x2, o.y2] }];
    g.beskrivelse = `${start} Punktene (${o.x1}, ${o.y1}) og (${o.x2}, ${o.y2}) på grafen er markert og forbundet med en stiplet linje.`;
  } else if (o.variant === "momentan" || o.variant === "tangentlikning") {
    const t = (x) => o.y0 + o.s * (x - o.x0);
    const lo = Math.max(-0.4, Math.min(o.x0, o.x2) - 1.5), hi = Math.min(S.xmax + 0.6, Math.max(o.x0, o.x2) + 1.5);
    g.kurver.push({ f: t, fra: lo, til: hi, stil: 2 });
    g.punkter = [{ x: o.x0, y: o.y0, tekst: `(${o.x0}, ${o.y0})` }, { x: o.x2, y: o.y2, tekst: `(${o.x2}, ${o.y2})` }];
    g.beskrivelse = `${start} Tangenten i punktet (${o.x0}, ${o.y0}) er tegnet stiplet, og den går også gjennom (${o.x2}, ${o.y2}). Begge punktene er markert.`;
  } else {
    g.beskrivelse = `${start} Grafen har et toppunkt i t = ${o.h}.`;
  }
  return g;
}

export function tekster(o) {
  const S = SITUASJONER[o.sit];
  const fn = S.fn;
  if (o.variant === "gjennomsnittlig") {
    return {
      tekst: `${S.tekst} Finn den gjennomsnittlige vekstfarten fra $t = ${o.x1}$ til $t = ${o.x2}$. Hva forteller svaret?`,
      svar: `$${texT(o.s)}$ ${S.enhet}. Det betyr at ${S.tolk(o.s)} i gjennomsnitt ${S.fraTil(o.x1, o.x2)}.`,
      losning: [
        `Punktene er $(${o.x1}, ${o.y1})$ og $(${o.x2}, ${o.y2})$.`,
        tex(`\\dfrac{\\Delta ${fn}}{\\Delta t} = \\dfrac{${o.y2} - ${o.y1 < 0 ? `(${o.y1})` : o.y1}}{${o.x2} - ${o.x1}} = \\dfrac{${o.y2 - o.y1}}{${o.x2 - o.x1}} = ${texT(o.s)}`),
        `Den gjennomsnittlige vekstfarten er $${texT(o.s)}$ ${S.enhet}.`,
      ],
    };
  }
  if (o.variant === "momentan" || o.variant === "tangentlikning") {
    const stign = tex(`a = \\dfrac{${o.y2} - ${o.y0}}{${o.x2} - ${o.x0 < 0 ? `(${o.x0})` : o.x0}} = \\dfrac{${o.y2 - o.y0}}{${o.x2 - o.x0}} = ${texT(o.s)}`);
    if (o.variant === "momentan") {
      return {
        tekst: `${S.tekst} Tangenten i $t = ${o.x0}$ er tegnet. Finn den momentane vekstfarten når $t = ${o.x0}$. Hva forteller svaret?`,
        svar: `$${fn}'(${o.x0}) = ${texT(o.s)}$ ${S.enhet}. Det betyr at ${S.tolk(o.s)} akkurat da.`,
        losning: [`Den momentane vekstfarten er stigningstallet til tangenten. Tangenten går gjennom $(${o.x0}, ${o.y0})$ og $(${o.x2}, ${o.y2})$.`, stign, `$${fn}'(${o.x0}) = ${texT(o.s)}$ ${S.enhet}.`],
      };
    }
    const b = o.b;
    return {
      tekst: `${S.tekst} Tangenten i $t = ${o.x0}$ er tegnet. Tangenten har likningen $y = at + b$. Finn $a$ og $b$.`,
      svar: `$a = ${texT(o.s)}$ og $b = ${texT(b)}$, så tangenten er $y = ${texT(o.s)}t ${b < 0 ? "-" : "+"} ${texT(Math.abs(b))}$.`,
      losning: [`Tangenten går gjennom $(${o.x0}, ${o.y0})$ og $(${o.x2}, ${o.y2})$.`, stign, tex(`b = ${o.y0} - ${o.s < 0 ? `(${texT(o.s)})` : texT(o.s)} \\cdot ${o.x0} = ${texT(b)}`), tex(`y = ${texT(o.s)}t ${b < 0 ? "-" : "+"} ${texT(Math.abs(b))}`)],
    };
  }
  return {
    tekst: `${S.tekst} Når er den momentane vekstfarten lik null? Hva betyr det i situasjonen?`,
    svar: `Når $t = ${o.h}$. ${S.null(o.h)}`,
    losning: [`Vekstfarten er null der tangenten er vannrett, altså i toppunktet.`, `Toppunktet er i $t = ${o.h}$. ${S.null(o.h)}`],
  };
}

export default {
  id: "vekstfartgraf",
  figurer: true, // alle oppgavene har figur
  tittel: "Vekstfart fra graf",
  beskrivelse: "Finn gjennomsnittlig vekstfart fra en sekant og momentan vekstfart fra en tangent i praktiske situasjoner, med enhet og tolkning.",
  fag: ["1T"],
  tema: ["derivasjon"],
  ressurser: ["sekant-tangent", "vekstfart-og-den-deriverte", "fra-vekstfart-til-den-deriverte"],
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["gjennomsnittlig", "momentan", "tangentlikning", "null"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    return { ...tekster(o), figur: figur(o), plass: 3, data: o };
  },
  sprint: false,
  fasit({ data: o }) {
    if (o.variant === "tangentlikning") return { type: "par", navn: ["a", "b"], verdier: [o.s, o.b], tekst: `a = ${o.s}, b = ${o.b}` };
    if (o.variant === "null") return { type: "tall", verdier: [o.h], tekst: String(o.h) };
    return { type: "tall", verdier: [o.s], tekst: String(o.s) };
  },
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [], S = SITUASJONER[o.sit], fn = S.fn;
    const legg = (svar, hva, steg, nokkel) => ut.push({ svar, hva, steg: [...steg, svar], nokkel });
    if (o.variant === "gjennomsnittlig") {
      const fart = (s, hva, steg) => { if (Number.isFinite(s)) legg(`$${texT(s)}$ ${S.enhet}. Det betyr at ${S.tolk(s)} i gjennomsnitt ${S.fraTil(o.x1, o.x2)}.`, hva, steg, `t:${avr6(s)}`); };
      const dy = o.y2 - o.y1, dx = o.x2 - o.x1;
      if (Math.abs(dx / dy) >= 0.1) fart(Math.round((dx / dy) * 100) / 100, `Delte endringen i $t$ på endringen i $${fn}$.`, [`$\\dfrac{${dx}}{${dy}}$`]);
      fart(dy, "Delte ikke på hvor lang tid det gikk.", [`$${o.y2} - ${o.y1 < 0 ? `(${o.y1})` : o.y1} = ${dy}$`]);
      fart(-o.s, "Trakk fra i feil rekkefølge, og fikk feil fortegn.", [`$\\dfrac{${o.y1} - ${o.y2}}{${dx}}$`]);
    } else if (o.variant === "momentan") {
      const fart = (s, hva, steg) => { if (Number.isFinite(s)) legg(`$${fn}'(${o.x0}) = ${texT(s)}$ ${S.enhet}. Det betyr at ${S.tolk(s)} akkurat da.`, hva, steg, `t:${avr6(s)}`); };
      fart(o.y0, `Brukte funksjonsverdien. Den momentane vekstfarten er stigningstallet til tangenten.`, [`$${fn}(${o.x0}) = ${o.y0}$`]);
      if (Math.abs((o.x2 - o.x0) / (o.y2 - o.y0)) >= 0.1) fart(Math.round(((o.x2 - o.x0) / (o.y2 - o.y0)) * 100) / 100, `Delte endringen i $t$ på endringen i $${fn}$.`, [`$\\dfrac{${o.x2 - o.x0}}{${o.y2 - o.y0}}$`]);
      fart(-o.s, "Fortegnsfeil i stigningstallet.", [`$\\dfrac{${o.y0} - ${o.y2}}{${o.x2 - o.x0}}$`]);
    } else if (o.variant === "tangentlikning") {
      const par = (a, b, hva, steg) => legg(`$a = ${texT(a)}$ og $b = ${texT(b)}$, så tangenten er $y = ${texT(a)}t ${b < 0 ? "-" : "+"} ${texT(Math.abs(b))}$.`, hva, steg, `par:${avr6(a)};${avr6(b)}`);
      par(o.s, o.y0, "Brukte $y$-verdien i punktet som $b$. $b$ er der tangenten skjærer $y$-aksen.", [`$b = ${o.y0}$`]);
      par(o.s, o.y0 + o.s * o.x0, "Fortegnsfeil da du regnet ut $b$. $b = y_0 - a \\cdot t_0$.", [`$b = ${o.y0} + ${texT(o.s)} \\cdot ${o.x0}$`]);
      par(o.y0, o.y0 - o.y0 * o.x0, "Brukte funksjonsverdien som stigningstall.", [`$a = ${o.y0}$`]);
    } else {
      if (o.k !== o.h) legg(`Når $t = ${texT(o.k)}$. ${S.null(o.k)}`, "Svarte med den største verdien. Spørsmålet er når, altså $t$-verdien.", [`Toppunktet er $(${o.h}, ${texT(o.k)})$.`], `t:${avr6(o.k)}`);
      legg(`Når $t = 0$. ${S.null(0)}`, "Trodde vekstfarten er null der grafen starter. Vekstfarten er null der tangenten er vannrett.", ["Grafen starter i $t = 0$."], "t:0");
    }
    return ut;
  },
  kontroller(oppgave) {
    const o = oppgave.data, fig = oppgave.figur, feil = [];
    const [x0, x1, y0, y1] = fig.vindu;
    for (const p of fig.punkter || []) {
      if (!(p.x > x0 && p.x < x1 && p.y > y0 && p.y < y1)) feil.push("et punkt er utenfor figuren");
      if (!Number.isInteger(p.y) || !Number.isInteger(p.x)) feil.push("et markert punkt har ikke hele tall");
    }
    const h = 1e-6, der = (x) => (o.f(x + h) - o.f(x - h)) / (2 * h);
    if (o.variant === "gjennomsnittlig" && !nesten(o.s, (o.f(o.x2) - o.f(o.x1)) / (o.x2 - o.x1))) feil.push("vekstfarten stemmer ikke");
    if (o.variant === "momentan" || o.variant === "tangentlikning") {
      if (!nesten(der(o.x0), o.s, 1e-5)) feil.push("tangenten har feil stigningstall");
      if (!nesten(o.y0 + o.s * (o.x2 - o.x0), o.y2)) feil.push("det andre punktet ligger ikke på tangenten");
      if (o.s === 0) feil.push("tangenten er vannrett");
      if (!nesten(o.b + o.s * o.x0, o.y0)) feil.push("b stemmer ikke");
    }
    if (o.variant === "null" && !(Math.abs(der(o.h)) < 1e-5 && o.A < 0)) feil.push("vekstfarten er ikke null i toppunktet");
    if (o.f(0) < 0 || o.f(SITUASJONER[o.sit].xmax) < 0) feil.push("grafen går under null");
    return feil;
  },
};
