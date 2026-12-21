// mattelab.no – koden fra kartleggingen i 1T, til læreren og til en annen maskin.
//   MLT1:<sett>:<dato>:<kartlagt, ett siffer per emne (opptil 20)>:<nå, ett siffer per emne>:<sluttsjekken (riktige) eller ->:<typiske feil eller ->:<navn>
// sett er fingeravtrykket av lenken (som på elevsiden), så klasseoversikten bare tar med koder fra den samme kartleggingen.
// Nå er antall nivåer + 1 når sjekkpunktet er bestått. Typiske feil er «emne nivå nøkkel» (lop/motor.js, feilNokkel),
// der emnet er ett tegn i base 36 (0–9, så a–j for emne 11–20), så koder med høyst ti emner er som før.

import * as motor from "./motor.js";

export function lagKode(sett, f, navn = "") {
  const n = motor.kodeNavn(navn);
  const feil = f.feil.slice(0, 12).join(",") || "-";
  return `MLT1:${sett}:${motor.datoSifre(f.dato)}:${f.kartlagt.join("")}:${f.naa.join("")}:${f.test ? f.test.riktige : "-"}:${feil}${n ? ":" + n : ""}`;
}

/** Les en MLT1-kode. Gir { kode, sett, dato, sortering, kartlagt, naa, test, feil, navn } eller null. */
export function lesKode(tekst) {
  const m = String(tekst).match(/MLT1:([0-9a-z-]+):(\d{8}):([0-4]{1,20}):([0-4]{1,20}):(\d{1,2}|-):([0-9a-z,]+|-)(?::([^\s:]+))?/);
  if (!m || m[3].length !== m[4].length) return null;
  return { kode: m[0], sett: m[1], dato: `${m[2].slice(6, 8)}.${m[2].slice(4, 6)}.${m[2].slice(0, 4)}`, sortering: m[2],
    kartlagt: [...m[3]].map(Number), naa: [...m[4]].map(Number), test: m[5] === "-" ? null : Number(m[5]),
    feil: m[6] === "-" ? [] : m[6].split(",").filter((x) => /^[0-9a-j][1-3][0-9a-z]{1,5}$/.test(x)), navn: (m[7] || "").replace(/_/g, " ") };
}

/** Fremdrift fra en kode, når den hører til settet og har riktig antall emner. Øvingshistorikken blir ikke med. */
export function fraKode(tekst, sett, antall) {
  const k = lesKode(tekst);
  if (!k || k.sett !== sett || k.naa.length !== antall) return null;
  const [d, mnd, aar] = k.dato.split(".").map(Number);
  return { ...motor.nyFremdrift(antall), kartlagt: k.kartlagt, naa: k.naa, feil: k.feil, test: k.test == null ? null : { riktige: k.test, antall: null, dato: null }, dato: new Date(aar, mnd - 1, d).getTime() };
}

/** Sluttsjekken: de to øverste nivåene i hvert emne (nivå 1 to ganger når emnet bare har ett). Bestått med 80 %. */
export function sluttsjekk(emner) {
  const oppgaver = emner.flatMap((e, i) => { const m = motor.antallSteg(e); return m >= 2 ? [{ i, steg: m - 1 }, { i, steg: m }] : [{ i, steg: 1 }, { i, steg: 1 }]; });
  return { oppgaver, krav: Math.ceil(0.8 * oppgaver.length) };
}
