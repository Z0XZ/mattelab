// mattelab.no – elevsiden for et oppgavesett fra oppgavegeneratoren (oppgavesett.html?h=…).
//
// Oppgavene lages fra oppsettet i lenken, nøyaktig som på arket til læreren. Oppgaver som kan rettes
// automatisk (oppgavetypen har fasit, se sprint/retting.js), får et svarfelt. De andre har «Vis svar».
// I lenken: l=0 skjuler løsningsforslaget, v=2 gir to varianter (hver elev får en tilfeldig, og kan bytte).
// Svarene lagres bare i elevens nettleser, per sett og variant.
//
// Et feil svar som passer med en typisk feil i oppgavetypen, gir en målrettet melding (sprint/typiskfeil.js).
// Løsningsforslaget vises ett steg om gangen. Feil svar lagres i bombanken («Øv på det du bommet på»),
// og settet dukker opp på «Min fremgang». Nederst lager siden en resultatkode eleven kan sende til læreren.
// Etter et feil svar kan eleven prøve en lignende oppgave med nye tall. Den teller ikke i resultatet.

import { annonser, lagre, hent } from "./felles.js";
import { rensOppsett, fraKortLenke } from "./oppgavegenerator/hefte.js";
import { VISNINGER, tilHtml, figurHtml, variantNavn } from "./oppgavegenerator/visninger.js";
import { elevOppgaver, settNokkel, resultatkode } from "./oppgavegenerator/elevoppgaver.js";
import { sjekk, hjelpFor, svarTex } from "./sprint/retting.js";
import { typiskFeil } from "./sprint/typiskfeil.js";
import { registrerBom, registrerTreff } from "./bombank.js";
import { tex } from "./utforsker.js";
import { lagTilfeldigFra } from "./tilfeldig.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const rot = $("os");
if (rot) {
  const p = new URLSearchParams(location.search);
  const kode = p.get("h") || "";
  const oppsett = rensOppsett((await fraKortLenke(kode)) || {}, VISNINGER);
  const medLosning = p.get("l") !== "0";
  const antallVarianter = Math.max(1, Math.min(4, Math.round(Number(p.get("v"))) || 1));
  // Kort nøkkel til lagringen, så lange lenker ikke fyller nettleseren
  const sett = settNokkel(kode);
  const nokkel = "oppgavesett-" + sett;

  let variant = Number(hent(nokkel + "-variant", "-1"));
  if (!(variant >= 0 && variant < antallVarianter)) {
    variant = Math.floor(Math.random() * antallVarianter);
    lagre(nokkel + "-variant", String(variant));
  }
  let svar = {};
  let liste = [];

  if (!oppsett.blokker.length) {
    $("os-tom").hidden = false;
    for (const id of ["os-hjelp", "os-liste", "os-nullstill", "os-resultat"]) $(id).hidden = true;
  } else {
    if (oppsett.tittel) { $("os-tittel").textContent = oppsett.tittel; document.title = `${oppsett.tittel} – mattelab.no`; }
    if (oppsett.ingress) { $("os-ingress").hidden = false; $("os-ingress").innerHTML = tilHtml(oppsett.ingress); }
    if (antallVarianter > 1) {
      $("os-variant-felt").hidden = false;
      $("os-variant").innerHTML = Array.from({ length: antallVarianter }, (_, i) => `<option value="${i}">${variantNavn(i)}</option>`).join("");
      $("os-variant").addEventListener("change", (e) => {
        variant = Number(e.target.value);
        lagre(nokkel + "-variant", String(variant));
        vis();
        annonser(`Variant ${variantNavn(variant)}.`, 50);
      });
    }
    $("os-nullstill").addEventListener("click", () => {
      if (!confirm("Slette svarene dine og starte på nytt?")) return;
      svar = {};
      lagreSvar();
      vis();
    });
    // Resultatkoden til læreren
    $("os-navn").value = hent("elevnavn", "");
    $("os-navn").addEventListener("input", () => { lagre("elevnavn", $("os-navn").value); visKode(); });
    $("os-kopier-kode").addEventListener("click", async () => {
      try { await navigator.clipboard.writeText($("os-kode").textContent); $("os-kode-status").textContent = "Koden er kopiert."; }
      catch (e) { $("os-kode-status").textContent = "Kunne ikke kopiere. Marker koden og kopier den."; }
    });
    vis();
  }

  function lesSvar() {
    try { return JSON.parse(hent(`${nokkel}-${variant}`, "{}")) || {}; } catch (e) { return {}; }
  }
  function lagreSvar() { lagre(`${nokkel}-${variant}`, JSON.stringify(svar)); }

  /** Alle oppgavene i settet med nummer og bokstav. */
  function oppgaver() { return elevOppgaver(oppsett, variant); }

  /** Meldingen etter et svar. En typisk feil gir en forklaring i stedet for bare «Ikke riktig ennå». */
  function meldingHtml(x, s, melding = "") {
    if (s.riktig) return "Riktig!";
    if (s.riktig !== false) return "";
    let tf = null;
    try { tf = Number.isInteger(s.feil) ? x.typeDef.feil(x.o)[s.feil] : null; } catch (e) { tf = null; }
    const videre = `Prøv igjen${medLosning && x.o.losning ? ", eller se løsningsforslaget ett steg om gangen" : ""}.`;
    if (tf) return `Ikke riktig ennå. Det ser ut som en vanlig feil: ${tilHtml(tf.hva)} ${videre}`;
    return `Ikke riktig ennå.${melding ? " " + esc(melding) : ""} ${videre}`;
  }

  function vis() {
    if ($("os-variant-felt").hidden === false) $("os-variant").value = String(variant);
    svar = lesSvar();
    liste = oppgaver();
    const ut = [];
    let forrige = 0;
    for (const x of liste) {
      // Ny nummerert oppgave: instruksen for deloppgavene står én gang øverst
      if (x.nr !== forrige) {
        if (forrige) ut.push(`</ol></div></li>`);
        forrige = x.nr;
        ut.push(`<li class="os-oppgave"><span class="os-nr">${x.nr}</span><div class="os-innhold">`
          + (x.g.samlet ? `<p class="os-instruks">${tilHtml(x.g.instruks)}</p>` : "") + `<ol class="os-deler">`);
      }
      ut.push(delHtml(x, x.g.samlet ? x.o.kort : x.o.tekst, svar[x.id] || {}));
    }
    if (forrige) ut.push(`</ol></div></li>`);
    $("os-liste").innerHTML = ut.join("");
    status();

    for (const li of $("os-liste").querySelectorAll(".os-del")) kobl(li, liste.find((y) => y.id === li.dataset.id));
  }

  /** Én oppgave som HTML: tekst, figur, svarfelt, melding, knapper og løsningsforslaget steg for steg. */
  function delHtml(x, tekst, s) {
    const fid = `os-${x.id}`;
    const steg = medLosning && x.o.losning ? [...x.o.losning.map(tilHtml), `<strong>Svar:</strong> ${tilHtml(x.o.svar)}`] : [];
    const tag = x.ekstra ? "div" : "li";
    return `<${tag} class="os-del${x.ekstra ? " os-ekstra" : ""}${s.riktig ? " riktig" : s.riktig === false ? " feil" : ""}" data-id="${esc(x.id)}">`
      + (x.ekstra ? `<p class="os-ekstra-etikett">Lignende oppgave</p>` : "")
      + `<div class="os-tekst">${x.bokstav ? `<span class="os-bokstav">${x.bokstav})</span> ` : ""}${tilHtml(tekst)}</div>${figurHtml(x.o, "os-figur")}`
      + (x.fasit
        ? `<form class="os-svar" novalidate><label for="${fid}" class="visuelt-skjult">Svar på ${x.ekstra ? "den lignende oppgaven" : `oppgave ${x.id}`}</label>`
          + `<input id="${fid}" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(s.tekst || "")}" aria-describedby="${fid}-hjelp ${fid}-m">`
          + `<button type="submit" class="knapp liten">Sjekk</button></form>`
          + `<p class="os-forhand" aria-hidden="true"></p><p class="os-hjelp merknad" id="${fid}-hjelp">${esc(hjelpFor(x.fasit))}</p>`
        : "")
      + `<p class="os-melding" id="${fid}-m" role="status">${meldingHtml(x, s)}</p>`
      + `<p class="os-knapper">${x.fasit ? "" : `<button type="button" class="os-lenkeknapp" data-vis="svar" aria-expanded="false" aria-controls="${fid}-svar">Vis svar</button>`}`
      + (steg.length ? `<button type="button" class="os-lenkeknapp" data-steg aria-controls="${fid}-los">Vis første steg</button>` : "")
      + (x.fasit ? `<button type="button" class="os-lenkeknapp" data-lignende${s.riktig === false ? "" : " hidden"}>Prøv en lignende oppgave</button>` : "")
      + `</p>`
      + `<div class="os-svarboks" id="${fid}-svar" data-boks="svar" hidden><p><strong>Svar:</strong> ${tilHtml(x.o.svar)}</p></div>`
      // Løsningsforslaget ett steg om gangen: hvert steg er et eget avsnitt som vises etter tur
      + (steg.length ? `<div class="os-svarboks os-steg" id="${fid}-los" data-boks="losning" hidden>${steg.map((l, i) => `<p data-nr="${i + 1}" hidden>${l}</p>`).join("")}</div>` : "")
      + (x.fasit ? `<div class="os-lignende"></div>` : "")
      + `</${tag}>`;
  }

  /** Koble knappene og svarfeltet i én oppgave. Lignende oppgaver ligger inni, så alt velges med :scope >. */
  function kobl(li, x) {
    for (const k of li.querySelectorAll(":scope > .os-knapper [data-vis]")) k.addEventListener("click", () => {
      const boks = li.querySelector(`:scope > [data-boks="${k.dataset.vis}"]`);
      boks.hidden = !boks.hidden;
      k.setAttribute("aria-expanded", String(!boks.hidden));
    });
    const trapp = li.querySelector(":scope > .os-knapper [data-steg]");
    if (trapp) trapp.addEventListener("click", () => nesteSteg(li, trapp));
    const lign = li.querySelector(":scope > .os-knapper [data-lignende]");
    if (lign) lign.addEventListener("click", () => {
      const y = lignende(x);
      if (!y) { annonser("Fant ingen lignende oppgave.", 50); return; }
      const boks = li.querySelector(":scope > .os-lignende");
      boks.insertAdjacentHTML("beforeend", delHtml(y, y.o.tekst, {}));
      const ny = boks.lastElementChild;
      kobl(ny, y);
      ny.querySelector("input")?.focus();
      annonser("En lignende oppgave med nye tall står under.", 50);
    });
    const form = li.querySelector(":scope > form");
    if (!form) return;
    const inn = form.querySelector("input"), forhand = li.querySelector(":scope > .os-forhand"), melding = li.querySelector(":scope > .os-melding");
    inn.addEventListener("input", () => {
      const t = inn.value.trim();
      melding.textContent = "";
      const lest = svarTex(x.fasit, t);
      forhand.innerHTML = lest ? "Du skrev: " + tex(lest) : "";
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const res = sjekk(x.fasit, inn.value);
      if (res.uleselig || res.melding === "Ingen svar.") { melding.textContent = res.melding; return; }
      const tf = res.riktig ? null : typiskFeil(x.typeDef, x.o, x.fasit, inn.value);
      const s = { tekst: inn.value, riktig: res.riktig, ...(tf ? { feil: tf.indeks } : {}) };
      // Lignende oppgaver lagres ikke og teller ikke i resultatet
      if (!x.ekstra) { svar[x.id] = s; lagreSvar(); }
      // Bombanken: feil svar huskes til «Øv på det du bommet på», riktige svar fjerner en bom
      const def = (x.typeDef.innstillinger || []).find((d) => d.type === "flervalg");
      if (res.riktig) registrerTreff(x.typeDef.id); else registrerBom(x.typeDef.id, def ? x.innst[def.id] : null);
      li.classList.toggle("riktig", res.riktig);
      li.classList.toggle("feil", !res.riktig);
      melding.innerHTML = meldingHtml(x, s, res.melding);
      const lk = li.querySelector(":scope > .os-knapper [data-lignende]");
      if (lk) lk.hidden = res.riktig;
      if (!x.ekstra) status();
    });
  }

  let ekstraNr = 0;
  /** En ny oppgave av samme type, helst samme variant, med nye tall. Gir null når det ikke går. */
  function lignende(x) {
    const def = (x.typeDef.innstillinger || []).find((d) => d.type === "flervalg");
    const innst = { ...x.innst };
    if (def) {
      const v = def.valg.map((d) => d.verdi).find((d) => d === x.o.data?.variant || d === x.o.data?.niva);
      if (v !== undefined) innst[def.id] = [v];
    }
    for (let i = 0; i < 25; i++) {
      const o = x.typeDef.lag(lagTilfeldigFra(1 + Math.floor(Math.random() * 2 ** 30)), innst);
      const fasit = x.typeDef.fasit ? x.typeDef.fasit(o) : null;
      if (!fasit || o.tekst === x.o.tekst) continue;
      const y = { id: `${x.id}-l${++ekstraNr}`, o, typeDef: x.typeDef, innst: x.innst, fasit, ekstra: true, g: { samlet: false } };
      if (window.mattelabOppgavesett) window.mattelabOppgavesett.sisteLignende = { id: y.id, svar: fasit.tekst, type: x.typeDef.id };
      return y;
    }
    return null;
  }

  /** Vis neste steg i løsningsforslaget. Etter siste steg kan forslaget skjules igjen. */
  function nesteSteg(li, knapp) {
    const boks = li.querySelector(':scope > [data-boks="losning"]'), steg = [...boks.querySelectorAll("p[data-nr]")];
    const vist = steg.filter((s) => !s.hidden).length;
    if (vist === steg.length) {
      steg.forEach((s) => { s.hidden = true; });
      boks.hidden = true;
      knapp.textContent = "Vis første steg";
      return;
    }
    boks.hidden = false;
    steg[vist].hidden = false;
    const n = vist + 1;
    knapp.textContent = n === steg.length ? "Skjul løsningsforslaget" : `Vis neste steg (${n + 1} av ${steg.length})`;
    annonser(`Steg ${n} av ${steg.length}: ${steg[vist].textContent}`, 50);
  }

  function status() {
    const rettes = liste.filter((x) => x.fasit);
    const riktige = rettes.filter((x) => svar[x.id]?.riktig).length;
    const selv = liste.length - rettes.length;
    $("os-status").textContent = `${liste.length} ${liste.length === 1 ? "oppgave" : "oppgaver"}`
      + (rettes.length ? `. Riktig: ${riktige} av ${rettes.length}` : "")
      + (selv ? `. ${selv} sjekker du selv` : "") + ".";
    // Til «Min fremgang»: tittel, lenke og resultat for settet
    lagre(`oppgavesett-meta-${sett}`, JSON.stringify({ tittel: oppsett.tittel || "Oppgavesett", sok: location.search, sist: Date.now(), riktige, rettes: rettes.length, besvart: rettes.filter((x) => svar[x.id]).length }));
    $("os-resultat").hidden = !rettes.length;
    visKode();
  }

  function visKode() {
    if (!liste.length) return;
    $("os-kode").textContent = resultatkode(kode, variant, liste, svar, $("os-navn").value);
  }

  // For testene
  window.mattelabOppgavesett = { oppgaver, variant: () => variant, kode: () => $("os-kode").textContent };
}
