// mattelab.no – «Klar for 1T» (klar-for-1t.html): kartlegging, resultat og veien videre.
//
// Logikken (hvilken oppgave som kommer, og hva som er mestret) står i grunnlag/kartlegging.js.
// Siden viser én oppgave om gangen, retter med sprint/retting.js og kjenner igjen typiske feil med
// sprint/typiskfeil.js. Alt lagres bare i nettleseren. Øvingen etterpå er elevsiden (oppgavesett.html)
// med én oppgavetype på riktig steg, med tilbakemelding, hint og løsning steg for steg.

import { lagre, hent, annonser } from "./felles.js";
import { tex } from "./utforsker.js";
import { tilHtml } from "./oppgavegenerator/tekst.js";
import { sjekk, svarTex, hjelpFor } from "./sprint/retting.js";
import { typiskFeil } from "./sprint/typiskfeil.js";
import { tilLenke, nyttFro, tomtOppsett } from "./oppgavegenerator/hefte.js";
import { DELER, nyKartlegging, naaOppgave, registrer, fremdrift, status, resultatkode } from "./grunnlag/kartlegging.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const PAGAAR = "grunnlag-pagaar", RESULTAT = "grunnlag-resultat";
const STATUS = { kan: "Dette kan du", nesten: "Godt i gang", start: "Start her" };

const rot = $("gr");
if (rot) {
  let k = null, naa = null;
  const lesJson = (n) => { try { return JSON.parse(hent(n, "") || "null"); } catch (e) { return null; } };

  function vis(id) {
    for (const d of ["gr-intro", "gr-kart", "gr-resultat"]) $(d).hidden = d !== id;
    window.scrollTo({ top: 0 });
  }

  // ---------------------------------------------------------------- intro
  $("gr-deler-liste").innerHTML = DELER.map((t) => `<li><strong>${esc(t.tittel)}</strong>: ${[1, 2, 3, 4].map((n) => esc(t.steg[n])).join(", ")}.</li>`).join("");
  function visIntro() {
    const pagaar = lesJson(PAGAAR), forrige = lesJson(RESULTAT);
    $("gr-fortsett").hidden = !(pagaar && !pagaar.ferdig);
    $("gr-tidligere").hidden = !forrige;
    if (forrige) {
      const d = new Date(forrige.slutt).toLocaleDateString("nb-NO", { day: "numeric", month: "long" });
      $("gr-tidligere").innerHTML = `<p>Du tok kartleggingen ${esc(d)}. <button type="button" class="os-lenkeknapp" id="gr-se-forrige">Se resultatet</button></p>`;
    }
    $("gr-start").textContent = forrige || pagaar ? "Start en ny kartlegging" : "Start kartleggingen";
    vis("gr-intro");
  }
  rot.addEventListener("click", (e) => { if (e.target.id === "gr-se-forrige") visResultat(lesJson(RESULTAT)); });
  $("gr-start").addEventListener("click", () => {
    const pagaar = lesJson(PAGAAR);
    if (pagaar && !pagaar.ferdig && pagaar.antall > 0 && !confirm("Du har en kartlegging som ikke er ferdig. Vil du starte på nytt?")) return;
    k = nyKartlegging(nyttFro());
    lagre(PAGAAR, JSON.stringify(k));
    visOppgave();
  });
  $("gr-fortsett").addEventListener("click", () => { k = lesJson(PAGAAR); visOppgave(); });
  $("gr-pause").addEventListener("click", () => visIntro());

  // ---------------------------------------------------------------- oppgavene
  function visOppgave(melding = "") {
    if (k.ferdig) { visResultat(k); return; }
    naa = naaOppgave(k);
    vis("gr-kart");
    $("gr-del-navn").textContent = `Del ${naa.del + 1} av ${DELER.length}: ${naa.typeDef.tittel}`;
    $("gr-fremdrift").style.width = `${Math.round(100 * fremdrift(k))}%`;
    $("gr-melding").textContent = melding;
    $("gr-melding").hidden = !melding;
    $("gr-oppgave").innerHTML = tilHtml(naa.o.tekst);
    const fasit = naa.typeDef.fasit(naa.o);
    $("gr-hjelp").textContent = fasit.type === "tall" ? (fasit.forkortet ? "Skriv brøk som 2/3." : "Skriv bare tallet. Brøk skrives 3/4, og desimaltall med komma.") : hjelpFor(fasit);
    $("gr-svar").value = "";
    $("gr-forhand").textContent = "";
    $("gr-svar").focus({ preventScroll: true });
  }
  $("gr-svar").addEventListener("input", () => {
    const lest = naa ? svarTex(naa.typeDef.fasit(naa.o), $("gr-svar").value) : "";
    $("gr-forhand").innerHTML = lest ? "Du skrev: " + tex(lest) : "";
  });

  function svar(tekst) {
    const fasit = naa.typeDef.fasit(naa.o);
    let riktig = false, hva = "";
    if (tekst !== null) {
      const r = sjekk(fasit, tekst);
      // Kan ikke leses, eller riktig verdi i feil form (for eksempel ikke forkortet): eleven får prøve igjen
      if (!r.riktig && r.melding && (r.uleselig || /^Verdien er riktig|^Uttrykket er likt/.test(r.melding))) {
        $("gr-melding").textContent = r.melding; $("gr-melding").hidden = false; $("gr-svar").focus();
        return;
      }
      riktig = r.riktig;
      if (!riktig) hva = typiskFeil(naa.typeDef, naa.o, fasit, tekst)?.feil.hva || "";
    }
    const forDel = k.del;
    k = registrer(k, riktig, hva);
    lagre(PAGAAR, JSON.stringify(k));
    if (k.ferdig) {
      lagre(RESULTAT, JSON.stringify(k));
      visResultat(k);
      annonser("Kartleggingen er ferdig.", 50);
      return;
    }
    const nyDel = k.del !== forDel ? ` Neste del: ${DELER[k.del].tittel}.` : "";
    visOppgave((riktig ? "Riktig!" : "Greit, vi går videre.") + nyDel);
  }
  $("gr-skjema").addEventListener("submit", (e) => {
    e.preventDefault();
    const t = $("gr-svar").value.trim();
    if (!t) { $("gr-melding").textContent = "Skriv et svar, eller trykk «Jeg vet ikke»."; $("gr-melding").hidden = false; return; }
    svar(t);
  });
  $("gr-vet-ikke").addEventListener("click", () => svar(null));

  // ---------------------------------------------------------------- resultatet
  /** Lenke til øving på ett steg: elevsiden med oppgavetypen på dette steget. */
  function ovLenke(i, steg) {
    const t = DELER[i];
    const o = { ...tomtOppsett(), tittel: `${t.tittel}, steg ${steg}`, ingress: `${t.steg[steg]}. Øv til du får til de fleste. Bruk «Vis første steg» og «Prøv en lignende oppgave» når du står fast.`,
      blokker: [{ type: t.id, innst: { steg: [steg] }, antall: 8, samlet: false, fro: nyttFro() }] };
    return `oppgavesett.html?h=${tilLenke(o)}`;
  }

  function visResultat(r) {
    k = r;
    vis("gr-resultat");
    const kan = r.mestret.filter((m) => m >= 4).length;
    const forste = r.mestret.findIndex((m) => m < 4);
    $("gr-oppsummering").textContent = forste < 0
      ? `Du kan alle de åtte delene. Du er klar for 1T!`
      : kan ? `Du kan allerede ${kan} av ${DELER.length} deler. Start med ${DELER[forste].tittel.toLowerCase()}, steg ${r.mestret[forste] + 1}.`
        : `Nå vet vi hvor du skal starte: ${DELER[forste].tittel.toLowerCase()}, steg ${r.mestret[forste] + 1}. Ta én del om gangen, så kommer du dit du skal.`;
    $("gr-kartet").innerHTML = DELER.map((t, i) => {
      const m = r.mestret[i], s = status(m);
      const prikker = [1, 2, 3, 4].map((n) => `<span class="gr-prikk${n <= m ? " gr-mestret" : ""}" title="Steg ${n}: ${esc(t.steg[n])}"></span>`).join("");
      return `<li class="gr-kort gr-${s}${i === forste ? " gr-forst" : ""}"><div class="gr-kort-topp"><h2>${esc(t.tittel)}</h2><span class="gr-status">${STATUS[s]}</span></div>`
        + `<p class="gr-prikker" aria-label="${m} av 4 steg">${prikker}<span class="visuelt-skjult">${m} av 4 steg</span></p>`
        + (m < 4 ? `<p class="gr-neste">Neste: steg ${m + 1}, ${esc(t.steg[m + 1].toLowerCase())}.</p><p><a class="knapp${i === forste ? "" : " lys"} liten" href="${ovLenke(i, m + 1)}">Øv på steg ${m + 1}</a></p>` : `<p class="gr-neste">Alle fire stegene er mestret.</p>`)
        + `</li>`;
    }).join("");
    // Typiske feil fra svarene
    const sett = new Map();
    for (const f of r.feilsvar) if (!sett.has(f.hva)) sett.set(f.hva, f);
    $("gr-misoppfatninger").hidden = !sett.size;
    $("gr-misoppfatninger").innerHTML = sett.size ? `<h2>Dette så vi i svarene dine</h2><p>Dette er vanlige feil, og de er lette å rette opp når du vet om dem.</p><ul>`
      + [...sett.values()].slice(0, 8).map((f) => `<li><strong>${esc(DELER[f.del].tittel)}, steg ${f.steg}:</strong> ${tilHtml(f.hva)}</li>`).join("") + `</ul>` : "";
    $("gr-navn").value = hent("elevnavn", "") || "";
    visKode();
  }
  function visKode() { $("gr-kodetekst").textContent = resultatkode(k, $("gr-navn").value); }
  $("gr-navn").addEventListener("input", () => { lagre("elevnavn", $("gr-navn").value); visKode(); });
  $("gr-kopier").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText($("gr-kodetekst").textContent); $("gr-kopistatus").textContent = "Koden er kopiert."; }
    catch (e) { $("gr-kopistatus").textContent = "Marker koden og kopier den selv."; }
  });
  $("gr-skriv").addEventListener("click", () => window.print());
  $("gr-igjen").addEventListener("click", () => visIntro());

  visIntro();

  // For testene
  window.mattelabKlarFor1T = { tilstand: () => k, naa: () => naa };
}
