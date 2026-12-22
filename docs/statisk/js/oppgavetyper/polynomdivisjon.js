// Oppgavetype: polynomdivisjon.
// Del med (x − a), med og uten rest, og faktoriser et tredjegradspolynom når ett nullpunkt er gitt.
// Oppgavene lages baklengs: Vi velger kvotienten og resten først.

import { tex, texPoly, faktor, gang, fraRotter, verdi, ikkeNull, ulike, likeFunksjoner, nokkelUttrykk } from "./hjelp.js";

const VARIANTER = [
  { verdi: "andregrad", tekst: "Andregradspolynom, uten rest" },
  { verdi: "utenRest", tekst: "Tredjegradspolynom, uten rest" },
  { verdi: "medRest", tekst: "Med rest" },
  { verdi: "faktoriser", tekst: "Faktoriser når ett nullpunkt er gitt" },
];

export function lagOppgave(variant, r) {
  const o = { variant };
  if (variant === "faktoriser") {
    o.rotter = ulike(r, -5, 5, 3).sort((u, v) => u - v);
    o.gitt = r.velg(o.rotter);
    o.p = fraRotter(1, o.rotter);
    o.svarTex = o.rotter.map((t) => faktor(t)).join("");
    const rest = o.rotter.filter((t) => t !== o.gitt);
    o.losning = [
      `$P(${o.gitt}) = 0$, så $${faktor(o.gitt)}$ er en faktor.`,
      `$(${texPoly(o.p)}) : ${faktor(o.gitt)} = ${texPoly(fraRotter(1, rest))}$`,
      `$${texPoly(fraRotter(1, rest))} = ${rest.map((t) => faktor(t)).join("")}$, så $P(x) = ${o.svarTex}$.`,
    ];
    return o;
  }
  o.a = ikkeNull(r, -4, 4);
  o.kvotient = variant === "andregrad" ? [r.heltall(-6, 6), 1] : [r.heltall(-6, 6), r.heltall(-6, 6), 1];
  o.rest = variant === "medRest" ? ikkeNull(r, -9, 9) : 0;
  o.p = gang(o.kvotient, [-o.a, 1]);
  o.p[0] += o.rest;
  const q = texPoly(o.kvotient);
  o.svarTex = o.rest === 0 ? q : `${q} ${o.rest < 0 ? "-" : "+"} \\dfrac{${Math.abs(o.rest)}}{${texPoly([-o.a, 1])}}`;
  o.uttrykk = `(${texPoly(o.p)}) : (${texPoly([-o.a, 1])})`;
  o.losning = [`$${o.uttrykk} = ${q}$` + (o.rest ? ` med rest $${o.rest}$.` : "."), `Kontroll: $(${q})(${texPoly([-o.a, 1])})${o.rest ? ` ${o.rest < 0 ? "-" : "+"} ${Math.abs(o.rest)}` : ""} = ${texPoly(o.p)}$`];
  return o;
}

export default {
  id: "polynomdivisjon",
  tittel: "Polynomdivisjon",
  beskrivelse: "Del polynomer med (x − a), med og uten rest, og faktoriser tredjegradspolynomer.",
  fag: ["1T"],
  tema: ["algebra", "funksjoner"],
  ressurser: ["polynomdivisjon", "rasjonale-funksjoner-og-polynomdivisjon"],
  samles: true,
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["andregrad", "utenRest", "medRest"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    if (o.variant === "faktoriser") {
      return {
        tekst: `Vis at $x = ${o.gitt}$ er et nullpunkt for $P(x) = ${texPoly(o.p)}$. Faktoriser $P(x)$ så langt som mulig.`,
        svar: tex(`P(x) = ${o.svarTex}`), losning: o.losning, plass: 4, data: o,
      };
    }
    return {
      instruks: "Utfør polynomdivisjonen.", tekst: `Utfør polynomdivisjonen $${o.uttrykk}$.`, kort: tex(o.uttrykk),
      svar: tex(o.svarTex), losning: o.losning, plass: 3, data: o,
    };
  },
  sprint: ["andregrad"],
  fasit({ data: o }) {
    if (o.variant === "faktoriser") return { type: "uttrykk", f: (v) => verdi(o.p, v.x), form: "lineaer", formMelding: "Uttrykket er likt, men kan faktoriseres mer. Skriv det som et produkt av faktorer som (x - 1).", tekst: o.rotter.map((t) => faktor(t)).join("") };
    if (o.variant === "medRest") return { type: "uttrykk", f: (v) => verdi(o.p, v.x) / (v.x - o.a), form: "kvotientRest", formMelding: "Uttrykket er likt, men skriv det som kvotienten pluss resten delt på divisoren.", tekst: `${texPoly(o.kvotient)} ${o.rest < 0 ? "-" : "+"} ${Math.abs(o.rest)}/(${texPoly([-o.a, 1])})` };
    return { type: "uttrykk", f: (v) => verdi(o.kvotient, v.x), form: "utvidet", tekst: texPoly(o.kvotient) };
  },
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [], a = o.a, p = o.p, n = p.length - 1;
    if (o.variant === "faktoriser") {
      const P = (rotter) => tex(`P(x) = ${rotter.map((t) => faktor(t)).join("")}`);
      const leggF = (rotter, hva) => ut.push({ svar: P(rotter), hva, steg: [P(rotter)], nokkel: nokkelUttrykk((x) => rotter.reduce((s, t) => s * (x - t), 1)) });
      leggF(o.rotter.map((t) => -t), "Fortegnsfeil i faktorene. Nullpunktet $x = r$ gir faktoren $(x - r)$.");
      leggF(o.rotter.map((t) => (t === o.gitt ? -t : t)), `Fortegnsfeil i faktoren fra $x = ${o.gitt}$. Den er $${faktor(o.gitt)}$.`);
      return ut;
    }
    if (o.variant === "medRest") {
      // Kvotient og rest som i svaret: q + rest/(x − a)
      const brok = (q, rest, s) => tex(`${texPoly(q)} ${rest < 0 ? "-" : "+"} \\dfrac{${Math.abs(rest)}}{${texPoly([-s, 1])}}`);
      const leggR = (q, rest, s, hva) => ut.push({ svar: brok(q, rest, s), hva, steg: [tex(`${o.uttrykk} = ${texPoly(q)}`), `Resten er $${rest}$.`, brok(q, rest, s)], nokkel: nokkelUttrykk((x) => verdi(q, x) + rest / (x - s)) });
      leggR(o.kvotient, -o.rest, a, "Fortegnsfeil i resten.");
      const delMed = (s) => { const k = [p[n]]; for (let i = n - 1; i >= 1; i--) k.unshift(p[i] + s * k[0]); return [k, p[0] + s * k[0]]; };
      const [q2, r2] = delMed(-a);
      if (a !== 0) leggR(q2, r2, -a, `Delte med $${texPoly([a, 1])}$. Fortegnsfeil: divisoren er $${texPoly([-a, 1])}$.`);
      ut.push({ svar: tex(texPoly(o.kvotient)), hva: "Glemte resten. Divisjonen går ikke opp, så resten må være med.", steg: [tex(`${o.uttrykk} = ${texPoly(o.kvotient)}`)], nokkel: nokkelUttrykk((x) => verdi(o.kvotient, x)) });
      return ut;
    }
    // Syntetisk divisjon med tallet s: kvotienten (uten resten)
    const del = (s) => { const k = [p[n]]; for (let i = n - 1; i >= 1; i--) k.unshift(p[i] + s * k[0]); return k; };
    const legg = (k, hva) => { if (k.some((c, i) => c !== o.kvotient[i])) ut.push({ svar: tex(texPoly(k)), hva, steg: [tex(`${o.uttrykk} = ${texPoly(k)}`)], nokkel: nokkelUttrykk((x) => verdi(k, x)) }); };
    legg(del(-a), `Delte med $(x ${a < 0 ? "-" : "+"} ${Math.abs(a)})$. Fortegnsfeil: nullpunktet til $x ${a < 0 ? "+" : "-"} ${Math.abs(a)}$ er $${a}$.`);
    legg(p.slice(1), "Tok med koeffisientene uten å trekke fra. Hvert steg er: gang tilbake, trekk fra, og ta ned neste ledd.");
    return ut;
  },
  kontroller({ data: o }) {
    if (o.variant === "faktoriser") {
      return verdi(o.p, o.gitt) === 0 && likeFunksjoner((x) => verdi(o.p, x), (x) => o.rotter.reduce((s, t) => s * (x - t), 1)) ? [] : ["faktoriseringen stemmer ikke"];
    }
    const f = (x) => verdi(o.p, x) / (x - o.a), g = (x) => verdi(o.kvotient, x) + o.rest / (x - o.a);
    return likeFunksjoner(f, g) ? [] : ["divisjonen stemmer ikke"];
  },
};
