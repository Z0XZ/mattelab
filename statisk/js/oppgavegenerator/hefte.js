// mattelab.no – fra oppsett til hefte.
//
// Et oppsett beskriver et hefte kort nok til å stå i en lenke:
//   { v: 1, tittel, ingress, visning: "arbeidsark", valg: { arbeidsark: {…}, lapper: {…} },
//     blokker: [{ type: "derivasjonsregler", innst: {…}, antall: 6, samlet: true, fro: 81723 }] }
// lagHefte() gjør oppsettet om til oppgaver. Samme oppsett gir alltid de samme oppgavene,
// fordi hver blokk har sitt eget frø. Ingenting her bruker siden (DOM), så fila kan testes alene.

import { lagTilfeldigFra } from "../tilfeldig.js";
import { TYPER, finnType } from "./typer.js";

export const VERSJON = 1;
export const MAKS_ANTALL = 30;
export const MAKS_BLOKKER = 20;

/** Et nytt frø. */
export const nyttFro = () => 1 + Math.floor(Math.random() * 999999);

/** Valgene i en flervalg-innstilling som passer for et fag. */
export function passerFag(def, fag) {
  return def.valg.filter((v) => !fag || !v.fag || v.fag.includes(fag)).map((v) => v.verdi);
}

/** Standardinnstillingene til en type. Med fag velges bare det som hører til faget, når det går. */
export function standardInnst(type, fag = "") {
  const ut = {};
  for (const d of type.innstillinger || []) {
    if (d.type === "flervalg") {
      const passer = passerFag(d, fag);
      const std = d.standard.filter((v) => passer.includes(v));
      ut[d.id] = std.length ? std : passer.length ? passer : [...d.standard];
    } else {
      ut[d.id] = d.standard;
    }
  }
  return ut;
}

/** Sjekk innstillingene mot skjemaet til typen. Ukjente eller ugyldige verdier blir standard. */
export function rensInnst(type, innst = {}) {
  const ut = {};
  for (const d of type.innstillinger || []) {
    const v = innst[d.id];
    const lovlige = (d.valg || []).map((x) => x.verdi);
    if (d.type === "flervalg") {
      const liste = Array.isArray(v) ? lovlige.filter((x) => v.includes(x)) : [];
      ut[d.id] = liste.length ? liste : [...d.standard];
    } else if (d.type === "valg") {
      ut[d.id] = lovlige.includes(v) ? v : d.standard;
    } else if (d.type === "avpaa") {
      ut[d.id] = typeof v === "boolean" ? v : d.standard;
    }
  }
  return ut;
}

const heltall = (x, min, maks, standard) => {
  const n = Math.round(Number(x));
  return Number.isFinite(n) ? Math.min(maks, Math.max(min, n)) : standard;
};

/** En ny blokk med en oppgavetype. */
export function nyBlokk(type, fag = "") {
  return { type: type.id, innst: standardInnst(type, fag), antall: type.felles || type.samles ? 6 : 4, samlet: !!(type.felles || type.samles), fro: nyttFro() };
}

/** Et tomt oppsett. */
export function tomtOppsett() {
  return { v: VERSJON, tittel: "Oppgaver", ingress: "", visning: "arbeidsark", valg: {}, blokker: [] };
}

/**
 * Sjekk et oppsett fra en lenke eller fra lagring. Ukjente oppgavetyper hoppes over,
 * og tall utenfor grensene flyttes inn. Gir alltid et gyldig oppsett.
 */
export function rensOppsett(raa, visninger = {}) {
  const ut = tomtOppsett();
  if (!raa || typeof raa !== "object") return ut;
  if (typeof raa.tittel === "string") ut.tittel = raa.tittel.slice(0, 120);
  if (typeof raa.ingress === "string") ut.ingress = raa.ingress.slice(0, 400);
  // Frø for aktiviteter som lager sitt eget innhold (fire representasjoner)
  if (raa.fro != null) ut.fro = heltall(raa.fro, 1, 2 ** 31 - 1, 1);
  if (typeof raa.visning === "string" && (raa.visning in visninger || !Object.keys(visninger).length)) ut.visning = raa.visning;
  if (raa.valg && typeof raa.valg === "object") {
    for (const [id, vis] of Object.entries(visninger)) {
      if (raa.valg[id]) ut.valg[id] = rensInnst(vis, raa.valg[id]);
    }
  }
  for (const b of Array.isArray(raa.blokker) ? raa.blokker.slice(0, MAKS_BLOKKER) : []) {
    const type = b && finnType(b.type);
    if (!type) continue;
    ut.blokker.push({
      type: type.id,
      innst: rensInnst(type, b.innst),
      antall: heltall(b.antall, 1, MAKS_ANTALL, 4),
      samlet: !!(type.felles || type.samles) && b.samlet !== false,
      fro: heltall(b.fro, 1, 2 ** 31 - 1, 1),
    });
  }
  return ut;
}

/**
 * Lag oppgavene. variant gir et annet sett med de samme innstillingene
 * (for eksempel én variant per exit-lapp). Variant 0 er oppsettet slik det er.
 * Gir { blokker: [{ ...blokk, typeDef, oppgaver: [...] }], antall }.
 */
export function lagHefte(oppsett, variant = 0) {
  let antall = 0;
  const blokker = oppsett.blokker.map((b) => {
    const typeDef = finnType(b.type);
    const r = lagTilfeldigFra(b.fro + variant * 7919);
    const sett = new Set();
    const oppgaver = [];
    for (let k = 0; k < b.antall; k++) {
      // Prøv noen ganger å unngå to like oppgaver i samme blokk
      let o, forsok = 0;
      do o = typeDef.lag(r, b.innst); while (sett.has(o.tekst) && ++forsok < 25);
      sett.add(o.tekst);
      oppgaver.push(o);
    }
    antall += oppgaver.length;
    return { ...b, typeDef, oppgaver };
  });
  return { blokker, antall };
}

/**
 * Et bestemt antall oppgaver med ulike svar, til tarsia og loop-kort, der to like svar ville gjort
 * puslespillet tvetydig. Oppgavene fordeles på blokkene etter antallet i hver blokk, og blandes.
 * passer(o, typeDef) sier om en oppgave kan brukes (for eksempel uten figur og med kort tekst).
 * nokkel(o, typeDef) gir svaret som tekst, eller en liste med tekster (for eksempel tallverdien og
 * skrivemåten). To oppgaver med en felles nøkkel kommer aldri med.
 * Gir { oppgaver: [{ o, typeDef }], ubrukte: [typeDef, …] } der ubrukte er typene som ikke ga
 * en eneste oppgave som passet. Gir færre oppgaver enn antall når det ikke finnes nok ulike svar.
 */
export function lagUlike(oppsett, variant, antall, { passer = () => true, nokkel = (o) => o.tekst } = {}) {
  const kilder = oppsett.blokker.map((b) => ({ b, typeDef: finnType(b.type), r: lagTilfeldigFra(b.fro + variant * 7919 + 104729), fikk: 0, tom: false }));
  const brukt = new Set(), ut = [];
  // Én ny oppgave fra blokken, eller null når mange forsøk på rad ikke gir noe nytt
  const trekk = (k) => {
    for (let i = 0; i < 40; i++) {
      const o = k.typeDef.lag(k.r, k.b.innst);
      if (!passer(o, k.typeDef)) continue;
      const n = [].concat(nokkel(o, k.typeDef) ?? []);
      if (!n.length || n.some((x) => brukt.has(x))) continue;
      n.forEach((x) => brukt.add(x));
      k.fikk++;
      ut.push({ o, typeDef: k.typeDef });
      return o;
    }
    k.tom = true;
    return null;
  };
  // Kvoter etter antallet i hver blokk (største rest), så fyll opp fra blokkene som fortsatt gir nye svar
  const sum = kilder.reduce((s, k) => s + k.b.antall, 0) || 1;
  const kvote = kilder.map((k) => Math.floor((antall * k.b.antall) / sum));
  const rest = kilder.map((k, i) => [(antall * k.b.antall) / sum - kvote[i], i]).sort((a, b) => b[0] - a[0]);
  for (let j = 0; j < antall - kvote.reduce((a, b) => a + b, 0); j++) kvote[rest[j % rest.length][1]]++;
  kilder.forEach((k, i) => { for (let j = 0; j < kvote[i] && trekk(k); j++); });
  let aktive = kilder.filter((k) => !k.tom);
  while (ut.length < antall && aktive.length) {
    for (const k of aktive) if (ut.length < antall) trekk(k);
    aktive = aktive.filter((k) => !k.tom);
  }
  // Bland, så oppgavetypene kommer om hverandre
  const r = lagTilfeldigFra(kilder.reduce((s, k) => s + k.b.fro, 0) + variant * 104723);
  for (let i = ut.length - 1; i > 0; i--) { const j = Math.floor(r.tall() * (i + 1)); [ut[i], ut[j]] = [ut[j], ut[i]]; }
  return { oppgaver: ut, ubrukte: kilder.filter((k) => !k.fikk).map((k) => k.typeDef) };
}

// ---------------------------------------------------------------- lenker

const tilB64 = (bytes) => {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const fraB64 = (tekst) => Uint8Array.from(atob(tekst.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

/** Oppsettet som tekst til adressefeltet (base64url av JSON). */
export function tilLenke(oppsett) {
  return tilB64(new TextEncoder().encode(JSON.stringify(oppsett)));
}

/** Motsatt av tilLenke. Gir null hvis teksten ikke kan leses. */
export function fraLenke(tekst) {
  try {
    return JSON.parse(new TextDecoder().decode(fraB64(tekst)));
  } catch (e) {
    return null;
  }
}

/**
 * Kortere lenke til elevene: JSON pakket med deflate og «z» foran (base64 av JSON begynner aldri med z).
 * Kortere lenke gir en QR-kode med færre ruter, som er lettere å skanne fra tavla.
 * Nettlesere uten CompressionStream får vanlig lenke.
 */
export async function tilKortLenke(oppsett) {
  if (typeof CompressionStream === "undefined") return tilLenke(oppsett);
  const strom = new Blob([JSON.stringify(oppsett)]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  return "z" + tilB64(new Uint8Array(await new Response(strom).arrayBuffer()));
}

/** Motsatt av tilKortLenke. Leser også vanlige lenker. Gir null hvis teksten ikke kan leses. */
export async function fraKortLenke(tekst) {
  if (!tekst || tekst[0] !== "z") return tekst ? fraLenke(tekst) : null;
  try {
    const strom = new Blob([fraB64(tekst.slice(1))]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return JSON.parse(await new Response(strom).text());
  } catch (e) {
    return null;
  }
}

export { TYPER, finnType };
