// Utforsker: delte funksjoner, kontinuitet og deriverbarhet (R1)
// f(x) = x² for x < a og mx + q for x ≥ a. Grenseverdiene fra venstre og høyre avgjør om f er kontinuerlig i a,
// og de deriverte fra venstre (2a) og høyre (m) avgjør om f er deriverbar der.
import { tall, Koordinatsystem, rens, svgEl } from "../felles.js";
import {
  $, tex, lagGlidere, verdier, visVerdier, visMelding, figurverktoy, oppsettlenker, delTilstand,
} from "../utforsker.js";

// ------------------------------------------------------------------ matematikk

/** Alt om skjøten i x = a. */
export function analyser(a, m, q) {
  const r = { a, m, q };
  r.venstre = rens(a * a, 12);             // grenseverdien fra venstre
  r.hoyre = rens(m * a + q, 12);           // grenseverdien fra høyre, og f(a)
  r.kont = Math.abs(r.venstre - r.hoyre) < 1e-9;
  r.dv = rens(2 * a, 12);                  // den deriverte fra venstre
  r.dh = m;                                // den deriverte fra høyre
  r.deriverbar = r.kont && Math.abs(r.dv - r.dh) < 1e-9;
  return r;
}

// ------------------------------------------------------------------ oppsett

const STANDARD = { a: 1, m: 1, q: 0 };
const svg = $("graf");
const ks = new Koordinatsystem(svg, { xmin: -4, xmax: 4, ymin: -3, ymax: 6, tittel: "Grafen til den delte funksjonen" });

const visValg = {};
for (const boks of document.querySelectorAll("#visvalg input[type=checkbox]")) {
  visValg[boks.name] = boks;
  boks.addEventListener("change", () => ks.tegn());
}

const glidere = lagGlidere($("glidere"), [
  { navn: "a", etikett: "<i>a</i>skjøten", beskrivelse: "a, der de to delene møtes", min: -2, maks: 2, steg: 0.5, desimaler: 1, grense: [-5, 5] },
  { navn: "m", etikett: "<i>m</i>stigningstallet", beskrivelse: "m, stigningstallet til linja", min: -4, maks: 4, steg: 0.5, desimaler: 1, grense: [-20, 20] },
  { navn: "q", etikett: "<i>q</i>konstantleddet", beskrivelse: "q, konstantleddet til linja", min: -4, maks: 4, steg: 0.5, desimaler: 1, grense: [-20, 20] },
], STANDARD, () => oppdater(true));

let r;

// ------------------------------------------------------------------ tegning

ks.vedTegning = () => {
  if (!r) return;
  const { a, m, q } = r;
  ks.funksjon((x) => (x < a ? x * x : NaN));
  ks.funksjon((x) => (x >= a ? m * x + q : NaN));
  if (visValg.tangenter.checked) {
    // Tangentene fra hver side, et stykke ut fra skjøten
    ks.linje(a - 1.5, r.venstre - 1.5 * r.dv, a, r.venstre, "g-tangent");
    ks.linje(a, r.hoyre, a + 1.5, r.hoyre + 1.5 * r.dh, "g-sekant");
  }
  if (!r.kont) {
    // Åpen ring der venstre del slutter, fylt punkt der høyre del starter
    const g = svgEl("circle", { class: "g-punkt-hul", cx: ks.sx(a), cy: ks.sy(r.venstre), r: 6 }, ks.lagPunkter);
    g.setAttribute("aria-hidden", "true");
  }
  ks.punkt(a, r.hoyre, { etikett: `f(${tall(a, 1)})`, plass: "ov" });
};

// ------------------------------------------------------------------ tekst og verdier

function oppdaterTekst() {
  const { a, m, q } = r, t = (x) => tall(x, 2).replace(",", "{,}");
  $("forskrift").innerHTML = `<p>${tex(`f(x) = \\begin{cases} x^2 & x < ${t(a)} \\\\ ${m === 0 ? "" : m === 1 ? "" : m === -1 ? "-" : t(m)}${m === 0 ? "" : "x"}${m !== 0 && q === 0 ? "" : q < 0 ? ` - ${t(-q)}` : m === 0 ? t(q) : ` + ${t(q)}`} & x \\geq ${t(a)} \\end{cases}`)}</p>`;
  visVerdier($("verdier"), [
    ["Fra venstre", tall(r.venstre, 2)], ["Fra høyre", tall(r.hoyre, 2)], ["Kontinuerlig?", r.kont ? "Ja" : "Nei"],
    ["f′ fra venstre", tall(r.dv, 2)], ["f′ fra høyre", tall(r.dh, 2)], ["Deriverbar?", r.deriverbar ? "Ja" : "Nei"],
  ]);
  const melding = !r.kont
    ? `<strong>Hopp:</strong> Grafen nærmer seg ${tex(t(r.venstre))} fra venstre og ${tex(t(r.hoyre))} fra høyre. Grenseverdien finnes ikke, så ${tex("f")} er ikke kontinuerlig i ${tex(`x = ${t(a)}`)}.`
    : !r.deriverbar
      ? `<strong>Knekk:</strong> ${tex("f")} er kontinuerlig, men de deriverte fra venstre (${tex(t(r.dv))}) og høyre (${tex(t(r.dh))}) er ulike. Grafen har en knekk, så ${tex("f")} er ikke deriverbar i ${tex(`x = ${t(a)}`)}.`
      : `<strong>Glatt skjøt:</strong> Delene møtes, og de har samme stigningstall. ${tex("f")} er både kontinuerlig og deriverbar i ${tex(`x = ${t(a)}`)}.`;
  visMelding($("melding"), melding);
  const sammendrag = `Skjøt i x = ${tall(a, 1)}. Fra venstre ${tall(r.venstre, 2)}, fra høyre ${tall(r.hoyre, 2)}. ${r.kont ? "Kontinuerlig" : "Ikke kontinuerlig"}. ${r.deriverbar ? "Deriverbar" : "Ikke deriverbar"}.`;
  ks.beskrivelse = sammendrag;
  return sammendrag;
}

// ------------------------------------------------------------------ oppdatering

function oppdater(fraBruker) {
  const v = verdier(glidere);
  r = analyser(v.a, v.m, v.q);
  const sammendrag = oppdaterTekst();
  ks.tegn();
  if (fraBruker) delTilstand(v, sammendrag);
}

function settVerdier(ny) {
  for (const n of ["a", "m", "q"]) if (n in ny) glidere[n].sett(ny[n]);
  oppdater(true);
}

figurverktoy({ ks, svg, filnavn: "delte-funksjoner", tilpass: () => ks.tilbakestill(), tilbakestill: () => settVerdier(STANDARD) });
oppsettlenker(["a", "m", "q"], [], settVerdier, glidere.a.element.querySelector("input"));

oppdater(false);

window.mattelabDelt = { analyser, hent: () => r };
