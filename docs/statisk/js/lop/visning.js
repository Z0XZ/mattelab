// mattelab.no – «Kartlegging» i steg 3 i oppgavegeneratoren, for 1T og R1.
// Forhåndsvisningen er en plan for læreren: emnene i kartleggingen, nivåene med et eksempel på hvert, og typene
// i settet som ikke kan kartlegges ennå. Valgene er lengden (kort eller lang) og faget nivåene hentes fra (lop/emner.js). Elevene får kartleggingen med lenken under «Del med elevene» (kartlegging.html).

import { tilHtml } from "../oppgavegenerator/tekst.js";
import { lagTilfeldigFra } from "../tilfeldig.js";
import { emnerFra, minutter, MAKS_EMNER, MAKS_LANG } from "./emner.js";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const kartlegging = {
  id: "kartlegging",
  gruppe: "ark",
  tittel: "Kartlegging",
  kort: "Finn ut hvor elevene står, og gi dem et løp for å hente seg inn.",
  beskrivelse: "Elevene får en kartlegging på mobilen eller PC-en med lenken under. Hver oppgavetype blir et emne med opptil tre nivåer. En kort kartlegging har høyst 8 emner og tar omtrent et kvarter. En lang kartlegging, for eksempel ved skolestart, har høyst 20 emner og tar opp mot 45 minutter. Etterpå får hver elev et løp med forklaringer, eksempler, hint og oppgaver på riktig nivå. Elevene sender deg en kode, og klasseoversikten viser hvor hver elev står, typiske feil som går igjen og grupper per emne.",
  innstillinger: [
    { id: "lengde", type: "valg", tittel: "Lengde", standard: "kort", valg: [
      { verdi: "kort", tekst: `Kort (høyst ${MAKS_EMNER} emner, omtrent et kvarter)` },
      { verdi: "lang", tekst: `Lang (høyst ${MAKS_LANG} emner, opp mot 45 minutter)` },
    ] },
    { id: "fag", type: "valg", tittel: "Nivåer for", standard: "auto", valg: [
      { verdi: "auto", tekst: "Faget til oppgavetypene" },
      { verdi: "1T", tekst: "1T" },
      { verdi: "R1", tekst: "R1" },
    ] },
  ],
  mulig: (oppsett) => emnerFra(oppsett).emner.length > 0,
  vis({ oppsett }) {
    const { emner, utenfor, fag, maks } = emnerFra(oppsett);
    if (!emner.length) return `<p class="ark-tom">Legg til oppgavetyper som kan kartlegges i ${fag}, for eksempel ${fag === "R1" ? "grenseverdier, logaritmer eller vektorer" : "lineære likninger, faktorisering eller stigningstall"}.</p>`;
    const r = lagTilfeldigFra(oppsett.blokker.reduce((a, b) => a + b.fro, 0) + 3);
    const rader = emner.map((e, i) => `<li class="kp-emne"><h3>${i + 1}. ${esc(e.tittel)}</h3><ol class="kp-nivaer">`
      + Array.from({ length: e.antallSteg }, (_, n) => { const o = e.lagSteg(n + 1, r); return `<li><strong>Nivå ${n + 1}: ${tilHtml(e.steg[n + 1])}${/[?!.]$/.test(e.steg[n + 1]) ? "" : "."}</strong> Eksempel: ${tilHtml(o.kort || o.tekst)}</li>`; }).join("")
      + `</ol></li>`).join("");
    const varsel = [
      utenfor.length ? `Disse oppgavetypene er ikke med, fordi de ikke kan kartlegges i ${fag} ennå, eller fordi det er mer enn ${maks} emner: ${utenfor.map((t) => `«${esc(t.tittel)}»`).join(", ")}.` : "",
      utenfor.length && maks < MAKS_LANG && emner.length === maks ? `Vil du ha med flere emner, velg lengden «Lang».` : "",
    ].filter(Boolean);
    return `<article class="ark ark-kartlegging"><header class="ark-hode"><h2 class="ark-tittel">Kartlegging: ${esc(oppsett.tittel && oppsett.tittel !== "Oppgaver" ? oppsett.tittel : "plan")}</h2>`
      + `<p class="ark-ingress">${emner.length} ${emner.length === 1 ? "emne" : "emner"} med nivåer for ${fag}, omtrent ${minutter(emner.length)} minutter. Hvert emne starter på nivå 2. Et riktig svar gir et nivå opp, og to feil på samme nivå avslutter emnet eller går et nivå ned. Eksemplene har nye tall hos elevene.</p></header>`
      + `<ol class="kp-emner">${rader}</ol></article>`
      + (varsel.length ? `<div class="ark-varsel" role="note">${varsel.map((v) => `<p>${v}</p>`).join("")}</div>` : "");
  },
};
