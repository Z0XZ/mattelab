// Oppgavetype: gi et eksempel.
// Elevene lager selv en funksjon med gitte egenskaper, for eksempel en andregradsfunksjon med bunnpunkt
// i (2, −1). Mange svar er riktige, så svaret rettes etter egenskapene (fasit av typen «egenskap», se
// sprint/retting.js), ikke mot ett fasitsvar. En elev som svarer feil, får vite hvilket krav som ikke holder.

import { koef, pm, faktor, texPoly, ikkeNull, ulike, nesten } from "./hjelp.js";

const VARIANTER = [
  { verdi: "bunnpunkt", tekst: "Andregradsfunksjon med bunnpunkt" },
  { verdi: "toppunkt", tekst: "Andregradsfunksjon med toppunkt" },
  { verdi: "nullpunkter", tekst: "Andregradsfunksjon med nullpunkter" },
  { verdi: "linje", tekst: "Lineær funksjon gjennom et punkt" },
  { verdi: "eksponentiell", tekst: "Eksponentialfunksjon som vokser eller avtar" },
  { verdi: "tredjegrad", tekst: "Tredjegradsfunksjon med nullpunkter" },
  { verdi: "derivert", tekst: "Funksjonsverdi og derivert i et punkt" },
  { verdi: "asymptoter", tekst: "Rasjonal funksjon med asymptoter" },
];

/** (x − r) i elevskrift, til eksempelsvaret i fasiten: (x - 2), (x + 3), x. */
const fx = (r) => (r === 0 ? "x" : `(x ${r < 0 ? "+" : "-"} ${Math.abs(r)})`);
const pmA = (q) => (q === 0 ? "" : ` ${q < 0 ? "-" : "+"} ${Math.abs(q)}`);
const tall = (x) => String(Math.round(x * 1000) / 1000).replace("-", "−").replace(".", ",");

// Krav som rettingen sjekker. g er elevens funksjon. Hvert krav har en melding når det ikke holder.
// Meldingene er vanlig tekst uten formler, fordi elevsiden og sprinten viser dem som tekst.
const lik = (a, b) => Number.isFinite(a) && nesten(a, b, 1e-6) || Math.abs(a - b) < 1e-7;
const diff = (g, n) => { let v = [0, 1, 2, 3, 4, 5].map(g); for (let k = 0; k < n; k++) v = v.slice(1).map((y, i) => y - v[i]); return v; };
const null_ = (v) => v.every((y) => Math.abs(y) < 1e-6 * (1 + Math.abs(y)));
const grad = (n, navn) => ({
  tekst: navn,
  sjekk: (g) => null_(diff(g, n + 1)) && !null_(diff(g, n)),
  melding: () => `Funksjonen er ikke en ${navn}.`,
});
const verdiKrav = (x, y) => ({ tekst: `f(${x}) = ${y}`, sjekk: (g) => lik(g(x), y), melding: (g) => `f(${tall(x)}) er ${tall(g(x))}, ikke ${tall(y)}.` });
const derivert = (g, x) => (g(x + 1e-5) - g(x - 1e-5)) / 2e-5;

export function lagOppgave(variant, r) {
  const o = { variant };
  if (variant === "bunnpunkt" || variant === "toppunkt") {
    const p = r.heltall(-4, 4), q = r.heltall(-5, 5), s = variant === "bunnpunkt" ? 1 : -1;
    o.tekst = `Lag en andregradsfunksjon med ${variant} i $(${p}, ${q})$.`;
    o.eksempel = `${s < 0 ? "-" : ""}${fx(p)}^2${pmA(q)}`;
    o.eksempelTex = `f(x) = ${s < 0 ? "-" : ""}${faktor(p)}^2${pm(q)}`;
    o.alle = `Alle funksjoner $a${faktor(p)}^2${pm(q)}$ med $a ${s > 0 ? ">" : "<"} 0$ er riktige.`;
    o.krav = { p, q, s };
  } else if (variant === "nullpunkter") {
    const [r1, r2] = ulike(r, -5, 5, 2).sort((u, v) => u - v);
    o.tekst = `Lag en andregradsfunksjon med nullpunktene $x = ${r1}$ og $x = ${r2}$.`;
    o.eksempel = `${fx(r1)}${fx(r2)}`;
    o.eksempelTex = `f(x) = ${faktor(r1)}${faktor(r2)}`;
    o.alle = `Alle funksjoner $a${faktor(r1)}${faktor(r2)}$ med $a \\neq 0$ er riktige.`;
    o.krav = { rotter: [r1, r2] };
  } else if (variant === "tredjegrad") {
    const rotter = ulike(r, -4, 4, 3).sort((u, v) => u - v);
    o.tekst = `Lag en tredjegradsfunksjon med nullpunktene $x = ${rotter[0]}$, $x = ${rotter[1]}$ og $x = ${rotter[2]}$.`;
    o.eksempel = rotter.map(fx).join("");
    o.eksempelTex = `f(x) = ${rotter.map((x) => faktor(x)).join("")}`;
    o.alle = `Alle funksjoner $a${rotter.map((x) => faktor(x)).join("")}$ med $a \\neq 0$ er riktige.`;
    o.krav = { rotter };
  } else if (variant === "linje") {
    const x0 = r.heltall(-4, 4), y0 = r.heltall(-5, 5), stiger = r.tall() < 0.5, a = stiger ? r.heltall(1, 3) : -r.heltall(1, 3);
    o.tekst = `Lag en lineær funksjon som går gjennom $(${x0}, ${y0})$ og ${stiger ? "stiger" : "synker"}.`;
    o.eksempel = `${a}x${pmA(y0 - a * x0)}`;
    o.eksempelTex = `f(x) = ${koef(a)}x${pm(y0 - a * x0)}`;
    o.alle = `Alle funksjoner $f(x) = a${faktor(x0)}${pm(y0)}$ med $a ${stiger ? ">" : "<"} 0$ er riktige.`;
    o.krav = { x0, y0, stiger };
  } else if (variant === "eksponentiell") {
    const c = r.velg([2, 3, 4, 5, 10, 50, 100]), vokser = r.tall() < 0.5, b = vokser ? r.velg([2, 3]) : 0.5;
    o.tekst = `Lag en eksponentialfunksjon som går gjennom $(0, ${c})$ og ${vokser ? "vokser" : "avtar"}.`;
    o.eksempel = `${c}*${String(b)}^x`;
    o.eksempelTex = `f(x) = ${c} \\cdot ${String(b).replace(".", "{,}")}^x`;
    o.alle = `Alle funksjoner $f(x) = ${c} \\cdot b^x$ med ${vokser ? "$b > 1$" : "$0 < b < 1$"} er riktige.`;
    o.krav = { c, vokser };
  } else if (variant === "derivert") {
    const x0 = r.heltall(-3, 3), y0 = r.heltall(-5, 5), k = ikkeNull(r, -4, 4);
    o.tekst = `Lag en andregradsfunksjon $f$ der $f(${x0}) = ${y0}$ og $f'(${x0}) = ${k}$.`;
    // (x − x0)² + k(x − x0) + y0
    const p = [x0 * x0 - k * x0 + y0, -2 * x0 + k, 1];
    o.eksempel = texPoly(p).replace(/\^\{(\d+)\}/g, "^$1");
    o.eksempelTex = `f(x) = ${texPoly(p)}`;
    o.alle = `For eksempel er alle funksjoner $a${faktor(x0)}^2 ${k < 0 ? "-" : "+"} ${Math.abs(k)}${faktor(x0)}${pm(y0)}$ med $a \\neq 0$ riktige.`;
    o.krav = { x0, y0, k };
  } else {
    const p = ikkeNull(r, -4, 4), q = ikkeNull(r, -3, 3), t = ikkeNull(r, -3, 3);
    // (qx + (t − qp)) / (x − p) = q + t / (x − p)
    o.tekst = `Lag en rasjonal funksjon med loddrett asymptote $x = ${p}$ og vannrett asymptote $y = ${q}$.`;
    o.eksempel = `(${q}x${pmA(t - q * p)})/(x${pmA(-p)})`;
    o.eksempelTex = `f(x) = \\dfrac{${koef(q)}x${pm(t - q * p)}}{x${pm(-p)}}`;
    o.alle = `Alle funksjoner $f(x) = \\dfrac{${koef(q)}x + b}{x${pm(-p)}}$ med $b \\neq ${-q * p}$ er riktige.`;
    o.krav = { p, q };
  }
  return o;
}

/** Kravene til svaret, som funksjoner av elevens funksjon g. */
export function krav(o) {
  const k = o.krav;
  switch (o.variant) {
    case "bunnpunkt": case "toppunkt": return [
      grad(2, "andregradsfunksjon"),
      verdiKrav(k.p, k.q),
      { tekst: "symmetri", sjekk: (g) => lik(g(k.p - 1), g(k.p + 1)), melding: () => `Grafen er ikke symmetrisk om x = ${tall(k.p)}, så (${tall(k.p)}, ${tall(k.q)}) er ikke et ${o.variant}.` },
      { tekst: o.variant, sjekk: (g) => (g(k.p + 1) - g(k.p)) * k.s > 0, melding: () => `Punktet er et ${o.variant === "bunnpunkt" ? "toppunkt" : "bunnpunkt"}. Sjekk fortegnet foran x².` },
    ];
    case "nullpunkter": return [grad(2, "andregradsfunksjon"), ...k.rotter.map((x) => verdiKrav(x, 0))];
    case "tredjegrad": return [grad(3, "tredjegradsfunksjon"), ...k.rotter.map((x) => verdiKrav(x, 0))];
    case "linje": return [
      grad(1, "lineær funksjon"),
      verdiKrav(k.x0, k.y0),
      { tekst: k.stiger ? "stiger" : "synker", sjekk: (g) => (g(1) - g(0)) * (k.stiger ? 1 : -1) > 0, melding: () => `Linja ${k.stiger ? "synker" : "stiger"}. Sjekk fortegnet til stigningstallet.` },
    ];
    case "eksponentiell": return [
      { tekst: "eksponentiell", sjekk: (g) => { const v = [0, 1, 2, 3].map(g); return v.every((y) => y > 0) && lik(v[1] / v[0], v[2] / v[1]) && lik(v[2] / v[1], v[3] / v[2]) && !lik(v[1], v[0]); }, melding: () => "Funksjonen er ikke en eksponentialfunksjon c · bˣ." },
      verdiKrav(0, k.c),
      { tekst: k.vokser ? "vokser" : "avtar", sjekk: (g) => (g(1) - g(0)) * (k.vokser ? 1 : -1) > 0, melding: () => `Funksjonen ${k.vokser ? "avtar" : "vokser"}. Sjekk vekstfaktoren b.` },
    ];
    case "derivert": return [
      grad(2, "andregradsfunksjon"),
      verdiKrav(k.x0, k.y0),
      { tekst: `f'(${k.x0}) = ${k.k}`, sjekk: (g) => Math.abs(derivert(g, k.x0) - k.k) < 1e-4, melding: (g) => `f′(${tall(k.x0)}) er ${tall(derivert(g, k.x0))}, ikke ${tall(k.k)}.` },
    ];
    default: return [
      { tekst: `loddrett asymptote x = ${k.p}`, sjekk: (g) => [1e-6, -1e-6].every((h) => !Number.isFinite(g(k.p + h)) || Math.abs(g(k.p + h)) > 1e4), melding: () => `Funksjonen har ikke loddrett asymptote x = ${tall(k.p)}. Nevneren må være null når x = ${tall(k.p)}.` },
      { tekst: `vannrett asymptote y = ${k.q}`, sjekk: (g) => [1e7, -1e7].every((x) => Math.abs(g(x) - k.q) < 1e-4), melding: () => `Funksjonen har ikke vannrett asymptote y = ${tall(k.q)}. Se hva f(x) nærmer seg når x blir stor.` },
    ];
  }
}

export default {
  id: "gi-et-eksempel",
  tittel: "Gi et eksempel",
  beskrivelse: "Lag selv en funksjon med gitte egenskaper. Mange svar er riktige, og svaret rettes etter egenskapene.",
  fag: ["1T"],
  tema: ["funksjoner", "derivasjon"],
  apen: true,
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["bunnpunkt", "nullpunkter", "linje", "eksponentiell", "derivert", "asymptoter"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    return {
      instruks: "Gi et eksempel.",
      tekst: o.tekst,
      svar: `For eksempel $${o.eksempelTex}$. Mange svar er riktige.`,
      losning: [`For eksempel $${o.eksempelTex}$.`, o.alle],
      plass: 2,
      data: o,
    };
  },
  fasit: ({ data: o }) => ({ type: "egenskap", krav: krav(o), tekst: o.eksempel }),
  kontroller({ data: o }) {
    // Eksempelet oppfyller alle kravene. Prøv også et annet riktig svar og et feil svar.
    const feil = [];
    const k = o.krav;
    const eksempler = {
      bunnpunkt: [(x) => (x - k.p) ** 2 + k.q, (x) => 3 * (x - k.p) ** 2 + k.q], toppunkt: [(x) => -((x - k.p) ** 2) + k.q, (x) => -0.5 * (x - k.p) ** 2 + k.q],
      nullpunkter: [(x) => (x - k.rotter?.[0]) * (x - k.rotter?.[1]), (x) => -2 * (x - k.rotter?.[0]) * (x - k.rotter?.[1])],
      tredjegrad: [(x) => k.rotter?.reduce((p, rr) => p * (x - rr), 1), (x) => 0.5 * k.rotter?.reduce((p, rr) => p * (x - rr), 1)],
      linje: [(x) => (k.stiger ? 1 : -1) * (x - k.x0) + k.y0, (x) => (k.stiger ? 5 : -5) * (x - k.x0) + k.y0],
      eksponentiell: [(x) => k.c * (k.vokser ? 2 : 0.5) ** x, (x) => k.c * (k.vokser ? 1.1 : 0.9) ** x],
      derivert: [(x) => (x - k.x0) ** 2 + k.k * (x - k.x0) + k.y0, (x) => -3 * (x - k.x0) ** 2 + k.k * (x - k.x0) + k.y0],
      asymptoter: [(x) => k.q + 1 / (x - k.p), (x) => k.q - 4 / (x - k.p)],
    }[o.variant];
    const kr = krav(o);
    for (const g of eksempler) for (const c of kr) if (!c.sjekk(g)) feil.push(`riktig eksempel feiler på «${c.tekst}» (${o.variant})`);
    // Et feil svar: flytt funksjonen én opp
    const galt = (x) => eksempler[0](x) + 1;
    if (kr.every((c) => c.sjekk(galt)) && o.variant !== "asymptoter") feil.push(`feil svar godtas (${o.variant})`);
    if (o.variant === "asymptoter" && kr.every((c) => c.sjekk((x) => k.q + 1 + 1 / (x - k.p)))) feil.push("feil asymptote godtas");
    return feil;
  },
};
