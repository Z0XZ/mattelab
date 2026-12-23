// mattelab.no – hvor lang tid en elev minst trenger på et spørsmål i klassekampen, i sekunder.
//
// Kampen trekker bare spørsmål der tallet her er lik eller mindre enn tiden læreren har valgt.
// Tallene er anslag for et flervalgsspørsmål i hodet eller med litt kladd. De er laget for å justeres:
// endre tallet til 10, 20, 30, 60 eller 120, og bygg siden på nytt.
//
// Hver oppgavetype har ett tall per valg i innstillingene (varianter, nivåer, regler eller steg).
// Testene sier fra hvis en oppgavetype som gir spørsmål til klassekampen, mangler her.

/** Tidene læreren kan velge mellom. */
export const TIDER = [10, 20, 30, 60, 120];

export const MINSTETID = {
  // Algebra
  "kvadratsetningene": { pluss: 20, minus: 20, konjugat: 20, baklengs: 20, hode: 30 },
  "faktorisering": { felles: 20, trinom: 20, medA: 30 },
  "potensregler": { tall: 10, bokstaver: 20, brokeksponent: 20 },
  "rasjonale-uttrykk": { forkort: 30, sammen: 60 },
  "polynomdivisjon": { andregrad: 60, utenRest: 60, medRest: 60, faktoriser: 120 },
  "fullfor-kvadratet": { 1: 30, 2: 60, 3: 60, 4: 60 },
  "uttrykk-likning-identitet": { fire: 10 },
  "les-koden": { funksjon: 30, sum: 60, while: 60, folge: 60 },
  // Likninger og ulikheter
  "lineaere-likninger": { enkel: 20, beggeSider: 30, parentes: 60, brok: 60 },
  "andregradslikninger": { produkt: 10, utenForstegrad: 20, ingen: 20, utenKonstant: 30, abcHel: 30, abcRot: 60 },
  "likningssett": { lineaert: 60, andregrad: 120 },
  "andregradsulikheter": { faktorisert: 30, standard: 60, flytt: 60 },
  "polynomlikninger": { ulikhetFakt: 60, likningGitt: 120, likning: 120, ulikhet: 120 },
  "rasjonale-likninger": { likning: 60, toBroker: 60, ulikhet: 60, ulikhetK: 120 },
  // Funksjoner, vekst og grenseverdier
  "stigningstall": { 1: 60, 2: 60, 3: 60, 4: 120 },
  "andregradsfunksjoner": { toppunkt: 60, nullpunkter: 60, fraToppunkt: 120, fraNullpunkter: 120 },
  "rasjonale-funksjoner": { asymptoter: 20, nullpunkt: 60, omskriv: 60, andregrad: 120, fraGrafen: 120, skra: 120 },
  "formler-fra-tekst": { tolk: 20, lineaer: 30, bruk: 30, eksponentiell: 30 },
  "grenseverdier": { uendelig: 20, forkort: 30, kontinuitet: 60 },
  "omvendte-funksjoner": { lineaer: 30, verdi: 30, eksp: 60, derivert: 120 },
  "logaritmer": { regn: 10, log: 10, regler: 20, eksp10: 20, ekspE: 30 },
  // Derivasjon
  "vekstfart": { gjennomsnitt: 30, momentan: 30, ball: 60 },
  "derivasjonsregler": { polynom: 20, ekspln: 20, potens: 30, kjerne: 30, produkt: 30, brok: 60 },
  "tangentlikning": { 1: 30, 2: 60, 3: 60, 4: 120 },
  "ekstremalpunkter": { nullpunkter: 60, punkter: 120, monotoni: 120 },
  "deriverbarhet": { ensidige: 60, numerisk: 120, definisjon: 120, delt: 120 },
  "drofting": { vendepunkt: 60, krumning: 60, eksp: 120, ln: 120 },
  "optimering": { gjerde: 120, konsentrasjon: 120, eske: 120 },
  // Geometri og vektorer
  "trigonometri": { eksakt: 10 },
  "vektorer": { mellom: 20, skalar: 20, lengde: 30, ortogonal: 30, parallell: 30 },
  "parameterframstilling": { aksen: 30, bevegelse: 30, fraPunkter: 60, skjaering: 120 },
  // Korte spørsmål «i hodet», laget for 10 og 20 sekunder
  "derivert-i-hodet": { ledd: 10, tolk: 10, verdi: 20, stigning: 20 },
  "vekst-i-hodet": { faktor: 10, prosent: 10, start: 10, gjentatt: 20 },
  "funksjoner-i-hodet": { stigningstall: 10, ekstremal: 10, funksjonsverdi: 20, nullpunkt: 20, symmetri: 20, toppunktsform: 20, omvendt: 10, definisjonsmengde: 20 },
  "trig-i-hodet": { definisjon: 10, hvilken: 20, forhold: 20, setning: 20 },
  "grenser-i-hodet": { innsetting: 10, uendelig: 20, ensidig: 20 },
  "vektorer-i-hodet": { sum: 10, skalering: 10, lengde: 10, forhold: 20 },
  // Klar for 1T
  "gr-tall": { 1: 10, 2: 10, 3: 20, 4: 20 },
  "gr-brok": { 1: 20, 2: 20, 3: 30, 4: 30 },
  "gr-prosent": { 1: 10, 2: 20, 3: 30, 4: 20 },
  "gr-potenser": { 1: 10, 2: 10, 3: 10, 4: 20 },
  "gr-algebra": { 1: 20, 2: 20, 3: 20, 4: 30 },
  "gr-likninger": { 1: 10, 2: 20, 3: 60, 4: 60 },
  "gr-funksjoner": { 1: 20, 2: 10, 3: 20, 4: 60 },
  "gr-geometri": { 1: 20, 2: 30, 3: 30, 4: 60 },
};

/** Et valg som ikke står i lista, regnes som et spørsmål som trenger god tid. */
export const UKJENT = 60;
export const minstetid = (type, valg) => MINSTETID[type]?.[valg] ?? UKJENT;
