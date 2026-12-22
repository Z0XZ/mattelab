// mattelab.no – visningene i oppgavegeneratoren.
//
// En visning gjør et hefte om til noe som kan skrives ut eller brukes på skjermen.
// Hver visning har innstillinger med samme skjema som oppgavetypene, og en funksjon
//   vis({ oppsett, valg, lag }) → HTML
// og eventuelt tavle({ oppsett, valg }) → { tittel, intro, kort: [{ html, svar }] } til «Vis på tavla» (oppgavetavle.html).
// der lag(variant) gir oppgavene (se hefte.js). En ny visning, for eksempel tavlevisning
// eller eksport til LaTeX, legges til i VISNINGER nederst. Oppgavetypene trenger ingen endring.

import { tilHtml } from "./tekst.js";
import { tegnFigur } from "./figurer.js";
import { tarsia, loop, domino, memory, bingo, skattejakt, start } from "./spill.js";
import { flervalg, finnFeilen } from "./diagnose.js";
import { representasjoner } from "./representasjoner.js";
import { lagHefte } from "./hefte.js";
import { kartlegging } from "../lop/visning.js";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export { tilHtml };

const BOKSTAVER = "abcdefghijklmnopqrstuvwxyz";
/** Navnet på en variant: A, B, C … */
export const variantNavn = (i) => String.fromCharCode(65 + i);

/** Figuren til en oppgave, eller tom tekst. */
export const figurHtml = (o, klasse = "ark-figur") => (o.figur ? `<figure class="${klasse}">${tegnFigur(o.figur)}</figure>` : "");
const PLASS = { ingen: 0, litt: 1, mye: 2 };

/**
 * Del oppgavene i en blokk i grupper. Oppgaver med samme instruks og kort form blir én gruppe
 * (deloppgaver a, b, c …) når blokken er «samlet». Andre oppgaver blir grupper med én oppgave.
 * Gir [{ instruks, oppgaver, samlet }] i den rekkefølgen gruppene først dukker opp.
 */
export function grupper(b) {
  const instruks = (o) => o.instruks || b.typeDef.felles || null;
  if (!b.samlet) return b.oppgaver.map((o) => ({ instruks: null, oppgaver: [o], samlet: false }));
  const ut = [], etter = new Map();
  for (const o of b.oppgaver) {
    // Oppgaver med figur står alltid for seg
    const i = o.kort && !o.figur ? instruks(o) : null;
    if (i && etter.has(i)) { etter.get(i).oppgaver.push(o); continue; }
    const g = { instruks: i, oppgaver: [o], samlet: !!i };
    if (i) etter.set(i, g);
    ut.push(g);
  }
  // En gruppe med bare én oppgave vises som vanlig oppgave
  for (const g of ut) if (g.oppgaver.length === 1) g.samlet = false;
  return ut;
}

/** Topp på arket: navnelinje, tittel og ingress. merke er for eksempel «Variant A». */
function hode(oppsett, navn, tittel = oppsett.tittel, merke = "") {
  return `<header class="ark-hode">`
    + (navn ? `<p class="ark-navn"><span>Navn:</span><span class="ark-linje"></span><span>Klasse:</span><span class="ark-linje ark-linje-kort"></span><span>Dato:</span><span class="ark-linje ark-linje-kort"></span></p>` : "")
    + `<h2 class="ark-tittel">${esc(tittel || "Oppgaver")}${merke ? ` <span class="lapp-kode">${esc(merke)}</span>` : ""}</h2>`
    + (oppsett.ingress ? `<p class="ark-ingress">${tilHtml(oppsett.ingress)}</p>` : "")
    + `</header>`;
}

const plass = (o, faktor) => (faktor ? `<div class="ark-plass" style="--plass: ${(o.plass || 2) * faktor}" aria-hidden="true"></div>` : "");

/**
 * Oppgavene med fortløpende nummer. Grupper blir én oppgave med deloppgaver. svar: svaret under hver oppgave,
 * bare på skjermen (skjules ved utskrift). data-blokk er plassen til oppgavetypen i settet.
 * Gir { html, fasit } der fasit er en liste med { nr, deler: [{ bokstav, o }] }.
 */
function oppgaveliste(hefte, { plass: p = "litt", kolonner = 2, overskrifter = false, svar = false } = {}) {
  const faktor = PLASS[p] ?? 1;
  const ut = [], fasit = [];
  let nr = 0;
  const vis = (o) => (svar ? `<div class="ark-svar"><span class="visuelt-skjult">Svar: </span>${tilHtml(o.svar)}</div>` : "");
  for (const [i0, b] of hefte.blokker.entries()) {
    if (overskrifter) ut.push(`<li class="ark-overskrift"><h3>${esc(b.typeDef.tittel)}</h3></li>`);
    for (const g of grupper(b)) {
      nr++;
      if (g.samlet) {
        const deler = g.oppgaver.map((o, i) => `<li><span class="ark-bokstav">${BOKSTAVER[i]})</span><div class="ark-tekst">${tilHtml(o.kort)}</div>${vis(o)}${plass(o, faktor)}</li>`);
        ut.push(`<li class="ark-oppgave" data-blokk="${i0}"><span class="ark-nr">${nr}</span><div class="ark-innhold"><p>${tilHtml(g.instruks)}</p>`
          + `<ol class="ark-deler" style="--kol: ${kolonner}">${deler.join("")}</ol></div></li>`);
        fasit.push({ nr, deler: g.oppgaver.map((o, i) => ({ bokstav: BOKSTAVER[i], o })) });
      } else {
        const o = g.oppgaver[0];
        ut.push(`<li class="ark-oppgave${o.figur ? " ark-med-figur" : ""}" data-blokk="${i0}"><span class="ark-nr">${nr}</span><div class="ark-innhold"><div class="ark-tekst">${tilHtml(o.tekst)}</div>${figurHtml(o)}${vis(o)}${plass(o, faktor)}</div></li>`);
        fasit.push({ nr, deler: [{ bokstav: "", o }] });
      }
    }
  }
  return { html: `<ol class="ark-oppgaver">${ut.join("")}</ol>`, fasit };
}

/** Fasiten: bare svar, eller løsningsforslag med stegene. */
function fasitliste(fasit, medLosning) {
  return `<ol class="ark-fasitliste">` + fasit.map(({ nr, deler }) => {
    const innhold = deler.map(({ bokstav, o }) => {
      const tekst = medLosning && o.losning ? o.losning.map((l) => `<p>${tilHtml(l)}</p>`).join("") : `<p>${tilHtml(o.svar)}</p>`;
      return `<div class="ark-fasitdel">${bokstav ? `<span class="ark-bokstav">${bokstav})</span>` : ""}<div>${tekst}</div></div>`;
    }).join("");
    return `<li><span class="ark-nr">${nr}</span><div class="ark-fasitdeler${medLosning ? "" : " ark-bare-svar"}">${innhold}</div></li>`;
  }).join("") + `</ol>`;
}

const tom = `<p class="ark-tom">Legg til oppgavetyper, så kommer oppgavene her.</p>`;

// ---------------------------------------------------------------- visningene

const arbeidsark = {
  id: "arbeidsark",
  tittel: "Arbeidsark",
  beskrivelse: "Oppgavene etter hverandre med plass til å skrive, og fasiten på egen side bak.",
  innstillinger: [
    { id: "fasit", type: "valg", tittel: "Fasit", standard: "svar", valg: [
      { verdi: "svar", tekst: "Svar bak i heftet" },
      { verdi: "losning", tekst: "Løsningsforslag bak i heftet" },
      { verdi: "ingen", tekst: "Ingen fasit" },
    ] },
    { id: "plass", type: "valg", tittel: "Skriveplass", standard: "litt", valg: [
      { verdi: "ingen", tekst: "Ingen" }, { verdi: "litt", tekst: "Litt" }, { verdi: "mye", tekst: "Mye" },
    ] },
    { id: "kolonner", type: "valg", tittel: "Kolonner for deloppgaver", standard: 2, valg: [
      { verdi: 1, tekst: "1" }, { verdi: 2, tekst: "2" }, { verdi: 3, tekst: "3" },
    ] },
    { id: "varianter", type: "valg", tittel: "Varianter", standard: 1, valg: [
      { verdi: 1, tekst: "1" }, { verdi: 2, tekst: "2 (A og B)" }, { verdi: 3, tekst: "3" }, { verdi: 4, tekst: "4" },
    ] },
    { id: "navn", type: "avpaa", tittel: "Linje for navn, klasse og dato", standard: true },
    { id: "overskrifter", type: "avpaa", tittel: "Navnet på oppgavetypen som overskrift", standard: false },
  ],
  vis({ oppsett, valg, lag, svar }) {
    if (!oppsett.blokker.length) return tom;
    // Hver variant har de samme oppgavetypene med andre tall. Fasiten for alle variantene står bak.
    const ark = [], fasiter = [];
    for (let v = 0; v < valg.varianter; v++) {
      const merke = valg.varianter > 1 ? `Variant ${variantNavn(v)}` : "";
      const { html, fasit } = oppgaveliste(lag(v), { ...valg, svar });
      ark.push(`<article class="ark ark-arbeidsark">${hode(oppsett, valg.navn, oppsett.tittel, merke)}${html}</article>`);
      if (valg.fasit !== "ingen") {
        fasiter.push(`<article class="ark ark-fasit"><header class="ark-hode"><h2 class="ark-tittel">${valg.fasit === "losning" ? "Løsningsforslag" : "Fasit"}: ${esc(oppsett.tittel || "Oppgaver")}${merke ? ` <span class="lapp-kode">${merke}</span>` : ""}</h2></header>`
          + fasitliste(fasit, valg.fasit === "losning") + `</article>`);
      }
    }
    return ark.join("") + fasiter.join("");
  },
  /** Oppgavene én og én på storskjermen, med løsningsforslaget bak «Vis svar». */
  tavle({ oppsett }) {
    const kort = lagHefte(oppsett, 0).blokker.flatMap((b) => b.oppgaver.map((o) => ({
      html: tilHtml(o.tekst) + figurHtml(o, "ot-figur"),
      svar: (o.losning && o.losning.length ? o.losning : [o.svar]).map((l) => `<p>${tilHtml(l)}</p>`).join(""),
    })));
    return { tittel: oppsett.tittel || "Oppgaver", intro: "Oppgavene én og én. Løsningsforslaget ligger bak «Vis svar».", kort };
  },
};

const lapper = {
  id: "lapper",
  tittel: "Exit-lapper",
  beskrivelse: "Flere små lapper per ark, til å klippe ut. Hver lapp kan få egne tall, så sidemannen har andre oppgaver.",
  innstillinger: [
    { id: "antall", type: "valg", tittel: "Antall lapper", standard: 4, valg: [
      { verdi: 2, tekst: "2" }, { verdi: 4, tekst: "4" }, { verdi: 6, tekst: "6" }, { verdi: 8, tekst: "8" },
    ] },
    { id: "ulike", type: "avpaa", tittel: "Ulike tall på hver lapp", standard: true },
    { id: "navn", type: "avpaa", tittel: "Linje for navn", standard: true },
    { id: "fasit", type: "avpaa", tittel: "Fasit på egen side bak", standard: true },
  ],
  vis({ oppsett, valg, lag }) {
    if (!oppsett.blokker.length) return tom;
    const kode = (i) => (valg.ulike ? String.fromCharCode(65 + i) : "");
    const lappene = [], fasiter = [];
    for (let i = 0; i < valg.antall; i++) {
      const hefte = lag(valg.ulike ? i : 0);
      const { html, fasit } = oppgaveliste(hefte, { plass: "litt", kolonner: 1 });
      lappene.push(`<section class="lapp" aria-label="Lapp ${i + 1}"><header class="lapp-hode"><h2 class="ark-tittel">${esc(oppsett.tittel || "Exit-lapp")}</h2>`
        + (kode(i) ? `<span class="lapp-kode">${kode(i)}</span>` : "") + `</header>`
        + (valg.navn ? `<p class="ark-navn"><span>Navn:</span><span class="ark-linje"></span></p>` : "")
        + (oppsett.ingress ? `<p class="ark-ingress">${tilHtml(oppsett.ingress)}</p>` : "")
        + html + `</section>`);
      if (i === 0 || valg.ulike) fasiter.push(`<section class="lapp-fasit"><h3>${kode(i) ? `Lapp ${kode(i)}` : "Alle lappene"}</h3>${fasitliste(fasit, false)}</section>`);
    }
    let ut = `<article class="ark ark-lapper"><div class="lapper" style="--lapper: ${valg.antall}">${lappene.join("")}</div></article>`;
    if (valg.fasit) ut += `<article class="ark ark-fasit"><header class="ark-hode"><h2 class="ark-tittel">Fasit: ${esc(oppsett.tittel || "Exit-lapp")}</h2></header><div class="lapp-fasiter">${fasiter.join("")}</div></article>`;
    return ut;
  },
};

/**
 * Sprintark: mange korte oppgaver tett i kolonner, med svarlinje og en rute for antall riktige.
 * Elevene gjør så mange de rekker på kort tid. Med flere ark får hvert ark nye tall,
 * så samme ferdighet kan øves én gang om dagen og telles opp etterpå.
 */
const sprint = {
  id: "sprint",
  tittel: "Sprintark",
  beskrivelse: "Korte oppgaver tett i kolonner, til å gjøre så mange som mulig på kort tid. Flere ark gir nye tall på hvert.",
  innstillinger: [
    { id: "ark", type: "valg", tittel: "Antall ark", standard: 1, valg: [
      { verdi: 1, tekst: "1" }, { verdi: 2, tekst: "2" }, { verdi: 3, tekst: "3" }, { verdi: 5, tekst: "5 (en uke)" }, { verdi: 10, tekst: "10" },
    ] },
    { id: "minutter", type: "valg", tittel: "Tid", standard: 2, valg: [
      { verdi: 1, tekst: "1 minutt" }, { verdi: 2, tekst: "2 minutter" }, { verdi: 3, tekst: "3 minutter" }, { verdi: 5, tekst: "5 minutter" },
    ] },
    { id: "kolonner", type: "valg", tittel: "Kolonner", standard: 3, valg: [
      { verdi: 2, tekst: "2" }, { verdi: 3, tekst: "3" }, { verdi: 4, tekst: "4" },
    ] },
    { id: "fasit", type: "avpaa", tittel: "Fasit på egen side bak", standard: true },
  ],
  vis({ oppsett, valg, lag }) {
    if (!oppsett.blokker.length) return tom;
    const arkene = [], fasiter = [];
    for (let i = 0; i < valg.ark; i++) {
      const hefte = lag(i);
      const deler = [], svar = [];
      let nr = 0;
      for (const b of hefte.blokker) {
        // På sprintark samles alltid oppgaver med samme instruks
        for (const g of grupper({ ...b, samlet: true })) {
          const kort = g.instruks && g.oppgaver[0].kort;
          const punkter = g.oppgaver.map((o) => {
            nr++;
            svar.push(`<li><span class="ark-nr">${nr}</span><span>${tilHtml(o.svar)}</span></li>`);
            return `<li class="${kort ? "" : "sprint-lang"}"><span class="ark-nr">${nr}</span><span class="sprint-oppgave">${tilHtml(kort ? o.kort : o.tekst)}${figurHtml(o, "ark-figur sprint-figur")}</span><span class="sprint-svar" aria-hidden="true"></span></li>`;
          });
          deler.push((g.instruks ? `<p class="sprint-instruks">${tilHtml(g.instruks)}</p>` : "") + `<ol class="sprint-liste" style="--kol: ${valg.kolonner}">${punkter.join("")}</ol>`);
        }
      }
      const merke = valg.ark > 1 ? ` <span class="lapp-kode">Ark ${i + 1}</span>` : "";
      arkene.push(`<article class="ark ark-sprint"><header class="ark-hode sprint-hode">`
        + `<p class="ark-navn"><span>Navn:</span><span class="ark-linje"></span><span>Dato:</span><span class="ark-linje ark-linje-kort"></span></p>`
        + `<div class="sprint-topp"><h2 class="ark-tittel">${esc(oppsett.tittel || "Sprint")}${merke}</h2>`
        + `<p class="sprint-tid">Tid: ${valg.minutter} min</p><p class="sprint-poeng">Riktige: <span class="ark-linje ark-linje-kort"></span> av ${nr}</p></div>`
        + (oppsett.ingress ? `<p class="ark-ingress">${tilHtml(oppsett.ingress)}</p>` : "")
        + `</header>${deler.join("")}</article>`);
      fasiter.push(`<section class="lapp-fasit"><h3>${valg.ark > 1 ? `Ark ${i + 1}` : "Svar"}</h3><ol class="sprint-fasit">${svar.join("")}</ol></section>`);
    }
    let ut = arkene.join("");
    if (valg.fasit) ut += `<article class="ark ark-fasit"><header class="ark-hode"><h2 class="ark-tittel">Fasit: ${esc(oppsett.tittel || "Sprint")}</h2></header><div class="sprint-fasiter">${fasiter.join("")}</div></article>`;
    return ut;
  },
};

/** Alle visningene, i den rekkefølgen de vises i menyen. */
for (const v of [arbeidsark, lapper, sprint]) v.gruppe = "ark";
/**
 * Gruppene: arkene står i steg 3 i oppgavegeneratoren, spillene og aktivitetene på aktivitetssiden
 * (aktivitet.html). Begge sidene bruker de samme visningene og det samme lenkeformatet.
 */
export const GRUPPER = { ark: "Ark og prøver", spill: "Spill og aktiviteter" };
export const VISNINGER = { arbeidsark, lapper, sprint, start, flervalg, finnfeilen: finnFeilen, kartlegging, tarsia, loop, domino, memory, bingo, skattejakt, representasjoner };

/** Én linje om hver visning, til kortene i steg 3. Den lange beskrivelsen står under det valgte kortet. */
const KORT = {
  arbeidsark: "Oppgaver med plass til å skrive, og fasit bak.",
  lapper: "Små lapper å klippe ut, gjerne med ulike tall.",
  sprint: "Mange korte oppgaver på tid.",
  start: "Fire oppgaver fra ulike tema til starten av timen.",
  flervalg: "Svaralternativer fra vanlige misoppfatninger.",
  finnfeilen: "En elevløsning med én feil som skal finnes.",
  tarsia: "Trekantbrikker som legges sammen.",
  loop: "«Jeg har …, hvem har …?» for hele klassen.",
  domino: "Brikker i en kjede fra start til slutt.",
  memory: "Finn parene av oppgave og svar.",
  bingo: "Brett med svar, oppgavene på tavla.",
  skattejakt: "Poster rundt i rommet.",
  representasjoner: "Sorter graf, uttrykk, tabell og beskrivelse.",
};
for (const [id, tekst] of Object.entries(KORT)) VISNINGER[id].kort = tekst;

/** Hvordan elevene jobber, til kortene på aktivitetssiden. */
const ARBEIDSFORM = {
  tarsia: "Par eller grupper", domino: "Par eller grupper", memory: "Par", representasjoner: "Grupper",
  loop: "Hele klassen", bingo: "Hele klassen", start: "Hele klassen", skattejakt: "Grupper, rundt i rommet",
};
for (const [id, tekst] of Object.entries(ARBEIDSFORM)) VISNINGER[id].arbeidsform = tekst;
