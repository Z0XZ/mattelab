// mattelab.no – «Klar for 1T» (klar-for-1t.html): kartlegging, din vei, øving, sjekkpunkter og testen.
//
// Kartleggingen: grunnlag/kartlegging.js. Fremdriften og koden: grunnlag/fremdrift.js. Forklaringene: grunnlag/forklaringer.js.
// Øvingen på et steg: en kort forklaring, eksempler med løsning ett steg om gangen, og oppgaver med nye tall.
// Bare svar på første forsøk uten hint teller mot mestring (4 av de 5 siste). Hint og nye forsøk er alltid lov.
// Hver fjerde oppgave er repetisjon fra et steg eleven har mestret før. Den teller ikke.
// Alt lagres bare i nettleseren. ?ov=gr-algebra&steg=2 åpner øvingen på et steg (lenkene fra lærersiden).

import { lagre, hent, annonser } from "./felles.js";
import { tex } from "./utforsker.js";
import { tilHtml } from "./oppgavegenerator/tekst.js";
import { sjekk, svarTex, hjelpFor } from "./sprint/retting.js";
import { typiskFeil } from "./sprint/typiskfeil.js";
import { nyttFro } from "./oppgavegenerator/hefte.js";
import { lagTilfeldigFra } from "./tilfeldig.js";
import { DELER, nyKartlegging, naaOppgave, registrer, fremdrift } from "./grunnlag/kartlegging.js";
import { nyFremdrift, fraKartlegging, anbefalt, registrerOving, ferdig, MESTRING, SJEKKPUNKT, bestaattSjekkpunkt, TEST, oversikt, fremdriftskode, fraKode } from "./grunnlag/fremdrift.js";
import { FORKLARINGER } from "./grunnlag/forklaringer.js";
import { feilOrdbok } from "./grunnlag/ordbok.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const PAGAAR = "grunnlag-pagaar", FREMDRIFT = "grunnlag-fremdrift", SETT = "grunnlag-sett", GAMMEL = "grunnlag-resultat";
const DELER_DOM = ["gr-intro", "gr-kart", "gr-vei", "gr-ov", "gr-prov"];

const rot = $("gr");
if (rot) {
  const lesJson = (n) => { try { return JSON.parse(hent(n, "") || "null"); } catch (e) { return null; } };
  let k = null;                       // kartleggingen som pågår
  let f = lesJson(FREMDRIFT);         // fremdriften
  // Fra den første versjonen: resultatet av kartleggingen blir fremdrift
  if (!f) { const gml = lesJson(GAMMEL); if (gml?.ferdig) { f = fraKartlegging(nyFremdrift(), gml); lagre(FREMDRIFT, JSON.stringify(f)); } }
  const lagreF = () => lagre(FREMDRIFT, JSON.stringify(f));
  const sett = new Set(lesJson(SETT) || []);

  function vis(id) {
    for (const d of DELER_DOM) $(d).hidden = d !== id;
    window.scrollTo({ top: 0 });
  }
  const fasitHjelp = (fasit) => (fasit.type === "tall" ? (fasit.forkortet ? "Skriv brøk som 2/3." : "Skriv bare tallet. Brøk skrives 3/4, og desimaltall med komma.") : hjelpFor(fasit));
  /** Svaret i en oppgave: { riktig, melding, igjen } der igjen betyr at svaret ikke kunne leses, eller verdien er riktig i feil form. */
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
  $("gr-deler-liste").innerHTML = DELER.map((t) => `<li><strong>${esc(t.tittel)}</strong>: ${[1, 2, 3, 4].map((n) => esc(t.steg[n])).join(", ")}.</li>`).join("");
  function visIntro() {
    const pagaar = lesJson(PAGAAR);
    $("gr-fortsett").hidden = !(pagaar && !pagaar.ferdig && pagaar.antall > 0);
    $("gr-til-veien").hidden = !f;
    $("gr-start").textContent = f ? "Ta kartleggingen på nytt" : "Start kartleggingen";
    $("gr-start").classList.toggle("lys", !!f);
    vis("gr-intro");
  }
  $("gr-start").addEventListener("click", () => {
    const pagaar = lesJson(PAGAAR);
    if (pagaar && !pagaar.ferdig && pagaar.antall > 0 && !confirm("Du har en kartlegging som ikke er ferdig. Vil du starte på nytt?")) return;
    k = nyKartlegging(nyttFro());
    lagre(PAGAAR, JSON.stringify(k));
    visKart();
  });
  $("gr-fortsett").addEventListener("click", () => { k = lesJson(PAGAAR); visKart(); });
  $("gr-til-veien").addEventListener("click", () => visVei());
  $("gr-pause").addEventListener("click", () => visIntro());
  rot.addEventListener("click", (e) => { if (e.target.closest("[data-til-vei]")) visVei(); });
  $("gr-hent-skjema").addEventListener("submit", (e) => {
    e.preventDefault();
    const ny = fraKode($("gr-hent-kode").value);
    if (!ny) { $("gr-hent-feil").textContent = "Fant ingen kode. Den begynner med MLG2: eller MLG1:."; $("gr-hent-feil").hidden = false; return; }
    if (f && !confirm("Fremdriften på denne maskinen blir erstattet med koden. Vil du det?")) return;
    f = ny; lagreF();
    visVei();
    annonser("Fremdriften er hentet fra koden.", 50);
  });

  // ---------------------------------------------------------------- kartleggingen
  let naa = null;
  function visKart(melding = "") {
    if (k.ferdig) { ferdigKart(); return; }
    naa = naaOppgave(k);
    vis("gr-kart");
    $("gr-del-navn").textContent = `Del ${naa.del + 1} av ${DELER.length}: ${naa.typeDef.tittel}`;
    $("gr-fremdrift").style.width = `${Math.round(100 * fremdrift(k))}%`;
    $("gr-melding").textContent = melding;
    $("gr-melding").hidden = !melding;
    $("gr-oppgave").innerHTML = tilHtml(naa.o.tekst);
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
    k = registrer(k, riktig, hva);
    lagre(PAGAAR, JSON.stringify(k));
    if (k.ferdig) { ferdigKart(); return; }
    const nyDel = k.del !== forDel ? ` Neste del: ${DELER[k.del].tittel}.` : "";
    visKart((riktig ? "Riktig!" : "Greit, vi går videre.") + nyDel);
  }
  function ferdigKart() {
    f = fraKartlegging(f || nyFremdrift(), k);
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
  function prikker(n) {
    return [1, 2, 3, 4].map((s) => `<span class="gr-prikk${s <= n ? " gr-mestret" : ""}"></span>`).join("") + `<span class="visuelt-skjult">${Math.min(4, n)} av 4 steg</span>`;
  }
  function visVei() {
    if (!f) { visIntro(); return; }
    vis("gr-vei");
    const { ferdige, steg } = oversikt(f), a = anbefalt(f);
    $("gr-oppsummering").textContent = !a ? "Du er ferdig med alle de åtte delene. Ta Klar for 1T-testen!"
      : ferdige ? `Du er ferdig med ${ferdige} av ${DELER.length} deler, og har mestret ${steg} av 32 steg. Fortsett der du er.`
        : `Du har mestret ${steg} av 32 steg. Ta én del om gangen, så kommer du dit du skal.`;
    $("gr-anbefalt").innerHTML = a
      ? `<p class="gr-anbefalt-etikett">Anbefalt nå</p><p class="gr-anbefalt-hva"><strong>${esc(DELER[a.i].tittel)}</strong>${a.sjekk ? ": sjekkpunkt" : `, steg ${a.steg}: ${esc(DELER[a.i].steg[a.steg])}`}</p>`
        + `<p><button type="button" class="knapp" ${a.sjekk ? `data-sjekk="${a.i}"` : `data-ov="${a.i}" data-steg="${a.steg}"`}>${a.sjekk ? "Ta sjekkpunktet" : "Start"}</button></p>`
      : `<p class="gr-anbefalt-hva"><strong>Alle delene er ferdige.</strong></p><p><button type="button" class="knapp" data-test>Ta Klar for 1T-testen</button></p>`;
    $("gr-kartet").innerHTML = DELER.map((t, i) => {
      const n = f.naa[i], fe = ferdig(f, i);
      const neste = Math.min(4, n + 1);
      const andre = [1, 2, 3, 4].map((s) => `<button type="button" class="gr-stegknapp${s <= n ? " gr-mestret" : ""}" data-ov="${i}" data-steg="${s}" aria-label="Øv på steg ${s}: ${esc(t.steg[s])}">${s}</button>`).join("");
      return `<li class="gr-kort ${fe ? "gr-kan" : n >= 2 ? "gr-nesten" : "gr-start"}${a && a.i === i ? " gr-forst" : ""}"><div class="gr-kort-topp"><h2>${esc(t.tittel)}</h2><span class="gr-status">${fe ? "Ferdig ✓" : n >= 4 ? "Sjekkpunktet står igjen" : `Neste: steg ${neste}`}</span></div>`
        + `<p class="gr-prikker">${prikker(n)}</p>`
        + (fe ? "" : n >= 4 ? `<p><button type="button" class="knapp liten" data-sjekk="${i}">Ta sjekkpunktet</button></p>` : `<p class="gr-neste">${esc(t.steg[neste])}</p><p><button type="button" class="knapp liten${a && a.i === i ? "" : " lys"}" data-ov="${i}" data-steg="${neste}">Øv på steg ${neste}</button></p>`)
        + `<p class="gr-andre"><span>Øv på:</span> ${andre}</p></li>`;
    }).join("");
    // Typiske feil fra kartleggingen
    const ord = f.feil.length ? { ...feilOrdbok(), ...f.feilTekst } : {};
    const feil = f.feil.map((n) => ({ del: Number(n[0]), steg: Number(n[1]), hva: ord[n] })).filter((x) => x.hva);
    $("gr-misoppfatninger").hidden = !feil.length;
    $("gr-misoppfatninger").innerHTML = feil.length ? `<h2>Dette så vi i kartleggingen</h2><p>Dette er vanlige feil, og de er lette å rette opp når du vet om dem.</p><ul>`
      + feil.map((x) => `<li><strong>${esc(DELER[x.del].tittel)}, steg ${x.steg}:</strong> ${tilHtml(x.hva)}</li>`).join("") + `</ul>` : "";
    $("gr-test-tekst").textContent = f.test
      ? `Sist hadde du ${f.test.riktige} av ${f.test.antall} riktige${f.test.riktige >= TEST.krav ? ". Du er klar for 1T!" : `. Med ${TEST.krav} riktige er du klar for 1T.`}`
      : `16 oppgaver fra steg 3 og 4 i alle delene, uten hint. Med ${TEST.krav} riktige er du klar for 1T. Ta den når du er ferdig med delene, eller når du vil se hvor du står.`;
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
  function visKode() { $("gr-kodetekst").textContent = fremdriftskode(f, $("gr-navn").value); }
  $("gr-navn").addEventListener("input", () => { lagre("elevnavn", $("gr-navn").value); visKode(); });
  $("gr-kopier").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText($("gr-kodetekst").textContent); $("gr-kopistatus").textContent = "Koden er kopiert."; }
    catch (e) { $("gr-kopistatus").textContent = "Marker koden og kopier den selv."; }
  });
  $("gr-skriv").addEventListener("click", () => window.print());
  $("gr-igjen").addEventListener("click", () => visIntro());

  // ---------------------------------------------------------------- øving på ett steg
  let ov = null;   // { i, steg, nr, o, typeDef, rep, forsok, hint, telt, ferdig, paRad }
  function startOving(i, steg) {
    if (!f) { f = nyFremdrift(); lagreF(); }
    const t = DELER[i], fk = FORKLARINGER[t.id][steg];
    ov = { i, steg, nr: 0, paRad: 0 };
    vis("gr-ov");
    $("gr-ov-tittel").textContent = t.tittel;
    $("gr-ov-steg").textContent = `Steg ${steg} av 4: ${t.steg[steg]}`;
    $("gr-forklaring-tekst").innerHTML = fk.tekst.map((p) => `<p>${tilHtml(p)}</p>`).join("");
    const nokkel = `${t.id}.${steg}`;
    $("gr-forklaring").open = !sett.has(nokkel);
    sett.add(nokkel); lagre(SETT, JSON.stringify([...sett]));
    $("gr-eksempel").hidden = true;
    visMestring();
    nyOppgave();
  }
  function visMestring(melding = "") {
    const liste = f.ov[`${ov.i}.${ov.steg}`] || [];
    const ruter = Array.from({ length: MESTRING.av }, (_, j) => { const x = liste[liste.length - MESTRING.av + j]; return `<span class="gr-rute${x === true ? " gr-ja" : x === false ? " gr-nei" : ""}"></span>`; }).join("");
    const mestret = f.naa[ov.i] >= ov.steg;
    $("gr-mestring").innerHTML = `<p class="gr-ruter" aria-hidden="true">${ruter}</p><p>${mestret ? "Du har mestret dette steget. Øv gjerne mer, eller gå videre." : `Mestret når ${MESTRING.krav} av de ${MESTRING.av} siste er riktige på første forsøk, uten hint.`}</p>${melding}`;
  }
  /** Et steg eleven har mestret før, til repetisjon, eller null. */
  function repetisjon() {
    const mulige = [];
    DELER.forEach((_, j) => { for (let s = 1; s <= Math.min(4, f.naa[j]); s++) if (!(j === ov.i && s === ov.steg)) mulige.push([j, s]); });
    return mulige.length ? mulige[Math.floor(Math.random() * mulige.length)] : null;
  }
  function nyOppgave() {
    ov.nr++;
    const rep = ov.nr % 4 === 0 ? repetisjon() : null;
    const [i, steg] = rep || [ov.i, ov.steg];
    ov.typeDef = DELER[i];
    ov.o = ov.typeDef.lagSteg(steg, lagTilfeldigFra(nyttFro()));
    Object.assign(ov, { rep: !!rep, forsok: 0, hint: 0, telt: false, ferdig: false });
    $("gr-ov-merke").hidden = !rep;
    $("gr-ov-merke").textContent = rep ? `Repetisjon: ${DELER[i].tittel}, steg ${steg}` : "";
    $("gr-ov-oppgave").innerHTML = tilHtml(ov.o.tekst);
    $("gr-ov-hjelp").textContent = fasitHjelp(ov.typeDef.fasit(ov.o));
    $("gr-ov-svar").value = ""; $("gr-ov-svar").disabled = false;
    $("gr-ov-forhand").textContent = "";
    $("gr-tilbakemelding").innerHTML = "";
    $("gr-hintliste").innerHTML = ""; $("gr-hintliste").hidden = true;
    $("gr-hint").disabled = $("gr-vis-losning").disabled = $("gr-ov-sjekk").disabled = false;
    $("gr-neste").hidden = true;
    $("gr-ov-svar").focus({ preventScroll: true });
  }
  koblForhand($("gr-ov-svar"), $("gr-ov-forhand"), () => ov?.o && ov.typeDef.fasit(ov.o));
  /** Hintene: tipset for steget og så løsningen ett steg om gangen. */
  const hintene = () => [FORKLARINGER[ov.typeDef.id][ov.o.data.steg].tips, ...(ov.o.losning || [])];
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
    const r = registrerOving(f, ov.i, ov.steg, riktig);
    f = r.f; lagreF();
    ov.paRad = riktig ? 0 : ov.paRad + 1;
    let melding = "";
    if (r.mestret) {
      const t = DELER[ov.i];
      melding = `<div class="gr-mestret-boks"><p><strong>Steg ${ov.steg} er mestret!</strong></p><p class="knapperad">`
        + (ov.steg < 4 ? `<button type="button" class="knapp" data-ov="${ov.i}" data-steg="${ov.steg + 1}">Videre til steg ${ov.steg + 1}: ${esc(t.steg[ov.steg + 1])}</button>` : ferdig(f, ov.i) ? "" : `<button type="button" class="knapp" data-sjekk="${ov.i}">Ta sjekkpunktet</button>`)
        + ` <button type="button" class="knapp lys" data-til-vei>Til din vei</button></p></div>`;
      annonser(`Steg ${ov.steg} er mestret.`, 50);
    } else if (ov.paRad >= 2) {
      melding = `<div class="gr-rad"><p>To feil på rad. Det er helt vanlig. Se et eksempel, eller ta et steg tilbake.</p><p class="knapperad"><button type="button" class="knapp lys liten" id="gr-eksempel-nå">Se et eksempel</button>`
        + (ov.steg > 1 ? ` <button type="button" class="knapp lys liten" data-ov="${ov.i}" data-steg="${ov.steg - 1}">Øv på steg ${ov.steg - 1}</button>` : "") + `</p></div>`;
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
  const losningHtml = () => `<ol class="gr-losning">${(ov.o.losning || []).map((x) => `<li>${tilHtml(x)}</li>`).join("")}</ol><p>Svaret er ${tilHtml(ov.o.svar)}.</p>`;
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
    const o = DELER[ov.i].lagSteg(ov.steg, lagTilfeldigFra(nyttFro()));
    const linjer = [...(o.losning || []), `Svaret er ${o.svar}.`];
    let vist = 1;
    const tegn = () => {
      $("gr-eksempel").innerHTML = `<h2>Eksempel</h2><div class="gr-eks-oppgave">${tilHtml(o.tekst)}</div><ol class="gr-losning">${linjer.slice(0, vist).map((x) => `<li>${tilHtml(x)}</li>`).join("")}</ol>`
        + (vist < linjer.length ? `<p><button type="button" class="knapp lys liten" id="gr-eks-neste">Vis neste steg</button></p>` : `<p><button type="button" class="knapp lys liten" id="gr-eks-ny">Et nytt eksempel</button></p>`);
    };
    tegn();
    $("gr-eksempel").hidden = false;
    $("gr-eksempel").onclick = (e) => {
      if (e.target.id === "gr-eks-neste") { vist++; tegn(); $("gr-eks-neste")?.focus() || $("gr-eks-ny")?.focus(); }
      else if (e.target.id === "gr-eks-ny") visEksempel();
    };
  }
  $("gr-se-eksempel").addEventListener("click", () => { visEksempel(); $("gr-eksempel").scrollIntoView({ block: "nearest" }); });
  rot.addEventListener("click", (e) => { if (e.target.id === "gr-eksempel-nå") { visEksempel(); $("gr-eksempel").scrollIntoView({ block: "nearest" }); } });

  // ---------------------------------------------------------------- sjekkpunkt og test
  let prov = null;   // { art, i, liste: [{ i, steg, o, typeDef }], nr, svar: [bool] }
  function startProv(art, i = 0) {
    if (!f) { f = nyFremdrift(); lagreF(); }
    const plan = art === "sjekk" ? SJEKKPUNKT.steg.map((steg) => ({ i, steg })) : TEST.oppgaver;
    const liste = plan.map((x) => ({ ...x, typeDef: DELER[x.i], o: DELER[x.i].lagSteg(x.steg, lagTilfeldigFra(nyttFro())) }));
    prov = { art, i, liste, nr: 0, svar: [] };
    vis("gr-prov");
    $("gr-prov-tittel").textContent = art === "sjekk" ? `Sjekkpunkt: ${DELER[i].tittel}` : "Klar for 1T-testen";
    provOppgave();
  }
  function provOppgave(melding = "") {
    const x = prov.liste[prov.nr], n = prov.liste.length;
    $("gr-prov-info").textContent = `Oppgave ${prov.nr + 1} av ${n}. Uten hint og uten kalkulator. ${prov.art === "sjekk" ? `Bestått med ${SJEKKPUNKT.krav} av ${n}.` : `Klar for 1T med ${TEST.krav} av ${n}.`}`;
    $("gr-prov-fremdrift").style.width = `${Math.round((100 * prov.nr) / n)}%`;
    $("gr-prov-innhold").innerHTML = (melding ? `<p class="gr-melding">${esc(melding)}</p>` : "")
      + (prov.art === "test" ? `<p class="gr-merke">${esc(x.typeDef.tittel)}</p>` : "")
      + `<div class="gr-oppgave">${tilHtml(x.o.tekst)}</div>`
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
    const gjennomgang = feil.length ? `<h2>Oppgavene du ikke fikk til</h2><ol class="gr-gjennomgang">${feil.map((x) => `<li><div>${tilHtml(x.o.tekst)}</div><p>Svaret er ${tilHtml(x.o.svar)}.</p><p class="merknad">${esc(x.typeDef.tittel)}, steg ${x.steg}</p></li>`).join("")}</ol>` : "";
    let topp;
    if (prov.art === "sjekk") {
      const ok = riktige >= SJEKKPUNKT.krav;
      if (ok) { f = bestaattSjekkpunkt(f, prov.i); lagreF(); }
      const svakeste = Math.min(...feil.map((x) => x.steg), 4);
      topp = ok ? `<p class="gr-stor gr-riktig">Bestått! ${esc(DELER[prov.i].tittel)} er ferdig.</p>`
        : `<p class="gr-stor">Ikke helt ennå.</p><p>Øv litt mer på steg ${svakeste}, og prøv sjekkpunktet igjen.</p><p><button type="button" class="knapp" data-ov="${prov.i}" data-steg="${svakeste}">Øv på steg ${svakeste}</button></p>`;
    } else {
      f = { ...f, test: { riktige, antall: n, dato: Date.now() } }; lagreF();
      const ok = riktige >= TEST.krav;
      const deler = [...new Set(feil.map((x) => x.i))];
      topp = ok ? `<p class="gr-stor gr-riktig">Du er klar for 1T!</p><p>Sterkt jobbet. Nå kan du begynne på <a href="tema/algebra.html">algebra</a>, <a href="tema/likninger.html">likninger</a> og <a href="tema/funksjoner.html">funksjoner</a> i 1T.</p>`
        : `<p class="gr-stor">Du er på god vei.</p><p>Øv mer på: ${deler.map((i) => esc(DELER[i].tittel.replace(/^./, (c) => c.toLowerCase()))).join(", ")}. Ta testen igjen når du er klar.</p>`;
    }
    $("gr-prov-innhold").innerHTML = topp + gjennomgang + `<p class="knapperad"><button type="button" class="knapp lys" data-til-vei>Til din vei</button></p>`;
    annonser(`${riktige} av ${n} riktige.`, 50);
  }

  // ---------------------------------------------------------------- start
  const p = new URLSearchParams(location.search);
  const ovId = DELER.findIndex((t) => t.id === p.get("ov")), ovSteg = Number(p.get("steg"));
  if (ovId >= 0 && ovSteg >= 1 && ovSteg <= 4) startOving(ovId, ovSteg);
  else if (f) visVei();
  else visIntro();

  // For testene
  window.mattelabKlarFor1T = { fremdrift: () => f, tilstand: () => k, naa: () => naa, ov: () => ov, prov: () => prov };
}
