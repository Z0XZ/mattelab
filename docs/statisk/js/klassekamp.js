// mattelab.no – klassekamp, lærersiden (klassekamp.html). Elevsiden er kamp.js.
//
// Læreren velger et tema (eller kommer fra oppgavegeneratoren med ?h=…), og spørsmålene lages her i nettleseren
// (klassekamp/sporsmal.js). Serveren (supabase/klassekamp.sql) får ett spørsmål om gangen uten fasit. Når tiden er
// ute, eller alle har svart, sender siden fasiten, og serveren gir poengene.
//
// Kampen huskes i nettleseren (kode, hemmelig nøkkel og spørsmålene), så den kan fortsette hvis siden lastes på nytt.
// ?tema=algebra velger temaet. ?h=… bruker oppgavesettet fra generatoren.

import { annonser, gjeldendeFag, lagre, hent } from "./felles.js";
import { fraKortLenke, rensOppsett } from "./oppgavegenerator/hefte.js";
import { VISNINGER } from "./oppgavegenerator/visninger.js";
import { tilHtml } from "./oppgavegenerator/tekst.js";
import { alleITema, anbefaltTid, antallITema, kortesteTid, lagKamp, typerITema, temaOppsett, trengerMerTid, listeNavn, STANDARD } from "./klassekamp/sporsmal.js";
import { klar, rpc, hentHele } from "./klassekamp/api.js";
import { BOKSTAV, listeTittel, qrSvg, elevAdresse } from "./klassekamp/felles.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const LAGRING = "klassekamp-okt";
const flertall = (n, en, flere) => `${n} ${n === 1 ? en : flere}`;

const rot = $("kk");
if (rot) {
  const katalog = JSON.parse($("katalog")?.textContent || "{}");
  const temaer = katalog.temaer || [];
  const p = new URLSearchParams(location.search);
  let fag = gjeldendeFag() || "";
  let valgtTema = temaer.some((t) => t.id === p.get("tema")) ? p.get("tema") : "";
  let fraSett = null;          // oppsettet fra generatoren (?h=…)
  let kamp = null;             // { kode, hemmelig, sporsmal, liste, tittel, tid, nr }
  let stopp = () => {};        // stopper hentingen som går
  let nedtelling = 0;
  let vilStandard = true;      // lærerens eget valg, også når temaet ikke har standardkamp

  // ---------------------------------------------------------------- visningene
  const DELER = ["kk-oppsett", "kk-lobby", "kk-spm", "kk-slutt"];
  function vis(id) {
    for (const d of DELER) $(d).hidden = d !== id;
    rot.classList.toggle("kk-i-gang", id !== "kk-oppsett");
  }
  function melding(tekst) { $("kk-melding").textContent = tekst; $("kk-melding").hidden = !tekst; }
  const husk = () => lagre(LAGRING, JSON.stringify({ ...kamp, laget: kamp.laget || Date.now() }));
  const glem = () => { try { localStorage.removeItem("mattelab." + LAGRING); } catch (e) { /* */ } };

  // ---------------------------------------------------------------- 1 Oppsett
  function visTemaer() {
    const med = temaer.filter((t) => alleITema(t.id, fag).length), tid = Number($("kk-tid").value);
    if (valgtTema && !med.some((t) => t.id === valgtTema)) valgtTema = "";
    $("kk-temaer").innerHTML = med.map((t) => `<button type="button" class="akt-temaknapp" data-tema="${esc(t.id)}" aria-pressed="${t.id === valgtTema}">${esc(t.navn)} <span class="akt-antall" title="Oppgavetyper som passer til tiden">${typerITema(t.id, fag, tid).length}</span></button>`).join("")
      || `<span class="merknad">Ingen temaer${fag ? ` i ${esc(fag)}` : ""} har oppgaver til klassekamp ennå.</span>`;
  }
  $("kk-temaer").addEventListener("click", (e) => {
    const k = e.target.closest("[data-tema]");
    if (!k) return;
    valgtTema = k.dataset.tema;
    fraSett = null;
    $("kk-fra-sett").hidden = true;
    velgTid();
    rot.querySelector(`[data-tema="${valgtTema}"]`)?.focus();
    annonser(`${temaer.find((t) => t.id === valgtTema).navn} er valgt.`, 50);
  });
  document.addEventListener("mattelab:fag", (e) => { fag = e.detail || ""; visTemaer(); velgTid(); });

  // Standardkamp: fast antall og tid, bare for et tema med nok korte spørsmål (ikke for et eget sett fra generatoren)
  const harStandard = () => !fraSett && (!valgtTema || antallITema(valgtTema, fag, STANDARD.tid, STANDARD.antall) >= STANDARD.antall);
  function oppdaterStandard() {
    const kan = harStandard(), std = kan && vilStandard;
    $("kk-standard").disabled = !kan;
    $("kk-standard").checked = std;
    if (std) { $("kk-antall").value = String(STANDARD.antall); $("kk-tid").value = String(STANDARD.tid); }
    $("kk-antall").disabled = $("kk-tid").disabled = std;
    visTemaer();
    visUtvalg();
  }
  $("kk-standard").addEventListener("change", () => { vilStandard = $("kk-standard").checked; oppdaterStandard(); });
  for (const id of ["kk-antall", "kk-tid"]) $(id).addEventListener("change", oppdaterStandard);

  // Et nytt tema: gir det for få spørsmål på tiden som er valgt, velges den korteste tiden som gir nok
  function velgTid() {
    const antall = Number($("kk-antall").value);
    if (valgtTema && !fraSett && !(harStandard() && vilStandard)) {
      const best = anbefaltTid(valgtTema, fag, antall);
      if (antallITema(valgtTema, fag, Number($("kk-tid").value), antall) < antallITema(valgtTema, fag, best, antall)) $("kk-tid").value = String(best);
    }
    oppdaterStandard();
  }

  // Hva kampen trekker fra, og hva som ikke er med fordi det trenger mer tid
  const tidTekst = (s) => (s === 120 ? "2 minutter" : `${s} sekunder`);
  const lenger = (l) => l.map((x) => `${x.type.tittel} (${tidTekst(x.tid)})`).join(" · ");
  function visUtvalg() {
    const tid = Number($("kk-tid").value), antall = Number($("kk-antall").value), ut = [];
    if (fraSett) {
      const l = trengerMerTid(fraSett, tid);
      if (l.length) ut.push(`<strong>Noen av oppgavene bør få mer enn ${tidTekst(tid)}:</strong> ${esc(lenger(l))}`);
    } else if (valgtTema) {
      const med = typerITema(valgtTema, fag, tid), n = antallITema(valgtTema, fag, tid, antall);
      const uten = alleITema(valgtTema, fag).filter((t) => !med.includes(t)).map((type) => ({ type, tid: kortesteTid(type, fag) }));
      if (!harStandard()) ut.push(`Dette temaet har for få spørsmål på ${tidTekst(STANDARD.tid)} til en standardkamp.`);
      ut.push(med.length ? `<strong>På ${tidTekst(tid)} kommer:</strong> ${esc(med.map((t) => t.tittel).join(" · "))}` : `<strong>Ingen spørsmål i temaet passer til ${tidTekst(tid)}.</strong>`);
      if (uten.length) ut.push(`<strong>Trenger mer tid:</strong> ${esc(lenger(uten))}`);
      if (med.length && n < antall) ut.push(`Temaet gir bare rundt ${n} ulike spørsmål på denne tiden.`);
    }
    $("kk-utvalg").innerHTML = ut.map((x) => `<span>${x}</span>`).join(" ");
    $("kk-utvalg").hidden = !ut.length;
  }

  $("kk-lag").addEventListener("click", async () => {
    melding("");
    if (!klar) { melding("Klassekampen er ikke satt opp ennå."); return; }
    const std = $("kk-standard").checked && !fraSett;
    const antall = Number($("kk-antall").value), tid = Number($("kk-tid").value);
    const tema = temaer.find((t) => t.id === valgtTema);
    if (!fraSett && !tema) { melding("Velg et tema først."); return; }
    // Et tema med få ulike svar kan komme til kort med uheldige tall. Da prøver vi nye.
    let sporsmal = [];
    for (let i = 0; i < 5 && sporsmal.length < antall; i++) {
      const ny = lagKamp(fraSett || temaOppsett(tema.id, fag, tema.navn, tid), antall).sporsmal;
      if (ny.length > sporsmal.length) sporsmal = ny;
      if (fraSett) break;
    }
    if (!sporsmal.length && !fraSett) { melding(`Ingen spørsmål i temaet passer til ${tidTekst(tid)}. Velg mer tid.`); return; }
    if (!sporsmal.length) { melding("Fant ingen oppgaver som passer til klassekamp. Velg et annet tema."); return; }
    if (std && sporsmal.length < antall) { melding(`Temaet ga bare ${sporsmal.length} ulike spørsmål, og en standardkamp trenger ${antall}. Slå av standardkamp, eller velg et annet tema.`); return; }
    const tittel = fraSett ? (fraSett.tittel || "Klassekamp") : tema.navn;
    const liste = std ? listeNavn(tema.id, fag) : null;
    $("kk-lag").disabled = true;
    try {
      const r = await rpc("ml_kk_ny", { p_tittel: tittel, p_antall: sporsmal.length, p_tid: tid, p_liste: liste });
      kamp = { kode: r.kode, hemmelig: r.hemmelig, sporsmal, liste, tittel, tid, nr: -1 };
      husk();
      visLobby();
    } catch (e) {
      melding(e.message);
    } finally {
      $("kk-lag").disabled = false;
    }
  });

  // ---------------------------------------------------------------- 2 Venterommet
  async function visLobby() {
    stopp();
    vis("kk-lobby");
    $("kk-kode").textContent = kamp.kode;
    $("kk-qr").innerHTML = await qrSvg(elevAdresse(kamp.kode)).catch(() => "");
    stopp = hentHele(async () => tegnSpillere(await rpc("ml_kk_resultat", { p_kode: kamp.kode, p_hemmelig: kamp.hemmelig })), 1500);
  }
  function tegnSpillere(r) {
    const s = r.spillere;
    $("kk-antall-med").textContent = s.length ? `${flertall(s.length, "elev", "elever")} er med` : "Ingen er med ennå";
    const html = s.map((x) => `<li><button type="button" class="kk-spiller" data-navn="${esc(x.navn)}" title="Fjern ${esc(x.navn)}">${esc(x.navn)}</button></li>`).join("");
    if ($("kk-spillere").innerHTML !== html) $("kk-spillere").innerHTML = html;
    $("kk-start").disabled = !s.length;
  }
  $("kk-spillere").addEventListener("click", async (e) => {
    const k = e.target.closest("[data-navn]");
    if (!k || !confirm(`Fjerne «${k.dataset.navn}» fra kampen?`)) return;
    tegnSpillere(await rpc("ml_kk_fjern", { p_kode: kamp.kode, p_hemmelig: kamp.hemmelig, p_navn: k.dataset.navn }).catch((x) => { alert(x.message); return { spillere: [] }; }));
  });
  $("kk-fjern-knapp").addEventListener("click", async () => {
    const navn = $("kk-fjern-navn").value;
    if (!navn || !confirm(`Fjerne «${navn}» fra kampen og fra topplisten?`)) return;
    try { avslutt(await rpc("ml_kk_fjern", { p_kode: kamp.kode, p_hemmelig: kamp.hemmelig, p_navn: navn })); }
    catch (x) { alert(x.message); }
  });
  $("kk-avbryt").addEventListener("click", () => { stopp(); kamp = null; glem(); vis("kk-oppsett"); });
  $("kk-start").addEventListener("click", () => visSporsmal(0));

  // ---------------------------------------------------------------- 3 Spørsmålene
  function tegnAlternativer(s, r = null) {
    const total = r ? Math.max(1, r.fordeling.reduce((a, b) => a + b, 0)) : 1;
    $("kk-alt").innerHTML = s.alt.map((a, i) => {
      const n = r ? r.fordeling[i] || 0 : 0;
      const kl = r ? (i === s.riktig ? " kk-riktig" : " kk-feil") : "";
      return `<li class="kk-alt-${i}${kl}"><span class="kk-bokstav">${BOKSTAV[i]}</span><span class="kk-alt-tekst">${tilHtml(a)}</span>`
        + (r ? `<span class="kk-antall-svar">${i === s.riktig ? "✓ " : ""}${n}</span><span class="kk-stolpe" style="width:${Math.round((100 * n) / total)}%"></span>` : "")
        + `</li>`;
    }).join("");
  }

  async function visSporsmal(nr, gjenstar = null) {
    stopp();
    clearInterval(nedtelling);
    kamp.nr = nr; husk();
    const s = kamp.sporsmal[nr];
    vis("kk-spm");
    $("kk-spm-nr").textContent = `Spørsmål ${nr + 1} av ${kamp.sporsmal.length}`;
    $("kk-tekst").innerHTML = tilHtml(s.tekst);
    tegnAlternativer(s);
    $("kk-forklaring").hidden = $("kk-ledere").hidden = true;
    $("kk-vis-svar").hidden = false; $("kk-neste").hidden = true;
    $("kk-svart").textContent = "";
    let t;
    if (gjenstar == null) {
      try { t = await rpc("ml_kk_vis", { p_kode: kamp.kode, p_hemmelig: kamp.hemmelig, p_spm: nr, p_tekst: s.tekst, p_alt: s.alt }); }
      catch (e) { alert(e.message); return; }
      gjenstar = t.gjenstar;
    }
    const slutter = Date.now() + gjenstar * 1000;
    let ferdig = false;
    const tikk = () => {
      const igjen = Math.max(0, slutter - Date.now());
      $("kk-tid-igjen").textContent = `${Math.ceil(igjen / 1000)} s`;
      $("kk-tidslinje").style.width = `${(100 * igjen) / (kamp.tid * 1000)}%`;
      if (igjen <= 0 && !ferdig) { ferdig = true; visFasit(); }
    };
    tikk();
    nedtelling = setInterval(tikk, 200);
    stopp = hentHele(async () => {
      const r = await rpc("ml_kk_resultat", { p_kode: kamp.kode, p_hemmelig: kamp.hemmelig });
      const m = r.spillere.length;
      $("kk-svart").textContent = `${r.svart} av ${flertall(m, "elev", "elever")} har svart`;
      // Alle har svart: vis svaret med en gang
      if (m && r.svart >= m && !ferdig) { ferdig = true; visFasit(); }
    }, 1000);
  }
  $("kk-vis-svar").addEventListener("click", () => visFasit());

  async function visFasit() {
    stopp();
    clearInterval(nedtelling);
    const s = kamp.sporsmal[kamp.nr];
    let r;
    try { r = await rpc("ml_kk_fasit", { p_kode: kamp.kode, p_hemmelig: kamp.hemmelig, p_fasit: s.riktig }); }
    catch (e) { alert(e.message); return; }
    $("kk-tid-igjen").textContent = "";
    $("kk-tidslinje").style.width = "0";
    $("kk-svart").textContent = `${r.svart} av ${flertall(r.spillere.length, "elev", "elever")} svarte`;
    tegnAlternativer(s, r);
    // Den vanligste feilen, med forklaringen
    let mest = -1;
    s.alt.forEach((_, i) => { if (i !== s.riktig && (r.fordeling[i] || 0) > 0 && (mest < 0 || r.fordeling[i] > r.fordeling[mest])) mest = i; });
    const riktige = r.fordeling[s.riktig] || 0;
    $("kk-forklaring").innerHTML = mest >= 0 && s.hva[mest]
      ? `<p><strong>${r.fordeling[mest] === 1 ? "Én" : r.fordeling[mest]} valgte ${BOKSTAV[mest]}.</strong> ${tilHtml(s.hva[mest])}</p><p class="kk-sporsmal">Hva har skjedd? Hvorfor blir det feil?</p>`
      : r.svart && riktige === r.svart ? `<p><strong>Alle som svarte, hadde riktig!</strong></p>` : `<p>Riktig svar: ${tilHtml(s.svar)}</p>`;
    $("kk-forklaring").hidden = false;
    $("kk-ledere").innerHTML = `<h2>På topp</h2><ol>${r.spillere.slice(0, 5).map((x) => `<li><span>${esc(x.navn)}</span><span>${x.poeng}</span></li>`).join("")}</ol>`;
    $("kk-ledere").hidden = !r.spillere.length;
    $("kk-vis-svar").hidden = true;
    const siste = kamp.nr >= kamp.sporsmal.length - 1;
    $("kk-neste").textContent = siste ? "Se resultatet" : "Neste spørsmål";
    $("kk-neste").hidden = false;
    $("kk-neste").focus({ preventScroll: true });
  }
  $("kk-neste").addEventListener("click", () => {
    if (kamp.nr >= kamp.sporsmal.length - 1) avslutt(); else visSporsmal(kamp.nr + 1);
  });

  // ---------------------------------------------------------------- 4 Resultatet
  async function avslutt(r = null) {
    stopp();
    clearInterval(nedtelling);
    if (!r) {
      try { r = await rpc("ml_kk_slutt", { p_kode: kamp.kode, p_hemmelig: kamp.hemmelig }); }
      catch (e) { alert(e.message); return; }
    }
    vis("kk-slutt");
    const s = r.spillere;
    $("kk-pall").innerHTML = s.slice(0, 3).map((x, i) => `<li class="kk-pall-${i + 1}"><span class="kk-pall-plass">${i + 1}.</span><span class="kk-pall-navn">${esc(x.navn)}</span><span class="kk-pall-poeng">${x.poeng} poeng</span></li>`).join("");
    $("kk-resultat").innerHTML = s.slice(3).map((x) => `<li><span>${esc(x.navn)}</span><span>${x.poeng} poeng · ${x.riktige} riktige</span></li>`).join("");
    $("kk-resultat").start = 4;
    $("kk-til-liste").hidden = !kamp.liste;
    $("kk-fjern-liste").hidden = !kamp.liste || !s.length;
    $("kk-fjern-navn").innerHTML = s.map((x) => `<option value="${esc(x.navn)}">${esc(x.navn)}</option>`).join("");
    if (kamp.liste) $("kk-til-liste").innerHTML = `Elevene kan nå legge resultatet sitt på <a href="toppliste.html?liste=${encodeURIComponent(kamp.liste)}">den felles topplisten for ${esc(listeTittel(kamp.liste, temaer))}</a>.`;
  }
  $("kk-ny").addEventListener("click", () => { kamp = null; glem(); vis("kk-oppsett"); });

  // Fullskjerm for tavla
  rot.addEventListener("click", (e) => {
    if (!e.target.closest("[data-fullskjerm]")) return;
    if (document.fullscreenElement) document.exitFullscreen(); else rot.requestFullscreen?.().catch(() => {});
  });

  // ---------------------------------------------------------------- start
  async function start() {
    $("kk-ikke-klar").hidden = klar;
    // Sjekk serveren med en gang, så læreren ser det her og ikke først når klassen er klar
    const nede = (x) => { if (x.kontakt) { $("kk-nede-tekst").textContent = x.message; $("kk-nede").hidden = false; } };
    if (klar) rpc("ml_kk_lister", {}).catch(nede);
    // Et sett fra oppgavegeneratoren
    if (p.get("h")) {
      const raa = await fraKortLenke(p.get("h"));
      if (raa) {
        fraSett = rensOppsett(raa, VISNINGER);
        $("kk-fra-sett").textContent = `Spørsmålene lages fra settet «${fraSett.tittel || "Oppgaver"}» i oppgavegeneratoren. Velg et tema i stedet hvis du vil ha en standardkamp.`;
        $("kk-fra-sett").hidden = false;
      }
    }
    visTemaer();
    velgTid();
    // En kamp som er i gang, fortsetter
    let lagret = null;
    try { lagret = JSON.parse(hent(LAGRING, "") || "null"); } catch (e) { /* */ }
    if (klar && lagret?.kode && Date.now() - (lagret.laget || 0) < 20 * 3600 * 1000) {
      kamp = lagret;
      try {
        const r = await rpc("ml_kk_resultat", { p_kode: kamp.kode, p_hemmelig: kamp.hemmelig });
        const t = r.tilstand;
        if (t.fase === "venter") visLobby();
        else if (t.fase === "spm") { kamp.nr = t.spm; visSporsmal(t.spm, t.gjenstar); }
        else if (t.fase === "fasit") { kamp.nr = t.spm; vis("kk-spm"); $("kk-spm-nr").textContent = `Spørsmål ${t.spm + 1} av ${kamp.sporsmal.length}`; $("kk-tekst").innerHTML = tilHtml(kamp.sporsmal[t.spm].tekst); visFasit(); }
        else avslutt(r);
        return;
      } catch (e) {
        kamp = null;
        // Svarer ikke serveren, beholdes kampen, så den kan fortsette når siden lastes på nytt
        if (e.kontakt) nede(e); else glem();
      }
    }
    vis("kk-oppsett");
  }
  start();

  // For testene
  window.mattelabKlassekamp = { kamp: () => kamp };
}
