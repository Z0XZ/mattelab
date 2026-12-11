// mattelab.no – kartleggingen i «Klar for 1T». Ingenting her bruker siden, så fila kan testes alene.
//
// Åtte deler (oppgavetyper/grunnlag.js), hver med fire steg. I hver del starter kartleggingen på steg 2:
// - Riktig svar: steget er mestret, og neste oppgave er ett steg opp (til og med steg 4).
// - Feil svar: én ny oppgave på samme steg. To feil på samme steg avslutter delen. Hvis eleven
//   ikke klarte steg 2, går kartleggingen ned til steg 1 i stedet.
// Det gir 2–6 oppgaver per del, og omtrent 25–35 oppgaver til sammen.
// «Jeg vet ikke» teller som feil svar, så eleven slipper å gjette.

import { GRUNNLAG } from "../oppgavetyper/grunnlag.js";
import { lagTilfeldigFra } from "../tilfeldig.js";

export const DELER = GRUNNLAG;

/** En ny kartlegging. fro gir oppgavene (samme frø gir de samme oppgavene). */
export function nyKartlegging(fro) {
  return { v: 1, fro, del: 0, steg: 2, feil: 0, retning: "", mestret: DELER.map(() => 0), feilsvar: [], antall: 0, riktige: 0, ferdig: false, startet: Date.now() };
}

/** Oppgaven som skal vises nå: { typeDef, del, steg, o }. Samme tilstand gir samme oppgave. */
export function naaOppgave(k) {
  if (k.ferdig) return null;
  const typeDef = DELER[k.del];
  const r = lagTilfeldigFra(k.fro + 7919 * (k.antall + 1));
  return { typeDef, del: k.del, steg: k.steg, o: typeDef.lagSteg(k.steg, r) };
}

/**
 * Registrer svaret på oppgaven som vises. riktig er true/false. typisk er forklaringen på en typisk feil (hva), eller "".
 * Gir den nye tilstanden (endrer ikke den gamle).
 */
export function registrer(gammel, riktig, typisk = "") {
  const k = { ...gammel, mestret: [...gammel.mestret], feilsvar: [...gammel.feilsvar] };
  k.antall++;
  if (typisk) k.feilsvar.push({ del: k.del, steg: k.steg, hva: typisk });
  const ferdigDel = (mestret) => {
    k.mestret[k.del] = mestret;
    k.del++; k.steg = 2; k.feil = 0; k.retning = "";
    if (k.del >= DELER.length) { k.ferdig = true; k.slutt = Date.now(); }
  };
  if (riktig) {
    k.riktige++;
    if (k.steg === 4 || k.retning === "ned") ferdigDel(k.steg);
    else { k.mestret[k.del] = k.steg; k.steg++; k.feil = 0; k.retning = "opp"; }
  } else if (++k.feil < 2) {
    // Én ny oppgave på samme steg
  } else if (k.retning === "opp") ferdigDel(k.steg - 1);
  else if (k.steg === 2) { k.steg = 1; k.feil = 0; k.retning = "ned"; }
  else ferdigDel(0);
  return k;
}

/** Hvor langt eleven er kommet: 0–1. */
export const fremdrift = (k) => (k.ferdig ? 1 : (k.del + (k.steg - 1) / 8) / DELER.length);

/** Status for en del: «kan» (steg 4), «nesten» (steg 2–3) eller «start» (steg 0–1). */
export const status = (mestret) => (mestret >= 4 ? "kan" : mestret >= 2 ? "nesten" : "start");

/**
 * Resultatkode til læreren: MLG1:<dato>:<8 sifre, mestret steg per del>:<feil per del>:<navn>.
 * Feil per del er antall typiske feil (0–9). Koden inneholder ingen svar.
 */
export function resultatkode(k, navn = "") {
  const d = new Date(k.slutt || Date.now());
  const dato = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const feil = DELER.map((_, i) => Math.min(9, k.feilsvar.filter((f) => f.del === i).length)).join("");
  const n = String(navn).trim().replace(/[^\p{L}\p{N} .-]/gu, "").replace(/\s+/g, "_").slice(0, 30);
  return `MLG1:${dato}:${k.mestret.join("")}:${feil}${n ? ":" + n : ""}`;
}

/** Les en resultatkode. Gir { dato, mestret, feil, navn } eller null. */
export function lesResultatkode(tekst) {
  const m = String(tekst).match(/MLG1:(\d{8}):([0-4]{8}):([0-9]{8})(?::([^\s:]+))?/);
  if (!m) return null;
  return { dato: `${m[1].slice(6, 8)}.${m[1].slice(4, 6)}.${m[1].slice(0, 4)}`, mestret: [...m[2]].map(Number), feil: [...m[3]].map(Number), navn: (m[4] || "").replace(/_/g, " ") };
}
