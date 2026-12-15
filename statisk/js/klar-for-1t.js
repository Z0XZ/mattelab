// mattelab.no – «Klar for 1T» (klar-for-1t.html): kartlegging, din vei, øving, sjekkpunkter og testen.
//
// Siden er den felles siden for kartlegging og løp (lop/side.js). Her står det som er særegent for «Klar for 1T»:
// de åtte delene (oppgavetyper/grunnlag.js), forklaringene (grunnlag/forklaringer.js), rekkefølgen, testen og
// kodene MLG1 og MLG2 (grunnlag/fremdrift.js). Alt lagres bare i nettleseren.
// ?ov=gr-algebra&steg=2 åpner øvingen på et steg (lenkene fra lærersiden).

import { hent } from "./felles.js";
import { startLop } from "./lop/side.js";
import { DELER } from "./grunnlag/kartlegging.js";
import { nyFremdrift, fraKartlegging, anbefalt, TEST, fremdriftskode, fraKode } from "./grunnlag/fremdrift.js";
import { FORKLARINGER } from "./grunnlag/forklaringer.js";
import { feilOrdbok } from "./grunnlag/ordbok.js";

const lop = startLop({
  deler: DELER,
  lagring: { pagaar: "grunnlag-pagaar", fremdrift: "grunnlag-fremdrift", sett: "grunnlag-sett" },
  forklaring: (i, steg) => FORKLARINGER[DELER[i].id][steg],
  anbefalt,
  test: {
    oppgaver: TEST.oppgaver, krav: TEST.krav, navn: "Klar for 1T-testen", tittel: "Klar for 1T-testen", kravKort: "Klar for 1T",
    kravTekst: "er du klar for 1T", bestaattKort: "Du er klar for 1T!",
    info: `16 oppgaver fra steg 3 og 4 i alle delene, uten hint. Med ${TEST.krav} riktige er du klar for 1T. Ta den når du er ferdig med delene, eller når du vil se hvor du står.`,
    bestaatt: `<p class="gr-stor gr-riktig">Du er klar for 1T!</p><p>Sterkt jobbet. Nå kan du begynne på <a href="tema/algebra.html">algebra</a>, <a href="tema/likninger.html">likninger</a> og <a href="tema/funksjoner.html">funksjoner</a> i 1T.</p>`,
  },
  kode: fremdriftskode,
  fraKode,
  ordbok: feilOrdbok,
  // Fra den første versjonen: resultatet av kartleggingen blir fremdrift
  migrer: () => { try { const g = JSON.parse(hent("grunnlag-resultat", "") || "null"); return g?.ferdig ? fraKartlegging(nyFremdrift(), g) : null; } catch (e) { return null; } },
  tekster: { alleFerdig: "Du er ferdig med alle de åtte delene. Ta Klar for 1T-testen!", ukjentKode: "Fant ingen kode. Den begynner med MLG2: eller MLG1:." },
});

// For testene
if (lop) window.mattelabKlarFor1T = lop;
