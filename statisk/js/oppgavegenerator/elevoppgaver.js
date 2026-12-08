// mattelab.no – oppgavene på elevsiden, og resultatkoden til klasseoversikten.
//
// Elevsiden (oppgavesett.js) og klasseoversikten (klasseoversikt.js) må nummerere oppgavene likt,
// så det skjer her. Resultatkoden er en kort tekst eleven kan sende til læreren:
//   MLK1:<sett>:<variant>:<status>:<navn>
// der sett er et kort fingeravtrykk av lenken, og status har ett tegn per oppgave som rettes automatisk:
//   «-» ikke svart, «1» riktig, «0» feil, «a»–«e» feil som passer med typisk feil nummer 1–5.
// Koden inneholder bare navnet eleven skriver og hvilke oppgaver som var riktige.

import { lagHefte } from "./hefte.js";
import { grupper } from "./visninger.js";

const BOKSTAVER = "abcdefghijklmnopqrstuvwxyz";

/** Kort fingeravtrykk av lenkekoden, det samme som elevsiden bruker til lagringen. */
export const settNokkel = (kode) => [...String(kode)].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7).toString(36);

/** Alle oppgavene med nummer og bokstav: [{ id, nr, bokstav, o, g, typeDef, innst, fasit }]. */
export function elevOppgaver(oppsett, variant) {
  const hefte = lagHefte(oppsett, variant);
  const ut = [];
  let nr = 0;
  for (const b of hefte.blokker) {
    for (const g of grupper(b)) {
      nr++;
      g.oppgaver.forEach((o, k) => {
        const bokstav = g.samlet ? BOKSTAVER[k] : "";
        ut.push({ id: `${nr}${bokstav}`, nr, bokstav, o, g, typeDef: b.typeDef, innst: b.innst, fasit: b.typeDef.fasit ? b.typeDef.fasit(o) : null });
      });
    }
  }
  return ut;
}

/** Ett tegn per oppgave som rettes automatisk. svar er { id: { riktig, feil } } fra elevsiden. */
export function statusTekst(liste, svar) {
  return liste.filter((x) => x.fasit).map((x) => {
    const s = svar[x.id];
    if (!s || s.riktig == null) return "-";
    if (s.riktig) return "1";
    return Number.isInteger(s.feil) && s.feil >= 0 && s.feil < 5 ? "abcde"[s.feil] : "0";
  }).join("");
}

/** Navnet i koden: uten mellomrom og kolon, høyst 40 tegn. */
const rensNavn = (n) => String(n || "").trim().replace(/\s+/g, "_").replace(/[:\s]/g, "").slice(0, 40);

export function resultatkode(kode, variant, liste, svar, navn) {
  return `MLK1:${settNokkel(kode)}:${variant}:${statusTekst(liste, svar)}:${rensNavn(navn)}`;
}

/** Finn alle resultatkodene i en tekst (for eksempel limt inn fra en chat): [{ sett, variant, status, navn }]. */
export function lesKoder(tekst) {
  const ut = [];
  for (const m of String(tekst).matchAll(/MLK1:([a-z0-9-]+):(\d):([-01a-e]*):([^\s:]*)/g)) {
    ut.push({ sett: m[1], variant: Number(m[2]), status: m[3], navn: m[4].replace(/_/g, " ") });
  }
  return ut;
}
