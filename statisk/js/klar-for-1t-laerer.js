// mattelab.no – lærersiden for «Klar for 1T» (klar-for-1t-laerer.html).
// Leser kodene fra elevene (MLG1 fra den første kartleggingen, MLG2 med fremdrift og typiske feil), og viser per elev:
// stegene i hver del, de typiske feilene i klartekst, hva som er viktigst nå, og lenker til øving og arbeidsark.
// Fremgangen som figur, navnefeltet og utskriften kommer fra lop/rapport.js.
// Kodene lagres bare i lærerens nettleser.

import { lagre, hent } from "./felles.js";
import { tilHtml } from "./oppgavegenerator/tekst.js";
import { tilLenke, nyttFro, tomtOppsett } from "./oppgavegenerator/hefte.js";
import { DELER } from "./grunnlag/kartlegging.js";
import { lesKode, fraKode, anbefalt, ferdig, TEST } from "./grunnlag/fremdrift.js";
import { feilOrdbok } from "./grunnlag/ordbok.js";
import { rapportHtml, navnHtml, medNavn, kobleTil } from "./lop/rapport.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const LAGRING = "klar-for-1t-koder";

if ($("kl")) {
  /** Lenken eleven bruker, alltid til mattelab.no når siden kjøres lokalt. */
  const her = location.hostname === "mattelab.no";
  const elevLenke = (i, steg) => (her ? new URL("klar-for-1t.html", location.href).href : "https://mattelab.no/klar-for-1t.html") + `?ov=${DELER[i].id}&steg=${steg}`;
  const arkLenke = (i, steg) => {
    const o = { ...tomtOppsett(), tittel: `${DELER[i].tittel}, steg ${steg}`, ingress: DELER[i].steg[steg] + ".",
      blokker: [{ type: DELER[i].id, innst: { steg: [steg] }, antall: 8, samlet: true, fro: nyttFro() }] };
    return `oppgavegenerator.html?h=${tilLenke(o)}`;
  };

  /** Alle kodene i teksten, gruppert per elev og sortert etter dato. */
  function lesAlle(tekst) {
    const koder = [...String(tekst).matchAll(/MLG[12]:[^\s]+/g)].map((m) => lesKode(m[0])).filter(Boolean);
    const elever = new Map();
    for (const k of koder) {
      const navn = k.navn || "Uten navn";
      if (!elever.has(navn)) elever.set(navn, []);
      const liste = elever.get(navn);
      if (!liste.some((x) => x.kode === k.kode)) liste.push(k);
    }
    for (const l of elever.values()) l.sort((a, b) => a.sortering.localeCompare(b.sortering));
    return { antall: koder.length, elever };
  }

  function vis() {
    const { antall, elever } = lesAlle($("kl-koder").value);
    $("kl-melding").textContent = antall ? `${antall} ${antall === 1 ? "kode" : "koder"} fra ${elever.size} ${elever.size === 1 ? "elev" : "elever"}.` : "";
    if (!antall) { $("kl-elever").innerHTML = $("kl-koder").value.trim() ? `<p class="merknad">Fant ingen koder. En kode begynner med MLG2: eller MLG1:.</p>` : ""; return; }
    const ord = feilOrdbok();
    $("kl-elever").innerHTML = [...elever.entries()].map(([navn, liste]) => elevHtml(navn, liste, ord)).join("");
  }

  /** Gi alle kodene til en elev et nytt navn i tekstfeltet. Koder med samme navn slås sammen. */
  function gaNavn(gammelt, nytt) {
    const liste = lesAlle($("kl-koder").value).elever.get(gammelt) || [];
    const { tekst, navn } = medNavn($("kl-koder").value, liste.map((k) => k.kode), nytt);
    $("kl-koder").value = tekst;
    lagre(LAGRING, tekst);
    vis();
    return navn;
  }

  function elevHtml(navn, liste, ord) {
    const k = liste[liste.length - 1], f = fraKode(k.kode), forste = liste[0];
    // Viktigst nå: de tre første i rekkefølgen, uten å telle samme del to ganger
    const viktig = [];
    let g = { ...f, kartlagt: [...f.kartlagt], naa: [...f.naa] };
    for (let n = 0; n < 3; n++) {
      const a = anbefalt(g);
      if (!a) break;
      viktig.push(a);
      g.naa[a.i] = 5;
    }
    const rader = DELER.map((t, i) => {
      const naa = k.naa[i], fe = ferdig(f, i), neste = Math.min(4, naa + 1);
      const endring = liste.length > 1 && naa !== forste.naa[i] ? ` <span class="kl-opp">(fra ${Math.min(4, forste.naa[i])})</span>` : "";
      return `<tr${viktig.some((v) => v.i === i) ? ' class="kl-viktig"' : ""}><th scope="row">${esc(t.tittel)}</th>`
        + `<td class="kl-tall">${k.kartlagt[i]}</td><td class="kl-tall">${naa >= 5 ? "Ferdig" : naa}${endring}</td>`
        + `<td class="kl-tall">${k.antallFeil[i] || ""}</td>`
        + `<td>${fe ? "Kan dette" : naa >= 4 ? "Sjekkpunktet" : `Steg ${neste}: ${esc(t.steg[neste])}`}</td>`
        + `<td class="kl-lenker">${fe ? "" : `<a href="${esc(elevLenke(i, neste))}" data-kopier="${esc(elevLenke(i, neste))}" title="Kopier lenken og send den til eleven">Øving</a> · <a href="${esc(arkLenke(i, neste))}">Arbeidsark</a>`}</td></tr>`;
    }).join("");
    const feil = k.feil.map((n) => ({ del: Number(n[0]), steg: Number(n[1]), hva: ord[n] })).filter((x) => x.hva);
    return `<section class="kl-elev" data-navn="${esc(navn)}" aria-labelledby="kl-${esc(navn).replace(/\W/g, "")}"><h2 id="kl-${esc(navn).replace(/\W/g, "")}">${esc(navn)}</h2>`
      + navnHtml(navn)
      + rapportHtml({ navn, liste, deler: DELER, maks: () => 4, ferdig: (i) => ferdig(f, i), viktig,
        ord: { steg: ["steg", "steg"], del: ["del", "deler"] }, merke: "Klar for 1T",
        forklaring: "Hver del har fire steg, fra omtrent mellomtrinnet (steg 1) til starten av 1T (steg 4).",
        test: k.test != null ? { riktige: k.test, antall: TEST.oppgaver.length, krav: TEST.krav, navn: "testen" } : null,
        fot: "Eleven øver videre på mattelab.no/klar-for-1t.html, med forklaringer, hint og oppgaver på sitt nivå. Fremgangen lagres i elevens egen nettleser." })
      + `<p class="kl-info kl-skjerm">Kartlagt ${esc(forste.dato)}${liste.length > 1 ? `, siste kode ${esc(k.dato)}` : ""}. Mestret ${k.naa.reduce((s, v) => s + Math.min(4, v), 0)} av 32 steg.`
      + (k.test != null ? ` Klar for 1T-testen: ${k.test} av ${TEST.oppgaver.length}${k.test >= TEST.krav ? ", bestått." : "."}` : "") + `</p>`
      + (viktig.length ? `<div class="kl-viktigst kl-skjerm"><h3>Viktigst nå</h3><ol>${viktig.map((a) => `<li><strong>${esc(DELER[a.i].tittel)}</strong>, ${a.sjekk ? "sjekkpunktet" : `steg ${a.steg}: ${esc(DELER[a.i].steg[a.steg])}`}</li>`).join("")}</ol></div>`
        : `<p class="kl-viktigst kl-skjerm"><strong>Eleven er ferdig med alle delene.</strong></p>`)
      + `<div class="kl-tabell-ramme kl-skjerm"><table class="kl-tabell"><thead><tr><th scope="col">Del</th><th scope="col">Kartlagt</th><th scope="col">Nå</th><th scope="col">Typiske feil</th><th scope="col">Neste</th><th scope="col">Lenker</th></tr></thead><tbody>${rader}</tbody></table></div>`
      + (feil.length ? `<div class="kl-feil kl-skjerm"><h3>Typiske feil fra kartleggingen</h3><ul>${feil.map((x) => `<li><strong>${esc(DELER[x.del].tittel)}, steg ${x.steg}:</strong> ${tilHtml(x.hva)}</li>`).join("")}</ul></div>`
        : k.versjon === 1 && k.antallFeil.some(Boolean) ? `<p class="merknad">Denne koden er fra den første versjonen og viser bare antallet typiske feil. Eleven ser hvilke feil det er på sin side, og nye koder (MLG2) tar dem med.</p>` : "")
      + `</section>`;
  }

  $("kl-koder").value = hent(LAGRING, "") || "";
  $("kl-koder").addEventListener("input", () => { lagre(LAGRING, $("kl-koder").value); vis(); });
  $("kl-tom").addEventListener("click", () => { $("kl-koder").value = ""; lagre(LAGRING, ""); vis(); });
  kobleTil($("kl-elever"), { gaNavn, melding: (t) => { $("kl-melding").textContent = t; } });
  // Øvingslenken: et klikk kopierer lenken, så den kan sendes til eleven
  $("kl-elever").addEventListener("click", async (e) => {
    const a = e.target.closest("[data-kopier]");
    if (!a || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    try { await navigator.clipboard.writeText(a.dataset.kopier); $("kl-melding").textContent = "Lenken til øvingen er kopiert. Send den til eleven."; }
    catch (x) { window.open(a.href, "_blank"); }
  });
  vis();
}
