// Utforsker: eksponential- og logaritmefunksjoner (R1)
// «speil»: aˣ og logₐ x er omvendte funksjoner, og grafene er speilbilder om y = x. Tabellen viser logₐ 2, logₐ 4 og logₐ 8,
// så regnereglene kan oppdages. «e»: stigningstallet til aˣ er ln a · aˣ, så (aˣ)′ / aˣ = ln a er det samme overalt.
// Det er 1 bare når a = e.
import { tall, tallOmtrent, Koordinatsystem, rens } from "../felles.js";
import {
  $, tex, lagGlidere, verdier, visVerdier, visMelding, figurverktoy, oppsettlenker, delTilstand, lesValg,
} from "../utforsker.js";

// ------------------------------------------------------------------ matematikk

/** Logaritmen med grunntall a. */
export const log = (a, x) => Math.log(x) / Math.log(a);

/** Alt som vises for grunntallet a og punktet x₀. */
export function analyser(a, x0) {
  const r = { a, x0, gyldig: a > 0 && Math.abs(a - 1) > 1e-9 };
  r.y0 = rens(a ** x0, 12);                                  // a^x₀
  if (!r.gyldig) return r;
  r.ln = rens(Math.log(a), 12);                              // ln a
  r.d = rens(r.ln * r.y0, 12);                               // (aˣ)′ i x₀
  r.log2 = rens(log(a, 2), 12); r.log4 = rens(log(a, 4), 12); r.log8 = rens(log(a, 8), 12);
  r.naerE = Math.abs(a - Math.E) < 0.02;
  return r;
}

// ------------------------------------------------------------------ oppsett

const STANDARD = { modus: "speil", a: 2, x0: 1 };
let modus = lesValg("modus", ["speil", "e"], STANDARD.modus);
const svg = $("graf");
const ks = new Koordinatsystem(svg, { xmin: -4, xmax: 8, ymin: -4, ymax: 8, tittel: "Grafen til eksponentialfunksjonen og logaritmefunksjonen" });

const visValg = {};
for (const boks of document.querySelectorAll("#visvalg input[type=checkbox]")) {
  visValg[boks.name] = boks;
  boks.addEventListener("change", () => ks.tegn());
}

const glidere = lagGlidere($("glidere"), [
  { navn: "a", etikett: "<i>a</i>grunntallet", beskrivelse: "a, grunntallet", min: 0.2, maks: 10, steg: 0.01, desimaler: 2, grense: [0.01, 100] },
  { navn: "x0", etikett: "<i>x</i>₀punktet", beskrivelse: "x null, x-verdien til punktet P", min: -3, maks: 3, steg: 0.1, desimaler: 2, grense: [-10, 10] },
], STANDARD, () => oppdater(true));

const velger = $("modus");
velger.value = modus;
velger.addEventListener("change", () => { modus = velger.value; oppdater(true); });

let r;

// ------------------------------------------------------------------ tegning

ks.vedTegning = () => {
  if (!r) return;
  const { a, x0 } = r;
  ks.funksjon((x) => a ** x);
  if (modus === "speil") {
    if (visValg.speil.checked) ks.linje(ks.xmin, ks.xmin, ks.xmax, ks.xmax, "g-hjelp");
    if (r.gyldig) ks.funksjon((x) => (x > 0 ? log(a, x) : NaN), "g-graf-2");
    if (visValg.speil.checked && r.gyldig) ks.linje(x0, r.y0, r.y0, x0, "g-hjelp");
    ks.punkt(x0, r.y0, { etikett: "P", plass: "ov-v" });
    if (r.gyldig) ks.punkt(r.y0, x0, { klasse: "g-punkt-2", etikett: "Q", plass: "under" });
  } else {
    if (visValg.speil.checked) ks.funksjon((x) => Math.exp(x), "g-graf-3");
    if (r.gyldig) ks.linje(ks.xmin, r.y0 + r.d * (ks.xmin - x0), ks.xmax, r.y0 + r.d * (ks.xmax - x0), "g-tangent");
    ks.punkt(x0, r.y0, { etikett: "P", plass: "ov-v" });
  }
};

// ------------------------------------------------------------------ tekst og verdier

function oppdaterTekst() {
  const { a, x0 } = r, at = tall(a, 2).replace(",", "{,}");
  const rader = [];
  let melding = "";
  if (!r.gyldig) {
    $("forskrift").innerHTML = `<p>${tex(`f(x) = ${at}^x`)}</p>`;
    rader.push(["P på aˣ", `(${tall(x0, 2)}, ${tallOmtrent(r.y0, 3)})`], ["logₐ x", "Finnes ikke (a = 1)", "bred"]);
    melding = `<strong>Grunntallet 1:</strong> ${tex("1^x = 1")} for alle ${tex("x")}, så grafen er vannrett, og den har ingen omvendt funksjon. Et grunntall må være positivt og ulikt 1.`;
  } else if (modus === "speil") {
    $("forskrift").innerHTML = `<p>${tex(`f(x) = ${at}^x`)}</p><p>${tex(`g(x) = \\log_{${at}} x`)}</p>`;
    rader.push(["P på aˣ", `(${tall(x0, 2)}, ${tallOmtrent(r.y0, 3)})`], ["Q på logₐ x", `(${tallOmtrent(r.y0, 3)}, ${tall(x0, 2)})`],
      ["logₐ 2", tallOmtrent(r.log2, 3)], ["logₐ 4", tallOmtrent(r.log4, 3)], ["logₐ 8", tallOmtrent(r.log8, 3)]);
    if (a < 1) melding = `<strong>Grunntall mellom 0 og 1:</strong> ${tex(`${at}^x`)} avtar, og da avtar ${tex(`\\log_{${at}} x`)} også. Logaritmen er negativ for ${tex("x > 1")}.`;
  } else {
    $("forskrift").innerHTML = `<p>${tex(`f(x) = ${at}^x`)}</p><p>${tex(`f'(x) = \\ln ${at} \\cdot ${at}^x`)}</p>`;
    rader.push(["P på aˣ", `(${tall(x0, 2)}, ${tallOmtrent(r.y0, 3)})`], ["f′(x₀)", tallOmtrent(r.d, 3)], ["f′(x₀) / f(x₀)", tallOmtrent(r.ln, 3)], ["ln a", tallOmtrent(r.ln, 3)]);
    if (r.naerE) melding = `<strong>Nesten e:</strong> Med ${tex("a \\approx e \\approx 2{,}718")} er stigningstallet lik funksjonsverdien i alle punkter. Derfor er ${tex("(e^x)' = e^x")}.`;
  }
  visVerdier($("verdier"), rader);
  visMelding($("melding"), melding);
  const sammendrag = !r.gyldig ? `Grunntall 1. Logaritmen finnes ikke.`
    : modus === "speil" ? `a = ${tall(a, 2)}. P = (${tall(x0, 2)}, ${tall(r.y0, 3)}), Q = (${tall(r.y0, 3)}, ${tall(x0, 2)}). Log 2 = ${tall(r.log2, 3)}.`
      : `a = ${tall(a, 2)}. Stigningstallet delt på funksjonsverdien er ${tall(r.ln, 3)}, som er ln a.`;
  ks.beskrivelse = sammendrag;
  return sammendrag;
}

// ------------------------------------------------------------------ oppdatering

function oppdater(fraBruker) {
  velger.value = modus;
  const v = verdier(glidere);
  r = analyser(v.a, v.x0);
  const sammendrag = oppdaterTekst();
  ks.tegn();
  if (fraBruker) delTilstand({ modus, a: v.a, x0: v.x0 }, sammendrag);
}

function settVerdier(ny) {
  if (ny.modus) modus = ny.modus;
  if ("a" in ny) glidere.a.sett(ny.a);
  if ("x0" in ny) glidere.x0.sett(ny.x0);
  oppdater(true);
  ks.tilbakestill();
}

figurverktoy({ ks, svg, filnavn: "logaritmer", tilpass: () => ks.tilbakestill(), tilbakestill: () => settVerdier(STANDARD) });
oppsettlenker(["a", "x0"], ["modus"], settVerdier, velger);

oppdater(false);

window.mattelabLogaritme = { analyser, log, hent: () => r };
