// mattelab.no – visningene i oppgavegeneratoren.
//
// En visning gjør et hefte om til noe som kan skrives ut eller brukes på skjermen.
// Hver visning har innstillinger med samme skjema som oppgavetypene, og en funksjon
//   vis({ oppsett, valg, lag }) → HTML
// der lag(variant) gir oppgavene (se hefte.js). En ny visning, for eksempel tavlevisning
// eller eksport til LaTeX, legges til i VISNINGER nederst. Oppgavetypene trenger ingen endring.

import { tex } from "../utforsker.js";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Tekst med $…$, $$…$$ og \n til HTML. Teksten utenfor formlene escapes. */
export function tilHtml(tekst) {
  return String(tekst).split(/(\$\$[^$]+\$\$|\$[^$]+\$)/).map((del) => {
    if (del.startsWith("$$")) return `<span class="ark-formel">${tex(del.slice(2, -2), true)}</span>`;
    if (del.startsWith("$") && del.length > 1) return tex(del.slice(1, -1));
    return esc(del).replace(/\n/g, "<br>");
  }).join("");
}

const BOKSTAVER = "abcdefghijklmnopqrstuvwxyz";
const PLASS = { ingen: 0, litt: 1, mye: 2 };

/** Topp på arket: tittel, navnelinje og ingress. */
function hode(oppsett, navn, tittel = oppsett.tittel) {
  return `<header class="ark-hode">`
    + (navn ? `<p class="ark-navn"><span>Navn:</span><span class="ark-linje"></span><span>Klasse:</span><span class="ark-linje ark-linje-kort"></span><span>Dato:</span><span class="ark-linje ark-linje-kort"></span></p>` : "")
    + `<h2 class="ark-tittel">${esc(tittel || "Oppgaver")}</h2>`
    + (oppsett.ingress ? `<p class="ark-ingress">${tilHtml(oppsett.ingress)}</p>` : "")
    + `</header>`;
}

const plass = (o, faktor) => (faktor ? `<div class="ark-plass" style="--plass: ${(o.plass || 2) * faktor}" aria-hidden="true"></div>` : "");

/**
 * Oppgavene med fortløpende nummer. Blokker med «samlet» blir én oppgave med deloppgaver.
 * Gir { html, fasit } der fasit er en liste med { nr, deler: [{ bokstav, o }] }.
 */
function oppgaveliste(hefte, { plass: p = "litt", kolonner = 2, overskrifter = false } = {}) {
  const faktor = PLASS[p] ?? 1;
  const ut = [], fasit = [];
  let nr = 0;
  for (const b of hefte.blokker) {
    if (overskrifter) ut.push(`<li class="ark-overskrift"><h3>${esc(b.typeDef.tittel)}</h3></li>`);
    if (b.samlet && b.typeDef.felles && b.oppgaver.length > 1) {
      nr++;
      const deler = b.oppgaver.map((o, i) => `<li><span class="ark-bokstav">${BOKSTAVER[i]})</span><div class="ark-tekst">${tilHtml(o.kort || o.tekst)}</div>${plass(o, faktor)}</li>`);
      ut.push(`<li class="ark-oppgave"><span class="ark-nr">${nr}</span><div class="ark-innhold"><p>${tilHtml(b.typeDef.felles)}</p>`
        + `<ol class="ark-deler" style="--kol: ${kolonner}">${deler.join("")}</ol></div></li>`);
      fasit.push({ nr, deler: b.oppgaver.map((o, i) => ({ bokstav: BOKSTAVER[i], o })) });
    } else {
      for (const o of b.oppgaver) {
        nr++;
        ut.push(`<li class="ark-oppgave"><span class="ark-nr">${nr}</span><div class="ark-innhold"><div class="ark-tekst">${tilHtml(o.tekst)}</div>${plass(o, faktor)}</div></li>`);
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
    { id: "navn", type: "avpaa", tittel: "Linje for navn, klasse og dato", standard: true },
    { id: "overskrifter", type: "avpaa", tittel: "Navnet på oppgavetypen som overskrift", standard: false },
  ],
  vis({ oppsett, valg, lag }) {
    if (!oppsett.blokker.length) return tom;
    const hefte = lag(0);
    const { html, fasit } = oppgaveliste(hefte, valg);
    let ut = `<article class="ark ark-arbeidsark">${hode(oppsett, valg.navn)}${html}</article>`;
    if (valg.fasit !== "ingen") {
      ut += `<article class="ark ark-fasit"><header class="ark-hode"><h2 class="ark-tittel">${valg.fasit === "losning" ? "Løsningsforslag" : "Fasit"}: ${esc(oppsett.tittel || "Oppgaver")}</h2></header>`
        + fasitliste(fasit, valg.fasit === "losning") + `</article>`;
    }
    return ut;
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

/** Alle visningene, i den rekkefølgen de vises i menyen. */
export const VISNINGER = { arbeidsark, lapper };
