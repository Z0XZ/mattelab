// mattelab.no – elevsiden for et oppgavesett fra oppgavegeneratoren (oppgavesett.html?h=…).
//
// Oppgavene lages fra oppsettet i lenken, nøyaktig som på arket til læreren. Oppgaver som kan rettes
// automatisk (oppgavetypen har fasit, se sprint/retting.js), får et svarfelt. De andre har «Vis svar».
// I lenken: l=0 skjuler løsningsforslaget, v=2 gir to varianter (hver elev får en tilfeldig, og kan bytte).
// Svarene lagres bare i elevens nettleser, per sett og variant.

import { annonser, lagre, hent } from "./felles.js";
import { rensOppsett, fraKortLenke, lagHefte } from "./oppgavegenerator/hefte.js";
import { VISNINGER, tilHtml, grupper, figurHtml, variantNavn } from "./oppgavegenerator/visninger.js";
import { sjekk, delSvar, utenNavn, hjelpFor } from "./sprint/retting.js";
import { tolk, tilTex } from "./sprint/uttrykk.js";
import { tex } from "./utforsker.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const BOKSTAVER = "abcdefghijklmnopqrstuvwxyz";

const rot = $("os");
if (rot) {
  const p = new URLSearchParams(location.search);
  const kode = p.get("h") || "";
  const oppsett = rensOppsett((await fraKortLenke(kode)) || {}, VISNINGER);
  const medLosning = p.get("l") !== "0";
  const antallVarianter = Math.max(1, Math.min(4, Math.round(Number(p.get("v"))) || 1));
  // Kort nøkkel til lagringen, så lange lenker ikke fyller nettleseren
  const nokkel = "oppgavesett-" + [...kode].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7).toString(36);

  let variant = Number(hent(nokkel + "-variant", "-1"));
  if (!(variant >= 0 && variant < antallVarianter)) {
    variant = Math.floor(Math.random() * antallVarianter);
    lagre(nokkel + "-variant", String(variant));
  }
  let svar = {};

  if (!oppsett.blokker.length) {
    $("os-tom").hidden = false;
    for (const id of ["os-hjelp", "os-liste", "os-nullstill"]) $(id).hidden = true;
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
    vis();
  }

  function lesSvar() {
    try { return JSON.parse(hent(`${nokkel}-${variant}`, "{}")) || {}; } catch (e) { return {}; }
  }
  function lagreSvar() { lagre(`${nokkel}-${variant}`, JSON.stringify(svar)); }

  /** Alle oppgavene i settet med nummer og bokstav: [{ id, etikett, o, fasit, gruppe }]. */
  function oppgaver() {
    const hefte = lagHefte(oppsett, variant);
    const ut = [];
    let nr = 0;
    for (const b of hefte.blokker) {
      for (const g of grupper(b)) {
        nr++;
        g.oppgaver.forEach((o, k) => {
          const bokstav = g.samlet ? BOKSTAVER[k] : "";
          ut.push({ id: `${nr}${bokstav}`, nr, bokstav, o, g, fasit: b.typeDef.fasit ? b.typeDef.fasit(o) : null });
        });
      }
    }
    return ut;
  }

  function vis() {
    if ($("os-variant-felt").hidden === false) $("os-variant").value = String(variant);
    svar = lesSvar();
    const liste = oppgaver();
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
      const tekst = x.g.samlet ? x.o.kort : x.o.tekst;
      const s = svar[x.id] || {};
      const fid = `os-${x.id}`;
      ut.push(`<li class="os-del${s.riktig ? " riktig" : s.riktig === false ? " feil" : ""}" data-id="${esc(x.id)}">`
        + `<div class="os-tekst">${x.bokstav ? `<span class="os-bokstav">${x.bokstav})</span> ` : ""}${tilHtml(tekst)}</div>${figurHtml(x.o, "os-figur")}`
        + (x.fasit
          ? `<form class="os-svar" novalidate><label for="${fid}" class="visuelt-skjult">Svar på oppgave ${x.id}</label>`
            + `<input id="${fid}" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(s.tekst || "")}" aria-describedby="${fid}-hjelp ${fid}-m">`
            + `<button type="submit" class="knapp liten">Sjekk</button></form>`
            + `<p class="os-forhand" aria-hidden="true"></p><p class="os-hjelp merknad" id="${fid}-hjelp">${esc(hjelpFor(x.fasit))}</p>`
          : "")
        + `<p class="os-melding" id="${fid}-m" role="status">${s.riktig ? "Riktig!" : s.riktig === false ? "Ikke riktig ennå. Prøv igjen." : ""}</p>`
        + `<p class="os-knapper">${x.fasit ? "" : `<button type="button" class="os-lenkeknapp" data-vis="svar" aria-expanded="false">Vis svar</button>`}`
        + (medLosning && x.o.losning ? `<button type="button" class="os-lenkeknapp" data-vis="losning" aria-expanded="false">Vis løsningsforslag</button>` : "")
        + `</p>`
        + `<div class="os-svarboks" data-boks="svar" hidden><p><strong>Svar:</strong> ${tilHtml(x.o.svar)}</p></div>`
        + (medLosning && x.o.losning ? `<div class="os-svarboks" data-boks="losning" hidden>${x.o.losning.map((l) => `<p>${tilHtml(l)}</p>`).join("")}<p><strong>Svar:</strong> ${tilHtml(x.o.svar)}</p></div>` : "")
        + `</li>`);
    }
    if (forrige) ut.push(`</ol></div></li>`);
    $("os-liste").innerHTML = ut.join("");
    status(liste);

    for (const li of $("os-liste").querySelectorAll(".os-del")) {
      const x = liste.find((y) => y.id === li.dataset.id);
      for (const k of li.querySelectorAll("[data-vis]")) k.addEventListener("click", () => {
        const boks = li.querySelector(`[data-boks="${k.dataset.vis}"]`);
        boks.hidden = !boks.hidden;
        k.setAttribute("aria-expanded", String(!boks.hidden));
      });
      const form = li.querySelector("form");
      if (!form) continue;
      const inn = form.querySelector("input"), forhand = li.querySelector(".os-forhand"), melding = li.querySelector(".os-melding");
      inn.addEventListener("input", () => {
        const t = inn.value.trim();
        melding.textContent = "";
        try {
          if (!t || /ingen/i.test(t)) { forhand.innerHTML = ""; return; }
          const deler = x.fasit.type === "uttrykk" ? [t] : delSvar(t);
          forhand.innerHTML = "Du skrev: " + deler.map((d) => tex(tilTex(tolk(utenNavn(d))))).join(", &nbsp;");
        } catch (e) { forhand.innerHTML = ""; }
      });
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const res = sjekk(x.fasit, inn.value);
        if (res.uleselig || res.melding === "Ingen svar.") { melding.textContent = res.melding; return; }
        svar[x.id] = { tekst: inn.value, riktig: res.riktig };
        lagreSvar();
        li.classList.toggle("riktig", res.riktig);
        li.classList.toggle("feil", !res.riktig);
        melding.textContent = res.riktig ? "Riktig!" : `Ikke riktig ennå.${res.melding ? " " + res.melding : ""} Prøv igjen${medLosning && x.o.losning ? ", eller se løsningsforslaget" : ""}.`;
        status(liste);
      });
    }
  }

  function status(liste) {
    const rettes = liste.filter((x) => x.fasit);
    const riktige = rettes.filter((x) => svar[x.id]?.riktig).length;
    const selv = liste.length - rettes.length;
    $("os-status").textContent = `${liste.length} ${liste.length === 1 ? "oppgave" : "oppgaver"}`
      + (rettes.length ? `. Riktig: ${riktige} av ${rettes.length}` : "")
      + (selv ? `. ${selv} sjekker du selv` : "") + ".";
  }

  // For testene
  window.mattelabOppgavesett = { oppgaver, variant: () => variant };
}
