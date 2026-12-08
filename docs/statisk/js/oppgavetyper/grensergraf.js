// Oppgavetype: grenseverdier og kontinuitet fra en graf (R1).
// En delt funksjon med et skjøtepunkt i x = a. Venstre del ender i (a, yL), høyre del starter i (a, yR),
// og f(a) er yL, yR, et annet tall eller ikke definert. Fylt punkt er med, åpen ring er ikke med.

import { tex, nesten, nokkelTall } from "./hjelp.js";

const VARIANTER = [
  { verdi: "venstre", tekst: "Grenseverdi fra venstre" },
  { verdi: "hoyre", tekst: "Grenseverdi fra høyre" },
  { verdi: "grense", tekst: "Finnes grenseverdien?" },
  { verdi: "verdi", tekst: "Funksjonsverdien f(a)" },
  { verdi: "kontinuerlig", tekst: "Er f kontinuerlig?" },
];

// Hvordan grafen ser ut i x = a
const TILFELLER = ["hopp", "hopp", "hull", "hullMedPunkt", "kontinuerlig"];

export function lagOppgave(variant, r) {
  const o = { variant };
  o.a = r.heltall(-2, 2);
  o.tilfelle = r.velg(TILFELLER);
  o.yL = r.heltall(-3, 4);
  do o.yR = r.heltall(-3, 4); while (o.tilfelle === "hopp" && o.yR === o.yL);
  if (o.tilfelle !== "hopp") o.yR = o.yL;
  // Verdien i a: null betyr ikke definert
  if (o.tilfelle === "hopp") o.fa = r.velg([o.yL, o.yR]);
  else if (o.tilfelle === "hull") o.fa = null;
  else if (o.tilfelle === "hullMedPunkt") { do o.fa = r.heltall(-3, 4); while (o.fa === o.yL); }
  else o.fa = o.yL;
  // Venstre del: rett linje. Høyre del: parabel eller rett linje.
  o.mL = r.velg([-1, 1, 2, -2, 0.5, -0.5]);
  o.mR = r.velg([-1, 1, 0.5, -0.5]);
  o.qR = r.velg([0, 0.25, -0.25]);
  o.L = (x) => o.yL + o.mL * (x - o.a);
  o.R = (x) => o.yR + o.mR * (x - o.a) + o.qR * (x - o.a) ** 2;
  o.grense = o.yL === o.yR ? o.yL : null;
  o.kont = o.grense !== null && o.fa === o.grense;
  return o;
}

export function figur(o) {
  const punkter = [];
  // Endene av delene: fylt når punktet er f(a), ellers åpen ring
  punkter.push({ x: o.a, y: o.yL, apen: o.fa !== o.yL });
  if (o.yR !== o.yL) punkter.push({ x: o.a, y: o.yR, apen: o.fa !== o.yR });
  if (o.fa !== null && o.fa !== o.yL && o.fa !== o.yR) punkter.push({ x: o.a, y: o.fa });
  const ys = [o.yL, o.yR, o.fa ?? o.yL, o.L(o.a - 4), o.R(o.a + 4)].map((y) => Math.max(-7, Math.min(7, y)));
  const vindu = [o.a - 4, o.a + 4, Math.min(-2, ...ys.map(Math.floor)) - 1, Math.max(2, ...ys.map(Math.ceil)) + 1];
  const om = (p) => `(${o.a}, ${p.y}) ${p.apen ? "som åpen ring" : "som fylt punkt"}`;
  return {
    type: "graf", vindu, steg: [1, 1],
    // Delene stopper litt før x = a, så ringene ikke dekkes av streken
    kurver: [{ f: o.L, navn: "f", til: o.a - 0.06 }, { f: o.R, fra: o.a + 0.06, stil: 1 }],
    punkter,
    beskrivelse: `Grafen til en delt funksjon f. Den venstre delen er en rett linje som ender i (${o.a}, ${o.yL}). Den høyre delen starter i (${o.a}, ${o.yR}). I x = ${o.a} er ${punkter.map(om).join(", og ")} tegnet.`,
  };
}

const ingenEller = (v) => (v === null ? "eksisterer ikke" : `$${v}$`);

export function tekster(o) {
  const a = o.a;
  const forklar = `Fra venstre går grafen mot $y = ${o.yL}$, og fra høyre mot $y = ${o.yR}$.`;
  const punkt = o.fa === null ? `Det er ingen fylte punkter i $x = ${a}$, så $f(${a})$ er ikke definert.` : `Det fylte punktet i $x = ${a}$ er $(${a}, ${o.fa})$, så $f(${a}) = ${o.fa}$.`;
  switch (o.variant) {
    case "venstre": return {
      tekst: `Figuren viser grafen til $f$. Finn $\\lim\\limits_{x \\to ${a}^-} f(x)$.`,
      svar: tex(`\\lim\\limits_{x \\to ${a}^-} f(x) = ${o.yL}`), losning: [`Fra venstre går grafen mot $y = ${o.yL}$. Det spiller ingen rolle om punktet er fylt eller åpent.`],
    };
    case "hoyre": return {
      tekst: `Figuren viser grafen til $f$. Finn $\\lim\\limits_{x \\to ${a}^+} f(x)$.`,
      svar: tex(`\\lim\\limits_{x \\to ${a}^+} f(x) = ${o.yR}`), losning: [`Fra høyre går grafen mot $y = ${o.yR}$. Det spiller ingen rolle om punktet er fylt eller åpent.`],
    };
    case "grense": return {
      tekst: `Figuren viser grafen til $f$. Finn $\\lim\\limits_{x \\to ${a}} f(x)$, om den finnes.`,
      svar: o.grense === null ? "Grenseverdien eksisterer ikke." : tex(`\\lim\\limits_{x \\to ${a}} f(x) = ${o.grense}`),
      losning: [forklar, o.grense === null ? "Grenseverdiene fra venstre og høyre er ulike, så grenseverdien eksisterer ikke." : `Grenseverdiene fra venstre og høyre er like, så grenseverdien er $${o.grense}$. Verdien $f(${a})$ spiller ingen rolle.`],
    };
    case "verdi": return {
      tekst: `Figuren viser grafen til $f$. Finn $f(${a})$, om den er definert.`,
      svar: o.fa === null ? `$f(${a})$ er ikke definert.` : tex(`f(${a}) = ${o.fa}`),
      losning: [punkt, "En åpen ring betyr at punktet ikke er med."],
    };
    default: return {
      tekst: `Figuren viser grafen til $f$. Er $f$ kontinuerlig i $x = ${a}$? Begrunn svaret.`,
      svar: o.kont ? `Ja. Grenseverdien er ${ingenEller(o.grense)}, og den er lik $f(${a})$.` : `Nei. ${o.grense === null ? "Grenseverdien eksisterer ikke." : o.fa === null ? `$f(${a})$ er ikke definert.` : `Grenseverdien er $${o.grense}$, men $f(${a}) = ${o.fa}$.`}`,
      losning: [forklar, punkt, `$f$ er kontinuerlig i $x = ${a}$ bare når grenseverdien finnes og er lik $f(${a})$.`, o.kont ? "Det stemmer her, så $f$ er kontinuerlig." : "Det stemmer ikke her, så $f$ er ikke kontinuerlig."],
    };
  }
}

export default {
  id: "grensergraf",
  figurer: true, // alle oppgavene har figur
  tittel: "Grenser og kontinuitet fra graf",
  beskrivelse: "Les grenseverdier fra venstre og høyre, f(a) og kontinuitet av en graf med hopp, hull og fylte og åpne punkter.",
  fag: ["R1"],
  tema: ["grenseverdier"],
  ressurser: ["kontinuitet"],
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["venstre", "hoyre", "grense", "kontinuerlig"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    return { ...tekster(o), figur: figur(o), plass: o.variant === "kontinuerlig" ? 3 : 2, data: o };
  },
  sprint: ["venstre", "hoyre", "grense", "verdi"],
  fasit({ data: o }) {
    if (o.variant === "venstre") return { type: "tall", verdier: [o.yL], tekst: String(o.yL) };
    if (o.variant === "hoyre") return { type: "tall", verdier: [o.yR], tekst: String(o.yR) };
    if (o.variant === "grense") return o.grense === null ? { type: "tall", verdier: [], ingen: true, kanIngen: true, tekst: "ingen" } : { type: "tall", verdier: [o.grense], kanIngen: true, tekst: String(o.grense) };
    if (o.variant === "verdi") return o.fa === null ? { type: "tall", verdier: [], ingen: true, kanIngen: true, tekst: "ingen" } : { type: "tall", verdier: [o.fa], kanIngen: true, tekst: String(o.fa) };
    return null;
  },
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [], a = o.a;
    const legg = (svar, hva, nokkel) => ut.push({ svar, hva, steg: [`Fra venstre går grafen mot $y = ${o.yL}$, og fra høyre mot $y = ${o.yR}$.`, svar], nokkel });
    const lim = (side, v) => tex(`\\lim\\limits_{x \\to ${a}${side}} f(x) = ${v}`);
    if (o.variant === "venstre" || o.variant === "hoyre") {
      const [side, rett, annen, ord] = o.variant === "venstre" ? ["^-", o.yL, o.yR, "venstre"] : ["^+", o.yR, o.yL, "høyre"];
      if (annen !== rett) legg(lim(side, annen), `Brukte grenseverdien fra ${ord === "venstre" ? "høyre" : "venstre"}. Følg grafen inn mot $x = ${a}$ fra ${ord}.`, nokkelTall([annen]));
      if (o.fa !== null && o.fa !== rett) legg(lim(side, o.fa), `Brukte funksjonsverdien $f(${a})$. Grenseverdien er hva grafen nærmer seg, ikke hva den er i punktet.`, nokkelTall([o.fa]));
      if (a !== rett) legg(lim(side, a), `Leste av $x$-verdien. Grenseverdien er $y$-verdien grafen nærmer seg.`, nokkelTall([a]));
      if (rett !== 0) legg(lim(side, -rett), "Fortegnsfeil da du leste av.", nokkelTall([-rett]));
    } else if (o.variant === "kontinuerlig") {
      const t = (svar, hva) => legg(svar, hva, "s:" + svar.replace(/\s/g, ""));
      if (o.kont) t("Nei. Grenseverdien eksisterer ikke.", `Grafen nærmer seg $${o.grense}$ fra begge sider, så grenseverdien finnes, og den er lik $f(${a})$.`);
      else if (o.grense === null) t(`Ja. Grenseverdien er $${o.fa}$, og den er lik $f(${a})$.`, "Brukte bare grenseverdien fra én side. Grenseverdiene fra venstre og høyre er ulike.");
      else if (o.fa === null) t(`Ja. Grenseverdien er $${o.grense}$, og den er lik $f(${a})$.`, `Det er ingen fylte punkter i $x = ${a}$, så $f(${a})$ er ikke definert.`);
      else t(`Ja. Grenseverdien er $${o.grense}$, og $f(${a})$ er definert.`, "Både grenseverdien og funksjonsverdien finnes, men de må også være like.");
    } else if (o.variant === "grense") {
      if (o.grense === null) {
        legg(lim("", o.yL), "Brukte bare grenseverdien fra venstre. Når grenseverdiene fra venstre og høyre er ulike, finnes ikke grenseverdien.", nokkelTall([o.yL]));
        if (o.fa !== null) legg(lim("", o.fa), `Brukte funksjonsverdien $f(${a})$. Grenseverdien er hva grafen nærmer seg.`, nokkelTall([o.fa]));
      } else {
        legg("Grenseverdien eksisterer ikke.", `Trodde at ${o.fa === null ? "hullet" : "punktet"} i $x = ${a}$ betyr at grenseverdien mangler. Grafen nærmer seg det samme tallet fra begge sider.`, "ingen");
        if (o.fa !== null && o.fa !== o.grense) legg(lim("", o.fa), `Brukte funksjonsverdien $f(${a})$. Grenseverdien er hva grafen nærmer seg, ikke hva den er i punktet.`, nokkelTall([o.fa]));
      }
    } else if (o.variant === "verdi") {
      const verdi = (v) => tex(`f(${a}) = ${v}`);
      if (o.fa === null) legg(verdi(o.yL), "Brukte den åpne ringen. En åpen ring betyr at punktet ikke er med.", nokkelTall([o.yL]));
      else {
        legg(`$f(${a})$ er ikke definert.`, "Trodde at funksjonen ikke er definert fordi grafen har et brudd. Det fylte punktet er funksjonsverdien.", "ingen");
        for (const v of [...new Set([o.yL, o.yR])]) if (v !== o.fa) legg(verdi(v), "Brukte en åpen ring. Det er det fylte punktet som er funksjonsverdien.", nokkelTall([v]));
      }
    }
    return ut;
  },
  kontroller(oppgave) {
    const o = oppgave.data, fig = oppgave.figur, feil = [];
    const h = 1e-7;
    if (!nesten(o.L(o.a - h), o.yL, 1e-5) || !nesten(o.R(o.a + h), o.yR, 1e-5)) feil.push("delene ender ikke i punktene");
    // Akkurat ett fylt punkt i x = a når f(a) er definert, ellers ingen
    const fylte = fig.punkter.filter((p) => !p.apen);
    if (o.fa === null ? fylte.length !== 0 : fylte.length !== 1 || fylte[0].y !== o.fa) feil.push("de fylte punktene stemmer ikke med f(a)");
    if (o.tilfelle === "hopp" && o.yL === o.yR) feil.push("hoppet har ingen høyde");
    if (o.kont !== (o.yL === o.yR && o.fa === o.yL)) feil.push("kontinuiteten stemmer ikke");
    const [, , y0, y1] = fig.vindu;
    if (fig.punkter.some((p) => p.y <= y0 || p.y >= y1)) feil.push("et punkt er utenfor figuren");
    return feil;
  },
};
