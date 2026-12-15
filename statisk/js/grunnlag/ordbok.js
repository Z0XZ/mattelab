// mattelab.no – fra nøkkelen til en typisk feil (i fremdriftskoden) til forklaringen, for «Klar for 1T».
// Ordboka lages ved å trekke mange oppgaver fra hvert steg og samle forklaringene (lop/motor.js, lagOrdbok).

import { DELER } from "./kartlegging.js";
import { lagOrdbok } from "../lop/motor.js";

let ordbok = null;
/** { "<del><steg><nøkkel>": forklaring } for alle stegene. */
export const feilOrdbok = () => (ordbok ||= lagOrdbok(DELER));
