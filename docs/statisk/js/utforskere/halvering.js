// Utforsker: halveringsmetoden (1T, algoritmisk tenking)
// Start med et intervall [a, b] der f(a) og f(b) har ulikt fortegn. Halver intervallet n ganger, og behold halvdelen
// der fortegnet skifter. Nullpunktet ligger alltid i intervallet, og lengden er (b − a)/2ⁿ. Koden vises i Python.
import { tall, Koordinatsystem, rens } from "../felles.js";
import {
  $, tex, lagGlidere, verdier, visVerdier, visMelding, figurverktoy, oppsettlenker, delTilstand, lesValg,
} from "../utforsker.js";

// ------------------------------------------------------------------ matematikk

export const FUNKSJONER = {
  x2: { navn: "x² − 2", tex: "x^2 - 2", py: "x**2 - 2", f: (x) => x * x - 2 },
  x3: { navn: "x³ − 2x − 5", tex: "x^3 - 2x - 5", py: "x**3 - 2*x - 5", f: (x) => x ** 3 - 2 * x - 5 },
  eks: { navn: "2ˣ − 3", tex: "2^x - 3", py: "2**x - 3", f: (x) => 2 ** x - 3 },
  x3b: { navn: "x³ + x − 1", tex: "x^3 + x - 1", py: "x**3 + x - 1", f: (x) => x ** 3 + x - 1 },
};

/** Halveringsmetoden med n steg. Gir intervallene underveis, eller ugyldig når fortegnene er like. */
export function halver(navn, a0, b0, n) {
  const { f } = FUNKSJONER[navn];
  const r = { navn, a0, b0, n, steg: [] };
  r.gyldig = a0 < b0 && f(a0) * f(b0) <= 0;
  if (!r.gyldig) return r;
  let a = a0, b = b0;
  for (let i = 0; i < n; i++) {
    const m = (a + b) / 2;
    if (f(a) * f(m) <= 0) b = m; else a = m;
    r.steg.push([a, b]);
  }
  r.a = a; r.b = b; r.m = (a + b) / 2;
  r.fm = rens(f(r.m), 12);
  r.lengde = rens(b - a, 12);
  return r;
}

// ------------------------------------------------------------------ oppsett

const STANDARD = { funksjon: "x2", a: 1, b: 2, n: 0 };
let navn = lesValg("funksjon", Object.keys(FUNKSJONER), STANDARD.funksjon);
const svg = $("graf");
const ks = new Koordinatsystem(svg, { xmin: -3, xmax: 4, ymin: -6, ymax: 6, likeEnheter: false, tittel: "Grafen og intervallet i halveringsmetoden" });

const glidere = lagGlidere($("glidere"), [
  { navn: "a", etikett: "<i>a</i>start, venstre", beskrivelse: "a, venstre ende av startintervallet", min: -3, maks: 3, steg: 0.5, desimaler: 1, grense: [-10, 10] },
  { navn: "b", etikett: "<i>b</i>start, høyre", beskrivelse: "b, høyre ende av startintervallet", min: -3, maks: 4, steg: 0.5, desimaler: 1, grense: [-10, 10] },
  { navn: "n", etikett: "<i>n</i>antall steg", beskrivelse: "n, antall halveringer", min: 0, maks: 15, steg: 1, desimaler: 0, grense: [0, 30] },
], STANDARD, () => oppdater(true));

const velger = $("funksjon");
velger.value = navn;
velger.addEventListener("change", () => { navn = velger.value; oppdater(true); });

let r;

// ------------------------------------------------------------------ tegning

ks.vedTegning = () => {
  if (!r) return;
  const { f } = FUNKSJONER[navn];
  ks.funksjon(f);
  ks.linje(r.a0, 0, r.b0, 0, "g-intervall-neg");
  if (!r.gyldig) return;
  ks.linje(r.a, 0, r.b, 0, "g-intervall-pos");
  ks.loddrett(r.m);
  ks.punkt(r.a, f(r.a), { etikett: "a", plass: "ov-v", klasse: "g-punkt-2" });
  ks.punkt(r.b, f(r.b), { etikett: "b", plass: "ov", klasse: "g-punkt-2" });
  ks.punkt(r.m, r.fm, { etikett: "m", plass: "under" });
};

// ------------------------------------------------------------------ tekst og verdier

function oppdaterTekst() {
  const F = FUNKSJONER[navn], t = (x) => tall(rens(x, 10), 6);
  $("forskrift").innerHTML = `<p>${tex(`f(x) = ${F.tex}`)}</p>`;
  $("kode").textContent = `def f(x):\n    return ${F.py}\n\na, b = ${tall(r.a0, 1).replace(",", ".")}, ${tall(r.b0, 1).replace(",", ".")}\nfor i in range(${r.n}):\n    m = (a + b) / 2\n    if f(a) * f(m) <= 0:\n        b = m\n    else:\n        a = m\nprint(a, b)`;
  let melding = "";
  if (!r.gyldig) {
    visVerdier($("verdier"), [["f(a) · f(b)", r.a0 < r.b0 ? tall(F.f(r.a0) * F.f(r.b0), 3) : "–"], ["Intervallet", "Ugyldig", "bred"]]);
    melding = r.a0 >= r.b0
      ? `<strong>Snu intervallet:</strong> ${tex("a")} må være mindre enn ${tex("b")}.`
      : `<strong>Samme fortegn:</strong> ${tex("f(a)")} og ${tex("f(b)")} har samme fortegn, så metoden kan ikke vite at det er et nullpunkt i intervallet. Velg et intervall der grafen krysser ${tex("x")}-aksen.`;
  } else {
    visVerdier($("verdier"), [["Intervallet", `[${t(r.a)}, ${t(r.b)}]`, "bred"], ["Midtpunktet m", t(r.m)], ["f(m)", tall(r.fm, 6)], ["Lengden", t(r.lengde)], ["Steg", String(r.n)]]);
    if (r.n === 0) melding = `<strong>Start:</strong> ${tex("f(a)")} og ${tex("f(b)")} har ulikt fortegn, så grafen krysser ${tex("x")}-aksen mellom ${tex("a")} og ${tex("b")}. Øk ${tex("n")} for å halvere.`;
    else if (r.lengde < 0.001) melding = `<strong>Nøyaktig nok:</strong> Intervallet er kortere enn ${tex("0{,}001")}, så midtpunktet ${tex(`m \\approx ${t(r.m).replace(",", "{,}")}`)} ligger mindre enn ${tex("0{,}0005")} fra nullpunktet.`;
  }
  visMelding($("melding"), melding);
  const sammendrag = !r.gyldig ? "Ugyldig startintervall." : `${F.navn}, ${r.n} steg. Intervallet er fra ${t(r.a)} til ${t(r.b)}, midtpunkt ${t(r.m)}.`;
  ks.beskrivelse = sammendrag;
  return sammendrag;
}

// ------------------------------------------------------------------ oppdatering

function oppdater(fraBruker) {
  velger.value = navn;
  const v = verdier(glidere);
  r = halver(navn, v.a, v.b, v.n);
  const sammendrag = oppdaterTekst();
  ks.tegn();
  if (fraBruker) delTilstand({ funksjon: navn, ...v }, sammendrag);
}

function settVerdier(ny) {
  if (ny.funksjon) navn = ny.funksjon;
  for (const n of ["a", "b", "n"]) if (n in ny) glidere[n].sett(ny[n]);
  oppdater(true);
}

figurverktoy({ ks, svg, filnavn: "halveringsmetoden", tilpass: () => ks.tilbakestill(), tilbakestill: () => settVerdier(STANDARD) });
oppsettlenker(["a", "b", "n"], ["funksjon"], settVerdier, velger);

oppdater(false);

window.mattelabHalvering = { halver, FUNKSJONER, hent: () => r };
