// Øving: derivasjonsregler.
//
// Eleven ser f(x) og en mal for f′(x) med tomme bokser (A, B, C) og fyller inn tallene.
// Nivå 1: potens- og sumregelen. Nivå 2: kjerneregelen. Nivå 3: eksponential- og logaritmefunksjoner.
// Nivå 4: produktregelen. Nivå 5: brøkregelen. Nivå 6: blandet.
//
// Oppgavene lages i oppgavetyper/derivasjonsregler.js, som oppgavegeneratoren også bruker.
// Hver oppgave har f og en funksjon som lager f′ fra svarene. Testene sjekker at f′ med fasiten
// stemmer med en numerisk derivert av f, så malene og fasiten kan ikke komme i utakt.
// Typiske feil (glemt indre derivert, produkt av deriverte, fortegn i brøkregelen) gir egne tilbakemeldinger.

import { tex, medFormler, lagTilfeldig, tolkSvar, erRiktig } from "../ovelse.js";
import { annonser, tall } from "../felles.js";
import { lagOppgave, texMalMedSvar } from "../oppgavetyper/derivasjonsregler.js";

const $ = (id) => document.getElementById(id);

// ------------------------------------------------------------------ på siden
const rot = $("ovelse");
if (rot) {
  const r = lagTilfeldig();
  const nivaVelger = $("dr-niva");
  const poeng = { utenHjelp: 0, totalt: 0 };
  let o, feilHer, fikkHjelp;

  function ny(fokus = true) {
    o = lagOppgave(Number(nivaVelger.value), r);
    fikkHjelp = false;
    feilHer = 0;
    const felt = o.svar.map((_, j) => {
      const n = "ABC"[j];
      return `<label class="fk-felt"><span>${tex(`\\mathsf{${n}}`)} =</span><input type="text" inputmode="text" autocomplete="off" spellcheck="false" aria-label="Boks ${n}"></label>`;
    }).join("");
    $("dr-oppgave").innerHTML = `<p>Deriver ${tex(`f(x) = ${o.ftex}`)}. Fyll inn tallene i boksene:</p><p class="dr-mal">${tex(`f'(x) = ${o.mal}`, true)}</p>`;
    $("dr-svar").innerHTML = `<div class="fk-svarrad">${felt}<button type="button" class="knapp liten fk-sjekk">Sjekk</button><button type="button" class="knapp lys liten fk-vis" hidden>Vis svaret</button></div><div class="ovelse-tilbake" id="dr-tilbake" aria-live="polite"></div>`;
    $("dr-ny").hidden = true;
    const sjekk = () => sjekkSvar();
    $("dr-svar").querySelector(".fk-sjekk").addEventListener("click", sjekk);
    $("dr-svar").querySelectorAll("input").forEach((f) => f.addEventListener("keydown", (e) => { if (e.key === "Enter") sjekk(); }));
    $("dr-svar").querySelector(".fk-vis").addEventListener("click", visSvar);
    if (fokus) $("dr-svar").querySelector("input").focus();
  }

  function sjekkSvar() {
    const verdier = Array.from($("dr-svar").querySelectorAll("input")).map((f) => tolkSvar(f.value));
    const tilbake = $("dr-tilbake");
    const lik = (fasit) => fasit.every((v, j) => erRiktig(verdier[j], v, 1e-9));
    if (!verdier.some(Number.isNaN) && lik(o.svar)) { ferdig("<strong>✓ Riktig.</strong>"); return; }
    feilHer++;
    tilbake.className = "ovelse-tilbake feil";
    const kjent = o.feil.find((f) => lik(f.svar));
    if (verdier.some(Number.isNaN)) tilbake.innerHTML = "Skriv et tall i hver boks. Du kan skrive brøk som 3/2.";
    else if (kjent) tilbake.innerHTML = `<strong>✗ Nesten.</strong> ${medFormler(kjent.melding)}`;
    else tilbake.innerHTML = `<strong>✗ Ikke riktig ennå.</strong> ${medFormler(o.hint)}`;
    if (feilHer >= 2) $("dr-svar").querySelector(".fk-vis").hidden = false;
  }

  function visSvar() {
    fikkHjelp = true;
    $("dr-svar").querySelectorAll("input").forEach((f, j) => { f.value = tall(o.svar[j], 4); });
    ferdig("<strong>Her er svaret.</strong> Les hintet og se om du forstår hvorfor.");
  }

  function ferdig(tekst) {
    const tilbake = $("dr-tilbake");
    tilbake.className = "ovelse-tilbake riktig";
    tilbake.innerHTML = `${tekst} ${tex(`f'(x) = ${texMalMedSvar(o)}`)}. ${medFormler(o.hint)}`;
    $("dr-svar").querySelectorAll("input, button").forEach((e) => { e.disabled = true; });
    poeng.totalt++;
    if (!fikkHjelp) poeng.utenHjelp++;
    $("dr-poeng").textContent = `Løst uten «Vis svaret»: ${poeng.utenHjelp} av ${poeng.totalt}`;
    annonser("Ferdig. " + tilbake.textContent, 50);
    $("dr-ny").hidden = false;
    $("dr-ny").focus({ preventScroll: true });
  }

  const fraAdresse = new URLSearchParams(location.search).get("niva");
  if (["1", "2", "3", "4", "5", "6"].includes(fraAdresse)) nivaVelger.value = fraAdresse;
  nivaVelger.addEventListener("change", () => {
    const p = new URLSearchParams(location.search);
    p.set("niva", nivaVelger.value);
    history.replaceState(null, "", "?" + p.toString());
    ny(false);
  });
  $("dr-ny").addEventListener("click", () => ny());
  ny(false);
  window.mattelabDerivasjonsregler = { lagOppgave, gjeldende: () => o };
}
