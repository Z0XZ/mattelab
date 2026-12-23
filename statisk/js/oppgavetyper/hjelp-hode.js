// mattelab.no – felles hjelp for de korte oppgavene «i hodet» (derivert-i-hodet.js, funksjoner-i-hodet.js og så videre).
// Oppgavene skal kunne løses på 10–20 sekunder, uten figur, til klassekamp, sprint og oppvarming.
//
// Hver variant er en funksjon som får tilfeldighetsgeneratoren og gir
//   { tekst, svar, losning, fasit, feil: [{ svar, hva, steg, nokkel, som? }], stemmer }
// stemmer er en egen utregning av svaret, som testene bruker (kontroller).

import { tex, texDes, nokkelTall } from "./hjelp.js";

/** Desimaltall uten unødvendige nuller: 0.9 → 0{,}9 og 1.07 → 1{,}07. */
export const des = (x) => texDes(x, 4).replace(/0+$/, "").replace(/\{,\}$/, "");

/** Et feilsvar som er et tall. */
export const tallFeil = (v, hva, steg = [], skriv = des) => ({ svar: tex(skriv(v)), hva, steg: [...steg, tex(skriv(v))], nokkel: nokkelTall([v]) });
/** Et feilsvar som er en vektor eller et punkt. */
export const vektorFeil = (x, y, hva, punkt = false) => ({ svar: tex(punkt ? `(${x}, ${y})` : `[${x}, ${y}]`), hva, steg: [tex(punkt ? `(${x}, ${y})` : `[${x}, ${y}]`)], nokkel: `vektor:${x};${y}` });

const stor = (s) => s[0].toUpperCase() + s.slice(1);
/** Svaret, fasiten og feilsvarene når eleven velger ett av noen få ord. hva: forklaringen til hvert galt valg. */
export function ordvalg(valg, riktig, hva) {
  const fasit = (v) => ({ type: "valg", valg, riktig: v, tekst: v });
  return {
    svar: stor(riktig) + ".", kortSvar: stor(riktig), fasit: fasit(riktig),
    feil: valg.filter((v) => v.verdi !== riktig).map((v) => ({ svar: stor(v.verdi), hva: hva[v.verdi], steg: [stor(v.verdi) + "."], nokkel: "valg:" + v.verdi, som: fasit(v.verdi) })),
  };
}

/**
 * Feltene som er like for alle typene: lag, fasit, feil og kontroller.
 * sprint: variantene som passer i sprinten, der eleven skriver svaret selv (kort tekst, ikke valg mellom ord).
 */
export const hode = (lagere, sprint) => ({
  sprint,
  lag(r, innst) {
    const variant = r.velg(innst.varianter), o = lagere[variant](r);
    return { tekst: o.tekst, svar: o.svar, ...(o.kortSvar ? { kortSvar: o.kortSvar } : {}), losning: o.losning, plass: 1, data: { variant, ...o } };
  },
  fasit: ({ data: o }) => o.fasit,
  feil: ({ data: o }) => o.feil,
  kontroller: ({ data: o }) => (o.stemmer ? [] : [`svaret stemmer ikke: ${o.tekst} ${o.svar}`]),
});
