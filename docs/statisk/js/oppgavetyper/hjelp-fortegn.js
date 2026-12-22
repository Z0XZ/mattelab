// Hjelp til ulikheter med fortegnsskjema: løsningsmengden til et produkt eller en brøk av lineære faktorer.
// Brukes av polynomlikninger.js og rasjonale-likninger.js. Filer som starter med «hjelp», er ikke oppgavetyper (bygg.py).

const TEX = { "<": "<", "<=": "\\leq" };

/**
 * Løsningsmengden til (x − r₁)(x − r₂)…(x − rₙ) op 0, der rotter er sortert og ulike, og uttrykket er positivt til høyre.
 * op er ">", ">=", "<" eller "<=". Rotter i utelukk (nullpunktene til en nevner) er aldri med.
 * Gir intervaller [{ lo, loMed, hi, hiMed }], slått sammen der de møtes.
 */
export function losningsmengde(rotter, op, utelukk = []) {
  const n = rotter.length, positiv = op[0] === ">", med = op.length === 2;
  const grenser = [-Infinity, ...rotter, Infinity];
  const ut = [];
  for (let k = 0; k <= n; k++) {
    // Fortegnet i intervallet mellom grenser[k] og grenser[k + 1]: positivt helt til høyre, og skifter i hvert nullpunkt
    const pos = (n - k) % 2 === 0;
    if (pos !== positiv) continue;
    const lo = grenser[k], hi = grenser[k + 1];
    ut.push({ lo, loMed: med && Number.isFinite(lo) && !utelukk.includes(lo), hi, hiMed: med && Number.isFinite(hi) && !utelukk.includes(hi) });
  }
  // Med likhet kan et nullpunkt også stå alene (der fortegnet skifter fra negativt til positivt er det med i et av intervallene)
  if (med) for (const r of rotter) if (!utelukk.includes(r) && !ut.some((i) => (i.lo === r && i.loMed) || (i.hi === r && i.hiMed))) ut.push({ lo: r, loMed: true, hi: r, hiMed: true });
  ut.sort((a, b) => a.lo - b.lo);
  const slatt = [];
  for (const i of ut) {
    const s = slatt[slatt.length - 1];
    if (s && s.hi === i.lo && (s.hiMed || i.loMed)) { s.hi = i.hi; s.hiMed = i.hiMed; } else slatt.push({ ...i });
  }
  return slatt;
}

/** Ett intervall som ulikhet: «x < 1», «2 <= x <= 3», «x = 4». tex gir TeX i stedet for tekst. */
function ledd(i, tex) {
  const lt = (m) => (tex ? TEX[m ? "<=" : "<"] : m ? "<=" : "<"), gt = (m) => (tex ? (m ? "\\geq" : ">") : m ? ">=" : ">");
  if (i.lo === i.hi) return `x = ${i.lo}`;
  if (!Number.isFinite(i.lo) && !Number.isFinite(i.hi)) return tex ? "x \\in \\mathbb{R}" : "alle x";
  if (!Number.isFinite(i.lo)) return `x ${lt(i.hiMed)} ${i.hi}`;
  if (!Number.isFinite(i.hi)) return `x ${gt(i.loMed)} ${i.lo}`;
  return `${i.lo} ${lt(i.loMed)} x ${lt(i.hiMed)} ${i.hi}`;
}

/** Løsningsmengden som tekst en elev kan skrive: «x < 1 eller 2 <= x <= 3». */
export const ulikhetTekst = (liste) => liste.map((i) => ledd(i, false)).join(" eller ");
/** Løsningsmengden i TeX: «x < 1 \lor 2 \leq x \leq 3». */
export const ulikhetTex = (liste) => (liste.length ? liste.map((i) => ledd(i, true)).join(" \\lor ") : "\\text{ingen løsning}");
