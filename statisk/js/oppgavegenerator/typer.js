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
//     felles: "Deriver funksjonene.",        // valgfri: gir valget «som deloppgaver a), b), c)»
//     innstillinger: [                       // gir skjemaet i generatoren av seg selv
//       { id, type: "flervalg", tittel, valg: [{ verdi, tekst, fag? }], standard: [...] },
//       { id, type: "valg",     tittel, valg: [{ verdi, tekst }], standard },
//       { id, type: "avpaa",    tittel, standard: true },
//     ],
//     lag(r, innst) {                        // ren funksjon. Samme frø gir samme oppgave
//       return { tekst, kort?, svar, losning?: [...], plass?: 1–5, data };
//     },
//     kontroller(oppgave) { return []; },    // for testene: liste med feil i fasiten
//   };
//
// Tekstene er vanlig tekst med formler i $…$ eller $$…$$ og linjeskift som \n. Ikke HTML.
// Da kan samme oppgave bli arbeidsark, lapper, tavlevisning eller LaTeX uten endringer.
// Legg så modulen til i lista under.

import derivasjonsregler from "../oppgavetyper/derivasjonsregler.js";
import tangentlikning from "../oppgavetyper/tangentlikning.js";
import stigningstall from "../oppgavetyper/stigningstall.js";
import fullforKvadratet from "../oppgavetyper/fullfor-kvadratet.js";
import rasjonale from "../oppgavetyper/rasjonale-funksjoner.js";

/** Alle oppgavetypene, i den rekkefølgen de vises i generatoren. */
export const TYPER = [stigningstall, fullforKvadratet, rasjonale, tangentlikning, derivasjonsregler];

export const finnType = (id) => TYPER.find((t) => t.id === id) || null;
