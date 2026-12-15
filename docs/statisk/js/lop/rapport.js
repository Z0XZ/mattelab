// mattelab.no – fremgangen til én elev som figur, felles for «Klar for 1T» og kartleggingen i 1T.
// Brukes på lærersidene. Figuren har en rute per steg (nivå): heltrukket for det eleven mestret i kartleggingen,
// stripete for det eleven har mestret siden, og tom for det som gjenstår. «Skriv ut fremgangen» skriver ut bare
// figuren og de neste målene for den eleven, til eleven selv, foresatte eller kontaktlæreren.
// Her er også navnefeltet: navnet skrives inn i kodene i tekstfeltet, så koder uten navn kan slås sammen.

import { tilHtml } from "../oppgavegenerator/tekst.js";
import { kodeNavn } from "./motor.js";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const UTEN_NAVN = "Uten navn";

/**
 * @param o.navn      elevens navn, eller UTEN_NAVN
 * @param o.liste     kodene fra eleven, eldste først: { dato, kartlagt, naa }
 * @param o.deler     delene eller emnene: { tittel, steg: [, tekst for steg 1, …] }
 * @param o.maks      (i) => antall steg i del i
 * @param o.ferdig    (i) => true når delen er ferdig (sjekkpunktet bestått)
 * @param o.viktig    de neste målene: [{ i, steg, sjekk }]
 * @param o.ord       { steg: ["steg", "steg"], del: ["del", "deler"] }
 * @param o.merke     overskriften øverst på utskriften, for eksempel «Klar for 1T»
 * @param o.forklaring  hva stegene betyr
 * @param o.test      { riktige, antall, krav } eller null
 * @param o.fot       linja nederst på utskriften
 */
export function rapportHtml(o) {
  const { navn, liste, deler, maks, ferdig, viktig, ord } = o;
  const k = liste[liste.length - 1], forste = liste[0];
  const hvem = navn === UTEN_NAVN ? "Eleven" : navn;
  const sum = (l) => l.reduce((s, v, i) => s + Math.min(maks(i), v), 0);
  const total = deler.reduce((s, _, i) => s + maks(i), 0);
  const storst = Math.max(...deler.map((_, i) => maks(i)));
  const start = sum(k.kartlagt), naa = sum(k.naa), nye = Math.max(0, naa - start);
  const ferdige = deler.filter((_, i) => ferdig(i)).length;
  const [en, fl] = ord.steg;
  const rader = deler.map((d, i) => {
    const m = maks(i), n = Math.min(m, k.naa[i]), s = Math.min(k.kartlagt[i], n), fe = ferdig(i);
    const ruter = Array.from({ length: m }, (_, x) => `<span class="kl-rute ${x < s ? "kl-r-start" : x < n ? "kl-r-ny" : ""}"></span>`).join("");
    const tekst = fe ? "Ferdig" : `${n} av ${m}${n > s ? ` (fra ${s})` : ""}`;
    return `<li${fe ? ' class="kl-ferdig"' : ""}><span class="kl-del">${esc(d.tittel)}</span><span class="kl-ruter" style="--m:${m}" aria-hidden="true">${ruter}</span><span class="kl-verdi">${fe ? '<span aria-hidden="true">✓ </span>' : ""}${tekst}</span></li>`;
  }).join("");
  const tidslinje = liste.length > 1 ? `<div class="kl-tid"><h4>Utvikling</h4><ol>${liste.map((x) => `<li><span class="kl-dato">${esc(x.dato)}</span><span class="kl-total" aria-hidden="true"><span style="width:${(sum(x.naa) / total * 100).toFixed(1)}%"></span></span><span class="kl-verdi">${sum(x.naa)} av ${total}</span></li>`).join("")}</ol></div>` : "";
  const maal = viktig.length ? `<div class="kl-maal"><h4>Neste mål</h4><ol>${viktig.map((a) => `<li><strong>${esc(deler[a.i].tittel)}:</strong> ${a.sjekk ? `sjekkpunktet, en liten prøve på ${ord.del[0] === "emne" ? "emnet" : "delen"}` : tilHtml(deler[a.i].steg[a.steg])}</li>`).join("")}</ol></div>`
    : `<p class="kl-maal"><strong>${esc(hvem)} er ferdig med alle ${ord.del[1]}.</strong></p>`;
  const ros = nye > 0 ? `${esc(hvem)} har mestret ${nye} ${nye === 1 ? "nytt" : "nye"} ${nye === 1 ? en : fl} siden kartleggingen.` : `Her starter ${esc(hvem === "Eleven" ? "eleven" : hvem)}.`;
  return `<div class="kl-rapport">`
    + `<header class="kl-kun-utskrift kl-rapport-hode"><p class="kl-rapport-merke">mattelab.no · ${esc(o.merke)}</p><h2>Fremgang${navn === UTEN_NAVN ? "" : ` for ${esc(navn)}`}</h2>`
    + `<p>Kartlagt ${esc(forste.dato)}${liste.length > 1 || k.dato !== forste.dato ? `, oppdatert ${esc(k.dato)}` : ""}.</p></header>`
    + `<p class="kl-ros">${ros}</p>`
    + `<div class="kl-tall-rad"><p><strong>${naa}</strong> av ${total} ${fl}<span>nå</span></p><p><strong>${start}</strong> av ${total} ${fl}<span>i kartleggingen</span></p><p><strong>${ferdige}</strong> av ${deler.length} ${deler.length === 1 ? ord.del[0] : ord.del[1]}<span>ferdige</span></p>`
    + (o.test ? `<p><strong>${o.test.riktige}</strong> av ${o.test.antall}<span>på ${esc(o.test.navn)}${o.test.riktige >= o.test.krav ? ", bestått" : ""}</span></p>` : "") + `</div>`
    + `<p class="kl-forklaring">Ruter: <span class="kl-rute kl-r-start"></span> mestret i kartleggingen <span class="kl-rute kl-r-ny"></span> mestret siden <span class="kl-rute"></span> ikke ennå. ${o.forklaring}</p>`
    + `<ol class="kl-graf" style="--n:${storst}">${rader}</ol>`
    + tidslinje + maal
    + `<p class="kl-kun-utskrift kl-rapport-fot">${o.fot}</p>`
    + `</div>`;
}

/** Feltet for navn og knappen for utskrift. */
export function navnHtml(navn) {
  const uten = navn === UTEN_NAVN;
  return `<form class="kl-navn kl-skjerm"><label>${uten ? "Gi eleven et navn" : "Navn"} <input type="text" name="navn" value="${uten ? "" : esc(navn)}" autocomplete="off" spellcheck="false" placeholder="For eksempel Ali"></label> <button type="submit" class="knapp lys liten">Lagre navnet</button>`
    + ` <button type="button" class="knapp liten" data-skriv>Skriv ut fremgangen</button>`
    + `<span class="merknad">Navnet legges inn i kodene over. Koder med samme navn vises sammen.</span></form>`;
}

/** Koden uten navnet på slutten (MLG1, MLG2 og MLT1). */
export const utenNavn = (kode) => kode.replace(/^(MLG1(?::[^:\s]+){3}|MLG2(?::[^:\s]+){5}|MLT1(?::[^:\s]+){6}).*$/, "$1");

/** Gi kodene et nytt navn i teksten. Gir { tekst, navn } der navn er slik det vises (UTEN_NAVN når det er tomt). */
export function medNavn(tekst, koder, nytt) {
  const n = kodeNavn(nytt);
  for (const kode of koder) {
    const ny = utenNavn(kode) + (n ? ":" + n : "");
    // Ikke treff en lengre kode som starter likt (den samme koden med et navn)
    tekst = tekst.replace(new RegExp(kode.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?!:?[^\\s:])", "g"), () => ny);
  }
  return { tekst, navn: n.replace(/_/g, " ") || UTEN_NAVN };
}

/** Skriv ut fremgangen til eleven i seksjonen. Alt annet på siden skjules under utskriften. */
export function skrivUt(sek) {
  const sti = [];
  for (let e = sek.parentElement; e && e !== document.body; e = e.parentElement) { e.classList.add("kl-sti"); sti.push(e); }
  const lukket = sek.tagName === "DETAILS" && !sek.open;
  if (lukket) sek.open = true;
  document.body.classList.add("kl-skriver");
  sek.classList.add("kl-valgt");
  const ferdig = () => {
    document.body.classList.remove("kl-skriver"); sek.classList.remove("kl-valgt");
    for (const e of sti) e.classList.remove("kl-sti");
    if (lukket) sek.open = false;
    window.removeEventListener("afterprint", ferdig);
  };
  window.addEventListener("afterprint", ferdig);
  window.print();
}

/**
 * Koble navnefeltene og utskriftsknappene i beholderen.
 * gaNavn(gammeltNavn, nyttNavn) gir navnet slik det vises etterpå. melding(tekst) skriver en statusmelding.
 */
export function kobleTil(beholder, { gaNavn, melding }) {
  beholder.addEventListener("submit", (e) => {
    const skjema = e.target.closest(".kl-navn");
    if (!skjema) return;
    e.preventDefault();
    const navn = gaNavn(skjema.closest(".kl-elev").dataset.navn, skjema.elements.navn.value);
    melding(navn === UTEN_NAVN ? "Navnet er fjernet fra kodene." : `Kodene har nå navnet ${navn}.`);
    document.querySelector(`.kl-elev[data-navn="${CSS.escape(navn)}"]`)?.scrollIntoView({ block: "nearest" });
  });
  beholder.addEventListener("click", (e) => {
    const knapp = e.target.closest("[data-skriv]");
    if (knapp) skrivUt(knapp.closest(".kl-elev"));
  });
}
