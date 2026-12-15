// mattelab.no – fra nøkkelen til en typisk feil (i fremdriftskoden) til forklaringen.
// Nøklene er hasher av forklaringen uten tall (fremdrift.js, feilNokkel). Ordboka lages ved å trekke mange oppgaver
// fra hvert steg og samle forklaringene, så den alltid passer med oppgavetypene. Tallene er fra en eksempeloppgave.

import { DELER } from "./kartlegging.js";
import { feilNokkel } from "./fremdrift.js";
import { lagTilfeldigFra } from "../tilfeldig.js";

let ordbok = null;
/** { "<del><steg><nøkkel>": forklaring } for alle stegene. */
export function feilOrdbok() {
  if (ordbok) return ordbok;
  ordbok = {};
  DELER.forEach((t, i) => {
    for (let steg = 1; steg <= 4; steg++) {
      for (let n = 0; n < 250; n++) {
        let o;
        try { o = t.lagSteg(steg, lagTilfeldigFra(90001 + 1000 * steg + n)); } catch (e) { continue; }
        for (const f of t.feil(o)) {
          const k = `${i}${steg}${feilNokkel(f.hva)}`;
          if (!(k in ordbok)) ordbok[k] = f.hva;
        }
      }
    }
  });
  return ordbok;
}
