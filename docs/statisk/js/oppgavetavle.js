// mattelab.no – oppgaver fra generatoren på storskjermen.
//
// Adressen har oppsettet fra oppgavegeneratoren: oppgavetavle.html?h=…. Visningen i oppsettet
// (bingo eller repetisjonsstart) har en funksjon tavle() som gir kortene. Kortene legges inn som
// <li class="tavle-kort">, og så styrer tavle.js dem som de andre tavleoppgavene: ett om gangen,
// piltaster, fullskjerm og «Vis svar».

import { VISNINGER } from "./oppgavegenerator/visninger.js";
import { rensOppsett, rensInnst, fraLenke } from "./oppgavegenerator/hefte.js";

const $ = (id) => document.getElementById(id);

const ramme = $("ot");
if (ramme) {
  const h = new URLSearchParams(location.search).get("h") || "";
  const raa = h ? fraLenke(h) : null;
  const oppsett = raa ? rensOppsett(raa, VISNINGER) : null;
  const vis = oppsett && VISNINGER[oppsett.visning];
  const melding = (tekst) => { $("ot-melding").textContent = tekst; $("ot-melding").hidden = false; };
  if (h) $("ot-tilbake").href += "?h=" + encodeURIComponent(h);

  if (!oppsett || !oppsett.blokker.length) {
    if (h) melding("Lenken kunne ikke leses. Lag settet på nytt i oppgavegeneratoren.");
  } else if (!vis || !vis.tavle) {
    melding(`«${vis ? vis.tittel : oppsett.visning}» kan ikke vises på tavla. Velg en arktype med «Vis på tavla» i oppgavegeneratoren, for eksempel arbeidsark, flervalg eller bingo.`);
  } else {
    const t = vis.tavle({ oppsett, valg: rensInnst(vis, oppsett.valg[vis.id] || {}) });
    $("ot-tittel").textContent = t.tittel;
    document.title = `${t.tittel} – mattelab.no`;
    $("ot-intro").textContent = t.intro;
    if (t.mangler) melding(t.mangler);
    if (t.kort.length) {
      if (t.enhet) { ramme.dataset.enhet = t.enhet; ramme.dataset.flertall = t.enhet === "Dag" ? "dager" : t.enhet.toLowerCase(); }
      $("ot-liste").innerHTML = t.kort.map((k) => `<li class="tavle-kort"><div class="tavle-sporsmal">${k.html}</div>`
        + `<details class="tavle-svar"><summary>Vis svar</summary><div class="tavle-svar-innhold">${k.svar}</div></details></li>`).join("");
      ramme.hidden = false;
      await import("./tavle.js");
    }
  }
  // For testene
  window.mattelabOppgavetavle = { antall: $("ot-liste").children.length, visning: vis ? vis.id : null };
}
