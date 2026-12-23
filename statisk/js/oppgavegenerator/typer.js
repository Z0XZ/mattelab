// mattelab.no – oppgavetypene i oppgavegeneratoren.
//
// En ny oppgavetype er en modul i statisk/js/oppgavetyper/ med en standardeksport som dette:
//
//   export default {
//     id: "tangentlikning",                  // fast. Brukes i lenker, så den må aldri endres
//     tittel, beskrivelse,
//     fag: ["1T", "R1"], tema: ["derivasjon"],   // id-er fra data/temaer.json
//     ovelse: "tangentlikning",              // valgfri: øvingen med de samme oppgavene
//     ressurser: ["rasjonale-funksjoner"],   // valgfri: andre ressurser (utforskere, opplegg). Kompetansemålene
//                                            // hentes fra koblingene til øvingen og ressursene i data/koblinger.json
//     felles: "Deriver funksjonene.",        // valgfri: felles instruks for alle oppgavene av typen
//     samles: true,                          // valgfri: oppgaver med samme instruks kan bli deloppgaver a), b), c)
//     innstillinger: [                       // gir skjemaet i generatoren av seg selv
//       { id, type: "flervalg", tittel, valg: [{ verdi, tekst, fag? }], standard: [...] },
//       { id, type: "valg",     tittel, valg: [{ verdi, tekst }], standard },
//       { id, type: "avpaa",    tittel, standard: true },
//     ],
//     lag(r, innst) {                        // ren funksjon. Samme frø gir samme oppgave
//       return { tekst, instruks?, kort?, svar, kortSvar?, losning?: [...], plass?: 1–5, figur?, data };
//       // kortSvar: svaret uten begrunnelse («Noen ganger»), til flervalg, tarsia og lignende
//       // tekst: hele oppgaven. instruks + kort: «Faktoriser.» + «$x^2 - 9$», til deloppgaver og sprintark
//       // figur: en graf eller en trekant som data, med beskrivelse til skjermlesere (se oppgavegenerator/figurer.js)
//     },
//     sprint: ["a", "b"] | true,              // valgfri: variantene som kan brukes i sprinten (krever fasit())
//     fasit(oppgave) { return { type: "tall", verdier: [2] }; },   // svaret som rettes automatisk, se sprint/retting.js
//     kontroller(oppgave) { return []; },    // for testene: liste med feil i fasiten
//     feil(oppgave) { return [{ svar, hva, steg, nokkel }]; },  // valgfri: typiske feilsvar til flervalg og «finn feilen».
//                                            // svar i TeX, hva forklarer misoppfatningen, steg er elevens gale utregning,
//                                            // nokkel er nokkelTall() eller nokkelUttrykk() fra hjelp.js
//     apen: true,                            // valgfri: mange svar er riktige, så typen passer ikke i tarsia, loop og lignende
//
// Sprinten er for drill i tempo. Ta bare med varianter som øver én ferdighet i ett eller to korte steg,
// med kort tekst og uten en praktisk situasjon å sette seg inn i. Sammensatte oppgaver, tekstoppgaver
// og oppgaver med flere mellomregninger hører hjemme på arbeidsark og elevsider. Testene sjekker lengden.
//   };
//
// Tekstene er vanlig tekst med formler i $…$ eller $$…$$ og linjeskift som \n. Ikke HTML.
// Da kan samme oppgave bli arbeidsark, lapper, tavlevisning eller LaTeX uten endringer.
// Legg så modulen til i lista under.

import kvadratsetningene from "../oppgavetyper/kvadratsetningene.js";
import faktorisering from "../oppgavetyper/faktorisering.js";
import potensregler from "../oppgavetyper/potensregler.js";
import rasjonaleUttrykk from "../oppgavetyper/rasjonale-uttrykk.js";
import polynomdivisjon from "../oppgavetyper/polynomdivisjon.js";
import fullforKvadratet from "../oppgavetyper/fullfor-kvadratet.js";
import lineaereLikninger from "../oppgavetyper/lineaere-likninger.js";
import andregradslikninger from "../oppgavetyper/andregradslikninger.js";
import likningssett from "../oppgavetyper/likningssett.js";
import andregradsulikheter from "../oppgavetyper/andregradsulikheter.js";
import stigningstall from "../oppgavetyper/stigningstall.js";
import andregradsfunksjoner from "../oppgavetyper/andregradsfunksjoner.js";
import rasjonale from "../oppgavetyper/rasjonale-funksjoner.js";
import vekstfart from "../oppgavetyper/vekstfart.js";
import tangentlikning from "../oppgavetyper/tangentlikning.js";
import derivasjonsregler from "../oppgavetyper/derivasjonsregler.js";
import trigonometri from "../oppgavetyper/trigonometri.js";
import trekantsetninger from "../oppgavetyper/trekantsetninger.js";
import grafer from "../oppgavetyper/grafer.js";
import ekstremalpunkter from "../oppgavetyper/ekstremalpunkter.js";
import grenseverdier from "../oppgavetyper/grenseverdier.js";
import logaritmer from "../oppgavetyper/logaritmer.js";
import vektorer from "../oppgavetyper/vektorer.js";
import derivertgraf from "../oppgavetyper/derivertgraf.js";
import grensergraf from "../oppgavetyper/grensergraf.js";
import vektorfigurer from "../oppgavetyper/vektorfigurer.js";
import parameterframstilling from "../oppgavetyper/parameterframstilling.js";
import omvendte from "../oppgavetyper/omvendte-funksjoner.js";
import deriverbarhet from "../oppgavetyper/deriverbarhet.js";
import polynomlikninger from "../oppgavetyper/polynomlikninger.js";
import rasjonaleLikninger from "../oppgavetyper/rasjonale-likninger.js";
import uttrykkLikning from "../oppgavetyper/uttrykk-likning-identitet.js";
import formler from "../oppgavetyper/formler-fra-tekst.js";
import lesKoden from "../oppgavetyper/les-koden.js";
import drofting from "../oppgavetyper/drofting.js";
import optimering from "../oppgavetyper/optimering.js";
import vekstgraf from "../oppgavetyper/vekstgraf.js";
import likningergraf from "../oppgavetyper/likningergraf.js";
import funksjonsgraf from "../oppgavetyper/funksjonsgraf.js";
import vekstfartgraf from "../oppgavetyper/vekstfartgraf.js";
import trigfigurer from "../oppgavetyper/trigfigurer.js";
import giEtEksempel from "../oppgavetyper/gi-et-eksempel.js";
import passerIkkeInn from "../oppgavetyper/passer-ikke-inn.js";
import alltidNoenAldri from "../oppgavetyper/alltid-noen-ganger-aldri.js";
import derivertIHodet from "../oppgavetyper/derivert-i-hodet.js";
import vekstIHodet from "../oppgavetyper/vekst-i-hodet.js";
import funksjonerIHodet from "../oppgavetyper/funksjoner-i-hodet.js";
import trigIHodet from "../oppgavetyper/trig-i-hodet.js";
import grenserIHodet from "../oppgavetyper/grenser-i-hodet.js";
import vektorerIHodet from "../oppgavetyper/vektorer-i-hodet.js";
import { GRUNNLAG } from "../oppgavetyper/grunnlag.js";

/** Alle oppgavetypene, omtrent i den rekkefølgen temaene kommer i 1T. I generatoren grupperes de etter første tema. */
export const TYPER = [
  kvadratsetningene, faktorisering, potensregler, rasjonaleUttrykk, polynomdivisjon, fullforKvadratet, uttrykkLikning, lesKoden,
  lineaereLikninger, andregradslikninger, likningssett, andregradsulikheter, polynomlikninger, rasjonaleLikninger, likningergraf,
  stigningstall, andregradsfunksjoner, rasjonale, grafer, funksjonsgraf, formler, giEtEksempel, passerIkkeInn, alltidNoenAldri, funksjonerIHodet,
  grenseverdier, grensergraf, grenserIHodet,
  vekstfart, vekstfartgraf, tangentlikning, derivasjonsregler, ekstremalpunkter, derivertgraf, deriverbarhet, drofting, optimering, omvendte, derivertIHodet,
  logaritmer,
  vekstgraf, vekstIHodet,
  trigonometri, trekantsetninger, trigfigurer, trigIHodet,
  vektorer, vektorfigurer, parameterframstilling, vektorerIHodet,
  // «Klar for 1T»: grunnlaget fra mellomtrinnet og ungdomsskolen (fag GR), i fire steg per del
  ...GRUNNLAG,
];

export const finnType = (id) => TYPER.find((t) => t.id === id) || null;
