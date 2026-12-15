// mattelab.no – fremdriften i «Klar for 1T»: hva eleven har mestret, hva som anbefales nå, og koden til læreren.
// Selve logikken er felles med kartleggingen i 1T (lop/motor.js). Her står det som er særegent for «Klar for 1T»:
// rekkefølgen, testen og kodene MLG1 og MLG2. Fremdriften lagres bare i elevens nettleser.
//
// naa = 5 betyr at sjekkpunktet for delen er bestått. En del er ferdig når sjekkpunktet er bestått,
// eller når kartleggingen viste alle fire stegene.

import { DELER } from "./kartlegging.js";
import * as motor from "../lop/motor.js";

/** Rekkefølgen etter hva 1T bygger mest på. Tall og brøk kommer først hvis grunnlaget der mangler. */
const PRIORITET = ["gr-algebra", "gr-likninger", "gr-potenser", "gr-brok", "gr-funksjoner", "gr-prosent", "gr-geometri", "gr-tall"];
export const MESTRING = motor.MESTRING;

export const nyFremdrift = () => motor.nyFremdrift(DELER.length);
export const feilNokkel = motor.feilNokkel;
export const fraKartlegging = motor.fraKartlegging;
export const ferdig = (f, i) => motor.ferdig(f, i, 4);
export const registrerOving = motor.registrerOving;

/** Rekkefølgen for denne eleven: tall og brøk først hvis grunnlaget der mangler, så etter hva 1T bygger mest på. */
export function rekkefolge(f) {
  const rekke = [];
  if (f.naa[0] < 3) rekke.push(0);
  if (f.naa[1] < 2) rekke.push(1);
  for (const id of PRIORITET) rekke.push(DELER.findIndex((t) => t.id === id));
  return rekke;
}
/** Anbefalt nå: { i, steg, sjekk } der sjekk betyr at sjekkpunktet står for tur. null når alt er ferdig. */
export const anbefalt = (f) => motor.anbefalt(f, rekkefolge(f), DELER);

/** Sjekkpunktet for en del: fem oppgaver fra steg 2–4. Bestått med 4 av 5. */
export const SJEKKPUNKT = { steg: motor.sjekkPlan(4), krav: motor.SJEKK_KRAV };
export const bestaattSjekkpunkt = (f, i) => motor.bestaattSjekkpunkt(f, i, 4);

/** «Klar for 1T»-testen: steg 3 og 4 i hver del, 16 oppgaver. Bestått med 13 riktige. */
export const TEST = { oppgaver: DELER.flatMap((_, i) => [{ i, steg: 3 }, { i, steg: 4 }]), krav: 13 };

/** Kort over fremdriften: hvor mange deler er ferdige, og hvor mange steg er mestret til sammen. */
export const oversikt = (f) => motor.oversikt(f, DELER);

// ---------------------------------------------------------------- koden

/**
 * Kode til læreren og til en annen maskin:
 * MLG2:<dato>:<kartlagt, 8 sifre>:<nå, 8 sifre>:<test (riktige av 16) eller ->:<typiske feil, «del steg nøkkel» med komma, eller ->:<navn>
 */
export function fremdriftskode(f, navn = "") {
  const n = motor.kodeNavn(navn);
  const feil = f.feil.slice(0, 10).join(",") || "-";
  return `MLG2:${motor.datoSifre(f.dato)}:${f.kartlagt.join("")}:${f.naa.join("")}:${f.test ? f.test.riktige : "-"}:${feil}${n ? ":" + n : ""}`;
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
