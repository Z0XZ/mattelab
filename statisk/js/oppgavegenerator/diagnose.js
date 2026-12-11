// mattelab.no – flervalg med typiske feil og «finn feilen», fra oppgavegeneratoren.
//
// Begge bygger på feltet feil() i oppgavetypene: typiske feilsvar med en forklaring (hva) og
// utregningen som ga feilsvaret (steg). Se for eksempel oppgavetyper/kvadratsetningene.js.
// - Flervalg: det riktige svaret og to eller tre feilsvar. Hvert feilsvar viser en misoppfatning,
//   så læreren ser hva elevene tenker, for eksempel med mini-whiteboards eller fingre i lufta.
// - Finn feilen: en elevløsning med én typisk feil. Elevene finner feilen, forklarer den og løser riktig.
// Oppgavetyper uten feil() er ikke med, og visningen sier fra om dem.

import { lagUlike } from "./hefte.js";
import { tilHtml } from "./tekst.js";
import { tegnFigur } from "./figurer.js";
import { lagTilfeldigFra } from "../tilfeldig.js";
import { kortSvar, svarNokler, tom, stortSvar, synligLengde } from "./spill.js";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const figur = (o, klasse = "ark-figur") => (o.figur ? `<figure class="${klasse}">${tegnFigur(o.figur)}</figure>` : "");
const BOKSTAV = "ABCD";
const normal = (t) => String(t).replace(/\s|\\[,;!]|\\quad/g, "");
const fro = (oppsett) => oppsett.blokker.reduce((a, b) => a + b.fro, 0);
const sumAntall = (oppsett) => oppsett.blokker.reduce((a, b) => a + b.antall, 0);

/**
 * Feilsvarene til en oppgave, uten dem som er like det riktige svaret eller hverandre.
 * Gir [{ svar, hva, steg, nokkel }].
 */
export function feilsvar(o, typeDef) {
  if (!typeDef.feil) return [];
  const brukt = new Set([...svarNokler(o, typeDef), normal(kortSvar(o))]);
  const ut = [];
  for (const f of typeDef.feil(o)) {
    const n = [f.nokkel, normal(kortSvar({ svar: f.svar }))];
    if (n.some((x) => brukt.has(x))) continue;
    n.forEach((x) => brukt.add(x));
    ut.push(f);
  }
  return ut;
}

/** Melding under arket om oppgavetyper som ikke er med. Skrives ikke ut. */
function varsel(ubrukte, mangler) {
  const deler = [];
  if (mangler) deler.push(mangler);
  const apne = ubrukte.filter((t) => t.apen), andre = ubrukte.filter((t) => !t.apen);
  const liste = (l) => l.map((t) => `«${t.tittel}»`).join(", ").replace(/, ([^,]*)$/, " og $1");
  if (apne.length) deler.push(`${liste(apne)} har mange riktige svar, så de er ikke med her.`);
  if (andre.length) deler.push(`Disse oppgavetypene har ingen typiske feil ennå, så de er ikke med: ${liste(andre)}.`);
  return deler.length ? `<div class="ark-varsel" role="note">${deler.map((d) => `<p>${esc(d)}</p>`).join("")}</div>` : "";
}

const hode = (oppsett, navn, tekst) => `<header class="ark-hode">`
  + (navn ? `<p class="ark-navn"><span>Navn:</span><span class="ark-linje"></span><span>Klasse:</span><span class="ark-linje ark-linje-kort"></span></p>` : "")
  + `<h2 class="ark-tittel">${esc(oppsett.tittel || "Oppgaver")}</h2>`
  + `<p class="ark-ingress">${oppsett.ingress ? tilHtml(oppsett.ingress) + " " : ""}${tekst}</p></header>`;

// ---------------------------------------------------------------- flervalg

/**
 * Flervalg uten HTML. Gir { oppgaver: [{ o, typeDef, valg: [{ svar, hva, riktig }], riktig }], ubrukte, mangler }.
 * valg er stokket, og riktig er indeksen til det riktige svaret.
 */
export function lagFlervalg(oppsett, valg) {
  const antall = sumAntall(oppsett);
  const { oppgaver, ubrukte } = lagUlike(oppsett, 0, antall, { passer: (o, t) => feilsvar(o, t).length >= 2, nokkel: svarNokler });
  const r = lagTilfeldigFra(fro(oppsett) + 211);
  const ut = oppgaver.map(({ o, typeDef }) => {
    // Feilsvarene vises på samme form som det riktige svaret (kortSvar), så formen aldri avslører svaret
    const feil = feilsvar(o, typeDef).slice(0, valg.alternativer - 1).map((f) => ({ svar: kortSvar({ svar: f.svar }), hva: f.hva, riktig: false }));
    const alle = [{ svar: kortSvar(o), hva: "", riktig: true }, ...feil];
    for (let i = alle.length - 1; i > 0; i--) { const j = Math.floor(r.tall() * (i + 1)); [alle[i], alle[j]] = [alle[j], alle[i]]; }
    return { o, typeDef, valg: alle, riktig: alle.findIndex((a) => a.riktig) };
  });
  const mangler = ut.length < antall && ut.length ? `Fant ${ut.length} oppgaver med minst to typiske feilsvar, ikke ${antall}.` : !ut.length ? "Ingen av oppgavene i settet har typiske feilsvar ennå." : "";
  return { oppgaver: ut, ubrukte, mangler };
}

/** Alternativene A–D. Innholdet står i én boks, så tekst og formler holder sammen. Lange alternativer står under hverandre. */
const alternativer = (x, klasse) => {
  const lang = x.valg.some((a) => synligLengde(a.svar) > 24);
  return `<ol class="${klasse}${lang ? " fv-lang" : ""}">${x.valg.map((a, i) => `<li><span class="${klasse === "tavle-valg" ? "bokstav" : "fv-bokstav"}">${BOKSTAV[i]}</span> <span class="fv-tekst">${tilHtml(stortSvar(a.svar))}</span></li>`).join("")}</ol>`;
};
const forklaring = (x) => `<p><strong>${BOKSTAV[x.riktig]}</strong> er riktig.</p><ul class="fv-feil">`
  + x.valg.map((a, i) => (a.riktig ? "" : `<li><strong>${BOKSTAV[i]}:</strong> ${tilHtml(a.hva)}</li>`)).join("") + `</ul>`;

const flervalg = {
  id: "flervalg",
  gruppe: "ark",
  tittel: "Flervalg med typiske feil",
  beskrivelse: "Hver oppgave har det riktige svaret og feilsvar fra vanlige misoppfatninger. Fasiten forklarer hva hvert feilsvar viser. Passer til mini-whiteboards eller fingre i lufta, og kan vises på tavla.",
  innstillinger: [
    { id: "alternativer", type: "valg", tittel: "Alternativer", standard: 4, valg: [{ verdi: 3, tekst: "3 (A–C)" }, { verdi: 4, tekst: "4 (A–D)" }] },
    { id: "fasit", type: "valg", tittel: "Fasit", standard: "forklaring", valg: [
      { verdi: "forklaring", tekst: "Riktig svar og hva feilsvarene viser" }, { verdi: "svar", tekst: "Bare riktig bokstav" }, { verdi: "ingen", tekst: "Ingen fasit" },
    ] },
    { id: "navn", type: "avpaa", tittel: "Linje for navn og klasse", standard: true },
  ],
  vis({ oppsett, valg }) {
    if (!oppsett.blokker.length) return tom;
    const fv = lagFlervalg(oppsett, valg);
    if (!fv.oppgaver.length) return varsel(fv.ubrukte, fv.mangler);
    const liste = fv.oppgaver.map((x, i) => `<li class="ark-oppgave${x.o.figur ? " ark-med-figur" : ""}"><span class="ark-nr">${i + 1}</span><div class="ark-innhold"><div class="ark-tekst">${tilHtml(x.o.tekst)}</div>${figur(x.o)}${alternativer(x, "fv-valg")}</div></li>`).join("");
    let ut = `<article class="ark ark-flervalg">${hode(oppsett, valg.navn, "Velg ett svar på hver oppgave.")}<ol class="ark-oppgaver">${liste}</ol></article>`;
    if (valg.fasit !== "ingen") {
      const fasit = valg.fasit === "svar"
        ? `<p class="fv-kort">${fv.oppgaver.map((x, i) => `${i + 1}: <strong>${BOKSTAV[x.riktig]}</strong>`).join(" · ")}</p>`
        : `<ol class="ark-fasitliste">${fv.oppgaver.map((x, i) => `<li><span class="ark-nr">${i + 1}</span><div class="fv-forklaring">${forklaring(x)}</div></li>`).join("")}</ol>`;
      ut += `<article class="ark ark-fasit"><header class="ark-hode"><h2 class="ark-tittel">Fasit: ${esc(oppsett.tittel || "Oppgaver")}</h2></header>${fasit}</article>`;
    }
    return ut + varsel(fv.ubrukte, fv.mangler);
  },
  /** Én oppgave om gangen, med alternativene. «Vis svar» viser riktig bokstav og hva feilsvarene viser. */
  tavle({ oppsett, valg }) {
    const fv = lagFlervalg(oppsett, valg);
    return {
      tittel: oppsett.tittel && oppsett.tittel !== "Oppgaver" ? oppsett.tittel : "Flervalg",
      intro: "Elevene velger et svar og viser det samtidig, for eksempel med mini-whiteboards eller fingre i lufta. Feilsvarene viser hva elevene tenker.",
      mangler: fv.mangler,
      kort: fv.oppgaver.map((x) => ({ html: tilHtml(x.o.tekst) + figur(x.o, "ot-figur") + alternativer(x, "tavle-valg"), svar: forklaring(x) })),
    };
  },
};

// ---------------------------------------------------------------- finn feilen

/**
 * Finn feilen uten HTML. Gir { oppgaver: [{ o, typeDef, feil: { svar, hva, steg } }], ubrukte, mangler }.
 */
export function lagFinnFeilen(oppsett) {
  const antall = sumAntall(oppsett);
  const { oppgaver, ubrukte } = lagUlike(oppsett, 0, antall, { passer: (o, t) => feilsvar(o, t).some((f) => f.steg?.length), nokkel: svarNokler });
  const r = lagTilfeldigFra(fro(oppsett) + 307);
  const ut = oppgaver.map(({ o, typeDef }) => {
    const mulige = feilsvar(o, typeDef).filter((f) => f.steg?.length);
    return { o, typeDef, feil: mulige[Math.floor(r.tall() * mulige.length)] };
  });
  const mangler = !ut.length ? "Ingen av oppgavene i settet har typiske feil ennå." : ut.length < antall ? `Fant ${ut.length} oppgaver med en typisk feil, ikke ${antall}.` : "";
  return { oppgaver: ut, ubrukte, mangler };
}

const elevlosning = (x) => `<div class="ff-losning"><p class="ff-etikett">En elev løste oppgaven slik:</p>${x.feil.steg.map((s) => `<p>${tilHtml(s)}</p>`).join("")}</div>`;
const ffSvar = (x) => `<p><strong>Feilen:</strong> ${tilHtml(x.feil.hva)}</p><p><strong>Riktig svar:</strong> ${tilHtml(x.o.svar)}</p>`;

const finnFeilen = {
  id: "finnfeilen",
  gruppe: "ark",
  tittel: "Finn feilen",
  beskrivelse: "Hver oppgave har en elevløsning med én typisk feil. Elevene finner feilen, forklarer hva som er galt og løser oppgaven riktig. Kan vises på tavla.",
  innstillinger: [
    { id: "plass", type: "valg", tittel: "Skriveplass", standard: "litt", valg: [{ verdi: "ingen", tekst: "Ingen" }, { verdi: "litt", tekst: "Litt" }, { verdi: "mye", tekst: "Mye" }] },
    { id: "fasit", type: "avpaa", tittel: "Fasit på egen side bak", standard: true },
    { id: "navn", type: "avpaa", tittel: "Linje for navn og klasse", standard: true },
  ],
  vis({ oppsett, valg }) {
    if (!oppsett.blokker.length) return tom;
    const ff = lagFinnFeilen(oppsett);
    if (!ff.oppgaver.length) return varsel(ff.ubrukte, ff.mangler);
    const plass = { ingen: 0, litt: 3, mye: 6 }[valg.plass];
    const liste = ff.oppgaver.map((x, i) => `<li class="ark-oppgave"><span class="ark-nr">${i + 1}</span><div class="ark-innhold"><div class="ark-tekst">${tilHtml(x.o.tekst)}</div>${figur(x.o)}${elevlosning(x)}`
      + (plass ? `<div class="ark-plass" style="--plass: ${plass}" aria-hidden="true"></div>` : "") + `</div></li>`).join("");
    let ut = `<article class="ark ark-finnfeilen">${hode(oppsett, valg.navn, "Hver løsning har én feil. Finn feilen, forklar hva som er galt, og løs oppgaven riktig.")}<ol class="ark-oppgaver">${liste}</ol></article>`;
    if (valg.fasit) ut += `<article class="ark ark-fasit"><header class="ark-hode"><h2 class="ark-tittel">Fasit: ${esc(oppsett.tittel || "Oppgaver")}</h2></header><ol class="ark-fasitliste">${ff.oppgaver.map((x, i) => `<li><span class="ark-nr">${i + 1}</span><div class="fv-forklaring">${ffSvar(x)}</div></li>`).join("")}</ol></article>`;
    return ut + varsel(ff.ubrukte, ff.mangler);
  },
  tavle({ oppsett }) {
    const ff = lagFinnFeilen(oppsett);
    return {
      tittel: oppsett.tittel && oppsett.tittel !== "Oppgaver" ? oppsett.tittel : "Finn feilen",
      intro: "En elev har løst oppgaven, men har gjort én feil. Hvor er feilen, og hva skulle eleven ha gjort?",
      mangler: ff.mangler,
      kort: ff.oppgaver.map((x) => ({ html: tilHtml(x.o.tekst) + figur(x.o, "ot-figur") + elevlosning(x), svar: ffSvar(x) })),
    };
  },
};

export { flervalg, finnFeilen };

// Flervalg og finn feilen trenger minst én oppgave med typiske feil
flervalg.mulig = (o) => lagFlervalg(o, { alternativer: 4 }).oppgaver.length > 0;
finnFeilen.mulig = (o) => lagFinnFeilen(o).oppgaver.length > 0;
