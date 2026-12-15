// mattelab.no – fremdriften i «Klar for 1T»: hva eleven har mestret, hva som anbefales nå, og koden til læreren.
// Ingenting her bruker siden, så fila kan testes alene. Fremdriften lagres bare i elevens nettleser.
//
// Fremdrift: { v: 2, kartlagt: [8 × 0–4], naa: [8 × 0–5], feil: [nøkkel …], feilTekst: { nøkkel: tekst },
//              test: null | { riktige, antall, dato }, ov: { "i.steg": [true/false …] }, dato }
// naa er stegene eleven har mestret nå (fra kartleggingen og øvingen). 5 betyr at sjekkpunktet for delen er bestått.
// En del er ferdig når sjekkpunktet er bestått, eller når kartleggingen viste alle fire stegene.

import { DELER } from "./kartlegging.js";

/** Rekkefølgen etter hva 1T bygger mest på. Tall og brøk kommer først hvis grunnlaget der mangler. */
const PRIORITET = ["gr-algebra", "gr-likninger", "gr-potenser", "gr-brok", "gr-funksjoner", "gr-prosent", "gr-geometri", "gr-tall"];
export const MESTRING = { av: 5, krav: 4 };   // 4 riktige av de 5 siste

export function nyFremdrift() {
  return { v: 2, kartlagt: DELER.map(() => 0), naa: DELER.map(() => 0), feil: [], feilTekst: {}, test: null, ov: {}, dato: null };
}

/** En kort, fast nøkkel for en typisk feil: teksten uten tall og formler, som hash. Samme misoppfatning gir samme nøkkel. */
export function feilNokkel(hva) {
  const t = String(hva).replace(/\$[^$]*\$/g, "$").replace(/\d+/g, "#").replace(/\s+/g, " ").trim();
  let h = 5381;
  for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return h.toString(36).slice(0, 5);
}

/** Ta inn en ferdig kartlegging (fra kartlegging.js). Mestring fra øvingen beholdes. */
export function fraKartlegging(f, k) {
  const ny = { ...f, kartlagt: [...k.mestret], naa: f.naa.map((n, i) => Math.max(n, k.mestret[i])), dato: k.slutt || Date.now(), feil: [], feilTekst: { ...f.feilTekst } };
  for (const x of k.feilsvar) {
    const n = `${x.del}${x.steg}${feilNokkel(x.hva)}`;
    if (!ny.feil.includes(n)) ny.feil.push(n);
    ny.feilTekst[n] = x.hva;
  }
  return ny;
}

export const ferdig = (f, i) => f.naa[i] >= 5 || f.kartlagt[i] >= 4;

/** Anbefalt nå: { i, steg, sjekk } der sjekk betyr at sjekkpunktet står for tur. null når alt er ferdig. */
export function anbefalt(f) {
  const rekke = [];
  if (f.naa[0] < 3) rekke.push(0);
  if (f.naa[1] < 2) rekke.push(1);
  for (const id of PRIORITET) rekke.push(DELER.findIndex((t) => t.id === id));
  for (const i of rekke) {
    if (ferdig(f, i)) continue;
    return f.naa[i] >= 4 ? { i, steg: 4, sjekk: true } : { i, steg: f.naa[i] + 1, sjekk: false };
  }
  return null;
}

/** Registrer et svar i øvingen på et steg. Gir { f, mestret } der mestret betyr at steget nettopp ble mestret. */
export function registrerOving(gammel, i, steg, riktig) {
  const n = `${i}.${steg}`;
  const liste = [...(gammel.ov[n] || []), !!riktig].slice(-MESTRING.av);
  const f = { ...gammel, ov: { ...gammel.ov, [n]: liste }, naa: [...gammel.naa] };
  const mestret = liste.filter(Boolean).length >= MESTRING.krav && f.naa[i] < steg;
  if (mestret) f.naa[i] = steg;
  return { f, mestret };
}

/** Sjekkpunktet for en del: fem oppgaver fra steg 2–4. Bestått med 4 av 5. */
export const SJEKKPUNKT = { steg: [2, 3, 4, 3, 4], krav: 4 };
export function bestaattSjekkpunkt(f, i) { const naa = [...f.naa]; naa[i] = 5; return { ...f, naa }; }

/** «Klar for 1T»-testen: steg 3 og 4 i hver del, 16 oppgaver. Bestått med 13 riktige. */
export const TEST = { oppgaver: DELER.flatMap((_, i) => [{ i, steg: 3 }, { i, steg: 4 }]), krav: 13 };

/** Kort over fremdriften: hvor mange deler er ferdige, og hvor mange steg er mestret til sammen. */
export const oversikt = (f) => ({ ferdige: DELER.filter((_, i) => ferdig(f, i)).length, steg: f.naa.reduce((s, n) => s + Math.min(4, n), 0) });

// ---------------------------------------------------------------- koden

/**
 * Kode til læreren og til en annen maskin:
 * MLG2:<dato>:<kartlagt, 8 sifre>:<nå, 8 sifre>:<test (riktige av 16) eller ->:<typiske feil, «del steg nøkkel» med komma, eller ->:<navn>
 */
export function fremdriftskode(f, navn = "") {
  const d = new Date(f.dato || Date.now());
  const dato = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const n = String(navn).trim().replace(/[^\p{L}\p{N} .-]/gu, "").replace(/\s+/g, "_").slice(0, 30);
  const feil = f.feil.slice(0, 10).join(",") || "-";
  return `MLG2:${dato}:${f.kartlagt.join("")}:${f.naa.join("")}:${f.test ? f.test.riktige : "-"}:${feil}${n ? ":" + n : ""}`;
}

/** Les en kode (MLG2, eller MLG1 fra den første kartleggingen). Gir { versjon, dato, kartlagt, naa, test, feil, antallFeil, navn } eller null. */
export function lesKode(tekst) {
  const s = String(tekst);
  let m = s.match(/MLG2:(\d{8}):([0-4]{8}):([0-5]{8}):(\d{1,2}|-):([0-9a-z,]+|-)(?::([^\s:]+))?/);
  const dato = (x) => `${x.slice(6, 8)}.${x.slice(4, 6)}.${x.slice(0, 4)}`;
  if (m) {
    const feil = m[5] === "-" ? [] : m[5].split(",").filter((x) => /^[0-7][1-4][0-9a-z]{1,5}$/.test(x));
    return { versjon: 2, kode: m[0], dato: dato(m[1]), sortering: m[1], kartlagt: [...m[2]].map(Number), naa: [...m[3]].map(Number), test: m[4] === "-" ? null : Number(m[4]), feil,
      antallFeil: DELER.map((_, i) => feil.filter((x) => Number(x[0]) === i).length), navn: (m[6] || "").replace(/_/g, " ") };
  }
  m = s.match(/MLG1:(\d{8}):([0-4]{8}):([0-9]{8})(?::([^\s:]+))?/);
  if (m) {
    const kartlagt = [...m[2]].map(Number);
    return { versjon: 1, kode: m[0], dato: dato(m[1]), sortering: m[1], kartlagt, naa: kartlagt, test: null, feil: [], antallFeil: [...m[3]].map(Number), navn: (m[4] || "").replace(/_/g, " ") };
  }
  return null;
}

/** Fremdrift fra en kode (for å fortsette på en annen maskin). Øvingshistorikken blir ikke med. */
export function fraKode(tekst) {
  const k = lesKode(tekst);
  if (!k) return null;
  const [d, mnd, aar] = k.dato.split(".").map(Number);
  return { ...nyFremdrift(), kartlagt: k.kartlagt, naa: k.naa, feil: k.feil, test: k.test == null ? null : { riktige: k.test, antall: TEST.oppgaver.length, dato: null }, dato: new Date(aar, mnd - 1, d).getTime() };
}
