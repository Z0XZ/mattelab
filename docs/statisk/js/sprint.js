// mattelab.no – sprintøkt på skjermen.
//
// Eleven velger ferdigheter og tid, og gjør så mange oppgaver som mulig før tiden er ute.
// Hvert svar rettes med en gang (se sprint/retting.js). Et svar som ikke kan leses (for eksempel
// en parentes som mangler), gir en melding og kan rettes uten at det teller som feil.
// Resultatene lagres bare i elevens nettleser, per oppsett, og vises som en graf.
//
// Læreren kan lage en lenke fra oppgavegeneratoren: sprint.html?h=…&min=2.

import { annonser, lagre, hent } from "./felles.js";
import { lagTilfeldigFra } from "./tilfeldig.js";
import { TYPER, finnType, rensOppsett, fraLenke } from "./oppgavegenerator/hefte.js";
import { VISNINGER, tilHtml } from "./oppgavegenerator/visninger.js";
import { sjekk, delSvar, utenNavn } from "./sprint/retting.js";
import { tolk, tilTex } from "./sprint/uttrykk.js";
import { tex } from "./utforsker.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const LAGRING = "sprint-oppsett";
const MAKS_HISTORIKK = 200;

/** Typene som kan brukes i sprint, med variantene som kan rettes automatisk. */
const SPRINTTYPER = TYPER.filter((t) => t.sprint && t.fasit).map((t) => {
  const def = (t.innstillinger || []).find((d) => d.type === "flervalg");
  const valg = def ? def.valg.filter((v) => t.sprint === true || t.sprint.includes(v.verdi)) : [];
  return { type: t, def, valg };
});

const rot = $("sprint");
if (rot) {
  const katalog = JSON.parse($("katalog")?.textContent || "{}");
  const temanavn = Object.fromEntries((katalog.temaer || []).map((t) => [t.id, t.navn]));
  /** Valgte ferdigheter: typeId → liste med varianter. */
  let valgt = new Map();
  let minutter = 2;
  let tema = "";
  let fraLenkeTekst = "";

  // ---------------------------------------------------------------- oppsett
  function lesStart() {
    const p = new URLSearchParams(location.search);
    const min = Number(p.get("min"));
    if (p.get("h")) {
      const o = rensOppsett(fraLenke(p.get("h")) || {}, VISNINGER);
      for (const b of o.blokker) {
        const s = SPRINTTYPER.find((x) => x.type.id === b.type);
        if (!s) continue;
        const lov = s.valg.map((v) => v.verdi);
        const varianter = s.def ? (b.innst[s.def.id] || []).filter((v) => lov.includes(v)) : [];
        valgt.set(b.type, varianter.length ? varianter : lov);
      }
      minutter = o.valg?.sprint?.minutter || minutter;
      if (valgt.size) fraLenkeTekst = o.tittel && o.tittel !== "Oppgaver" ? o.tittel : "Oppsett fra læreren";
    } else {
      try {
        const lagret = JSON.parse(hent(LAGRING, "null"));
        if (lagret) { valgt = new Map(lagret.valgt.filter(([id]) => SPRINTTYPER.some((s) => s.type.id === id))); minutter = lagret.minutter || 2; }
      } catch (e) { /* ugyldig lagring */ }
    }
    if ([1, 2, 3, 5].includes(min)) minutter = min;
    const forste = [...valgt.keys()][0];
    tema = forste ? finnType(forste).tema[0] : SPRINTTYPER[0].type.tema[0];
  }

  function visOppsett() {
    const temaer = (katalog.temaer || []).map((t) => t.id).filter((id) => SPRINTTYPER.some((s) => s.type.tema[0] === id));
    $("sp-temavalg").innerHTML = temaer.map((id) => {
      const antall = SPRINTTYPER.filter((s) => s.type.tema[0] === id && valgt.has(s.type.id)).length;
      return `<button type="button" class="filter-knapp" data-tema="${esc(id)}" aria-pressed="${id === tema}">${esc(temanavn[id] || id)}${antall ? ` <span class="sp-antall">${antall}</span>` : ""}</button>`;
    }).join("");
    $("sp-typer").innerHTML = SPRINTTYPER.filter((s) => s.type.tema[0] === tema).map((s) => {
      const id = s.type.id, på = valgt.has(id);
      const varianter = på && s.valg.length > 1 ? `<div class="gen-chips sp-varianter" role="group" aria-label="Varianter i ${esc(s.type.tittel)}">` + s.valg.map((v) =>
        `<label class="gen-chip"><input type="checkbox" data-type="${esc(id)}" data-variant="${esc(JSON.stringify(v.verdi))}"${valgt.get(id).includes(v.verdi) ? " checked" : ""}><span>${esc(v.tekst)}</span></label>`).join("") + `</div>` : "";
      return `<li class="sp-type${på ? " valgt" : ""}"><label class="gen-chip sp-type-valg"><input type="checkbox" data-velg="${esc(id)}"${på ? " checked" : ""}><span>${esc(s.type.tittel)}</span></label>${varianter}</li>`;
    }).join("");
    $("sp-tid").value = String(minutter);
    const navn = [...valgt.keys()].map((id) => finnType(id).tittel);
    $("sp-valgt").textContent = navn.length ? `Valgt: ${navn.join(", ")}.` : "Velg minst én ferdighet.";
    $("sp-start").disabled = !navn.length;
    $("sp-fra-lenke").hidden = !fraLenkeTekst;
    $("sp-fra-lenke-navn").textContent = fraLenkeTekst;
    lagre(LAGRING, JSON.stringify({ valgt: [...valgt], minutter }));
    visHistorikk($("sp-historikk"), nokkel());
  }

  $("sp-oppsett").addEventListener("click", (e) => {
    const t = e.target.closest("[data-tema]");
    if (t) { tema = t.dataset.tema; visOppsett(); $("sp-temavalg").querySelector(`[data-tema="${tema}"]`)?.focus(); }
  });
  $("sp-oppsett").addEventListener("change", (e) => {
    const el = e.target;
    if (el.dataset.velg) {
      const s = SPRINTTYPER.find((x) => x.type.id === el.dataset.velg);
      if (el.checked) valgt.set(s.type.id, s.valg.map((v) => v.verdi)); else valgt.delete(s.type.id);
      visOppsett();
      $("sp-typer").querySelector(`[data-velg="${s.type.id}"]`)?.focus();
    } else if (el.dataset.variant) {
      const id = el.dataset.type, v = JSON.parse(el.dataset.variant);
      const liste = valgt.get(id).filter((x) => x !== v);
      if (el.checked) liste.push(v);
      if (!liste.length) { el.checked = true; annonser("Minst én variant må være med.", 50); return; }
      valgt.set(id, liste);
      visOppsett();
      $("sp-typer").querySelector(`[data-type="${id}"][data-variant='${el.dataset.variant}']`)?.focus();
    } else if (el.id === "sp-tid") {
      minutter = Number(el.value);
      visOppsett();
    }
  });

  /** Nøkkel for historikken: ferdighetene, variantene og tiden. */
  function nokkel() {
    const deler = [...valgt].map(([id, v]) => `${id}:${[...v].map(String).sort().join("+")}`).sort();
    return `sprint-historikk:${minutter}:${deler.join("|")}`;
  }

  // ---------------------------------------------------------------- økta
  let okt = null;

  /** Lag neste oppgave fra en tilfeldig valgt ferdighet. Bare oppgaver med fasit brukes. */
  function nesteOppgave() {
    const ider = [...valgt.keys()];
    for (let forsok = 0; forsok < 40; forsok++) {
      const id = ider[Math.floor(Math.random() * ider.length)];
      const s = SPRINTTYPER.find((x) => x.type.id === id);
      const innst = {};
      for (const d of s.type.innstillinger || []) innst[d.id] = d.standard;
      if (s.def) innst[s.def.id] = valgt.get(id);
      const r = lagTilfeldigFra(1 + Math.floor(Math.random() * 2 ** 30));
      const o = s.type.lag(r, innst);
      const fasit = s.type.fasit(o);
      if (!fasit || o.tekst === okt.forrigeTekst) continue;
      okt.forrigeTekst = o.tekst;
      return { o, fasit, type: s.type };
    }
    return null;
  }

  function hjelpFor(fasit) {
    if (fasit.type === "par") return "Skriv x = …, y = …";
    if (fasit.type === "uttrykk") return "Skriv for eksempel 3x^2 - 2x + 1 eller (x + 3)(x - 5). Bruk ^ for potens og sqrt( ) for rot.";
    if (fasit.flere) return "Flere løsninger: skriv «og» mellom, for eksempel x = 2 og x = -3. Ingen løsning: skriv «ingen».";
    if (fasit.desimaler != null) return `Rund av til ${fasit.desimaler === 1 ? "én desimal" : `${fasit.desimaler} desimaler`}.`;
    return "Brøk skrives 3/4, rot skrives sqrt(3).";
  }

  function visOppgave() {
    okt.na = nesteOppgave();
    const { o, fasit } = okt.na;
    $("sp-instruks").innerHTML = o.kort ? tilHtml(o.instruks || okt.na.type.felles || "") : "";
    $("sp-oppgave").innerHTML = tilHtml(o.kort || o.tekst);
    $("sp-oppgave").classList.toggle("lang", !o.kort);
    $("sp-hjelp").textContent = hjelpFor(fasit);
    $("sp-svar").value = "";
    $("sp-forhand").innerHTML = "";
    $("sp-melding").textContent = "";
    $("sp-svar").focus();
  }

  function start() {
    okt = { svar: [], forrigeTekst: "", slutt: 0, timer: 0, varslet: new Set() };
    $("sp-oppsett").hidden = true;
    $("sp-resultat").hidden = true;
    $("sp-okt").hidden = false;
    $("sp-skjema").hidden = true;
    $("sp-oppgave").innerHTML = "";
    $("sp-instruks").textContent = "";
    $("sp-forrige").innerHTML = "";
    $("sp-teller").textContent = "0 riktige";
    let n = 3;
    const nedtelling = () => {
      if (!okt) return;
      if (n > 0) { $("sp-oppgave").innerHTML = `<span class="sp-nedtelling">${n}</span>`; annonser(String(n), 0); n--; okt.timer = setTimeout(nedtelling, 800); return; }
      $("sp-skjema").hidden = false;
      okt.slutt = performance.now() + minutter * 60000;
      visOppgave();
      tikk();
    };
    $("sp-klokke").textContent = `${minutter}:00`;
    nedtelling();
  }

  function tikk() {
    if (!okt) return;
    const igjen = Math.max(0, okt.slutt - performance.now());
    const s = Math.ceil(igjen / 1000);
    $("sp-klokke").textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    $("sp-klokke").classList.toggle("snart", s <= 10);
    for (const grense of [30, 10]) if (s <= grense && minutter * 60 > grense && !okt.varslet.has(grense)) { okt.varslet.add(grense); annonser(`${grense} sekunder igjen.`, 0); }
    if (igjen <= 0) { ferdig(); return; }
    okt.timer = setTimeout(tikk, 200);
  }

  function registrer(svar, hoppet = false) {
    const { o, fasit } = okt.na;
    const res = hoppet ? { riktig: false } : sjekk(fasit, svar);
    if (res.uleselig) { $("sp-melding").textContent = res.melding; return; }
    okt.svar.push({ o, svar, riktig: res.riktig, hoppet, melding: res.melding });
    const riktige = okt.svar.filter((x) => x.riktig).length;
    $("sp-teller").textContent = `${riktige} ${riktige === 1 ? "riktig" : "riktige"}`;
    $("sp-forrige").className = "sp-forrige " + (res.riktig ? "riktig" : "feil");
    $("sp-forrige").innerHTML = res.riktig ? "<strong>✓ Riktig</strong>"
      : `<strong>${hoppet ? "Hoppet over." : "✗ Feil."}</strong> ${res.melding && !hoppet ? esc(res.melding) + " " : ""}Svar: ${tilHtml(o.svar)}`;
    visOppgave();
  }

  $("sp-skjema").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!okt || !$("sp-svar").value.trim()) return;
    registrer($("sp-svar").value);
  });
  $("sp-hopp").addEventListener("click", () => { if (okt) registrer("", true); });
  $("sp-avbryt").addEventListener("click", () => { if (okt) ferdig(true); });

  // Forhåndsvisning av svaret mens eleven skriver
  $("sp-svar").addEventListener("input", () => {
    const tekst = $("sp-svar").value.trim();
    $("sp-melding").textContent = "";
    if (!tekst || !okt?.na) { $("sp-forhand").innerHTML = ""; return; }
    try {
      const deler = okt.na.fasit.type === "uttrykk" ? [tekst] : delSvar(tekst);
      if (/ingen/i.test(tekst)) { $("sp-forhand").textContent = "Ingen løsning"; return; }
      $("sp-forhand").innerHTML = deler.map((d) => tex(tilTex(tolk(utenNavn(d))))).join(", &nbsp;");
    } catch (e) {
      $("sp-forhand").innerHTML = "";
    }
  });

  function ferdig(avbrutt = false) {
    clearTimeout(okt.timer);
    const { svar } = okt;
    okt = null;
    $("sp-okt").hidden = true;
    $("sp-resultat").hidden = false;
    const riktige = svar.filter((x) => x.riktig).length;
    const historikk = lesHistorikk(nokkel());
    const forrigeBeste = Math.max(0, ...historikk.map((h) => h.riktige));
    if (!avbrutt && svar.length) {
      historikk.push({ dato: new Date().toISOString(), riktige, forsokt: svar.length });
      lagre(nokkel(), JSON.stringify(historikk.slice(-MAKS_HISTORIKK)));
    }
    const ny = !avbrutt && riktige > forrigeBeste && historikk.length > 1;
    $("sp-resultat-tekst").innerHTML = avbrutt
      ? `Økta ble avsluttet før tiden var ute, så resultatet er ikke lagret. Du hadde ${riktige} riktige av ${svar.length}.`
      : `Du fikk <strong>${riktige} riktige</strong> av ${svar.length} på ${minutter} ${minutter === 1 ? "minutt" : "minutter"}.${ny ? " Ny rekord!" : ""}`;
    $("sp-stat-riktige").textContent = riktige;
    $("sp-stat-forsokt").textContent = svar.length;
    $("sp-stat-beste").textContent = Math.max(forrigeBeste, avbrutt ? 0 : riktige);
    const feil = svar.filter((x) => !x.riktig);
    $("sp-feil-del").hidden = !feil.length;
    $("sp-feil").innerHTML = feil.map((x) => `<li><span class="sp-feil-oppgave">${tilHtml(x.o.kort ? `${x.o.instruks || ""} ${x.o.kort}` : x.o.tekst)}</span>`
      + `<span class="sp-feil-svar">${x.hoppet ? "Hoppet over" : `Ditt svar: ${esc(x.svar)}`}</span><span class="sp-feil-fasit">Riktig: ${tilHtml(x.o.svar)}</span></li>`).join("");
    visHistorikk($("sp-resultat-historikk"), nokkel());
    $("sp-resultat-tittel").focus();
    annonser($("sp-resultat-tekst").textContent, 100);
  }

  $("sp-start").addEventListener("click", start);
  $("sp-igjen").addEventListener("click", start);
  $("sp-endre").addEventListener("click", () => { $("sp-resultat").hidden = true; $("sp-oppsett").hidden = false; visOppsett(); $("sp-oppsett-tittel").focus(); });

  // ---------------------------------------------------------------- historikk og graf
  function lesHistorikk(n) {
    try { const h = JSON.parse(hent(n, "[]")); return Array.isArray(h) ? h : []; } catch (e) { return []; }
  }

  const datoTekst = (iso) => new Date(iso).toLocaleDateString("nb-NO", { day: "numeric", month: "short" });

  /** Graf over antall riktige per økt, med tabell under. Én serie, så ingen forklaring trengs. */
  function visHistorikk(boks, n) {
    const h = lesHistorikk(n).slice(-30);
    if (!h.length) { boks.innerHTML = `<p class="merknad">Ingen økter med dette oppsettet ennå. Resultatene lagres bare i denne nettleseren.</p>`; return; }
    const B = 600, H = 170, ml = 34, mr = 12, mt = 12, mb = 26;
    const maks = Math.max(5, ...h.map((x) => x.riktige));
    const topp = Math.ceil(maks / 5) * 5;
    const x = (i) => ml + (h.length === 1 ? (B - ml - mr) / 2 : (i * (B - ml - mr)) / (h.length - 1));
    const y = (v) => mt + (H - mt - mb) * (1 - v / topp);
    const linjer = [0, topp / 2, topp].map((v) => `<line class="sp-rute" x1="${ml}" x2="${B - mr}" y1="${y(v)}" y2="${y(v)}"/><text class="sp-akse" x="${ml - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join("");
    const sti = h.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.riktige).toFixed(1)}`).join(" ");
    const punkter = h.map((p, i) => `<g class="sp-punkt" tabindex="0" aria-label="${esc(datoTekst(p.dato))}: ${p.riktige} riktige av ${p.forsokt}"><circle class="sp-treff" cx="${x(i)}" cy="${y(p.riktige)}" r="11"/><circle class="sp-merke" cx="${x(i)}" cy="${y(p.riktige)}" r="4.5"/><title>${esc(datoTekst(p.dato))}: ${p.riktige} riktige av ${p.forsokt}</title></g>`).join("");
    const etiketter = h.length > 1 ? `<text class="sp-akse" x="${x(0)}" y="${H - 6}" text-anchor="start">${esc(datoTekst(h[0].dato))}</text><text class="sp-akse" x="${x(h.length - 1)}" y="${H - 6}" text-anchor="end">${esc(datoTekst(h[h.length - 1].dato))}</text>` : "";
    const beste = Math.max(...h.map((p) => p.riktige));
    boks.innerHTML = `<h3 class="sp-graf-tittel">Riktige per økt <span>(siste ${h.length}, beste ${beste})</span></h3>`
      + `<svg class="sp-graf" viewBox="0 0 ${B} ${H}" role="img" aria-label="Antall riktige i de siste ${h.length} øktene, fra ${h[0].riktige} til ${h[h.length - 1].riktige}.">${linjer}`
      + `<path class="sp-linje" d="${sti}"/>${punkter}${etiketter}</svg>`
      + `<details class="sp-tabell"><summary>Vis som tabell</summary><div class="tabell-rull"><table class="tabell"><thead><tr><th scope="col">Dato</th><th scope="col">Riktige</th><th scope="col">Forsøkt</th></tr></thead><tbody>`
      + h.slice().reverse().map((p) => `<tr><td>${esc(new Date(p.dato).toLocaleString("nb-NO", { dateStyle: "short", timeStyle: "short" }))}</td><td>${p.riktige}</td><td>${p.forsokt}</td></tr>`).join("")
      + `</tbody></table></div></details>`;
  }

  lesStart();
  visOppsett();

  // For testene
  window.mattelabSprint = { SPRINTTYPER, sjekk, gjeldende: () => okt?.na, avslutt: () => okt && (okt.slutt = 0) };
}
