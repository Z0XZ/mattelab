// Oppgavetype: tredjegradslikninger og polynomulikheter (1T).
// Løs P(x) = 0 når ett nullpunkt er gitt (polynomdivisjon) eller må finnes ved å prøve, og løs P(x) > 0 med fortegnsskjema,
// på faktorisert form eller på standardform med ett nullpunkt gitt. Nullpunktene er tre ulike hele tall.

import { tex, texPoly, faktor, fraRotter, ulike, nokkelTall } from "./hjelp.js";
import { intervallNokkel } from "../sprint/retting.js";
import { losningsmengde, ulikhetTekst, ulikhetTex } from "./hjelp-fortegn.js";

const VARIANTER = [
  { verdi: "likningGitt", tekst: "Tredjegradslikning, ett nullpunkt gitt" },
  { verdi: "likning", tekst: "Tredjegradslikning, prøv deg fram" },
  { verdi: "ulikhetFakt", tekst: "Ulikhet på faktorisert form" },
  { verdi: "ulikhet", tekst: "Ulikhet på standardform, ett nullpunkt gitt" },
];
const OP = [">", ">=", "<", "<="];
const OPTEX = { ">": ">", ">=": "\\geq", "<": "<", "<=": "\\leq" };

export function lagOppgave(variant, r) {
  const o = { variant };
  o.rotter = ulike(r, -4, 4, 3).sort((u, v) => u - v);
  // «Prøv deg fram»: minst ett nullpunkt er −2, −1, 1 eller 2, så det er lett å finne
  if (variant === "likning") while (!o.rotter.some((t) => Math.abs(t) === 1 || Math.abs(t) === 2)) o.rotter = ulike(r, -4, 4, 3).sort((u, v) => u - v);
  o.p = fraRotter(1, o.rotter);
  o.gitt = r.velg(o.rotter);
  o.op = r.velg(OP);
  if (variant.startsWith("ulikhet")) o.losning = losningsmengde(o.rotter, o.op);
  return o;
}

export function tekster(o) {
  const P = texPoly(o.p), rest = o.rotter.filter((t) => t !== o.gitt);
  const kvotient = texPoly(fraRotter(1, rest));
  if (o.variant === "likningGitt" || o.variant === "likning") {
    const gitt = o.variant === "likningGitt";
    return {
      tekst: gitt ? `$x = ${o.gitt}$ er en løsning av likningen $${P} = 0$. Finn de andre løsningene.` : `Løs likningen $${P} = 0$. Prøv deg fram for å finne én løsning først.`,
      instruks: gitt ? undefined : "Løs likningen.", kort: gitt ? undefined : tex(`${P} = 0`),
      svar: gitt ? `$x = ${rest[0]}$ og $x = ${rest[1]}$` : `$x = ${o.rotter[0]}$, $x = ${o.rotter[1]}$ og $x = ${o.rotter[2]}$`,
      losning: [gitt ? `$x = ${o.gitt}$ er en løsning, så $${faktor(o.gitt)}$ er en faktor.` : `Prøv små tall: $P(${o.gitt}) = 0$, så $${faktor(o.gitt)}$ er en faktor.`,
        `Polynomdivisjon: $(${P}) : ${faktor(o.gitt)} = ${kvotient}$.`, `$${kvotient} = ${rest.map((t) => faktor(t)).join("")} = 0$ gir $x = ${rest[0]}$ og $x = ${rest[1]}$.`,
        gitt ? `De andre løsningene er $x = ${rest[0]}$ og $x = ${rest[1]}$.` : `Løsningene er $x = ${o.rotter[0]}$, $x = ${o.rotter[1]}$ og $x = ${o.rotter[2]}$.`], plass: 4,
    };
  }
  const fakt = o.rotter.map((t) => faktor(t)).join("");
  const venstre = o.variant === "ulikhetFakt" ? fakt : P;
  const skjema = `Fortegnsskjema med nullpunktene $${o.rotter.join(", ")}$: uttrykket er positivt for $x > ${o.rotter[2]}$ og skifter fortegn i hvert nullpunkt.`;
  return {
    tekst: o.variant === "ulikhetFakt" ? `Løs ulikheten $${fakt} ${OPTEX[o.op]} 0$.` : `$x = ${o.gitt}$ er et nullpunkt for $P(x) = ${P}$. Løs ulikheten $P(x) ${OPTEX[o.op]} 0$.`,
    instruks: o.variant === "ulikhetFakt" ? "Løs ulikheten." : undefined, kort: o.variant === "ulikhetFakt" ? tex(`${fakt} ${OPTEX[o.op]} 0`) : undefined,
    svar: tex(ulikhetTex(o.losning)),
    losning: [...(o.variant === "ulikhet" ? [`Polynomdivisjon med $${faktor(o.gitt)}$ og faktorisering gir $${venstre} = ${fakt}$.`] : []), skjema, `Løsningen er $${ulikhetTex(o.losning)}$.`], plass: 4,
  };
}

export default {
  id: "polynomlikninger",
  tittel: "Polynomlikninger og -ulikheter",
  beskrivelse: "Løs tredjegradslikninger med polynomdivisjon, og løs polynomulikheter med fortegnsskjema.",
  fag: ["1T"],
  tema: ["likninger", "algebra"],
  ressurser: ["polynomdivisjon", "polynomfunksjoner"],
  samles: true,
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["likningGitt", "likning", "ulikhetFakt", "ulikhet"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    const t = tekster(o);
    for (const k of Object.keys(t)) if (t[k] === undefined) delete t[k];
    return { ...t, data: o };
  },
  fasit({ data: o }) {
    // Spørsmålet er «de andre løsningene». Den som er gitt, kan være med i svaret, men må ikke.
    if (o.variant === "likningGitt") { const rest = o.rotter.filter((t) => t !== o.gitt); return { type: "tall", verdier: rest, valgfri: [o.gitt], flere: true, tekst: rest.map((t) => `x = ${t}`).join(" og ") }; }
    if (o.variant === "likning") return { type: "tall", verdier: o.rotter, flere: true, tekst: o.rotter.map((t) => `x = ${t}`).join(", ") };
    return { type: "ulikhet", intervaller: o.losning, tekst: ulikhetTekst(o.losning) };
  },
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [];
    if (o.variant.startsWith("likning")) {
      const tall = (v, hva, steg) => ut.push({ svar: v.map((t) => `$x = ${t}$`).join(", "), hva, steg: steg.map(tex), nokkel: nokkelTall(v) });
      const rest = o.rotter.filter((t) => t !== o.gitt);
      const gitt = o.variant === "likningGitt", alle = gitt ? rest : o.rotter, sortert = (l) => [...l].sort((a, b) => a - b), motsatt = sortert(alle.map((t) => -t));
      if (gitt) tall([rest[1]], `Fant bare én av løsningene. Andregradslikningen har også løsningen $x = ${rest[0]}$.`, [`${texPoly(fraRotter(1, rest))} = 0`, `x = ${rest[1]}`]);
      else tall(rest, `Glemte løsningen $x = ${o.gitt}$, som du fant ved å prøve deg fram.`, [`${texPoly(fraRotter(1, rest))} = 0`]);
      // Er løsningene symmetriske (−2 og 2), gir fortegnsfeilen det riktige svaret
      if (motsatt.join() !== sortert(alle).join()) tall(motsatt, "Fortegnsfeil. Faktoren $(x - r)$ gir løsningen $x = r$.", [alle.map((t) => faktor(-t)).join("") + " = 0"]);
      if (o.p[0] !== 0 && !o.rotter.includes(-o.p[0]) && !o.rotter.includes(o.p[0])) tall([o.p[0]], "Konstantleddet er ikke en løsning. Prøv tall som går opp i konstantleddet.", [`x = ${o.p[0]}`]);
      return ut;
    }
    const ul = (liste, hva, steg) => { if (liste.length && intervallNokkel(liste) !== intervallNokkel(o.losning)) ut.push({ svar: tex(ulikhetTex(liste)), hva, steg: steg.map(tex), nokkel: intervallNokkel(liste) }); };
    const motsatt = { ">": "<", ">=": "<=", "<": ">", "<=": ">=" }[o.op];
    ul(losningsmengde(o.rotter, motsatt), "Valgte områdene med feil fortegn. Sjekk fortegnet helt til høyre: der er uttrykket positivt.", [`\\text{Fortegnet byttet}`]);
    // Behandlet det som en andregradsulikhet med de to ytterste nullpunktene
    const to = losningsmengde([o.rotter[0], o.rotter[2]], o.op);
    ul(to, "Glemte nullpunktet i midten. Fortegnet skifter i alle tre nullpunktene.", [`\\text{Brukte bare } x = ${o.rotter[0]} \\text{ og } x = ${o.rotter[2]}`]);
    const streng = { ">": ">=", ">=": ">", "<": "<=", "<=": "<" }[o.op];
    ul(losningsmengde(o.rotter, streng), o.op.length === 2 ? "Glemte nullpunktene. Med $\\geq$ eller $\\leq$ er de med i løsningen." : "Tok med nullpunktene. Med $>$ eller $<$ er de ikke med.", [`\\text{Feil om endepunktene er med}`]);
    return ut;
  },
  kontroller({ data: o }) {
    const feil = [], P = (x) => o.p.reduce((s, c, i) => s + c * x ** i, 0);
    for (const t of o.rotter) if (P(t) !== 0) feil.push("et nullpunkt stemmer ikke");
    if (o.losning) {
      for (const x of [-10, -4.5, -3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5, 4.5, 10, ...o.rotter]) {
        const v = P(x), skal = o.op === ">" ? v > 0 : o.op === ">=" ? v >= 0 : o.op === "<" ? v < 0 : v <= 0;
        const er = o.losning.some((i) => (x > i.lo || (x === i.lo && i.loMed)) && (x < i.hi || (x === i.hi && i.hiMed)));
        if (skal !== er) { feil.push(`løsningsmengden stemmer ikke i x = ${x}`); break; }
      }
    }
    return feil;
  },
};
