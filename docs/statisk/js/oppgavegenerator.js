// mattelab.no – siden for oppgavegeneratoren.
//
// Læreren velger oppgavetyper, tilpasser dem og ser arket med en gang. Hele oppsettet står i
// adressefeltet (?h=…), så en lenke gir nøyaktig det samme heftet igjen. Siste oppsett huskes
// også i nettleseren. PDF lages med «Skriv ut» → «Lagre som PDF».
//
// Oppsettet på siden: et smalt panel til venstre (oppgavetyper øverst, blokkene i heftet under)
// og forhåndsvisningen til høyre med en verktøylinje for utforming og utskrift. Bare én blokk er
// åpen om gangen når en ny legges til, så innstillingene står rett under typelista.
//
// Motoren ligger i oppgavegenerator/hefte.js, oppgavetypene i oppgavegenerator/typer.js
// og visningene (arbeidsark, exit-lapper) i oppgavegenerator/visninger.js.

import { annonser, gjeldendeFag, lagre, hent } from "./felles.js";
import { TYPER, finnType, nyBlokk, rensOppsett, rensInnst, tomtOppsett, lagHefte, tilLenke, fraLenke, nyttFro, MAKS_ANTALL, MAKS_BLOKKER } from "./oppgavegenerator/hefte.js";
import { VISNINGER, tilHtml } from "./oppgavegenerator/visninger.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const LAGRING = "oppgavegenerator";
const TYPENAVN = { ovelse: "Øving", utforsker: "Utforsker", opplegg: "Undervisningsopplegg", kortsett: "Kortsett", tavle: "Tavleoppgaver" };

const rot = $("gen");
if (rot) {
  const katalog = JSON.parse($("katalog")?.textContent || "{}");
  let oppsett = lesStart();
  let fag = gjeldendeFag() || "";
  let tema = hent("oppgavegenerator-tema", "") || "";
  const temanavn = Object.fromEntries((katalog.temaer || []).map((t) => [t.id, t.navn]));
  let teller = 0; // unike id-er til skjemafeltene
  const apne = new Set(oppsett.blokker.length ? [oppsett.blokker[oppsett.blokker.length - 1]] : []);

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
  /**
   * Lag et skjemafelt for en innstilling. vedEndring(nyVerdi) kalles ved endring.
   * Flervalg og av/på blir små knapper (avkrysningsbokser under), valg blir en nedtrekksliste.
   */
  function kontroll(def, verdi, vedEndring, navn = "") {
    const id = `gen-f${++teller}`;
    const el = document.createElement("div");
    el.className = `gen-felt gen-${def.type}`;
    if (def.type === "flervalg") {
      el.innerHTML = `<fieldset><legend>${esc(def.tittel)}</legend><div class="gen-chips">` + def.valg.map((v, i) =>
        `<label class="gen-chip"><input type="checkbox" data-i="${i}"${verdi.includes(v.verdi) ? " checked" : ""}><span>${esc(v.tekst)}`
        + (v.fag && v.fag.length === 1 ? ` <span class="gen-fag">${esc(v.fag[0])}</span>` : "") + `</span></label>`).join("") + `</div></fieldset>`;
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
      el.innerHTML = `<label for="${id}">${esc(def.tittel)}</label><select id="${id}"${navn ? ` aria-label="${esc(`${def.tittel} (${navn})`)}"` : ""}>`
        + def.valg.map((v, i) => `<option value="${i}"${v.verdi === verdi ? " selected" : ""}>${esc(v.tekst)}</option>`).join("") + `</select>`;
      el.querySelector("select").addEventListener("change", (e) => vedEndring(def.valg[Number(e.target.value)].verdi));
    } else if (def.type === "avpaa") {
      el.innerHTML = `<label class="gen-chip"><input type="checkbox"${verdi ? " checked" : ""}><span>${esc(def.tittel)}</span></label>`;
      el.querySelector("input").addEventListener("change", (e) => vedEndring(e.target.checked));
    }
    return el;
  }

  // ---------------------------------------------------------------- oppgavetypene
  /** Ressursene til en type (øvingen først), med kompetansemålene fra koblingene til dem. */
  function ressurserFor(type) {
    return [type.ovelse, ...(type.ressurser || [])].filter((id) => id && katalog.ressurser?.[id]);
  }
  function maalFor(type) {
    const ids = ressurserFor(type), ut = [];
    for (const [f, k] of Object.entries(katalog.koblinger || {})) {
      for (const [nr, liste] of Object.entries(k)) {
        if (ids.some((id) => liste.includes(id)) && katalog.maal?.[f]) ut.push({ fag: f, nr: Number(nr), tekst: katalog.maal[f].maal[nr - 1] });
      }
    }
    return ut.sort((a, b) => a.fag.localeCompare(b.fag) || a.nr - b.nr);
  }

  const fagMerker = (liste) => `<span class="fag-merker">${liste.map((f) => `<span class="fag-merke ${f === "1T" ? "t1" : f === "R1" ? "r1" : ""}">${esc(f)}</span>`).join("")}</span>`;

  /** Kompetansemål og lenker til ressursene, til bunnen av en åpen blokk. */
  function omType(type) {
    const maal = maalFor(type), ids = ressurserFor(type);
    if (!maal.length && !ids.length) return "";
    return `<details class="gen-maal"><summary>Kompetansemål og ressurser</summary>`
      + (maal.length ? `<ul>${maal.map((m) => `<li><span class="maal-nr">${esc(m.fag)}, mål ${m.nr}</span> «${esc(m.tekst)}»</li>`).join("")}</ul>`
        + `<p class="maal-kilde">Sitert fra læreplanene til Utdanningsdirektoratet. Koblingen til målene er lærerens egen vurdering.</p>` : "")
      + (ids.length ? `<p>${ids.map((id) => { const r = katalog.ressurser[id]; return `${esc(TYPENAVN[r.type] || "Ressurs")}: <a href="${esc(r.ut)}">${esc(r.tittel)}</a>`; }).join("<br>")}</p>` : "")
      + `</details>`;
  }

  /** Typene for faget, og knapper for temaene de hører til. Typelista viser bare valgt tema. */
  function visTyper() {
    for (const k of rot.querySelectorAll("[data-fagfilter]")) k.setAttribute("aria-pressed", String(k.dataset.fagfilter === fag));
    const forFag = TYPER.filter((t) => !fag || t.fag.includes(fag));
    const temaer = (katalog.temaer || []).map((t) => t.id).filter((id) => forFag.some((t) => t.tema[0] === id));
    if (!temaer.includes(tema)) tema = temaer[0] || "";
    $("gen-temavalg").innerHTML = temaer.map((id) => `<button type="button" class="filter-knapp" data-temafilter="${esc(id)}" aria-pressed="${id === tema}">${esc(temanavn[id] || id)}</button>`).join("");
    const synlige = forFag.filter((t) => t.tema[0] === tema);
    $("gen-typer").innerHTML = synlige.map((t) =>
      `<li><button type="button" class="gen-type" data-legg-til="${esc(t.id)}" aria-label="Legg til ${esc(t.tittel)}" title="${esc(t.beskrivelse)}">`
      + `<span class="gen-pluss" aria-hidden="true">+</span><span class="gen-type-navn">${esc(t.tittel)}</span>${fagMerker(t.fag)}</button></li>`).join("")
      || `<li class="merknad">Ingen oppgavetyper for ${esc(fag)} ennå.</li>`;
  }

  rot.addEventListener("click", (e) => {
    const f = e.target.closest("[data-fagfilter]");
    if (f) { fag = f.dataset.fagfilter; visTyper(); return; }
    const t = e.target.closest("[data-temafilter]");
    if (t) { tema = t.dataset.temafilter; lagre("oppgavegenerator-tema", tema); visTyper(); return; }
    const ny = e.target.closest("[data-legg-til]");
    if (ny) {
      if (oppsett.blokker.length >= MAKS_BLOKKER) { annonser(`Heftet kan ha høyst ${MAKS_BLOKKER} blokker.`, 50); return; }
      const type = finnType(ny.dataset.leggTil);
      const b = nyBlokk(type, fag);
      oppsett.blokker.push(b);
      // Bare den nye blokken er åpen, så innstillingene står rett under typelista
      apne.clear();
      apne.add(b);
      visBlokker({ blokk: oppsett.blokker.length - 1, knapp: "tittel" });
      oppdater();
      annonser(`La til ${type.tittel}. Heftet har nå ${oppsett.blokker.length} ${oppsett.blokker.length === 1 ? "blokk" : "blokker"}.`, 50);
    }
  });

  // ---------------------------------------------------------------- blokkene i heftet
  /** Kort sammendrag av en blokk: «6 oppgaver · Polynomer, Kjerneregelen». */
  function sammendrag(b) {
    const type = finnType(b.type);
    const valgt = (type.innstillinger || []).filter((d) => d.type === "flervalg")
      .flatMap((d) => d.valg.filter((v) => b.innst[d.id].includes(v.verdi)).map((v) => v.tekst));
    return `${b.antall} ${b.antall === 1 ? "oppgave" : "oppgaver"}${valgt.length ? " · " + valgt.join(", ") : ""}`;
  }

  const IKON = {
    nye: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6"/>',
    opp: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    ned: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    fjern: '<path d="M6 6l12 12M18 6L6 18"/>',
  };
  const ikonknapp = (h, tekst, av = false) => `<button type="button" class="gen-ikon" data-handling="${h}" aria-label="${esc(tekst)}" title="${esc(tekst)}"${av ? " disabled" : ""}>`
    + `<svg viewBox="0 0 24 24" aria-hidden="true">${IKON[h]}</svg></button>`;

  function visBlokker(fokus = null) {
    const liste = $("gen-blokker");
    liste.innerHTML = "";
    $("gen-blokker-tom").hidden = oppsett.blokker.length > 0;
    for (const b of [...apne]) if (!oppsett.blokker.includes(b)) apne.delete(b);
    oppsett.blokker.forEach((b, i) => {
      const type = finnType(b.type);
      const t = esc(type.tittel);
      const apen = apne.has(b);
      const kropp = `gen-b${++teller}`;
      const li = document.createElement("li");
      li.className = "gen-blokk" + (apen ? " apen" : "");
      li.innerHTML = `<div class="gen-blokk-topp">`
        + `<button type="button" class="gen-blokk-tittel" data-handling="tittel" aria-expanded="${apen}" aria-controls="${kropp}">`
        + `<span class="gen-pil" aria-hidden="true"></span><span class="gen-blokk-navn"><span class="gen-blokk-nr">${i + 1}</span> ${t}</span>`
        + `<span class="gen-blokk-sammendrag">${esc(sammendrag(b))}</span></button>`
        + `<div class="gen-antall" role="group" aria-label="Antall oppgaver i ${t}">`
        + `<button type="button" class="gen-ikon" data-handling="faerre" aria-label="Færre oppgaver i ${t}" title="Færre">−</button>`
        + `<input type="number" min="1" max="${MAKS_ANTALL}" step="1" value="${b.antall}" inputmode="numeric" aria-label="Antall oppgaver i ${t}">`
        + `<button type="button" class="gen-ikon" data-handling="flere" aria-label="Flere oppgaver i ${t}" title="Flere">+</button></div>`
        + `<div class="gen-ikoner">${ikonknapp("nye", `Nye tall i ${type.tittel}`)}${ikonknapp("opp", `Flytt ${type.tittel} opp`, i === 0)}`
        + `${ikonknapp("ned", `Flytt ${type.tittel} ned`, i === oppsett.blokker.length - 1)}${ikonknapp("fjern", `Fjern ${type.tittel}`)}</div>`
        + `</div><div class="gen-blokk-felt" id="${kropp}"${apen ? "" : " hidden"}></div>`;
      const felt = li.querySelector(".gen-blokk-felt");
      const sum = li.querySelector(".gen-blokk-sammendrag");
      const antall = li.querySelector(".gen-antall input");
      const endret = () => { sum.textContent = sammendrag(b); oppdater(); };
      const settAntall = (n) => { b.antall = Math.min(MAKS_ANTALL, Math.max(1, n)); antall.value = b.antall; endret(); };
      antall.addEventListener("input", () => {
        const n = Math.round(Number(antall.value));
        if (n >= 1 && n <= MAKS_ANTALL) { b.antall = n; endret(); }
      });
      antall.addEventListener("change", () => settAntall(Math.round(Number(antall.value)) || b.antall));
      for (const def of type.innstillinger || []) {
        felt.appendChild(kontroll(def, b.innst[def.id], (v) => { b.innst[def.id] = v; endret(); }, type.tittel));
      }
      if (type.felles || type.samles) {
        felt.appendChild(kontroll({ type: "avpaa", tittel: "Som deloppgaver a), b), c) …" }, b.samlet, (v) => { b.samlet = v; endret(); }));
      }
      felt.insertAdjacentHTML("beforeend", omType(type));
      li.querySelector(".gen-blokk-topp").addEventListener("click", (e) => {
        const h = e.target.closest("[data-handling]")?.dataset.handling;
        if (!h) return;
        const n = oppsett.blokker.indexOf(b);
        if (h === "tittel") {
          const ny = !apne.has(b);
          if (ny) apne.add(b); else apne.delete(b);
          li.classList.toggle("apen", ny);
          felt.hidden = !ny;
          e.target.closest("button").setAttribute("aria-expanded", String(ny));
          return;
        }
        if (h === "faerre" || h === "flere") { settAntall(b.antall + (h === "flere" ? 1 : -1)); return; }
        if (h === "nye") { b.fro = nyttFro(); oppdater(); annonser(`Nye tall i ${type.tittel}.`, 50); return; }
        if (h === "fjern") {
          oppsett.blokker.splice(n, 1);
          visBlokker(oppsett.blokker.length ? { blokk: Math.min(n, oppsett.blokker.length - 1), knapp: "tittel" } : "typer");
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
    // Behold fokus etter at lista er tegnet på nytt
    if (fokus === "typer") $("gen-typer-tittel").focus();
    else if (fokus && typeof fokus === "object") {
      const li = liste.children[fokus.blokk];
      const knapp = li?.querySelector(`[data-handling="${fokus.knapp}"]`);
      const mal = knapp && !knapp.disabled ? knapp : li?.querySelector('[data-handling="tittel"]');
      mal?.focus({ preventScroll: true });
      li?.scrollIntoView({ block: "nearest" });
    }
  }

  // ---------------------------------------------------------------- utforming
  function visUtforming() {
    const velger = $("gen-visning");
    velger.innerHTML = Object.values(VISNINGER).map((v) => `<option value="${v.id}"${v.id === oppsett.visning ? " selected" : ""}>${esc(v.tittel)}</option>`).join("");
    const vis = VISNINGER[oppsett.visning];
    velger.title = vis.beskrivelse;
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
    const tom = !oppsett.blokker.length;
    $("gen-ark").classList.toggle("tom", tom);
    $("gen-skriv-ut").disabled = tom;
    $("gen-kopier").disabled = tom;
    $("gen-status").textContent = tom ? "" : `${antall} ${antall === 1 ? "oppgave" : "oppgaver"}`;
    const kode = tilLenke(oppsett);
    const p = new URLSearchParams(location.search);
    p.delete("type");
    if (tom) p.delete("h"); else p.set("h", kode);
    const q = p.toString();
    history.replaceState(null, "", location.pathname + (q ? "?" + q : "") + location.hash);
    lagre(LAGRING, kode);
    // Lenke til sprintøkten med de samme ferdighetene og tiden fra sprintarket
    const sprint = $("gen-sprint");
    sprint.href = sprint.getAttribute("href").split("?")[0] + (tom ? "" : `?h=${kode}&min=${valgFor("sprint").minutter}`);
    sprint.toggleAttribute("aria-disabled", tom);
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
  const flere = $("gen-flere");
  flere.addEventListener("click", () => {
    const apen = flere.getAttribute("aria-expanded") !== "true";
    flere.setAttribute("aria-expanded", String(apen));
    $("gen-flere-valg").hidden = !apen;
  });

  visTyper();
  visBlokker();
  visUtforming();
  tegn();

  // For testene
  window.mattelabOppgavegenerator = { TYPER, VISNINGER, lagHefte, rensOppsett, tilLenke, fraLenke, tilHtml, oppsett: () => oppsett };
}
