// mattelab.no – Lag en aktivitet (aktivitet.html).
//
// Læreren velger aktiviteten først, så innholdet:
//   1 Hva vil du lage? Tarsia, loop-kort, domino, memory, bingo, skattejakt, repetisjonsstart
//     eller fire representasjoner.
//   2 Om hva? Temaer, kompetansemål og oppgavetyper, men bare de som gir oppgaver aktiviteten kan
//     bruke (passer() på visningen). Fire representasjoner lager sine egne funksjoner, så der står
//     valget av funksjoner i stedet.
//   3 Skriv ut: tittel og innstillinger ved siden av arket, og en knapperad som alltid er synlig.
//
// Oppsettet har samme format som i oppgavegeneratoren (oppgavegenerator/hefte.js), og står i
// adressefeltet (?h=…). Lenker fra generatoren med en aktivitet kommer hit. ?aktivitet=tarsia&type=…
// åpner siden med en aktivitet og en oppgavetype valgt (lenkene fra øvingene og kompetansemålene).

import { annonser, gjeldendeFag, lagre, hent } from "./felles.js";
import { TYPER, finnType, nyBlokk, rensOppsett, rensInnst, standardInnst, tomtOppsett, lagHefte, tilLenke, fraLenke, nyttFro, MAKS_BLOKKER } from "./oppgavegenerator/hefte.js";
import { VISNINGER } from "./oppgavegenerator/visninger.js";
import { kontroll } from "./oppgavegenerator/skjema.js";
import { maalForType } from "./oppgavegenerator/katalog.js";
import { lagTilfeldigFra } from "./tilfeldig.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const LAGRING = "aktivitet";
// Rekkefølgen på kortene: brikker og kort i par og grupper først, så hele klassen
const REKKEFOLGE = ["tarsia", "domino", "memory", "representasjoner", "loop", "bingo", "skattejakt", "start"];
const AKTIVITETER = Object.values(VISNINGER).filter((v) => v.gruppe === "spill")
  .sort((a, b) => (REKKEFOLGE.indexOf(a.id) + 99) % 99 - (REKKEFOLGE.indexOf(b.id) + 99) % 99);
const liste = (l) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} og ${l[l.length - 1]}`);
const flertall = (n, en, flere) => `${n} ${n === 1 ? en : flere}`;

const rot = $("akt");
if (rot) {
  const katalog = JSON.parse($("katalog")?.textContent || "{}");
  const temaer = katalog.temaer || [];
  let fag = gjeldendeFag() || "";
  let startType = null, startTema = null;
  let oppsett = lesStart();
  const valgFor = (id) => rensInnst(VISNINGER[id], oppsett.valg[id] || {});
  const aktiv = () => VISNINGER[oppsett.visning];

  // ---------------------------------------------------------------- start
  function lesStart() {
    const p = new URLSearchParams(location.search);
    let o = null;
    if (p.get("h")) { const raa = fraLenke(p.get("h")); if (raa) o = rensOppsett(raa, VISNINGER); }
    if (!o) {
      const lagret = fraLenke(hent(LAGRING, "") || "");
      o = lagret ? rensOppsett(lagret, VISNINGER) : { ...tomtOppsett(), tittel: "" };
    }
    const a = p.get("aktivitet");
    if (a && VISNINGER[a]?.gruppe === "spill") o.visning = a;
    if (VISNINGER[o.visning].gruppe !== "spill") o.visning = "tarsia";
    // Generatoren bruker «Oppgaver» som standardtittel. Her får aktiviteten sitt eget navn.
    if (o.tittel === "Oppgaver") o.tittel = "";
    // ?tema=algebra (fra temasidene): en ny aktivitet med typene i temaet. Settes inn under, når passer() finnes.
    const tema = temaer.find((t) => t.id === p.get("tema"));
    if (tema) { startTema = tema; o.blokker = []; o.tittel = ""; return o; }
    const type = finnType(p.get("type"));
    if (type && !o.blokker.some((b) => b.type === type.id)) o.blokker.push(nyBlokk(type, gjeldendeFag() || ""));
    // Med ?type= og uten ?aktivitet= velges den første aktiviteten som passer typen (se under)
    if (type && !a) startType = type;
    return o;
  }

  // ---------------------------------------------------------------- hvilke oppgavetyper passer?
  // En type passer når den gir minst én oppgave aktiviteten kan bruke, med standardinnstillingene.
  const passerCache = new Map();
  function passer(v, type) {
    if (v.innhold) return false;
    if (!v.passer) return true;
    const n = `${v.id}|${type.id}|${fag}`;
    if (!passerCache.has(n)) {
      const r = lagTilfeldigFra(4243), innst = standardInnst(type, fag);
      let ok = false;
      for (let i = 0; i < 40 && !ok; i++) { try { ok = !!v.passer(type.lag(r, innst), type); } catch (e) { /* hopp over */ } }
      passerCache.set(n, ok);
    }
    return passerCache.get(n);
  }
  const typerFor = (v) => TYPER.filter((t) => (!fag || t.fag.includes(fag)) && passer(v, t));
  const valgte = () => new Set(oppsett.blokker.map((b) => b.type));

  function leggTil(typer) {
    const har = valgte();
    const nye = typer.filter((t) => !har.has(t.id));
    const plass = MAKS_BLOKKER - oppsett.blokker.length;
    for (const t of nye.slice(0, plass)) oppsett.blokker.push(nyBlokk(t, fag));
    return Math.min(nye.length, plass);
  }

  // ---------------------------------------------------------------- 1 Hva vil du lage?
  function visAktiviteter() {
    $("akt-valg").innerHTML = AKTIVITETER.map((v) => `<label class="gen-arkkort"><input type="radio" name="akt-aktivitet" value="${esc(v.id)}"${v.id === oppsett.visning ? " checked" : ""}>`
      + `<span class="gen-arkkort-navn">${esc(v.tittel)}</span><span class="gen-arkkort-tekst">${esc(v.kort || "")}</span>`
      + `<span class="akt-form">${esc(v.arbeidsform || "")}</span></label>`).join("");
  }
  $("akt-valg").addEventListener("change", (e) => {
    if (e.target.name !== "akt-aktivitet") return;
    oppsett.visning = e.target.value;
    visAlt();
    annonser(`${aktiv().tittel} er valgt.`, 50);
  });

  // ---------------------------------------------------------------- 2 Om hva?
  function visInnhold() {
    const v = aktiv(), boks = $("akt-innhold");
    boks.innerHTML = "";
    if (v.innhold) {
      // Fire representasjoner: egne funksjoner, ikke oppgavetyper
      boks.insertAdjacentHTML("beforeend", `<p class="akt-forklaring">${esc(v.tittel)} lager sine egne funksjoner. Velg hvilke.</p>`);
      const felt = document.createElement("div");
      felt.className = "gen-innst akt-egne";
      for (const def of v.innstillinger.filter((d) => v.innhold.includes(d.id))) {
        felt.appendChild(kontroll(def, valgFor(v.id)[def.id], (x) => { oppsett.valg[v.id] = { ...valgFor(v.id), [def.id]: x }; oppdater(); }));
      }
      boks.appendChild(felt);
      return;
    }
    const typer = typerFor(v), har = valgte();
    const fagTekst = fag ? ` i ${fag}` : "";
    // Temaene som har oppgavetyper som passer
    const tema = temaer.map((tm) => ({ tm, typer: typer.filter((t) => t.tema[0] === tm.id) })).filter((x) => x.typer.length);
    let html = `<p class="akt-forklaring">${v.passer ? `Bare temaene og oppgavetypene som passer til ${esc(v.tittel.toLowerCase())}${esc(fagTekst)}, står her. ` : ""}Trykk på ett eller flere tema.</p>`;
    html += `<div class="akt-tema" role="group" aria-label="Tema">${tema.map(({ tm, typer: tt }) => {
      const med = tt.filter((t) => har.has(t.id)).length;
      return `<button type="button" class="akt-temaknapp" data-tema="${esc(tm.id)}" aria-pressed="${med === tt.length}">${esc(tm.navn)} <span class="akt-antall">${med ? `${med}/` : ""}${tt.length}</span></button>`;
    }).join("") || `<span class="merknad">Ingen oppgavetyper${esc(fagTekst)} passer til ${esc(v.tittel.toLowerCase())} ennå.</span>`}</div>`;
    // Kompetansemål med typer som passer
    const maal = [];
    for (const f of Object.keys(katalog.maal || {}).filter((x) => !fag || x === fag)) {
      katalog.maal[f].maal.forEach((tekst, i) => {
        const n = typer.filter((t) => t.fag.includes(f) && maalForType(katalog, t).some((m) => m.fag === f && m.nr === i + 1)).length;
        if (n) maal.push({ verdi: `${f}:${i + 1}`, tekst: `${f}, mål ${i + 1}: ${tekst.length > 90 ? tekst.slice(0, 88) + " …" : tekst} (${n})` });
      });
    }
    if (maal.length) {
      html += `<div class="gen-felt akt-maal"><label for="akt-maal">Eller velg et kompetansemål</label><select id="akt-maal"><option value="">Velg et mål …</option>`
        + maal.map((m) => `<option value="${esc(m.verdi)}">${esc(m.tekst)}</option>`).join("") + `</select></div>`;
    }
    // Oppgavetypene i aktiviteten
    html += `<h3 class="akt-valgte-tittel">Med i aktiviteten</h3>`;
    html += oppsett.blokker.length
      ? `<ul class="akt-valgte">${oppsett.blokker.map((b, i) => {
        const t = finnType(b.type), ok = passer(v, t);
        return `<li class="akt-valgt${ok ? "" : " akt-passer-ikke"}" data-i="${i}"><span class="akt-valgt-navn">${esc(t.tittel)}</span>`
          + (ok ? "" : ` <span class="akt-ikke">passer ikke her</span>`)
          + `<button type="button" class="gen-ikon" data-fjern="${i}" aria-label="Fjern ${esc(t.tittel)}" title="Fjern"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`
          + ((t.innstillinger || []).some((d) => d.type === "flervalg") ? `<details class="akt-tilpass"><summary>Tilpass</summary><div class="akt-tilpass-felt"></div></details>` : "")
          + `</li>`;
      }).join("")}</ul><p class="knapperad"><button type="button" class="knapp lys liten" id="akt-tom">Fjern alle</button></p>`
      : `<p class="merknad">Ingen oppgavetyper ennå. Velg et tema over.</p>`;
    // Velg oppgavetyper selv
    html += `<details class="akt-selv"><summary>Velg oppgavetyper selv</summary><div class="gen-velg akt-velg">${tema.map(({ tm, typer: tt }) => `<fieldset class="gen-tema"><legend>${esc(tm.navn)}</legend><ul>`
      + tt.map((t) => `<li><label class="gen-valg"><input type="checkbox" data-type="${esc(t.id)}"${har.has(t.id) ? " checked" : ""}><span class="gen-valg-navn">${esc(t.tittel)}</span></label></li>`).join("")
      + `</ul></fieldset>`).join("")}</div></details>`;
    boks.innerHTML = html;
    // Tilpass: variantene i hver oppgavetype
    boks.querySelectorAll(".akt-valgt").forEach((li) => {
      const b = oppsett.blokker[Number(li.dataset.i)], t = finnType(b.type), felt = li.querySelector(".akt-tilpass-felt");
      if (!felt) return;
      for (const def of (t.innstillinger || []).filter((d) => d.type === "flervalg")) {
        felt.appendChild(kontroll(def, b.innst[def.id], (x) => { b.innst[def.id] = x; oppdater(); }, t.tittel));
      }
    });
  }

  $("akt-innhold").addEventListener("click", (e) => {
    const v = aktiv();
    const tk = e.target.closest("[data-tema]");
    if (tk) {
      const tt = typerFor(v).filter((t) => t.tema[0] === tk.dataset.tema);
      const navn = tk.childNodes[0].textContent.trim();
      if (tk.getAttribute("aria-pressed") === "true") {
        const ut = new Set(tt.map((t) => t.id));
        oppsett.blokker = oppsett.blokker.filter((b) => !ut.has(b.type));
        annonser(`Fjernet ${navn}.`, 50);
      } else {
        const n = leggTil(tt);
        annonser(`La til ${flertall(n, "oppgavetype", "oppgavetyper")} fra ${navn}.`, 50);
      }
      visInnhold(); fokuser(`[data-tema="${tk.dataset.tema}"]`); oppdater();
      return;
    }
    const fj = e.target.closest("[data-fjern]");
    if (fj) {
      const [b] = oppsett.blokker.splice(Number(fj.dataset.fjern), 1);
      annonser(`Fjernet ${finnType(b.type).tittel}.`, 50);
      visInnhold(); fokuser("#akt-s2"); oppdater();
      return;
    }
    if (e.target.id === "akt-tom") {
      oppsett.blokker = [];
      annonser("Alle oppgavetypene er fjernet.", 50);
      visInnhold(); fokuser("#akt-s2"); oppdater();
    }
  });
  $("akt-innhold").addEventListener("change", (e) => {
    if (e.target.id === "akt-maal" && e.target.value) {
      const [f, nr] = e.target.value.split(":");
      const tt = typerFor(aktiv()).filter((t) => t.fag.includes(f) && maalForType(katalog, t).some((m) => m.fag === f && m.nr === Number(nr)));
      const n = leggTil(tt);
      annonser(`La til ${flertall(n, "oppgavetype", "oppgavetyper")} for ${f}, mål ${nr}.`, 50);
      visInnhold(); fokuser("#akt-maal"); oppdater();
      return;
    }
    const boks = e.target.closest("[data-type]");
    if (boks) {
      const t = finnType(boks.dataset.type);
      if (boks.checked) {
        if (!leggTil([t])) { boks.checked = false; annonser(`Aktiviteten kan ha høyst ${MAKS_BLOKKER} oppgavetyper.`, 50); return; }
      } else oppsett.blokker = oppsett.blokker.filter((b) => b.type !== t.id);
      visInnhold();
      rot.querySelector(".akt-selv").open = true; // lista blir stående åpen
      fokuser(`[data-type="${t.id}"]`);
      oppdater();
    }
  });
  /** Sett fokus tilbake etter at steg 2 er tegnet på nytt. */
  function fokuser(velger) {
    const el = rot.querySelector(velger);
    if (el) { if (el.tagName === "H2") el.setAttribute("tabindex", "-1"); el.focus({ preventScroll: true }); }
  }
  document.addEventListener("mattelab:fag", (e) => { fag = e.detail || ""; visInnhold(); });

  // ---------------------------------------------------------------- 3 Skriv ut
  function visInnst() {
    const v = aktiv(), boks = $("akt-visning-valg");
    boks.innerHTML = "";
    for (const def of v.innstillinger.filter((d) => !(v.innhold || []).includes(d.id))) {
      boks.appendChild(kontroll(def, valgFor(v.id)[def.id], (x) => { oppsett.valg[v.id] = { ...valgFor(v.id), [def.id]: x }; oppdater(); }));
    }
    $("akt-om").textContent = v.beskrivelse;
    $("akt-tittel").placeholder = v.tittel;
  }
  $("akt-tittel").value = oppsett.tittel;
  $("akt-ingress").value = oppsett.ingress;
  $("akt-tittel").addEventListener("input", (e) => { oppsett.tittel = e.target.value; oppdater(); });
  $("akt-ingress").addEventListener("input", (e) => { oppsett.ingress = e.target.value; oppdater(); });

  let ventende = 0;
  function oppdater() {
    cancelAnimationFrame(ventende);
    ventende = requestAnimationFrame(tegn);
  }

  function tegn() {
    const v = aktiv(), valg = valgFor(v.id);
    const harInnhold = !!v.innhold || oppsett.blokker.length > 0;
    let mulig = true;
    if (!v.innhold && harInnhold && v.mulig) { try { mulig = v.mulig(oppsett); } catch (e) { mulig = false; } }
    const ark = $("akt-ark");
    ark.innerHTML = harInnhold
      ? v.vis({ oppsett, valg, lag: (variant) => lagHefte(oppsett, variant) })
      : `<p class="ark-tom">Velg et tema i steg 2, så kommer ${esc(v.tittel.toLowerCase())} her.</p>`;
    ark.classList.toggle("tom", !harInnhold);
    const harArk = !!ark.querySelector(".ark"), harFasit = !!ark.querySelector(".ark-fasit");
    $("akt-skriv-oppg").disabled = $("akt-skriv-alt").disabled = !harArk;
    $("akt-skriv-fasit").disabled = !harArk || !harFasit;
    // Melding over knappene: hva som mangler, eller hva som ikke kom med
    const varsel = ark.querySelector(".ark-varsel");
    const typer = oppsett.blokker.length;
    $("akt-melding").textContent = !harInnhold ? "Velg et tema i steg 2."
      : !mulig ? `For få oppgaver som passer til ${v.tittel.toLowerCase()}. Velg flere tema eller oppgavetyper i steg 2.`
        : varsel ? varsel.textContent.replace(/\.(?=\S)/g, ". ")
          : v.innhold ? "" : `${flertall(typer, "oppgavetype", "oppgavetyper")} i ${v.tittel.toLowerCase()}.`;
    $("akt-melding").classList.toggle("akt-advarsel", harInnhold && (!mulig || !!varsel));

    const kode = tilLenke(oppsett);
    const p = new URLSearchParams(location.search);
    p.delete("type"); p.delete("aktivitet"); p.delete("tema");
    p.set("h", kode);
    history.replaceState(null, "", location.pathname + "?" + p.toString() + location.hash);
    lagre(LAGRING, kode);
    // Bingo og repetisjonsstart kan vises på tavla
    const tavle = $("akt-tavle");
    tavle.hidden = !v.tavle;
    tavle.href = tavle.getAttribute("href").split("?")[0] + `?h=${kode}`;
    tavle.toggleAttribute("aria-disabled", !harArk);
    // De samme oppgavene som arbeidsark i oppgavegeneratoren
    const gen = $("akt-generator");
    gen.hidden = !!v.innhold || !typer;
    gen.href = gen.getAttribute("href").split("?")[0] + `?h=${tilLenke({ ...oppsett, tittel: oppsett.tittel || "Oppgaver", visning: "arbeidsark" })}`;
  }

  $("akt-nye").addEventListener("click", () => {
    for (const b of oppsett.blokker) b.fro = nyttFro();
    oppsett.fro = nyttFro();
    oppdater();
    annonser("Nye tall.", 50);
  });

  // Utskrift: bare oppgavene, bare fasiten eller alt
  const sidetittel = document.title;
  function skriv(del) {
    document.body.dataset.skriv = del;
    tegn();
    window.print();
  }
  $("akt-skriv-oppg").addEventListener("click", () => skriv("oppgaver"));
  $("akt-skriv-fasit").addEventListener("click", () => skriv("fasit"));
  $("akt-skriv-alt").addEventListener("click", () => skriv("alt"));
  // Nettleseren bruker sidetittelen som filnavn for PDF-en
  addEventListener("beforeprint", () => {
    const del = document.body.dataset.skriv;
    document.title = (oppsett.tittel || aktiv().tittel).trim() + (del === "fasit" ? " – fasit" : "");
  });
  addEventListener("afterprint", () => {
    document.title = sidetittel;
    delete document.body.dataset.skriv;
  });

  function visAlt() {
    visInnhold();
    visInnst();
    oppdater();
  }

  if (startTema) {
    const iTema = (v) => typerFor(v).filter((t) => t.tema.includes(startTema.id));
    if (!iTema(aktiv()).length) { const v = AKTIVITETER.find((x) => !x.innhold && iTema(x).length); if (v) oppsett.visning = v.id; }
    leggTil(iTema(aktiv()));
  }
  if (startType && !passer(aktiv(), startType)) {
    const v = AKTIVITETER.find((x) => passer(x, startType));
    if (v) oppsett.visning = v.id;
  }
  visAktiviteter();
  visAlt();

  // For testene
  window.mattelabAktivitet = { oppsett: () => oppsett, passer: (id, type) => passer(VISNINGER[id], finnType(type)) };
}
