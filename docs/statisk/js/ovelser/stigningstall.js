// Øving: Finn stigningstall og konstantledd ved regning.
//
// Nivå 1: to punkter, heltallig stigningstall. Nivå 2: to punkter, stigningstall som brøk eller desimaltall.
// Nivå 3: fra en verditabell der x ikke starter på 0 og ikke øker med 1. Nivå 4: fra en tekst, med en prediksjon til slutt.
//
// Oppgavene lages i oppgavetyper/stigningstall.js, som oppgavegeneratoren også bruker.

import { tex, lagTilfeldig, tolkSvar, erRiktig } from "../ovelse.js";
import { annonser, tall } from "../felles.js";
import { lagOppgave, texBrok, texLinje, P } from "../oppgavetyper/stigningstall.js";

const $ = (id) => document.getElementById(id);

// ------------------------------------------------------------------ på siden
const rot = $("ovelse");
if (rot) {
  const r = lagTilfeldig();
  const nivaVelger = $("sg-niva");
  const poeng = { utenHjelp: 0, totalt: 0 };
  let o, steg, feilHer, fikkHjelp;

  function oppgavetekst() {
    if (o.niva === 3) {
      const rad = (navn, l) => `<tr><th scope="row">${navn}</th>${l.map((v) => `<td>${tex(texBrok(v))}</td>`).join("")}</tr>`;
      return `<p>En lineær funksjon har denne verditabellen. Finn funksjonsuttrykket.</p>
        <div class="tabell-rull"><table class="tabell sg-tabell"><caption class="visuelt-skjult">Verditabell</caption>
        ${rad(tex("x"), o.tabellX)}${rad(tex("f(x)"), o.tabellY)}</table></div>`;
    }
    if (o.niva === 4) return `<p>${o.situasjon.tekst(o)} Lag en lineær modell ${tex("f(x) = ax + b")}, der ${tex("x")} er ${o.situasjon.x} og ${tex("f(x)")} er ${o.situasjon.y}.</p>`;
    return `<p>En rett linje går gjennom punktene ${tex(`(${texBrok(o.x1)}, ${texBrok(o.y1)})`)} og ${tex(`(${texBrok(o.x2)}, ${texBrok(o.y2)})`)}. Finn funksjonsuttrykket ${tex("f(x) = ax + b")}.</p>`;
  }

  function lagSteg() {
    const s = [];
    if (o.niva === 3) {
      s.push({
        tekst: `I tabellen øker ${tex("x")} med ${tex(String(o.d))} fra kolonne til kolonne. Hvor mye endres ${tex("f(x)")} hver gang?`,
        felt: [["Endring i f(x)"]],
        hint: `Regn ut ${tex(`${P(o.tabellY[1])} - ${P(o.tabellY[0])}`)}. Er tallet negativt, synker funksjonen.`,
      });
      s.push({
        tekst: `Stigningstallet er endringen i ${tex("f(x)")} delt på endringen i ${tex("x")}. Hva er ${tex("a")}?`,
        felt: [["a"]],
        hint: `${tex(`a = \\dfrac{\\Delta y}{\\Delta x} = \\dfrac{${texBrok(o.dy)}}{${o.d}}`)}`,
      });
    } else {
      s.push({
        tekst: o.niva === 4
          ? `Hvor mye endres ${tex("x")} og ${tex("f(x)")} fra den første til den andre opplysningen?`
          : `Regn ut ${tex("\\Delta x = x_2 - x_1")} og ${tex("\\Delta y = y_2 - y_1")}.`,
        felt: [["Δx"], ["Δy"]],
        hint: `${tex(`\\Delta x = ${texBrok(o.x2)} - ${P(o.x1)}`)} og ${tex(`\\Delta y = ${texBrok(o.y2)} - ${P(o.y1)}`)}. Pass på minustegnene.`,
      });
      s.push({
        tekst: `Hva er stigningstallet ${tex("a = \\dfrac{\\Delta y}{\\Delta x}")}?`,
        felt: [["a"]],
        hint: `Del ${tex(texBrok(o.dy))} på ${tex(texBrok(o.dx))}. Du kan skrive svaret som brøk, for eksempel 3/2.`,
      });
    }
    s.push({
      tekst: `Sett inn punktet ${tex(`(${texBrok(o.x1)}, ${texBrok(o.y1)})`)} i ${tex(`y = ${texBrok(o.a)}x + b`)}. Hva er konstantleddet ${tex("b")}?`,
      felt: [["b"]],
      hint: `${tex(`${texBrok(o.y1)} = ${texBrok(o.a)} \\cdot ${P(o.x1)} + b`)}. Regn ut produktet og flytt det over.`,
    });
    if (o.niva === 4) {
      s.push({
        tekst: `Bruk modellen. Hva er ${tex(`f(${o.X})`)}? (${o.situasjon.x === "minutter" ? `Altså antall liter etter ${o.X} minutter.` : o.situasjon.x === "timer" ? `Altså høyden etter ${o.X} timer.` : `Altså prisen for ${o.X} GB.`})`,
        felt: [[`f(${o.X})`]],
        hint: `${tex(`f(${o.X}) = ${texBrok(o.a)} \\cdot ${o.X} + ${texBrok(o.b)}`)}`,
      });
    }
    return s.map((st, i) => ({ ...st, felt: st.felt.map(([navn], j) => [navn, o.svar[i][j]]) }));
  }

  function ny(fokus = true) {
    o = lagOppgave(Number(nivaVelger.value), r);
    steg = lagSteg();
    fikkHjelp = false;
    $("sg-oppgave").innerHTML = oppgavetekst();
    $("sg-steg").innerHTML = "";
    $("sg-ny").hidden = true;
    $("sg-ferdig").innerHTML = "";
    visSteg(0, fokus);
  }

  function visSteg(i, fokus = true) {
    feilHer = 0;
    const s = steg[i];
    const li = document.createElement("li");
    li.className = "fk-steg";
    const felt = s.felt.map(([navn], j) => `<label class="fk-felt"><span>${navn.length <= 2 ? tex(navn === "Δx" ? "\\Delta x" : navn === "Δy" ? "\\Delta y" : navn) + " =" : navn}</span>`
      + `<input type="text" inputmode="text" autocomplete="off" spellcheck="false" data-j="${j}" aria-label="${navn}"></label>`).join("");
    li.innerHTML = `<p class="fk-steg-tekst"><span class="steg-nr">Steg ${i + 1}</span> ${s.tekst}</p>`
      + `<div class="fk-svarrad">${felt}<button type="button" class="knapp liten fk-sjekk">Sjekk</button>`
      + `<button type="button" class="knapp lys liten fk-vis" hidden>Vis svaret</button></div>`
      + `<div class="ovelse-tilbake" aria-live="polite"></div>`;
    $("sg-steg").appendChild(li);
    const sjekk = () => sjekkSteg(i, li);
    li.querySelector(".fk-sjekk").addEventListener("click", sjekk);
    li.querySelectorAll("input[type=text]").forEach((f) => f.addEventListener("keydown", (e) => { if (e.key === "Enter") sjekk(); }));
    li.querySelector(".fk-vis").addEventListener("click", () => visSvar(i, li));
    if (fokus) li.querySelector("input").focus({ preventScroll: false });
  }

  function sjekkSteg(i, li) {
    const s = steg[i];
    const verdier = Array.from(li.querySelectorAll("input[type=text]")).map((f) => tolkSvar(f.value));
    const tilbake = li.querySelector(".ovelse-tilbake");
    if (!verdier.some(Number.isNaN) && s.felt.every(([, fasit], j) => erRiktig(verdier[j], fasit, 1e-9))) {
      ferdigSteg(i, li, "<strong>✓ Riktig.</strong>");
      return;
    }
    feilHer++;
    tilbake.className = "ovelse-tilbake feil";
    if (verdier.some(Number.isNaN)) tilbake.innerHTML = "Skriv et tall i hvert felt. Du kan skrive brøk som 3/2 og desimaltall med komma.";
    else if (i === 0 && s.felt.length === 2 && erRiktig(verdier[0], -o.dx) && erRiktig(verdier[1], -o.dy)) tilbake.innerHTML = "<strong>✗ Nesten.</strong> Du har trukket fra i motsatt rekkefølge. Det gir samme stigningstall, men her skal du regne punkt 2 minus punkt 1.";
    else if (s.felt[0][0] === "a" && erRiktig(verdier[0], 1 / o.a)) tilbake.innerHTML = `<strong>✗ Ikke riktig ennå.</strong> Har du delt Δx på Δy? Det er ${tex("\\Delta y")} som skal stå i telleren.`;
    else tilbake.innerHTML = `<strong>✗ Ikke riktig ennå.</strong> ${s.hint}`;
    if (feilHer >= 2) li.querySelector(".fk-vis").hidden = false;
  }

  function visSvar(i, li) {
    fikkHjelp = true;
    li.querySelectorAll("input[type=text]").forEach((f, j) => { f.value = tall(steg[i].felt[j][1], 4); });
    ferdigSteg(i, li, "<strong>Her er svaret.</strong> Les hintet og se om du forstår hvorfor.");
  }

  function ferdigSteg(i, li, tekst) {
    const tilbake = li.querySelector(".ovelse-tilbake");
    tilbake.className = "ovelse-tilbake riktig";
    tilbake.innerHTML = tekst;
    li.classList.add("ferdig");
    li.querySelectorAll("input, button").forEach((e) => { e.disabled = true; });
    if (i + 1 < steg.length) { visSteg(i + 1); return; }
    poeng.totalt++;
    if (!fikkHjelp) poeng.utenHjelp++;
    let svar = tex(texLinje(o.a, o.b));
    if (o.niva === 4) svar += `. Her er ${tex("a")} ${o.situasjon.aBetyr}, og ${tex("b")} er ${o.situasjon.bBetyr}.`;
    else svar += ". Kontroll: Sett inn det andre punktet og se at det stemmer.";
    $("sg-ferdig").innerHTML = `<p><strong>Ferdig!</strong> ${svar}</p>`;
    $("sg-poeng").textContent = `Løst uten «Vis svaret»: ${poeng.utenHjelp} av ${poeng.totalt}`;
    annonser("Ferdig. " + $("sg-ferdig").textContent, 50);
    $("sg-ny").hidden = false;
    $("sg-ny").disabled = false;
    $("sg-ny").focus({ preventScroll: true });
  }

  const fraAdresse = new URLSearchParams(location.search).get("niva");
  if (["1", "2", "3", "4"].includes(fraAdresse)) nivaVelger.value = fraAdresse;
  nivaVelger.addEventListener("change", () => {
    const p = new URLSearchParams(location.search);
    p.set("niva", nivaVelger.value);
    history.replaceState(null, "", "?" + p.toString());
    ny(false);
  });
  $("sg-ny").addEventListener("click", () => ny());
  ny(false);
  window.mattelabStigningstall = { lagOppgave, gjeldende: () => o };
}
