// Øving: Finn likningen til tangenten.
//
// Nivå 1: punktet og stigningstallet er gitt. Nivå 2: andregradsfunksjon, f′(x) er gitt.
// Nivå 3: tredjegradsfunksjon, f′(x) er gitt, og x₀ kan være negativ.
// Nivå 4: finn punktet der tangenten har et gitt stigningstall, og så tangenten.
//
// Derivasjonsreglene kommer senere i kurset, så uttrykket for f′(x) står i oppgaven.
// Oppgavene lages i oppgavetyper/tangentlikning.js, som oppgavegeneratoren også bruker.

import { tex, medFormler, lagTilfeldig, tolkSvar, erRiktig } from "../ovelse.js";
import { annonser, tall } from "../felles.js";
import { verdi, texPoly } from "../utforskere/polynom-matte.js";
import { lagOppgave, texLinje, oppgavetekst as tekstMedFormler, P } from "../oppgavetyper/tangentlikning.js";

const $ = (id) => document.getElementById(id);

// ------------------------------------------------------------------ på siden
const rot = $("ovelse");
if (rot) {
  const r = lagTilfeldig();
  const nivaVelger = $("tl-niva");
  const poeng = { utenHjelp: 0, totalt: 0 };
  let o, steg, feilHer, fikkHjelp;

  const oppgavetekst = () => `<p>${medFormler(tekstMedFormler(o))}</p>`;

  function lagSteg() {
    const s = [];
    if (o.niva === 1) {
      s.push({
        tekst: `Tangenten er en rett linje ${tex(`y = ${o.a}x + b`)} som går gjennom ${tex(`(${o.x0}, ${o.y0})`)}. Hva er ${tex("b")}?`,
        felt: ["b"],
        hint: `Sett inn punktet: ${tex(`${o.y0} = ${o.a} \\cdot ${P(o.x0)} + b`)}. Løs for ${tex("b")}.`,
      });
    } else {
      if (o.niva === 4) {
        s.push({
          tekst: `Tangenten har stigningstall ${tex(String(o.k))} der ${tex(`f'(x) = ${o.k}`)}. Løs likningen. Hva er ${tex("x_0")}?`,
          felt: ["x₀"],
          hint: `${tex(`${texPoly(o.dp)} = ${o.k}`)}. Samle tallene på én side, og del på tallet foran ${tex("x")}.`,
        });
      }
      s.push({
        tekst: `Regn ut y-koordinaten til tangeringspunktet. Hva er ${tex(`f(${o.x0})`)}?`,
        felt: [`f(${o.x0})`],
        hint: `Sett inn ${tex(`x = ${o.x0}`)} i ${tex(`f(x) = ${texPoly(o.p)}`)}. Pass på parentes rundt negative tall.`,
      });
      if (o.niva !== 4) {
        s.push({
          tekst: `Stigningstallet til tangenten er den deriverte i punktet. Hva er ${tex(`f'(${o.x0})`)}?`,
          felt: [`f′(${o.x0})`],
          hint: `Sett inn ${tex(`x = ${o.x0}`)} i ${tex(`f'(x) = ${texPoly(o.dp)}`)}. Ikke i ${tex("f(x)")}.`,
        });
      }
      s.push({
        tekst: `Tangenten er ${tex(`y = ${o.a}x + b`)} og går gjennom ${tex(`(${o.x0}, ${o.y0})`)}. Hva er ${tex("b")}?`,
        felt: ["b"],
        hint: `Sett inn punktet: ${tex(`${o.y0} = ${o.a} \\cdot ${P(o.x0)} + b`)}. Eller bruk ettpunktsformelen ${tex("y - y_0 = a(x - x_0)")}.`,
      });
    }
    return s.map((st, i) => ({ ...st, felt: st.felt.map((navn, j) => [navn, o.svar[i][j]]) }));
  }

  function ny(fokus = true) {
    o = lagOppgave(Number(nivaVelger.value), r);
    steg = lagSteg();
    fikkHjelp = false;
    $("tl-oppgave").innerHTML = oppgavetekst();
    $("tl-steg").innerHTML = "";
    $("tl-ny").hidden = true;
    $("tl-ferdig").innerHTML = "";
    visSteg(0, fokus);
  }

  /** Feltnavn i TeX: b → b, x₀ → x_0, f′(2) → f'(2). */
  const texNavn = (navn) => tex(navn.replace("x₀", "x_0").replace("′", "'"));

  function visSteg(i, fokus = true) {
    feilHer = 0;
    const s = steg[i];
    const li = document.createElement("li");
    li.className = "fk-steg";
    const felt = s.felt.map(([navn], j) => `<label class="fk-felt"><span>${texNavn(navn)} =</span>`
      + `<input type="text" inputmode="text" autocomplete="off" spellcheck="false" data-j="${j}" aria-label="${navn}"></label>`).join("");
    li.innerHTML = `<p class="fk-steg-tekst"><span class="steg-nr">Steg ${i + 1}</span> ${s.tekst}</p>`
      + `<div class="fk-svarrad">${felt}<button type="button" class="knapp liten fk-sjekk">Sjekk</button>`
      + `<button type="button" class="knapp lys liten fk-vis" hidden>Vis svaret</button></div>`
      + `<div class="ovelse-tilbake" aria-live="polite"></div>`;
    $("tl-steg").appendChild(li);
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
    const navn = s.felt[0][0], v = verdier[0];
    if (verdier.some(Number.isNaN)) tilbake.innerHTML = "Skriv et tall. Du kan skrive brøk som 3/2 og desimaltall med komma.";
    else if (navn === "b" && erRiktig(v, o.y0 + o.a * o.x0)) tilbake.innerHTML = `<strong>✗ Nesten.</strong> Sjekk fortegnet. Fra ${tex(`${o.y0} = ${o.a} \\cdot ${P(o.x0)} + b`)} får du ${tex(`b = ${o.y0} - ${P(o.a * o.x0)}`)}.`;
    else if (navn.startsWith("f′") && erRiktig(v, o.y0) && o.y0 !== o.a) tilbake.innerHTML = `<strong>✗ Ikke riktig ennå.</strong> Det er ${tex(`f(${o.x0})`)}, funksjonsverdien. Stigningstallet finner du ved å sette inn i ${tex("f'(x)")}.`;
    else if (navn.startsWith("f(") && o.dp && erRiktig(v, verdi(o.dp, o.x0)) && o.y0 !== o.a) tilbake.innerHTML = `<strong>✗ Ikke riktig ennå.</strong> Du har satt inn i ${tex("f'(x)")}. Her skal du sette inn i ${tex("f(x)")}.`;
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
    $("tl-ferdig").innerHTML = `<p><strong>Ferdig!</strong> Tangenten er ${tex(texLinje(o.a, o.b))}. Kontroll: Sett inn ${tex(`x = ${o.x0}`)} og se at du får ${tex(`y = ${o.y0}`)}.</p>`;
    $("tl-poeng").textContent = `Løst uten «Vis svaret»: ${poeng.utenHjelp} av ${poeng.totalt}`;
    annonser("Ferdig. " + $("tl-ferdig").textContent, 50);
    $("tl-ny").hidden = false;
    $("tl-ny").disabled = false;
    $("tl-ny").focus({ preventScroll: true });
  }

  const fraAdresse = new URLSearchParams(location.search).get("niva");
  if (["1", "2", "3", "4"].includes(fraAdresse)) nivaVelger.value = fraAdresse;
  nivaVelger.addEventListener("change", () => {
    const p = new URLSearchParams(location.search);
    p.set("niva", nivaVelger.value);
    history.replaceState(null, "", "?" + p.toString());
    ny(false);
  });
  $("tl-ny").addEventListener("click", () => ny());
  ny(false);
  window.mattelabTangentlikning = { lagOppgave, texLinje, gjeldende: () => o };
}
