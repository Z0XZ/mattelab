// mattelab.no – fire representasjoner: kortsortering med graf, uttrykk, verditabell og beskrivelse i ord.
//
// For hver funksjon lages fire kort. Elevene sorterer kortene i grupper som hører sammen. Funksjonene
// velges slik at noen ligner på hverandre (samme konstantledd, samme toppunkt), så elevene må se nøye etter.
// Funksjonene lages fra frøene i settet, men er uavhengige av oppgavetypene: «Nye tall» gir nye funksjoner.
// lagRepresentasjoner() gir dataene uten HTML, så testene kan sjekke at de fire kortene viser samme funksjon.

import { tilHtml } from "./tekst.js";
import { tegnFigur } from "./figurer.js";
import { lagTilfeldigFra } from "../tilfeldig.js";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Tall i TeX med desimalkomma: 2.5 → 2{,}5. */
const tt = (x) => String(Math.round(x * 1000) / 1000).replace(".", "{,}");
/** Tall i vanlig tekst med ekte minustegn og komma. */
const tekstTall = (x) => String(Math.round(x * 1000) / 1000).replace("-", "−").replace(".", ",");
const ledd = (q) => (q === 0 ? "" : ` ${q < 0 ? "-" : "+"} ${tt(Math.abs(q))}`);
const koef = (a) => (a === 1 ? "" : a === -1 ? "-" : a === 0.5 ? "\\tfrac{1}{2}" : a === -0.5 ? "-\\tfrac{1}{2}" : tt(a));

// ---------------------------------------------------------------- funksjonene

function lineaer(r) {
  const a = r.velg([-3, -2, -1, -0.5, 0.5, 1, 2, 3]), b = r.heltall(-4, 4);
  const xs = Math.abs(a) === 0.5 ? [-2, 0, 2, 4] : [-1, 0, 1, 2];
  const steg = Math.abs(a) === 0.5 ? 2 : 1;
  return {
    familie: "lineaer", nokkel: `l${a};${b}`,
    f: (x) => a * x + b,
    uttrykk: `f(x) = ${koef(a)}x${ledd(b)}`,
    xs,
    beskrivelse: `Grafen er en rett linje som skjærer $y$-aksen i $${tt(b)}$. Når $x$ øker med $${steg}$, ${a > 0 ? "øker" : "minker"} $y$ med $${tt(Math.abs(a * steg))}$.`,
    vindu: [-5, 5, -8, 8],
    figurtekst: `Rett linje som går gjennom punktene (0, ${tekstTall(b)}) og (${steg}, ${tekstTall(a * steg + b)}).`,
  };
}

function andregrad(r) {
  const a = r.velg([1, -1, 2, -2]), p = r.heltall(-3, 3), q = r.heltall(-4, 4);
  const poly = [a * p * p + q, -2 * a * p, a];
  const ledd2 = (c, v) => (c === 0 ? "" : ` ${c < 0 ? "-" : "+"} ${Math.abs(c) === 1 && v ? "" : Math.abs(c)}${v}`);
  const uttrykk = `f(x) = ${a === 1 ? "" : a === -1 ? "-" : a}x^2${ledd2(poly[1], "x")}${ledd2(poly[0], "")}`;
  return {
    familie: "andregrad", nokkel: `a${a};${p};${q}`,
    f: (x) => a * (x - p) ** 2 + q,
    uttrykk,
    // Fire x-verdier rundt toppunktet, så symmetrien synes i tabellen
    xs: [p - 1, p, p + 1, p + 2],
    beskrivelse: `Grafen har ${a > 0 ? "bunnpunkt" : "toppunkt"} i $(${p}, ${q})$ og skjærer $y$-aksen i $${poly[0]}$.`,
    vindu: [-6, 6, -10, 10],
    figurtekst: `Parabel med ${a > 0 ? "bunnpunkt" : "toppunkt"} i (${tekstTall(p)}, ${tekstTall(q)}) som skjærer y-aksen i ${tekstTall(poly[0])}.`,
  };
}

function eksponentiell(r) {
  const [b, ord] = r.velg([[2, "dobles"], [3, "tredobles"], [0.5, "halveres"], [1.5, "øker med 50 %"]]);
  const c = b === 0.5 ? r.velg([8, 16, 32]) : b === 1.5 ? r.velg([2, 4, 8]) : r.velg([1, 2, 3, 4]);
  const maks = Math.max(c, c * b ** 3);
  return {
    familie: "eksponentiell", nokkel: `e${b};${c}`,
    f: (x) => c * b ** x,
    uttrykk: `f(x) = ${c === 1 ? "" : `${c} \\cdot `}${tt(b)}^x`,
    xs: [0, 1, 2, 3],
    beskrivelse: `Funksjonen starter på $${c}$ når $x = 0$, og ${b === 1.5 ? "øker med $50\\,\\%$" : ord} hver gang $x$ øker med $1$.`,
    vindu: [-1, 4, 0, Math.ceil((maks * 1.15) / 5) * 5],
    figurtekst: `Eksponentiell kurve som går gjennom (0, ${tekstTall(c)}) og (1, ${tekstTall(c * b)}).`,
  };
}

const LAG = { lineaer, andregrad, eksponentiell };

/**
 * Funksjonene og kortene, uten HTML. Gir { funksjoner: [{ …, nr }], kort: [{ type, funksjon, tom }] }.
 * Kortene er stokket. Med tommeKort er ett tilfeldig kort i hver gruppe tomt, til å fylle ut selv.
 */
export function lagRepresentasjoner(oppsett, valg) {
  // Frøet: oppsett.fro (aktivitetssiden) og eventuelle blokker (eldre lenker fra generatoren)
  const r = lagTilfeldigFra((oppsett.fro || 0) + oppsett.blokker.reduce((a, b) => a + b.fro, 0) + 401);
  const familier = valg.funksjoner === "blandet" ? ["lineaer", "andregrad", "eksponentiell"] : [valg.funksjoner];
  const funksjoner = [], brukt = new Set();
  for (let i = 0, forsok = 0; funksjoner.length < valg.antall && forsok < 500; forsok++) {
    const f = LAG[familier[i % familier.length]](r);
    const tabell = f.xs.map((x) => f.f(x)).join();
    if (brukt.has(f.nokkel) || brukt.has(f.uttrykk) || brukt.has(f.beskrivelse) || brukt.has(f.familie + tabell)) continue;
    [f.nokkel, f.uttrykk, f.beskrivelse, f.familie + tabell].forEach((x) => brukt.add(x));
    f.nr = funksjoner.length + 1;
    funksjoner.push(f);
    i++;
  }
  const TYPER = ["graf", "uttrykk", "tabell", "beskrivelse"];
  let kort = funksjoner.flatMap((f) => {
    const tomt = valg.tomme ? Math.floor(r.tall() * 4) : -1;
    return TYPER.map((type, k) => ({ type, funksjon: f, tom: k === tomt }));
  });
  for (let i = kort.length - 1; i > 0; i--) { const j = Math.floor(r.tall() * (i + 1)); [kort[i], kort[j]] = [kort[j], kort[i]]; }
  return { funksjoner, kort };
}

// ---------------------------------------------------------------- HTML

const NAVN = { graf: "Graf", uttrykk: "Uttrykk", tabell: "Verditabell", beskrivelse: "Beskrivelse" };

/** Verditabellen som en vanlig tabell. Den krymper med kortet, så den passer på papir uten rullefelt. */
const tabellHtml = (f) => `<table class="rep-verdier"><tbody>`
  + `<tr><th scope="row">${tilHtml("$x$")}</th>${f.xs.map((x) => `<td>${tilHtml(`$${tt(x)}$`)}</td>`).join("")}</tr>`
  + `<tr><th scope="row">${tilHtml("$f(x)$")}</th>${f.xs.map((x) => `<td>${tilHtml(`$${tt(f.f(x))}$`)}</td>`).join("")}</tr></tbody></table>`;
const graf = (f) => tegnFigur({ type: "graf", vindu: f.vindu, kurver: [{ f: f.f }], beskrivelse: f.figurtekst });

function innhold(type, f) {
  if (type === "graf") return `<figure class="rep-figur">${graf(f)}</figure>`;
  if (type === "uttrykk") return `<p class="rep-uttrykk">${tilHtml(`$${f.uttrykk}$`)}</p>`;
  if (type === "tabell") return `<div class="rep-tabell">${tabellHtml(f)}</div>`;
  return `<p class="rep-beskrivelse">${tilHtml(f.beskrivelse)}</p>`;
}

const representasjoner = {
  id: "representasjoner",
  gruppe: "spill",
  tittel: "Fire representasjoner",
  beskrivelse: "Kort med graf, uttrykk, verditabell og beskrivelse i ord for flere funksjoner. Elevene sorterer kortene i grupper som hører sammen. «Nye tall» gir nye funksjoner.",
  // Innholdet er funksjoner, ikke oppgavetyper. Disse valgene står i steg 2 på aktivitetssiden.
  innhold: ["funksjoner", "antall"],
  innstillinger: [
    { id: "funksjoner", type: "valg", tittel: "Funksjoner", standard: "lineaer", valg: [
      { verdi: "lineaer", tekst: "Lineære" }, { verdi: "andregrad", tekst: "Andregradsfunksjoner" }, { verdi: "eksponentiell", tekst: "Eksponentialfunksjoner" }, { verdi: "blandet", tekst: "Blandet" },
    ] },
    { id: "antall", type: "valg", tittel: "Antall funksjoner", standard: 6, valg: [4, 5, 6, 8].map((v) => ({ verdi: v, tekst: `${v} (${4 * v} kort)` })) },
    { id: "tomme", type: "avpaa", tittel: "Ett tomt kort i hver gruppe, som elevene lager selv", standard: false },
    { id: "fasit", type: "avpaa", tittel: "Fasit på egen side bak", standard: true },
  ],
  vis({ oppsett, valg }) {
    const { funksjoner, kort } = lagRepresentasjoner(oppsett, valg);
    const html = kort.map((k) => `<li class="rep-kort rep-${k.type}${k.tom ? " rep-tomt" : ""}"><span class="rep-type">${NAVN[k.type]}</span>`
      + (k.tom ? `<p class="rep-lag">Lag dette kortet selv.</p>` : innhold(k.type, k.funksjon)) + `</li>`).join("");
    const tittel = esc(oppsett.tittel && oppsett.tittel !== "Oppgaver" ? oppsett.tittel : "Fire representasjoner");
    let ut = `<article class="ark ark-representasjoner"><header class="ark-hode"><h2 class="ark-tittel">${tittel}</h2>`
      + `<p class="ark-ingress">${oppsett.ingress ? tilHtml(oppsett.ingress) + " " : ""}Klipp ut kortene. Sorter dem i grupper med fire kort som viser den samme funksjonen: en graf, et uttrykk, en verditabell og en beskrivelse.${valg.tomme ? " Noen kort er tomme. Lag dem selv." : ""}</p></header>`
      + `<ol class="rep-kortene">${html}</ol></article>`;
    if (valg.fasit) {
      const rader = funksjoner.map((f) => `<li class="rep-rad"><span class="ark-nr">${f.nr}</span><div class="rep-rad-figur">${graf(f)}</div><div>${tilHtml(`$${f.uttrykk}$`)}</div><div class="rep-tabell">${tabellHtml(f)}</div><div>${tilHtml(f.beskrivelse)}</div></li>`).join("");
      ut += `<article class="ark ark-fasit"><header class="ark-hode"><h2 class="ark-tittel">Fasit: ${tittel}</h2><p class="ark-ingress">Hver rad er én gruppe: graf, uttrykk, verditabell og beskrivelse.</p></header><ol class="rep-fasit">${rader}</ol></article>`;
    }
    return ut;
  },
};

export { representasjoner };
