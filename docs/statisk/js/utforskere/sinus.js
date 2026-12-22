// Utforsker: sinussetningen, én eller to trekanter (1T)
// Gitt vinkel A, siden b = AC og siden a = BC (overfor A). A ligger i origo, C på en stråle med vinkel A, og B på x-aksen.
// B ligger der sirkelen med sentrum C og radius a skjærer x-aksen: x = b cos A ± √(a² − b² sin² A). Det kan gi ingen,
// én eller to trekanter, og da har sin B = b sin A / a to løsninger B og 180° − B.
import { tall, Koordinatsystem, rens, svgEl } from "../felles.js";
import {
  $, tex, lagGlidere, verdier, visVerdier, visMelding, figurverktoy, oppsettlenker, delTilstand, tilpassVindu,
} from "../utforsker.js";

const RAD = Math.PI / 180;

// ------------------------------------------------------------------ matematikk

/** Trekantene for vinkel A (grader), b = AC og a = BC. */
export function analyser(A, b, a) {
  const r = { A, b, a };
  r.C = [b * Math.cos(A * RAD), b * Math.sin(A * RAD)];
  r.h = rens(b * Math.sin(A * RAD), 9);                 // avstanden fra C ned til grunnlinja
  r.sinB = r.h / a;
  const d = a * a - r.h * r.h;
  const xs = d < -1e-9 ? [] : d < 1e-9 ? [r.C[0]] : [r.C[0] - Math.sqrt(d), r.C[0] + Math.sqrt(d)];
  // Bare punkter til høyre for A gir en trekant
  r.trekanter = xs.filter((x) => x > 1e-9).map((x) => {
    const B = 180 - Math.atan2(r.C[1], r.C[0] - x) / RAD;   // vinkelen ved B: mellom BA (mot venstre) og BC
    return { x, B: rens(B, 9), Cv: rens(180 - A - B, 9), c: rens(x, 9) };
  }).sort((p, q) => p.B - q.B);
  return r;
}

// ------------------------------------------------------------------ oppsett

const STANDARD = { A: 30, b: 8, a: 6 };
const svg = $("graf");
const ks = new Koordinatsystem(svg, { xmin: -2, xmax: 16, ymin: -3, ymax: 10, tittel: "Trekantene med vinkel A og sidene a og b" });

const visValg = {};
for (const boks of document.querySelectorAll("#visvalg input[type=checkbox]")) {
  visValg[boks.name] = boks;
  boks.addEventListener("change", () => ks.tegn());
}

const glidere = lagGlidere($("glidere"), [
  { navn: "A", etikett: "<i>A</i>vinkelen", beskrivelse: "A, vinkelen i hjørnet A, i grader", min: 10, maks: 150, steg: 1, desimaler: 0, grense: [1, 179] },
  { navn: "b", etikett: "<i>b</i>siden AC", beskrivelse: "b, lengden av siden AC", min: 2, maks: 10, steg: 0.5, desimaler: 1, grense: [0.5, 30] },
  { navn: "a", etikett: "<i>a</i>siden BC", beskrivelse: "a, lengden av siden BC, overfor vinkel A", min: 1, maks: 12, steg: 0.5, desimaler: 1, grense: [0.5, 30] },
], STANDARD, () => oppdater(true));

let r;

// ------------------------------------------------------------------ tegning

ks.vedTegning = () => {
  if (!r) return;
  const [cx, cy] = r.C;
  // Strålen fra A gjennom C og grunnlinja
  ks.linje(0, 0, cx * 3, cy * 3, "g-hjelp");
  ks.linje(-1, 0, ks.xmax, 0, "g-hjelp");
  if (visValg.sirkel.checked) {
    svgEl("circle", { class: "g-hjelp", cx: ks.sx(cx), cy: ks.sy(cy), r: Math.abs(ks.sx(r.a) - ks.sx(0)), fill: "none" }, ks.lagInnhold);
  }
  r.trekanter.forEach((t, i) => {
    ks.mangekant([[0, 0], [t.x, 0], [cx, cy]], i === 0 ? "g-fyll" : "g-fyll-2");
    ks.linje(0, 0, t.x, 0, i === 0 ? "g-graf" : "g-graf-2");
    ks.linje(t.x, 0, cx, cy, i === 0 ? "g-graf" : "g-graf-2");
    ks.punkt(t.x, 0, { etikett: r.trekanter.length === 2 ? `B${i + 1}` : "B", plass: "under", klasse: i === 0 ? "g-punkt" : "g-punkt-2" });
  });
  ks.linje(0, 0, cx, cy, "g-graf-3");
  ks.punkt(0, 0, { etikett: "A", plass: "under-v", klasse: "g-punkt-2" });
  ks.punkt(cx, cy, { etikett: "C", plass: "ov", klasse: "g-punkt-2" });
};

// ------------------------------------------------------------------ tekst og verdier

function oppdaterTekst() {
  const { A, b, a } = r, n = r.trekanter.length, g = (v) => `${tall(v, 1)}°`;
  $("forskrift").innerHTML = `<p>${tex("\\dfrac{\\sin B}{b} = \\dfrac{\\sin A}{a}")}</p><p>${tex(`\\sin B = \\dfrac{${tall(b, 1).replace(",", "{,}")} \\cdot \\sin ${A}^\\circ}{${tall(a, 1).replace(",", "{,}")}}`)}</p>`;
  const rader = [["h = b · sin A", tall(r.h, 2)], ["sin B", r.sinB <= 1 + 1e-9 ? tall(Math.min(1, r.sinB), 3) : "Større enn 1"], ["Antall trekanter", String(n)]];
  r.trekanter.forEach((t, i) => rader.push([n === 2 ? `B${i + 1}` : "B", g(t.B)], [n === 2 ? `C${i + 1}` : "C", g(t.Cv)]));
  visVerdier($("verdier"), rader);
  let melding;
  if (n === 0) melding = r.sinB > 1 + 1e-9
    ? `<strong>Ingen trekant:</strong> ${tex("a")} er kortere enn høyden ${tex("h")}, så sirkelen når ikke ned til grunnlinja. Da er ${tex("\\sin B > 1")}, og det finnes ingen vinkel.`
    : `<strong>Ingen trekant:</strong> Sirkelen treffer grunnlinja bare til venstre for ${tex("A")}. Med ${tex("A \\geq 90^\\circ")} må ${tex("a")} være lengre enn ${tex("b")}.`;
  else if (n === 1 && Math.abs(r.sinB - 1) < 1e-9) melding = `<strong>Én trekant, med rett vinkel:</strong> ${tex("a = h")}, så sirkelen akkurat når grunnlinja. Da er ${tex("\\sin B = 1")} og ${tex("B = 90^\\circ")}.`;
  else if (n === 1) melding = `<strong>Én trekant:</strong> ${tex("\\sin B")} har to løsninger, ${tex("B")} og ${tex("180^\\circ - B")}, men den andre gir ingen trekant fordi ${tex("A + B")} da blir minst ${tex("180^\\circ")}.`;
  else melding = `<strong>To trekanter:</strong> ${tex("h < a < b")}, så sirkelen treffer grunnlinja to ganger. ${tex(`B_1 = ${tall(r.trekanter[0].B, 1).replace(",", "{,}")}^\\circ`)} og ${tex(`B_2 = 180^\\circ - B_1 = ${tall(r.trekanter[1].B, 1).replace(",", "{,}")}^\\circ`)} har samme sinus.`;
  visMelding($("melding"), melding);
  const sammendrag = `A = ${A} grader, b = ${tall(b, 1)}, a = ${tall(a, 1)}. ${n === 0 ? "Ingen trekant" : n === 1 ? "Én trekant" : "To trekanter"}.${n ? ` B = ${r.trekanter.map((t) => tall(t.B, 1)).join(" eller ")} grader.` : ""}`;
  ks.beskrivelse = sammendrag;
  return sammendrag;
}

// ------------------------------------------------------------------ oppdatering

function oppdater(fraBruker) {
  const v = verdier(glidere);
  r = analyser(v.A, v.b, v.a);
  const sammendrag = oppdaterTekst();
  ks.tegn();
  if (fraBruker) delTilstand(v, sammendrag);
}

function settVerdier(ny) {
  for (const n of ["A", "b", "a"]) if (n in ny) glidere[n].sett(ny[n]);
  oppdater(true);
}

const vis = () => tilpassVindu(ks, [[0, 0], r.C, ...r.trekanter.map((t) => [t.x, 0]), [r.C[0] + r.a, 0], [r.C[0] - r.a, r.C[1] - r.a]], 6, 1.2);
figurverktoy({ ks, svg, filnavn: "sinussetningen", tilpass: vis, tilbakestill: () => settVerdier(STANDARD) });
oppsettlenker(["A", "b", "a"], [], settVerdier, glidere.A.element.querySelector("input"));

oppdater(false);

window.mattelabSinus = { analyser, hent: () => r };
