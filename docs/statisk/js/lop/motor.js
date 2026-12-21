// mattelab.no – den felles motoren for kartlegging og løp: «Klar for 1T» (grunnlag/) og kartleggingen i 1T (kartlegging.html).
// Ingenting her bruker siden, så fila kan testes alene.
//
// En «del» er et emne med steg 1 … antallSteg (standard 4):
//   { id, tittel, antallSteg?, steg: { 1: navn, … }, lagSteg(n, r) → oppgave, fasit(o), feil(o) }
//
// Kartleggingen: hver del starter på steg 2 (eller 1 når delen bare har ett steg). Riktig svar gir ett steg opp,
// feil svar en ny oppgave på samme steg. To feil på samme steg avslutter delen, eller går ett steg ned hvis
// eleven ikke klarte startsteget.
//
// Fremdriften: { kartlagt: [steg per del], naa: [steg per del], feil, feilTekst, test, ov, dato }.
// naa = antallSteg + 1 betyr at sjekkpunktet er bestått. En del er ferdig når sjekkpunktet er bestått,
// eller når kartleggingen viste alle stegene.

import { lagTilfeldigFra } from "../tilfeldig.js";

export const antallSteg = (del) => del.antallSteg || 4;
export const startSteg = (del) => Math.min(2, antallSteg(del));
export const MESTRING = { av: 5, krav: 4 };   // 4 riktige av de 5 siste

// ---------------------------------------------------------------- kartleggingen

export function nyKartlegging(fro, deler) {
  return { v: 1, fro, del: 0, steg: startSteg(deler[0]), feil: 0, retning: "", mestret: deler.map(() => 0), feilsvar: [], antall: 0, riktige: 0, ferdig: false, startet: Date.now() };
}

/** Oppgaven som skal vises nå: { typeDef, del, steg, o }. Samme tilstand gir samme oppgave. */
export function naaOppgave(k, deler) {
  if (k.ferdig) return null;
  const typeDef = deler[k.del];
  const r = lagTilfeldigFra(k.fro + 7919 * (k.antall + 1));
  return { typeDef, del: k.del, steg: k.steg, o: typeDef.lagSteg(k.steg, r) };
}

/** Registrer svaret på oppgaven som vises. typisk er forklaringen på en typisk feil, eller "". Gir den nye tilstanden. */
export function registrer(gammel, riktig, typisk, deler) {
  const k = { ...gammel, mestret: [...gammel.mestret], feilsvar: [...gammel.feilsvar] };
  const maks = antallSteg(deler[k.del]);
  k.antall++;
  if (typisk) k.feilsvar.push({ del: k.del, steg: k.steg, hva: typisk });
  const ferdigDel = (mestret) => {
    k.mestret[k.del] = mestret;
    k.del++; k.feil = 0; k.retning = "";
    // Etter siste del står steget på 2, som i den første versjonen av «Klar for 1T»
    if (k.del >= deler.length) { k.ferdig = true; k.slutt = Date.now(); k.steg = 2; } else k.steg = startSteg(deler[k.del]);
  };
  if (riktig) {
    k.riktige++;
    if (k.steg === maks || k.retning === "ned") ferdigDel(k.steg);
    else { k.mestret[k.del] = k.steg; k.steg++; k.feil = 0; k.retning = "opp"; }
  } else if (++k.feil < 2) {
    // Én ny oppgave på samme steg
  } else if (k.retning === "opp") ferdigDel(k.steg - 1);
  else if (k.retning === "" && k.steg > 1) { k.steg--; k.feil = 0; k.retning = "ned"; }
  else ferdigDel(0);
  return k;
}

/** Hvor langt eleven er kommet i kartleggingen: 0–1. */
export const kartFremdrift = (k, deler) => (k.ferdig ? 1 : (k.del + (k.steg - 1) / (2 * antallSteg(deler[k.del]))) / deler.length);

// ---------------------------------------------------------------- fremdriften

export function nyFremdrift(n) {
  return { v: 2, kartlagt: Array(n).fill(0), naa: Array(n).fill(0), feil: [], feilTekst: {}, test: null, ov: {}, dato: null };
}

/** En kort, fast nøkkel for en typisk feil: teksten uten tall og formler, som hash. Samme misoppfatning gir samme nøkkel. */
export function feilNokkel(hva) {
  const t = String(hva).replace(/\$[^$]*\$/g, "$").replace(/\d+/g, "#").replace(/\s+/g, " ").trim();
  let h = 5381;
  for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return h.toString(36).slice(0, 5);
}

/** Ta inn en ferdig kartlegging. Mestring fra øvingen beholdes. */
export function fraKartlegging(f, k) {
  const ny = { ...f, kartlagt: [...k.mestret], naa: f.naa.map((n, i) => Math.max(n, k.mestret[i])), dato: k.slutt || Date.now(), feil: [], feilTekst: { ...f.feilTekst } };
  for (const x of k.feilsvar) {
    const n = `${x.del.toString(36)}${x.steg}${feilNokkel(x.hva)}`;
    if (!ny.feil.includes(n)) ny.feil.push(n);
    ny.feilTekst[n] = x.hva;
  }
  return ny;
}

export const ferdig = (f, i, maks) => f.naa[i] > maks || f.kartlagt[i] >= maks;

/** Anbefalt nå: { i, steg, sjekk } i rekkefølgen rekke (indekser), eller null når alt er ferdig. */
export function anbefalt(f, rekke, deler) {
  for (const i of rekke) {
    const maks = antallSteg(deler[i]);
    if (ferdig(f, i, maks)) continue;
    return f.naa[i] >= maks ? { i, steg: maks, sjekk: true } : { i, steg: f.naa[i] + 1, sjekk: false };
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

/** Sjekkpunktet for en del: fem oppgaver fra de øverste stegene. Bestått med 4 av 5. */
export const SJEKK_KRAV = 4;
export function sjekkPlan(maks) {
  return { 4: [2, 3, 4, 3, 4], 3: [1, 2, 3, 2, 3], 2: [1, 2, 2, 1, 2], 1: [1, 1, 1, 1, 1] }[maks] || [maks, maks, maks, maks, maks];
}
export function bestaattSjekkpunkt(f, i, maks) { const naa = [...f.naa]; naa[i] = maks + 1; return { ...f, naa }; }

/** Kort over fremdriften: ferdige deler og mestrede steg av alle. */
export function oversikt(f, deler) {
  return {
    ferdige: deler.filter((d, i) => ferdig(f, i, antallSteg(d))).length,
    steg: f.naa.reduce((s, n, i) => s + Math.min(antallSteg(deler[i]), n), 0),
    alle: deler.reduce((s, d) => s + antallSteg(d), 0),
  };
}

/** Datoen som 8 sifre (ÅÅÅÅMMDD), til kodene. */
export function datoSifre(ms) {
  const d = new Date(ms || Date.now());
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
}
/** Navnet slik det står i en kode: bokstaver, tall, punktum og bindestrek, mellomrom som _. */
export const kodeNavn = (navn) => String(navn).trim().replace(/[^\p{L}\p{N} .-]/gu, "").replace(/\s+/g, "_").slice(0, 30);

/** Ordbok fra feilnøkkel til forklaring: trekker mange oppgaver fra hvert steg i hver del. */
export function lagOrdbok(deler, antall = 250) {
  const ut = {};
  deler.forEach((t, i) => {
    for (let steg = 1; steg <= antallSteg(t); steg++) {
      for (let n = 0; n < antall; n++) {
        let o;
        try { o = t.lagSteg(steg, lagTilfeldigFra(90001 + 1000 * steg + n)); } catch (e) { continue; }
        for (const f of t.feil(o)) {
          const k = `${i.toString(36)}${steg}${feilNokkel(f.hva)}`;
          if (!(k in ut)) ut[k] = f.hva;
        }
      }
    }
  });
  return ut;
}
