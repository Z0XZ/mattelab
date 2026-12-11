// mattelab.no – oppgaver fra generatoren på storskjermen.
//
// Adressen har oppsettet fra oppgavegeneratoren: oppgavetavle.html?h=…. Visningen i oppsettet
// (bingo eller repetisjonsstart) har en funksjon tavle() som gir kortene. Kortene legges inn som
// <li class="tavle-kort">, og så styrer tavle.js dem som de andre tavleoppgavene: ett om gangen,
// piltaster, fullskjerm og «Vis svar».
// Med &feil=1a.0,2b.1 (fra klasseoversikten) viser tavla de typiske feilene som går igjen: oppgaven,
// feilsvaret og «Hva har skjedd?», med forklaringen bak «Vis svar». Oppgavene er fra variant A.

import { VISNINGER } from "./oppgavegenerator/visninger.js";
import { rensOppsett, rensInnst, fraKortLenke } from "./oppgavegenerator/hefte.js";
import { tilHtml, figurHtml } from "./oppgavegenerator/visninger.js";
import { elevOppgaver } from "./oppgavegenerator/elevoppgaver.js";
import { kortSvar, svarNokler } from "./oppgavegenerator/spill.js";

const $ = (id) => document.getElementById(id);

const ramme = $("ot");
if (ramme) {
  const h = new URLSearchParams(location.search).get("h") || "";
  const raa = h ? await fraKortLenke(h) : null;
  const oppsett = raa ? rensOppsett(raa, VISNINGER) : null;
  const vis = oppsett && VISNINGER[oppsett.visning];
  const melding = (tekst) => { $("ot-melding").textContent = tekst; $("ot-melding").hidden = false; };
  if (h) $("ot-tilbake").href += "?h=" + encodeURIComponent(h);
  // Bingo og repetisjonsstart kommer fra aktivitetssiden: tilbakelenken går dit
  if (vis && vis.gruppe === "spill") { const a = $("ot-tilbake"); a.href = a.href.replace("oppgavegenerator.html", "aktivitet.html"); a.textContent = "Lag en aktivitet"; }

  if (!oppsett || !oppsett.blokker.length) {
    if (h) melding("Lenken kunne ikke leses. Lag settet på nytt i oppgavegeneratoren.");
  } else if (new URLSearchParams(location.search).get("feil")) {
    visFeil(new URLSearchParams(location.search).get("feil"));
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
  /** Typiske feil fra klasseoversikten: én oppgave med feilsvaret per kort. */
  async function visFeil(liste) {
    const oppgaver = elevOppgaver(oppsett, 0);
    const kort = [];
    for (const del of liste.split(",")) {
      const [id, j] = del.split(".");
      const x = oppgaver.find((y) => y.id === id);
      if (!x || !x.typeDef.feil) continue;
      let f;
      try { f = x.typeDef.feil(x.o)[Number(j)]; } catch (e) { f = null; }
      // Et feilsvar som er likt det riktige i denne varianten, hoppes over
      if (!f || svarNokler(x.o, x.typeDef).includes(f.nokkel)) continue;
      kort.push(`<li class="tavle-kort"><div class="tavle-sporsmal">${tilHtml(x.o.tekst)}${figurHtml(x.o, "ot-figur")}`
        + `<p class="ot-feilsvar">Mange svarte: ${tilHtml(kortSvar({ svar: f.svar }))}</p><p class="ot-sporsmal">Hva har skjedd? Hva er riktig svar?</p></div>`
        + `<details class="tavle-svar"><summary>Vis svar</summary><div class="tavle-svar-innhold"><p>${tilHtml(f.hva)}</p><p><strong>Riktig svar:</strong> ${tilHtml(x.o.svar)}</p></div></details></li>`);
    }
    $("ot-tittel").textContent = "Feil som går igjen";
    document.title = "Feil som går igjen – mattelab.no";
    $("ot-intro").textContent = "Typiske feil fra klassen, én om gangen og uten navn. Diskuter hva som har skjedd før dere ser forklaringen. Oppgavene og tallene er fra variant A.";
    if (!kort.length) { melding("Fant ingen typiske feil å vise."); return; }
    $("ot-liste").innerHTML = kort.join("");
    ramme.hidden = false;
    await import("./tavle.js");
  }

  // For testene
  window.mattelabOppgavetavle = { antall: $("ot-liste").children.length, visning: vis ? vis.id : null };
}
