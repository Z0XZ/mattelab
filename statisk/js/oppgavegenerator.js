// mattelab.no – siden for oppgavegeneratoren.
//
// Læreren velger oppgavetyper, tilpasser dem og ser arket med en gang. Hele oppsettet står i
// adressefeltet (?h=…), så en lenke gir nøyaktig det samme heftet igjen. Siste oppsett huskes
// også i nettleseren. PDF lages med «Skriv ut» → «Lagre som PDF».
//
// Motoren ligger i oppgavegenerator/hefte.js, oppgavetypene i oppgavegenerator/typer.js
// og visningene (arbeidsark, exit-lapper) i oppgavegenerator/visninger.js.

import { annonser, gjeldendeFag, lagre, hent } from "./felles.js";
import { TYPER, finnType, nyBlokk, rensOppsett, rensInnst, tomtOppsett, lagHefte, tilLenke, fraLenke, nyttFro, MAKS_ANTALL, MAKS_BLOKKER } from "./oppgavegenerator/hefte.js";
import { VISNINGER, tilHtml } from "./oppgavegenerator/visninger.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const LAGRING = "oppgavegenerator";

const rot = $("gen");
if (rot) {
  const katalog = JSON.parse($("katalog")?.textContent || "{}");
  let oppsett = lesStart();
  let fag = gjeldendeFag() || "";
  let teller = 0; // unike id-er til skjemafeltene

  // ---------------------------------------------------------------- start
  function lesStart() {
    const p = new URLSearchParams(location.search);
    if (p.get("h")) {
      const raa = fraLenke(p.get("h"));
      if (raa) return rensOppsett(raa, VISNINGER);
    }
    const lagret = fraLenke(hent(LAGRING, "") || "");
    const start = lagret ? rensOppsett(lagret, VISNINGER) : tomtOppsett();
    const type = finnType(p.get("type"));
    if (type) start.blokker.push(nyBlokk(type, gjeldendeFag() || ""));
    return start;
  }

  const valgFor = (id) => rensInnst(VISNINGER[id], oppsett.valg[id] || {});

  // ---------------------------------------------------------------- skjemafelt fra skjema
  /** Lag et skjemafelt for en innstilling. vedEndring(nyVerdi) kalles ved endring. */
  function kontroll(def, verdi, vedEndring, navn = "") {
    const id = `gen-f${++teller}`;
    const etikett = navn ? `${def.tittel} (${navn})` : def.tittel;
    const el = document.createElement("div");
    el.className = `gen-felt gen-${def.type}`;
    if (def.type === "flervalg") {
      el.innerHTML = `<fieldset><legend>${esc(def.tittel)}</legend>` + def.valg.map((v, i) =>
        `<label><input type="checkbox" data-i="${i}"${verdi.includes(v.verdi) ? " checked" : ""}> ${esc(v.tekst)}`
        + (v.fag ? ` <span class="gen-fag">${esc(v.fag.join(", "))}</span>` : "") + `</label>`).join("") + `</fieldset>`;
      el.addEventListener("change", (e) => {
        const valgt = def.valg.filter((_, i) => el.querySelector(`[data-i="${i}"]`).checked).map((v) => v.verdi);
        if (!valgt.length) {
          // Minst ett valg må være med
          e.target.checked = true;
          annonser("Minst ett valg må være med.", 50);
          return;
        }
        vedEndring(valgt);
      });
    } else if (def.type === "valg") {
      el.innerHTML = `<label for="${id}">${esc(def.tittel)}</label><select id="${id}"${navn ? ` aria-label="${esc(etikett)}"` : ""}>`
        + def.valg.map((v, i) => `<option value="${i}"${v.verdi === verdi ? " selected" : ""}>${esc(v.tekst)}</option>`).join("") + `</select>`;
      el.querySelector("select").addEventListener("change", (e) => vedEndring(def.valg[Number(e.target.value)].verdi));
    } else if (def.type === "avpaa") {
      el.innerHTML = `<label><input type="checkbox"${verdi ? " checked" : ""}> ${esc(def.tittel)}</label>`;
      el.querySelector("input").addEventListener("change", (e) => vedEndring(e.target.checked));
    }
    return el;
  }

  // ---------------------------------------------------------------- oppgavetypene
  /** Kompetansemålene til en type: målene i koblinger.json der øvingen til typen er koblet. */
  function maalFor(type) {
    const ut = [];
    for (const [f, k] of Object.entries(katalog.koblinger || {})) {
      for (const [nr, ids] of Object.entries(k)) {
        if (type.ovelse && ids.includes(type.ovelse) && katalog.maal?.[f]) ut.push({ fag: f, nr: Number(nr), tekst: katalog.maal[f].maal[nr - 1] });
      }
    }
    return ut.sort((a, b) => a.fag.localeCompare(b.fag) || a.nr - b.nr);
  }

  const fagMerker = (liste) => `<span class="fag-merker">${liste.map((f) => `<span class="fag-merke ${f === "1T" ? "t1" : f === "R1" ? "r1" : ""}">${esc(f)}</span>`).join("")}</span>`;

  function visTyper() {
    for (const k of rot.querySelectorAll("[data-fagfilter]")) k.setAttribute("aria-pressed", String(k.dataset.fagfilter === fag));
    const synlige = TYPER.filter((t) => !fag || t.fag.includes(fag));
    $("gen-typer").innerHTML = synlige.map((t) => {
      const maal = maalFor(t);
      const ovelse = t.ovelse && katalog.ressurser?.[t.ovelse];
      return `<li class="gen-type"><div class="gen-type-tekst"><h3>${esc(t.tittel)} ${fagMerker(t.fag)}</h3><p>${esc(t.beskrivelse)}</p>`
        + (maal.length || ovelse ? `<details class="gen-maal"><summary>Kompetansemål og øving</summary>`
          + (maal.length ? `<ul>${maal.map((m) => `<li><span class="maal-nr">${esc(m.fag)}, mål ${m.nr}</span> «${esc(m.tekst)}»</li>`).join("")}</ul>`
            + `<p class="maal-kilde">Sitert fra læreplanene til Utdanningsdirektoratet. Koblingen til målene er lærerens egen vurdering.</p>` : "")
          + (ovelse ? `<p>Øving på skjermen med de samme oppgavene: <a href="${esc(ovelse.ut)}">${esc(ovelse.tittel)}</a></p>` : "")
          + `</details>` : "")
        + `</div><button type="button" class="knapp liten" data-legg-til="${esc(t.id)}" aria-label="Legg til ${esc(t.tittel)}">Legg til</button></li>`;
    }).join("") || `<li class="merknad">Ingen oppgavetyper for ${esc(fag)} ennå.</li>`;
  }

  rot.addEventListener("click", (e) => {
    const f = e.target.closest("[data-fagfilter]");
    if (f) { fag = f.dataset.fagfilter; visTyper(); return; }
    const ny = e.target.closest("[data-legg-til]");
    if (ny) {
      if (oppsett.blokker.length >= MAKS_BLOKKER) { annonser(`Heftet kan ha høyst ${MAKS_BLOKKER} blokker.`, 50); return; }
      const type = finnType(ny.dataset.leggTil);
      oppsett.blokker.push(nyBlokk(type, fag));
      visBlokker();
      oppdater();
      annonser(`La til ${type.tittel}. Heftet har nå ${oppsett.blokker.length} ${oppsett.blokker.length === 1 ? "blokk" : "blokker"}.`, 50);
    }
  });

  // ---------------------------------------------------------------- blokkene i heftet
  function visBlokker(fokus = null) {
    const liste = $("gen-blokker");
    liste.innerHTML = "";
    $("gen-blokker-tom").hidden = oppsett.blokker.length > 0;
    oppsett.blokker.forEach((b, i) => {
      const type = finnType(b.type);
      const li = document.createElement("li");
      li.className = "gen-blokk";
      li.innerHTML = `<div class="gen-blokk-topp"><h3 tabindex="-1"><span class="gen-blokk-nr">${i + 1}.</span> ${esc(type.tittel)}</h3>${fagMerker(type.fag)}</div>`
        + `<div class="gen-blokk-felt"></div>`
        + `<div class="knapperad gen-blokk-knapper">`
        + `<button type="button" class="knapp lys liten" data-handling="nye" aria-label="Nye tall i ${esc(type.tittel)}">Nye tall</button>`
        + `<button type="button" class="knapp lys liten" data-handling="opp" aria-label="Flytt ${esc(type.tittel)} opp"${i === 0 ? " disabled" : ""}>Flytt opp</button>`
        + `<button type="button" class="knapp lys liten" data-handling="ned" aria-label="Flytt ${esc(type.tittel)} ned"${i === oppsett.blokker.length - 1 ? " disabled" : ""}>Flytt ned</button>`
        + `<button type="button" class="knapp lys liten" data-handling="fjern" aria-label="Fjern ${esc(type.tittel)}">Fjern</button></div>`;
      const felt = li.querySelector(".gen-blokk-felt");
      const antallId = `gen-f${++teller}`;
      const antall = document.createElement("div");
      antall.className = "gen-felt gen-antall";
      antall.innerHTML = `<label for="${antallId}">Antall oppgaver</label><input id="${antallId}" type="number" min="1" max="${MAKS_ANTALL}" step="1" value="${b.antall}" inputmode="numeric">`;
      antall.querySelector("input").addEventListener("input", (e) => {
        const n = Math.round(Number(e.target.value));
        if (n >= 1 && n <= MAKS_ANTALL) { b.antall = n; oppdater(); }
      });
      felt.appendChild(antall);
      for (const def of type.innstillinger || []) {
        felt.appendChild(kontroll(def, b.innst[def.id], (v) => { b.innst[def.id] = v; oppdater(); }, type.tittel));
      }
      if (type.felles) {
        felt.appendChild(kontroll({ type: "avpaa", tittel: "Som deloppgaver a), b), c) …" }, b.samlet, (v) => { b.samlet = v; oppdater(); }));
      }
      li.querySelector(".gen-blokk-knapper").addEventListener("click", (e) => {
        const h = e.target.closest("[data-handling]")?.dataset.handling;
        if (!h) return;
        const n = oppsett.blokker.indexOf(b);
        if (h === "nye") { b.fro = nyttFro(); oppdater(); annonser(`Nye tall i ${type.tittel}.`, 50); return; }
        if (h === "fjern") {
          oppsett.blokker.splice(n, 1);
          visBlokker(oppsett.blokker.length ? Math.min(n, oppsett.blokker.length - 1) : "typer");
          annonser(`Fjernet ${type.tittel}.`, 50);
        } else {
          const m = h === "opp" ? n - 1 : n + 1;
          [oppsett.blokker[n], oppsett.blokker[m]] = [oppsett.blokker[m], oppsett.blokker[n]];
          visBlokker({ blokk: m, knapp: h });
          annonser(`Flyttet ${type.tittel} til plass ${m + 1}.`, 50);
        }
        oppdater();
      });
      liste.appendChild(li);
    });
    // Behold fokus etter flytting og fjerning
    if (fokus === "typer") $("gen-typer-tittel").focus();
    else if (typeof fokus === "number") liste.children[fokus]?.querySelector("h3").focus();
    else if (fokus && typeof fokus === "object") {
      const li = liste.children[fokus.blokk];
      const knapp = li?.querySelector(`[data-handling="${fokus.knapp}"]`);
      (knapp && !knapp.disabled ? knapp : li?.querySelector("h3"))?.focus();
    }
  }

  // ---------------------------------------------------------------- utforming
  function visUtforming() {
    const velger = $("gen-visning");
    velger.innerHTML = Object.values(VISNINGER).map((v) => `<option value="${v.id}"${v.id === oppsett.visning ? " selected" : ""}>${esc(v.tittel)}</option>`).join("");
    const vis = VISNINGER[oppsett.visning];
    $("gen-visning-tekst").textContent = vis.beskrivelse;
    const boks = $("gen-visning-valg");
    boks.innerHTML = "";
    const valg = valgFor(vis.id);
    for (const def of vis.innstillinger) {
      boks.appendChild(kontroll(def, valg[def.id], (v) => { oppsett.valg[vis.id] = { ...valgFor(vis.id), [def.id]: v }; oppdater(); }));
    }
  }

  $("gen-tittel").value = oppsett.tittel;
  $("gen-ingress").value = oppsett.ingress;
  $("gen-tittel").addEventListener("input", (e) => { oppsett.tittel = e.target.value; oppdater(); });
  $("gen-ingress").addEventListener("input", (e) => { oppsett.ingress = e.target.value; oppdater(); });
  $("gen-visning").addEventListener("change", (e) => { oppsett.visning = e.target.value; visUtforming(); oppdater(); });

  // ---------------------------------------------------------------- forhåndsvisning og lenke
  let ventende = 0;
  function oppdater() {
    cancelAnimationFrame(ventende);
    ventende = requestAnimationFrame(tegn);
  }

  function tegn() {
    const vis = VISNINGER[oppsett.visning];
    let antall = 0;
    const lag = (variant) => { const h = lagHefte(oppsett, variant); antall = h.antall; return h; };
    $("gen-ark").innerHTML = vis.vis({ oppsett, valg: valgFor(vis.id), lag });
    $("gen-ark").classList.toggle("tom", !oppsett.blokker.length);
    const tom = !oppsett.blokker.length;
    $("gen-skriv-ut").disabled = tom;
    $("gen-kopier").disabled = tom;
    $("gen-status").textContent = tom ? "Heftet er tomt." : `${antall} ${antall === 1 ? "oppgave" : "oppgaver"} i ${oppsett.blokker.length} ${oppsett.blokker.length === 1 ? "blokk" : "blokker"}.`;
    const kode = tilLenke(oppsett);
    const p = new URLSearchParams(location.search);
    p.delete("type");
    if (tom) p.delete("h"); else p.set("h", kode);
    const q = p.toString();
    history.replaceState(null, "", location.pathname + (q ? "?" + q : "") + location.hash);
    lagre(LAGRING, kode);
  }

  $("gen-skriv-ut").addEventListener("click", () => window.print());
  // Nettleseren bruker sidetittelen som filnavn for PDF-en
  const sidetittel = document.title;
  addEventListener("beforeprint", () => { document.title = (oppsett.tittel || "Oppgaver").trim(); });
  addEventListener("afterprint", () => { document.title = sidetittel; });

  $("gen-kopier").addEventListener("click", async () => {
    const status = $("gen-lenkestatus");
    try {
      await navigator.clipboard.writeText(location.href);
      status.textContent = "Lenken er kopiert.";
    } catch (e) {
      status.textContent = "Kunne ikke kopiere. Kopier adressen i adressefeltet.";
    }
  });
  $("gen-nye-alle").addEventListener("click", () => {
    for (const b of oppsett.blokker) b.fro = nyttFro();
    oppdater();
    annonser("Nye tall i alle blokkene.", 50);
  });
  $("gen-tom").addEventListener("click", () => {
    if (oppsett.blokker.length && !confirm("Fjerne alle oppgavene fra heftet?")) return;
    const { tittel, ingress, visning, valg } = oppsett;
    oppsett = { ...tomtOppsett(), tittel, ingress, visning, valg };
    visBlokker("typer");
    oppdater();
  });

  visTyper();
  visBlokker();
  visUtforming();
  tegn();

  // For testene
  window.mattelabOppgavegenerator = { TYPER, VISNINGER, lagHefte, rensOppsett, tilLenke, fraLenke, tilHtml, oppsett: () => oppsett };
}
