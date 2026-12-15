// mattelab.no – kartleggingen i «Klar for 1T». Selve motoren er felles med kartleggingen i 1T (lop/motor.js).
//
// Åtte deler (oppgavetyper/grunnlag.js), hver med fire steg. I hver del starter kartleggingen på steg 2:
// - Riktig svar: steget er mestret, og neste oppgave er ett steg opp (til og med steg 4).
// - Feil svar: én ny oppgave på samme steg. To feil på samme steg avslutter delen. Hvis eleven
//   ikke klarte steg 2, går kartleggingen ned til steg 1 i stedet.
// Det gir 2–6 oppgaver per del, og omtrent 25–35 oppgaver til sammen.
// «Jeg vet ikke» teller som feil svar, så eleven slipper å gjette.

import { GRUNNLAG } from "../oppgavetyper/grunnlag.js";
import * as motor from "../lop/motor.js";

export const DELER = GRUNNLAG;

export const nyKartlegging = (fro) => motor.nyKartlegging(fro, DELER);
export const naaOppgave = (k) => motor.naaOppgave(k, DELER);
export const registrer = (k, riktig, typisk = "") => motor.registrer(k, riktig, typisk, DELER);
export const fremdrift = (k) => motor.kartFremdrift(k, DELER);

/** Status for en del: «kan» (steg 4), «nesten» (steg 2–3) eller «start» (steg 0–1). */
export const status = (mestret) => (mestret >= 4 ? "kan" : mestret >= 2 ? "nesten" : "start");

/**
 * Resultatkoden fra den første versjonen: MLG1:<dato>:<8 sifre, mestret steg per del>:<feil per del>:<navn>.
 * Nye koder er MLG2 (fremdrift.js). MLG1 kan fortsatt leses.
 */
export function resultatkode(k, navn = "") {
  const feil = DELER.map((_, i) => Math.min(9, k.feilsvar.filter((f) => f.del === i).length)).join("");
  const n = motor.kodeNavn(navn);
  return `MLG1:${motor.datoSifre(k.slutt)}:${k.mestret.join("")}:${feil}${n ? ":" + n : ""}`;
}

/** Les en MLG1-kode. Gir { dato, mestret, feil, navn } eller null. */
export function lesResultatkode(tekst) {
  const m = String(tekst).match(/MLG1:(\d{8}):([0-4]{8}):([0-9]{8})(?::([^\s:]+))?/);
  if (!m) return null;
  return { dato: `${m[1].slice(6, 8)}.${m[1].slice(4, 6)}.${m[1].slice(0, 4)}`, mestret: [...m[2]].map(Number), feil: [...m[3]].map(Number), navn: (m[4] || "").replace(/_/g, " ") };
}
