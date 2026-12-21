// mattelab.no – den felles siden for kartlegging og løp: «Klar for 1T» (klar-for-1t.js) og kartleggingen i 1T (kartlegging.js).
//
// Visningene (id-ene står i HTML-en): start (#gr-intro), kartleggingen (#gr-kart), din vei (#gr-vei),
// øving på ett steg (#gr-ov), og sjekkpunkt eller test (#gr-prov). Logikken er lop/motor.js.
// Øvingen på et steg: en kort forklaring, eksempler med løsning ett steg om gangen, og oppgaver med nye tall.
// Bare svar på første forsøk uten hint teller mot mestring (4 av de 5 siste). Hint og nye forsøk er alltid lov.
// Hver fjerde oppgave er repetisjon fra et steg eleven har mestret før. Den teller ikke.
// Alt lagres bare i nettleseren. ?ov=<id>&steg=<n> åpner øvingen på et steg.
//
// cfg: {
//   deler,                                     // delene (emnene), se lop/motor.js
//   lagring: { pagaar, fremdrift, sett },      // nøklene i nettleseren
//   forklaring(i, steg) → { tekst: [...], tips },
//   anbefalt(f), rekkefolgeNavn?,              // hva eleven bør gjøre nå
//   test: { oppgaver: [{ i, steg }], krav, navn, bestaatt (HTML), ikkeBestaatt(deler) (HTML), info },
//   kode(f, navn), fraKode(tekst),             // koden til læreren og til en annen maskin
//   ordbok(),                                  // feilnøkkel → forklaring
//   forkunnskap?(i) → { href, tekst },         // vises når eleven ikke klarer steg 1
//   laerMer?(i) → HTML,                        // lenker til utforskere og øvinger
//   migrer?() → fremdrift,                     // fremdrift fra en eldre versjon
//   tekster: { alleFerdig, testTittel },
// }

import { lagre, hent, annonser } from "../felles.js";
import { tex } from "../utforsker.js";
import { tilHtml } from "../oppgavegenerator/tekst.js";
import { sjekk, svarTex, hjelpFor } from "../sprint/retting.js";
import { typiskFeil } from "../sprint/typiskfeil.js";
import { nyttFro } from "../oppgavegenerator/hefte.js";
import { lagTilfeldigFra } from "../tilfeldig.js";
import * as motor from "./motor.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const DELER_DOM = ["gr-intro", "gr-kart", "gr-vei", "gr-ov", "gr-prov"];
const smaa = (s) => String(s).replace(/^./, (c) => c.toLowerCase());

export function startLop(cfg) {
  const rot = $("gr");
  if (!rot) return null;
  const D = cfg.deler, L = cfg.lagring;
  // «steg» i «Klar for 1T», «nivå» i kartleggingen i 1T
  const ord = cfg.tekster.steg || "steg", Ord = ord[0].toUpperCase() + ord.slice(1), ordBest = cfg.tekster.steget || "steget";
  const maks = (i) => motor.antallSteg(D[i]);
  const ferdig = (f, i) => motor.ferdig(f, i, maks(i));
  const lesJson = (n) => { try { return JSON.parse(hent(n, "") || "null"); } catch (e) { return null; } };
  let k = null;                         // kartleggingen som pågår
  let f = lesJson(L.fremdrift);         // fremdriften
  if (f && (f.naa?.length !== D.length)) f = null;   // en annen sammensetning av emner
  if (!f && cfg.migrer) { f = cfg.migrer(); if (f) lagre(L.fremdrift, JSON.stringify(f)); }
  const lagreF = () => lagre(L.fremdrift, JSON.stringify(f));
  const sett = new Set(lesJson(L.sett) || []);
  const nyF = () => motor.nyFremdrift(D.length);

  function vis(id) {
    for (const d of DELER_DOM) $(d).hidden = d !== id;
    window.scrollTo({ top: 0 });
  }
  const fasitHjelp = (fasit) => (fasit.type === "tall" && !fasit.flere ? (fasit.forkortet ? "Skriv brøk som 2/3." : "Skriv bare tallet. Brøk skrives 3/4, og desimaltall med komma.") : hjelpFor(fasit));
  const figur = (o) => (o.figur ? `<figure class="gr-figur">${cfg.tegnFigur ? cfg.tegnFigur(o.figur) : ""}</figure>` : "");
  /** Svaret i en oppgave: { riktig, typisk } eller { igjen, melding } når svaret ikke kunne leses, eller verdien er riktig i feil form. */
  function rett(typeDef, o, tekst) {
    const fasit = typeDef.fasit(o), r = sjekk(fasit, tekst);
    if (!r.riktig && r.melding && (r.uleselig || /^Verdien er riktig|^Uttrykket er likt/.test(r.melding))) return { igjen: true, melding: r.melding };
    return { riktig: r.riktig, typisk: r.riktig ? null : typiskFeil(typeDef, o, fasit, tekst)?.feil || null };
  }
  function koblForhand(input, ut, hentFasit) {
    input.addEventListener("input", () => {
      const fa = hentFasit();
      const lest = fa ? svarTex(fa, input.value) : "";
      ut.innerHTML = lest ? "Du skrev: " + tex(lest) : "";
    });
  }

  // ---------------------------------------------------------------- start
  $("gr-deler-liste").innerHTML = D.map((t) => `<li><strong>${esc(t.tittel)}</strong>: ${Array.from({ length: maks(D.indexOf(t)) }, (_, n) => tilHtml(t.steg[n + 1])).join(", ")}.</li>`).join("");
  function visIntro() {
    const pagaar = lesJson(L.pagaar);
    $("gr-fortsett").hidden = !(pagaar && !pagaar.ferdig && pagaar.antall > 0 && pagaar.mestret?.length === D.length);
    $("gr-til-veien").hidden = !f;
    $("gr-start").textContent = f ? "Ta kartleggingen på nytt" : "Start kartleggingen";
    $("gr-start").classList.toggle("lys", !!f);
    vis("gr-intro");
  }
  $("gr-start").addEventListener("click", () => {
    const pagaar = lesJson(L.pagaar);
    if (pagaar && !pagaar.ferdig && pagaar.antall > 0 && !confirm("Du har en kartlegging som ikke er ferdig. Vil du starte på nytt?")) return;
    k = motor.nyKartlegging(nyttFro(), D);
    lagre(L.pagaar, JSON.stringify(k));
    visKart();
  });
  $("gr-fortsett").addEventListener("click", () => { k = lesJson(L.pagaar); visKart(); });
  $("gr-til-veien").addEventListener("click", () => visVei());
  $("gr-pause").addEventListener("click", () => visIntro());
  rot.addEventListener("click", (e) => { if (e.target.closest("[data-til-vei]")) visVei(); });
  $("gr-hent-skjema").addEventListener("submit", (e) => {
    e.preventDefault();
    const ny = cfg.fraKode($("gr-hent-kode").value);
    if (!ny) { $("gr-hent-feil").textContent = cfg.tekster.ukjentKode || "Fant ingen kode."; $("gr-hent-feil").hidden = false; return; }
    if (f && !confirm("Fremdriften på denne maskinen blir erstattet med koden. Vil du det?")) return;
    f = ny; lagreF();
    visVei();
    annonser("Fremdriften er hentet fra koden.", 50);
  });

  // ---------------------------------------------------------------- kartleggingen
  let naa = null;
  function visKart(melding = "") {
    if (k.ferdig) { ferdigKart(); return; }
    naa = motor.naaOppgave(k, D);
    vis("gr-kart");
    $("gr-del-navn").textContent = `${cfg.tekster.del || "Del"} ${naa.del + 1} av ${D.length}: ${naa.typeDef.tittel}`;
    $("gr-fremdrift").style.width = `${Math.round(100 * motor.kartFremdrift(k, D))}%`;
    $("gr-melding").textContent = melding;
    $("gr-melding").hidden = !melding;
    $("gr-oppgave").innerHTML = tilHtml(naa.o.tekst) + figur(naa.o);
    $("gr-hjelp").textContent = fasitHjelp(naa.typeDef.fasit(naa.o));
    $("gr-svar").value = "";
    $("gr-forhand").textContent = "";
    $("gr-svar").focus({ preventScroll: true });
  }
  koblForhand($("gr-svar"), $("gr-forhand"), () => naa && naa.typeDef.fasit(naa.o));
  function svarKart(tekst) {
    let riktig = false, hva = "";
    if (tekst !== null) {
      const r = rett(naa.typeDef, naa.o, tekst);
      if (r.igjen) { $("gr-melding").textContent = r.melding; $("gr-melding").hidden = false; $("gr-svar").focus(); return; }
      riktig = r.riktig; hva = r.typisk?.hva || "";
    }
    const forDel = k.del;
    k = motor.registrer(k, riktig, hva, D);
    lagre(L.pagaar, JSON.stringify(k));
    if (k.ferdig) { ferdigKart(); return; }
    const nyDel = k.del !== forDel ? ` ${cfg.tekster.nesteDel || "Neste del"}: ${D[k.del].tittel}.` : "";
    visKart((riktig ? "Riktig!" : "Greit, vi går videre.") + nyDel);
  }
  function ferdigKart() {
    f = motor.fraKartlegging(f || nyF(), k);
    lagreF();
    visVei();
    annonser("Kartleggingen er ferdig.", 50);
  }
  $("gr-skjema").addEventListener("submit", (e) => {
    e.preventDefault();
    const t = $("gr-svar").value.trim();
    if (!t) { $("gr-melding").textContent = "Skriv et svar, eller trykk «Jeg vet ikke»."; $("gr-melding").hidden = false; return; }
    svarKart(t);
  });
  $("gr-vet-ikke").addEventListener("click", () => svarKart(null));

  // ---------------------------------------------------------------- din vei
  function prikker(n, m) {
    return Array.from({ length: m }, (_, s) => `<span class="gr-prikk${s + 1 <= n ? " gr-mestret" : ""}"></span>`).join("") + `<span class="visuelt-skjult">${Math.min(m, n)} av ${m} ${ord}</span>`;
  }
  function visVei() {
    if (!f) { visIntro(); return; }
    vis("gr-vei");
    const { ferdige, steg, alle } = motor.oversikt(f, D), a = cfg.anbefalt(f);
    $("gr-oppsummering").textContent = !a ? cfg.tekster.alleFerdig
      : ferdige ? `Du er ferdig med ${ferdige} av ${D.length} ${cfg.tekster.deler || "deler"}, og har mestret ${steg} av ${alle} ${ord}. Fortsett der du er.`
        : `Du har mestret ${steg} av ${alle} ${ord}. Ta ${cfg.tekster.enDel || "én del"} om gangen, så kommer du dit du skal.`;
    const kan = cfg.forkunnskap && a && !a.sjekk && f.naa[a.i] === 0 ? cfg.forkunnskap(a.i) : null;
    $("gr-anbefalt").innerHTML = a
      ? `<p class="gr-anbefalt-etikett">Anbefalt nå</p><p class="gr-anbefalt-hva"><strong>${esc(D[a.i].tittel)}</strong>${a.sjekk ? ": sjekkpunkt" : `, ${ord} ${a.steg}: ${tilHtml(D[a.i].steg[a.steg])}`}</p>`
        + `<p><button type="button" class="knapp" ${a.sjekk ? `data-sjekk="${a.i}"` : `data-ov="${a.i}" data-steg="${a.steg}"`}>${a.sjekk ? "Ta sjekkpunktet" : "Start"}</button></p>`
        + (kan ? `<p class="gr-forkunnskap">Synes du det er vanskelig? Hent inn grunnlaget først: <a href="${esc(kan.href)}">${esc(kan.tekst)}</a>.</p>` : "")
      : `<p class="gr-anbefalt-hva"><strong>${esc(cfg.tekster.alleDelerFerdige || "Alle delene er ferdige.")}</strong></p><p><button type="button" class="knapp" data-test>Ta ${esc(cfg.test.navn)}</button></p>`;
    $("gr-kartet").innerHTML = D.map((t, i) => {
      const n = f.naa[i], m = maks(i), fe = ferdig(f, i);
      const neste = Math.min(m, n + 1);
      const andre = Array.from({ length: m }, (_, s) => `<button type="button" class="gr-stegknapp${s + 1 <= n ? " gr-mestret" : ""}" data-ov="${i}" data-steg="${s + 1}" aria-label="Øv på ${ord} ${s + 1}">${s + 1}</button>`).join("");
      const kanKort = cfg.forkunnskap && n === 0 ? cfg.forkunnskap(i) : null;
      return `<li class="gr-kort ${fe ? "gr-kan" : n >= Math.ceil(m / 2) ? "gr-nesten" : "gr-start"}${a && a.i === i ? " gr-forst" : ""}"><div class="gr-kort-topp"><h2>${esc(t.tittel)}</h2><span class="gr-status">${fe ? "Ferdig ✓" : n >= m ? "Sjekkpunktet står igjen" : `Neste: ${ord} ${neste}`}</span></div>`
        + `<p class="gr-prikker">${prikker(n, m)}</p>`
        + (fe ? "" : n >= m ? `<p><button type="button" class="knapp liten" data-sjekk="${i}">Ta sjekkpunktet</button></p>` : `<p class="gr-neste">${tilHtml(t.steg[neste])}</p><p><button type="button" class="knapp liten${a && a.i === i ? "" : " lys"}" data-ov="${i}" data-steg="${neste}">Øv på ${ord} ${neste}</button></p>`)
        + (kanKort ? `<p class="gr-forkunnskap"><a href="${esc(kanKort.href)}">Hent inn grunnlaget: ${esc(kanKort.tekst)}</a></p>` : "")
        + `<p class="gr-andre"><span>Øv på:</span> ${andre}</p></li>`;
    }).join("");
    // Typiske feil fra kartleggingen
    const ordbok = f.feil.length ? { ...cfg.ordbok(), ...f.feilTekst } : {};
    const feil = f.feil.map((n) => ({ del: parseInt(n[0], 36), steg: Number(n[1]), hva: ordbok[n] })).filter((x) => x.hva && D[x.del]);
    $("gr-misoppfatninger").hidden = !feil.length;
    $("gr-misoppfatninger").innerHTML = feil.length ? `<h2>Dette så vi i kartleggingen</h2><p>Dette er vanlige feil, og de er lette å rette opp når du vet om dem.</p><ul>`
      + feil.map((x) => `<li><strong>${esc(D[x.del].tittel)}, ${ord} ${x.steg}:</strong> ${tilHtml(x.hva)}</li>`).join("") + `</ul>` : "";
    $("gr-test-tekst").textContent = f.test
      ? `Sist hadde du ${f.test.riktige} av ${f.test.antall} riktige${f.test.riktige >= cfg.test.krav ? `. ${cfg.test.bestaattKort}` : `. Med ${cfg.test.krav} riktige ${cfg.test.kravTekst}.`}`
      : cfg.test.info;
    $("gr-navn").value = hent("elevnavn", "") || "";
    visKode();
  }
  rot.addEventListener("click", (e) => {
    const ov = e.target.closest("[data-ov]"), sj = e.target.closest("[data-sjekk]"), te = e.target.closest("[data-test]");
    if (ov) startOving(Number(ov.dataset.ov), Number(ov.dataset.steg));
    else if (sj) startProv("sjekk", Number(sj.dataset.sjekk));
    else if (te) startProv("test");
  });
  $("gr-test-start").addEventListener("click", () => startProv("test"));
  function visKode() { $("gr-kodetekst").textContent = cfg.kode(f, $("gr-navn").value); }
  $("gr-navn").addEventListener("input", () => { lagre("elevnavn", $("gr-navn").value); visKode(); });
  $("gr-kopier").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText($("gr-kodetekst").textContent); $("gr-kopistatus").textContent = "Koden er kopiert."; }
    catch (e) { $("gr-kopistatus").textContent = "Marker koden og kopier den selv."; }
  });
  $("gr-skriv").addEventListener("click", () => window.print());
  $("gr-igjen").addEventListener("click", () => visIntro());

  // ---------------------------------------------------------------- øving på ett steg
  let ov = null;   // { i, steg, nr, o, typeDef, stegNaa, rep, forsok, hint, telt, ferdig, paRad }
  function startOving(i, steg) {
    if (!f) { f = nyF(); lagreF(); }
    const t = D[i], fk = cfg.forklaring(i, steg);
    ov = { i, steg, nr: 0, paRad: 0 };
    vis("gr-ov");
    $("gr-ov-tittel").textContent = t.tittel;
    $("gr-ov-steg").innerHTML = `${Ord} ${steg} av ${maks(i)}: ${tilHtml(t.steg[steg])}`;
    $("gr-forklaring-tekst").innerHTML = fk.tekst.map((p) => `<p>${tilHtml(p)}</p>`).join("") + (cfg.laerMer ? cfg.laerMer(i) : "");
    const nokkel = `${t.id}.${steg}`;
    $("gr-forklaring").open = !sett.has(nokkel);
    sett.add(nokkel); lagre(L.sett, JSON.stringify([...sett]));
    $("gr-eksempel").hidden = true;
    visMestring();
    nyOppgave();
  }
  function visMestring(melding = "") {
    const liste = f.ov[`${ov.i}.${ov.steg}`] || [];
    const ruter = Array.from({ length: motor.MESTRING.av }, (_, j) => { const x = liste[liste.length - motor.MESTRING.av + j]; return `<span class="gr-rute${x === true ? " gr-ja" : x === false ? " gr-nei" : ""}"></span>`; }).join("");
    const mestret = f.naa[ov.i] >= ov.steg;
    $("gr-mestring").innerHTML = `<p class="gr-ruter" aria-hidden="true">${ruter}</p><p>${mestret ? `Du har mestret dette ${ordBest}. Øv gjerne mer, eller gå videre.` : `Mestret når ${motor.MESTRING.krav} av de ${motor.MESTRING.av} siste er riktige på første forsøk, uten hint.`}</p>${melding}`;
  }
  /** Et steg eleven har mestret før, til repetisjon, eller null. */
  function repetisjon() {
    const mulige = [];
    D.forEach((_, j) => { for (let s = 1; s <= Math.min(maks(j), f.naa[j]); s++) if (!(j === ov.i && s === ov.steg)) mulige.push([j, s]); });
    return mulige.length ? mulige[Math.floor(Math.random() * mulige.length)] : null;
  }
  function nyOppgave() {
    ov.nr++;
    const rep = ov.nr % 4 === 0 ? repetisjon() : null;
    const [i, steg] = rep || [ov.i, ov.steg];
    ov.typeDef = D[i];
    ov.stegNaa = steg;
    ov.o = ov.typeDef.lagSteg(steg, lagTilfeldigFra(nyttFro()));
    Object.assign(ov, { rep: !!rep, forsok: 0, hint: 0, telt: false, ferdig: false });
    $("gr-ov-merke").hidden = !rep;
    $("gr-ov-merke").textContent = rep ? `Repetisjon: ${D[i].tittel}, ${ord} ${steg}` : "";
    $("gr-ov-oppgave").innerHTML = tilHtml(ov.o.tekst) + figur(ov.o);
    $("gr-ov-hjelp").textContent = fasitHjelp(ov.typeDef.fasit(ov.o));
    $("gr-ov-svar").value = ""; $("gr-ov-svar").disabled = false;
    $("gr-ov-forhand").textContent = "";
    $("gr-tilbakemelding").innerHTML = "";
    $("gr-hintliste").innerHTML = ""; $("gr-hintliste").hidden = true;
    $("gr-hint").disabled = $("gr-vis-losning").disabled = $("gr-ov-sjekk").disabled = false;
    $("gr-hint").textContent = "Hint";
    $("gr-neste").hidden = true;
    $("gr-ov-svar").focus({ preventScroll: true });
  }
  koblForhand($("gr-ov-svar"), $("gr-ov-forhand"), () => ov?.o && ov.typeDef.fasit(ov.o));
  /** Hintene: tipset for steget og så løsningen ett steg om gangen. */
  const hintene = () => [cfg.forklaring(D.indexOf(ov.typeDef), ov.stegNaa).tips, ...(ov.o.losning || [])];
  $("gr-hint").addEventListener("click", () => {
    const h = hintene();
    ov.hint = Math.min(h.length, ov.hint + 1);
    $("gr-hintliste").hidden = false;
    $("gr-hintliste").innerHTML = h.slice(0, ov.hint).map((x) => `<li>${tilHtml(x)}</li>`).join("");
    $("gr-hint").disabled = ov.hint >= h.length;
    $("gr-hint").textContent = ov.hint >= h.length ? "Ingen flere hint" : "Neste hint";
  });
  function tell(riktig) {
    if (ov.telt || ov.rep) return;
    ov.telt = true;
    const r = motor.registrerOving(f, ov.i, ov.steg, riktig);
    f = r.f; lagreF();
    ov.paRad = riktig ? 0 : ov.paRad + 1;
    let melding = "";
    if (r.mestret) {
      const t = D[ov.i], m = maks(ov.i);
      melding = `<div class="gr-mestret-boks"><p><strong>${Ord} ${ov.steg} er mestret!</strong></p><p class="knapperad">`
        + (ov.steg < m ? `<button type="button" class="knapp" data-ov="${ov.i}" data-steg="${ov.steg + 1}">Videre til ${ord} ${ov.steg + 1}: ${tilHtml(t.steg[ov.steg + 1])}</button>` : ferdig(f, ov.i) ? "" : `<button type="button" class="knapp" data-sjekk="${ov.i}">Ta sjekkpunktet</button>`)
        + ` <button type="button" class="knapp lys" data-til-vei>Til din vei</button></p></div>`;
      annonser(`${Ord} ${ov.steg} er mestret.`, 50);
    } else if (ov.paRad >= 2) {
      const kan = cfg.forkunnskap && ov.steg === 1 ? cfg.forkunnskap(ov.i) : null;
      melding = `<div class="gr-rad"><p>To feil på rad. Det er helt vanlig. Se et eksempel, eller ta et steg tilbake.</p><p class="knapperad"><button type="button" class="knapp lys liten" id="gr-eksempel-nå">Se et eksempel</button>`
        + (ov.steg > 1 ? ` <button type="button" class="knapp lys liten" data-ov="${ov.i}" data-steg="${ov.steg - 1}">Øv på ${ord} ${ov.steg - 1}</button>` : "")
        + (kan ? ` <a class="knapp lys liten" href="${esc(kan.href)}">Hent inn grunnlaget</a>` : "") + `</p></div>`;
    }
    visMestring(melding);
  }
  function avslutt(html) {
    ov.ferdig = true;
    $("gr-tilbakemelding").innerHTML = html;
    $("gr-ov-svar").disabled = true;
    $("gr-hint").disabled = $("gr-vis-losning").disabled = $("gr-ov-sjekk").disabled = true;
    $("gr-neste").hidden = false;
    $("gr-neste").focus({ preventScroll: true });
  }
  const losningHtml = () => `<ol class="gr-losning">${(ov.o.losning || []).map((x) => `<li>${tilHtml(x)}</li>`).join("")}</ol><p>Svaret er ${tilHtml(ov.o.svar)}</p>`;
  $("gr-ov-skjema").addEventListener("submit", (e) => {
    e.preventDefault();
    if (ov.ferdig) { nyOppgave(); return; }
    const t = $("gr-ov-svar").value.trim();
    if (!t) { $("gr-tilbakemelding").innerHTML = `<p>Skriv et svar, eller trykk «Hint».</p>`; return; }
    const r = rett(ov.typeDef, ov.o, t);
    if (r.igjen) { $("gr-tilbakemelding").innerHTML = `<p>${esc(r.melding)}</p>`; return; }
    const forste = ov.forsok === 0 && ov.hint === 0;
    ov.forsok++;
    if (r.riktig) {
      if (forste) tell(true);
      avslutt(`<p class="gr-riktig"><strong>Riktig!</strong>${ov.rep ? " Bra at du husker dette." : ""}</p>`);
      return;
    }
    if (forste) tell(false);
    if (ov.forsok === 1) {
      $("gr-tilbakemelding").innerHTML = r.typisk
        ? `<p class="gr-feil"><strong>Ikke riktig ennå.</strong> Det ser ut som en vanlig feil: ${tilHtml(r.typisk.hva)}</p><p>Prøv igjen, eller trykk «Hint».</p>`
        : `<p class="gr-feil"><strong>Ikke riktig ennå.</strong> Prøv igjen, eller trykk «Hint».</p>`;
      $("gr-ov-svar").select();
      return;
    }
    avslutt(`<p class="gr-feil"><strong>Ikke riktig.</strong> Slik kan du løse den:</p>${losningHtml()}`);
  });
  $("gr-vis-losning").addEventListener("click", () => avslutt(`<p>Slik kan du løse den:</p>${losningHtml()}`));
  $("gr-neste").addEventListener("click", () => nyOppgave());
  // Eksempel: en ny oppgave på steget, med løsningen ett steg om gangen
  function visEksempel() {
    const o = D[ov.i].lagSteg(ov.steg, lagTilfeldigFra(nyttFro()));
    const linjer = [...(o.losning || []), `Svaret er ${o.svar}`];
    let vist = 1;
    const tegn = () => {
      $("gr-eksempel").innerHTML = `<h2>Eksempel</h2><div class="gr-eks-oppgave">${tilHtml(o.tekst)}${figur(o)}</div><ol class="gr-losning">${linjer.slice(0, vist).map((x) => `<li>${tilHtml(x)}</li>`).join("")}</ol>`
        + (vist < linjer.length ? `<p><button type="button" class="knapp lys liten" id="gr-eks-neste">Vis neste steg</button></p>` : `<p><button type="button" class="knapp lys liten" id="gr-eks-ny">Et nytt eksempel</button></p>`);
    };
    tegn();
    $("gr-eksempel").hidden = false;
    $("gr-eksempel").onclick = (e) => {
      if (e.target.id === "gr-eks-neste") { vist++; tegn(); ($("gr-eks-neste") || $("gr-eks-ny"))?.focus(); }
      else if (e.target.id === "gr-eks-ny") visEksempel();
    };
  }
  $("gr-se-eksempel").addEventListener("click", () => { visEksempel(); $("gr-eksempel").scrollIntoView({ block: "nearest" }); });
  rot.addEventListener("click", (e) => { if (e.target.id === "gr-eksempel-nå") { visEksempel(); $("gr-eksempel").scrollIntoView({ block: "nearest" }); } });

  // ---------------------------------------------------------------- sjekkpunkt og test
  let prov = null;   // { art, i, liste: [{ i, steg, o, typeDef }], nr, svar: [bool] }
  function startProv(art, i = 0) {
    if (!f) { f = nyF(); lagreF(); }
    const plan = art === "sjekk" ? motor.sjekkPlan(maks(i)).map((steg) => ({ i, steg })) : cfg.test.oppgaver;
    const liste = plan.map((x) => ({ ...x, typeDef: D[x.i], o: D[x.i].lagSteg(x.steg, lagTilfeldigFra(nyttFro())) }));
    prov = { art, i, liste, nr: 0, svar: [] };
    vis("gr-prov");
    $("gr-prov-tittel").textContent = art === "sjekk" ? `Sjekkpunkt: ${D[i].tittel}` : cfg.test.tittel;
    provOppgave();
  }
  function provOppgave(melding = "") {
    const x = prov.liste[prov.nr], n = prov.liste.length;
    $("gr-prov-info").textContent = `Oppgave ${prov.nr + 1} av ${n}. Uten hint${cfg.tekster.utenKalkulator === false ? "" : " og uten kalkulator"}. ${prov.art === "sjekk" ? `Bestått med ${motor.SJEKK_KRAV} av ${n}.` : `${cfg.test.kravKort} med ${cfg.test.krav} av ${n}.`}`;
    $("gr-prov-fremdrift").style.width = `${Math.round((100 * prov.nr) / n)}%`;
    $("gr-prov-innhold").innerHTML = (melding ? `<p class="gr-melding">${esc(melding)}</p>` : "")
      + (prov.art === "test" ? `<p class="gr-merke">${esc(x.typeDef.tittel)}</p>` : "")
      + `<div class="gr-oppgave">${tilHtml(x.o.tekst)}${figur(x.o)}</div>`
      + `<form class="gr-svarskjema" id="gr-prov-skjema" novalidate><label for="gr-prov-svar">Svaret ditt</label><input id="gr-prov-svar" type="text" autocomplete="off" autocapitalize="off" spellcheck="false">`
      + `<p class="gr-forhand" id="gr-prov-forhand" aria-live="polite"></p><p class="merknad">${esc(fasitHjelp(x.typeDef.fasit(x.o)))}</p>`
      + `<p class="knapperad"><button type="submit" class="knapp">Svar</button> <button type="button" class="knapp lys" id="gr-prov-vet-ikke">Jeg vet ikke</button></p></form>`;
    koblForhand($("gr-prov-svar"), $("gr-prov-forhand"), () => x.typeDef.fasit(x.o));
    $("gr-prov-svar").focus({ preventScroll: true });
  }
  function provSvar(tekst) {
    const x = prov.liste[prov.nr];
    let riktig = false;
    if (tekst !== null) {
      const r = rett(x.typeDef, x.o, tekst);
      if (r.igjen) { provOppgave(r.melding); $("gr-prov-svar").value = tekst; return; }
      riktig = r.riktig;
    }
    prov.svar.push(riktig);
    prov.nr++;
    if (prov.nr < prov.liste.length) provOppgave(); else provResultat();
  }
  $("gr-prov").addEventListener("submit", (e) => { if (e.target.id !== "gr-prov-skjema") return; e.preventDefault(); const t = $("gr-prov-svar").value.trim(); if (t) provSvar(t); });
  $("gr-prov").addEventListener("click", (e) => { if (e.target.id === "gr-prov-vet-ikke") provSvar(null); });
  function provResultat() {
    const riktige = prov.svar.filter(Boolean).length, n = prov.liste.length;
    $("gr-prov-fremdrift").style.width = "100%";
    $("gr-prov-info").textContent = `${riktige} av ${n} riktige.`;
    const feil = prov.liste.filter((_, j) => !prov.svar[j]);
    const gjennomgang = feil.length ? `<h2>Oppgavene du ikke fikk til</h2><ol class="gr-gjennomgang">${feil.map((x) => `<li><div>${tilHtml(x.o.tekst)}</div><p>Svaret er ${tilHtml(x.o.svar)}</p><p class="merknad">${esc(x.typeDef.tittel)}, ${ord} ${x.steg}</p></li>`).join("")}</ol>` : "";
    let topp;
    if (prov.art === "sjekk") {
      const ok = riktige >= motor.SJEKK_KRAV;
      if (ok) { f = motor.bestaattSjekkpunkt(f, prov.i, maks(prov.i)); lagreF(); }
      const svakeste = Math.min(...feil.map((x) => x.steg), maks(prov.i));
      topp = ok ? `<p class="gr-stor gr-riktig">Bestått! ${esc(D[prov.i].tittel)} er ferdig.</p>`
        : `<p class="gr-stor">Ikke helt ennå.</p><p>Øv litt mer på ${ord} ${svakeste}, og prøv sjekkpunktet igjen.</p><p><button type="button" class="knapp" data-ov="${prov.i}" data-steg="${svakeste}">Øv på ${ord} ${svakeste}</button></p>`;
    } else {
      f = { ...f, test: { riktige, antall: n, dato: Date.now() } }; lagreF();
      const ok = riktige >= cfg.test.krav;
      const deler = [...new Set(feil.map((x) => x.i))];
      topp = ok ? cfg.test.bestaatt : `<p class="gr-stor">Du er på god vei.</p><p>Øv mer på: ${deler.map((i) => esc(smaa(D[i].tittel))).join(", ")}. Ta testen igjen når du er klar.</p>`;
    }
    $("gr-prov-innhold").innerHTML = topp + gjennomgang + `<p class="knapperad"><button type="button" class="knapp lys" data-til-vei>Til din vei</button></p>`;
    annonser(`${riktige} av ${n} riktige.`, 50);
  }

  // ---------------------------------------------------------------- start
  const p = new URLSearchParams(location.search);
  const ovId = D.findIndex((t) => t.id === p.get("ov")), ovSteg = Number(p.get("steg"));
  if (ovId >= 0 && ovSteg >= 1 && ovSteg <= maks(ovId)) startOving(ovId, ovSteg);
  else if (f) visVei();
  else visIntro();

  return { fremdrift: () => f, tilstand: () => k, naa: () => naa, ov: () => ov, prov: () => prov };
}
