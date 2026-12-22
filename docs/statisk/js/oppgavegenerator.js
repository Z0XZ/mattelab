// mattelab.no – siden for oppgavegeneratoren.
//
// Valgene står til venstre og arket til høyre. På smale skjermer er de to faner (data-vis på #gen).
//   Velg oppgaver: et tema åpner lista over oppgavetypene, med avkrysning og «Velg alle».
//   Settet: én kort rad per oppgavetype med antall, nye tall og fjern. Resten ligger under «Tilpass».
//   Hva vil du lage?: type ark (arbeidsark, exit-lapper, sprintark, flervalg, finn feilen, kartlegging), tittel og valg.
//   Over arket: utskrift av oppgaver og fasit, og «Del med elevene» med lenke og QR-kode (oppgavesett.html).
// Oppgavene vises bare på arket. «Vis svarene her» viser svaret under hver oppgave, bare på skjermen.
//
// Spill og aktiviteter (tarsia, domino, bingo …) lages på aktivitetssiden (aktivitet.js), der læreren
// velger aktiviteten først. Gamle lenker hit med en aktivitet sendes videre dit.
//
// Hele oppsettet står i adressefeltet (?h=…), så en lenke gir nøyaktig det samme settet igjen.
// Siste oppsett huskes også i nettleseren. PDF lages med «Skriv ut» → «Lagre som PDF».
//
// Motoren ligger i oppgavegenerator/hefte.js, oppgavetypene i oppgavegenerator/typer.js,
// visningene i oppgavegenerator/visninger.js og figurene i oppgavegenerator/figurer.js.

import { annonser, gjeldendeFag, lagre, hent } from "./felles.js";
import { TYPER, finnType, nyBlokk, rensOppsett, rensInnst, tomtOppsett, lagHefte, tilLenke, fraLenke, tilKortLenke, nyttFro, MAKS_ANTALL, MAKS_BLOKKER } from "./oppgavegenerator/hefte.js";
import { VISNINGER, tilHtml } from "./oppgavegenerator/visninger.js";
import { tegnFigur } from "./oppgavegenerator/figurer.js";
import { sjekk } from "./sprint/retting.js";
import { kontroll } from "./oppgavegenerator/skjema.js";
import { maalForType, ressurserForType } from "./oppgavegenerator/katalog.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const LAGRING = "oppgavegenerator";
// Ferdige oppstillinger (?oppsett=klar-for-r1): et sett med valgt visning og valg, til lenker fra «Til læreren»
const FERDIGE = {
  "klar-for-r1": {
    tittel: "Klar for R1", ingress: "Kartlegging av 1T ved starten av R1.", visning: "kartlegging", fag: "1T",
    valg: { kartlegging: { lengde: "lang", fag: "1T" } },
    typer: ["kvadratsetningene", "faktorisering", "potensregler", "rasjonale-uttrykk", "polynomdivisjon", "fullfor-kvadratet",
      "lineaere-likninger", "andregradslikninger", "likningssett", "andregradsulikheter", "stigningstall", "andregradsfunksjoner",
      "rasjonale-funksjoner", "grafer", "vekstgraf", "vekstfart", "tangentlikning", "derivasjonsregler", "ekstremalpunkter", "derivertgraf"],
  },
};
const TYPENAVN = { ovelse: "Øving", utforsker: "Utforsker", opplegg: "Undervisningsopplegg", kortsett: "Kortsett", tavle: "Tavleoppgaver" };

const rot = $("gen");
if (rot) {
  const katalog = JSON.parse($("katalog")?.textContent || "{}");
  let oppsett = lesStart();
  let fag = gjeldendeFag() || "";
  const temanavn = Object.fromEntries((katalog.temaer || []).map((t) => [t.id, t.navn]));
  let teller = 0; // unike id-er til skjemafeltene
  const apne = new Set(); // blokkene der «Tilpass» er åpen

  // ---------------------------------------------------------------- start
  function lesStart() {
    const p = new URLSearchParams(location.search);
    if (p.get("h")) {
      const raa = fraLenke(p.get("h"));
      if (raa) {
        const o = rensOppsett(raa, VISNINGER);
        // En gammel lenke til et spill: send den videre til aktivitetssiden med det samme settet
        if (VISNINGER[o.visning].gruppe !== "ark") { location.replace(new URL("aktivitet.html", location.href).pathname + location.search); return o; }
        return o;
      }
    }
    // ?oppsett=klar-for-r1: en ferdig oppstilling
    const ferdig = FERDIGE[p.get("oppsett")];
    if (ferdig) {
      const ny = { ...tomtOppsett(), tittel: ferdig.tittel, ingress: ferdig.ingress, visning: ferdig.visning, valg: ferdig.valg };
      for (const id of ferdig.typer.slice(0, MAKS_BLOKKER)) { const t = finnType(id); if (t) ny.blokker.push(nyBlokk(t, ferdig.fag)); }
      return rensOppsett(ny, VISNINGER);
    }
    // ?tema=algebra (fra temasidene): et nytt sett med alle oppgavetypene i temaet for faget
    const tema = (katalog.temaer || []).find((t) => t.id === p.get("tema"));
    if (tema) {
      const f = gjeldendeFag() || "";
      const ny = { ...tomtOppsett(), tittel: tema.navn };
      for (const t of TYPER.filter((x) => x.tema.includes(tema.id) && (!f || x.fag.includes(f))).slice(0, MAKS_BLOKKER)) ny.blokker.push(nyBlokk(t, f));
      return ny;
    }
    const lagret = fraLenke(hent(LAGRING, "") || "");
    const start = lagret ? rensOppsett(lagret, VISNINGER) : tomtOppsett();
    if (VISNINGER[start.visning].gruppe !== "ark") start.visning = "arbeidsark";
    const type = finnType(p.get("type"));
    if (type && !start.blokker.some((b) => b.type === type.id)) start.blokker.push(nyBlokk(type, gjeldendeFag() || ""));
    // ?visning=finnfeilen (fra de ferdige «Finn feilen»-sidene): velg arket med en gang
    const v = p.get("visning");
    if (v && VISNINGER[v]?.gruppe === "ark") start.visning = v;
    return start;
  }

  const valgFor = (id) => rensInnst(VISNINGER[id], oppsett.valg[id] || {});

  // ---------------------------------------------------------------- kompetansemål til en type
  const ressurserFor = (type) => ressurserForType(katalog, type);
  const maalFor = (type) => maalForType(katalog, type);
  const fagMerker = (liste) => `<span class="fag-merker">${liste.map((f) => `<span class="fag-merke ${f === "1T" ? "t1" : f === "R1" ? "r1" : ""}">${esc(f)}</span>`).join("")}</span>`;
  function omType(type) {
    const maal = maalFor(type), ids = ressurserFor(type);
    if (!maal.length && !ids.length) return "";
    return `<details class="gen-maal"><summary>Kompetansemål og ressurser</summary>`
      + (maal.length ? `<ul>${maal.map((m) => `<li><span class="maal-nr">${esc(m.fag)}, mål ${m.nr}</span> «${esc(m.tekst)}»</li>`).join("")}</ul>`
        + `<p class="maal-kilde">Sitert fra læreplanene til Utdanningsdirektoratet. Koblingen til målene er lærerens egen vurdering.</p>` : "")
      + (ids.length ? `<p>${ids.map((id) => { const r = katalog.ressurser[id]; return `${esc(TYPENAVN[r.type] || "Ressurs")}: <a href="${esc(r.ut)}">${esc(r.tittel)}</a>`; }).join("<br>")}</p>` : "")
      + `</details>`;
  }

  // ---------------------------------------------------------------- 1 Velg oppgaver
  /** Temaet som er åpent under temaknappene, eller null. Ett om gangen, så lista er kort. */
  let apentTema = (katalog.temaer || []).find((t) => t.id === new URLSearchParams(location.search).get("tema"))?.id || null;
  const typerI = (tema) => TYPER.filter((t) => (!fag || t.fag.includes(fag)) && t.tema[0] === tema);
  const erValgt = (id) => oppsett.blokker.some((b) => b.type === id);

  /** Oppgavetypene per tema, med avkrysning. Bare det åpne temaet vises. */
  function visVelg() {
    const temaer = (katalog.temaer || []).filter((tm) => typerI(tm.id).length);
    if (!temaer.some((tm) => tm.id === apentTema)) apentTema = null;
    $("gen-velg").innerHTML = temaer.map((tm) => `<fieldset class="gen-tema" data-temaliste="${esc(tm.id)}"${tm.id === apentTema ? "" : " hidden"}><legend>${esc(tm.navn)}</legend>`
      + `<button type="button" class="gen-alle" data-alle="${esc(tm.id)}"></button><ul>`
      + typerI(tm.id).map((t) => `<li><label class="gen-valg" title="${esc(t.beskrivelse)}"><input type="checkbox" data-type="${esc(t.id)}">`
          + `<span class="gen-valg-navn">${esc(t.tittel)}</span>`
          + `<span class="gen-valg-info">${t.figurer ? '<span class="gen-merke-figur">figur</span>' : ""}${!fag && t.fag.length === 1 ? `<span class="fag-merke ${{ "1T": "t1", R1: "r1", GR: "gr" }[t.fag[0]] || ""}">${esc(t.fag[0])}</span>` : ""}</span></label></li>`).join("")
      + `</ul></fieldset>`).join("")
      || `<p class="merknad">Ingen oppgavetyper for ${esc(fag)} ennå.</p>`;
    $("gen-temaer").innerHTML = temaer.map((tm) => `<button type="button" class="akt-temaknapp" data-tema="${esc(tm.id)}" aria-expanded="false" aria-controls="gen-velg">${esc(tm.navn)} <span class="akt-antall"></span></button>`).join("");
    oppdaterValgte();
  }

  /** Avkrysningen, tellerne og «Velg alle» følger settet. Knappene tegnes ikke på nytt, så fokus blir stående. */
  function oppdaterValgte() {
    for (const k of $("gen-temaer").querySelectorAll("[data-tema]")) {
      const tt = typerI(k.dataset.tema), med = tt.filter((t) => erValgt(t.id)).length;
      k.setAttribute("aria-expanded", String(k.dataset.tema === apentTema));
      k.classList.toggle("gen-har", med > 0);
      k.querySelector(".akt-antall").textContent = med ? `${med}/${tt.length}` : String(tt.length);
      const alle = $("gen-velg").querySelector(`[data-alle="${k.dataset.tema}"]`);
      alle.textContent = med === tt.length ? "Fjern alle" : "Velg alle";
      alle.dataset.fjern = med === tt.length ? "1" : "";
    }
    for (const b of $("gen-velg").querySelectorAll("[data-type]")) b.checked = erValgt(b.dataset.type);
    visMaal();
  }

  /** Kompetansemålene for faget, med oppgavetypene som er koblet til hvert mål. */
  function visMaal() {
    const fagListe = Object.keys(katalog.maal || {}).filter((f) => !fag || f === fag);
    const valgte = new Set(oppsett.blokker.map((b) => b.type));
    $("gen-maalliste").innerHTML = fagListe.map((f) => `<h3 class="gen-maal-fag">${esc(f)}</h3><ol class="gen-maal-liste">`
      + katalog.maal[f].maal.map((tekst, i) => {
        const typer = TYPER.filter((t) => t.fag.includes(f) && maalFor(t).some((m) => m.fag === f && m.nr === i + 1));
        const nye = typer.filter((t) => !valgte.has(t.id));
        return `<li value="${i + 1}"><p class="gen-maal-tekst">«${esc(tekst)}»</p>`
          + (typer.length
            ? `<p class="gen-maal-typer">${typer.map((t) => `<span class="${valgte.has(t.id) ? "gen-maal-med" : ""}">${esc(t.tittel)}</span>`).join(", ")}</p>`
              + `<button type="button" class="knapp lys liten" data-maal="${esc(f)}:${i + 1}"${nye.length ? "" : " disabled"}>${nye.length ? `Legg til ${nye.length} ${nye.length === 1 ? "oppgavetype" : "oppgavetyper"}` : "Alle er med i settet"}</button>`
            : `<p class="merknad">Ingen oppgavetyper koblet til målet ennå.</p>`)
          + `</li>`;
      }).join("") + `</ol>`).join("");
  }
  $("gen-maalliste").addEventListener("click", (e) => {
    const k = e.target.closest("[data-maal]");
    if (!k) return;
    const [f, nr] = k.dataset.maal.split(":");
    const valgte = new Set(oppsett.blokker.map((b) => b.type));
    const nye = TYPER.filter((t) => t.fag.includes(f) && !valgte.has(t.id) && maalFor(t).some((m) => m.fag === f && m.nr === Number(nr)));
    const plass = MAKS_BLOKKER - oppsett.blokker.length;
    for (const t of nye.slice(0, plass)) oppsett.blokker.push(nyBlokk(t, fag || f));
    annonser(nye.length > plass ? `La til ${plass} oppgavetyper. Settet kan ha høyst ${MAKS_BLOKKER}.` : `La til ${nye.length} ${nye.length === 1 ? "oppgavetype" : "oppgavetyper"} for ${f}, mål ${nr}.`, 50);
    oppdaterValgte();
    visBlokker();
    oppdater();
  });

  document.addEventListener("mattelab:fag", (e) => { fag = e.detail || ""; visVelg(); });
  // Et tema åpner lista over oppgavetypene. Et nytt trykk lukker den.
  $("gen-temaer").addEventListener("click", (e) => {
    const k = e.target.closest("[data-tema]");
    if (!k) return;
    apentTema = apentTema === k.dataset.tema ? null : k.dataset.tema;
    for (const l of $("gen-velg").querySelectorAll("[data-temaliste]")) l.hidden = l.dataset.temaliste !== apentTema;
    oppdaterValgte();
  });
  // «Velg alle» og «Fjern alle» i temaet
  $("gen-velg").addEventListener("click", (e) => {
    const k = e.target.closest("[data-alle]");
    if (!k) return;
    const tt = typerI(k.dataset.alle), navn = temanavn[k.dataset.alle];
    if (k.dataset.fjern) {
      const ut = new Set(tt.map((t) => t.id));
      oppsett.blokker = oppsett.blokker.filter((b) => !ut.has(b.type));
      annonser(`Fjernet ${navn} fra settet.`, 50);
    } else {
      const mangler = tt.filter((t) => !erValgt(t.id)), nye = mangler.slice(0, MAKS_BLOKKER - oppsett.blokker.length);
      for (const t of nye) oppsett.blokker.push(nyBlokk(t, fag));
      annonser(nye.length < mangler.length ? `La til ${nye.length} oppgavetyper. Settet kan ha høyst ${MAKS_BLOKKER}.` : `La til ${nye.length} ${nye.length === 1 ? "oppgavetype" : "oppgavetyper"} fra ${navn}.`, 50);
    }
    oppdaterValgte();
    visBlokker();
    oppdater();
  });
  $("gen-velg").addEventListener("change", (e) => {
    const boks = e.target.closest("[data-type]");
    if (!boks) return;
    const type = finnType(boks.dataset.type);
    if (boks.checked) {
      if (oppsett.blokker.length >= MAKS_BLOKKER) { boks.checked = false; annonser(`Settet kan ha høyst ${MAKS_BLOKKER} oppgavetyper.`, 50); return; }
      oppsett.blokker.push(nyBlokk(type, fag));
      annonser(`La til ${type.tittel} i settet.`, 50);
    } else {
      oppsett.blokker = oppsett.blokker.filter((b) => b.type !== type.id);
      annonser(`Fjernet ${type.tittel} fra settet.`, 50);
    }
    oppdaterValgte();
    visBlokker();
    oppdater();
  });

  // ---------------------------------------------------------------- 2 Settet
  /** Kort sammendrag av innstillingene: «Polynomer, Kjerneregelen». */
  function sammendrag(b) {
    const type = finnType(b.type);
    const valgt = (type.innstillinger || []).filter((d) => d.type === "flervalg")
      .flatMap((d) => d.valg.filter((v) => b.innst[d.id].includes(v.verdi)).map((v) => v.tekst));
    return valgt.join(", ");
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
    const tom = !oppsett.blokker.length;
    $("gen-blokker-tom").hidden = !tom;
    $("gen-sett-innhold").hidden = tom;
    $("gen-steg3").classList.toggle("gen-av", tom);
    for (const b of [...apne]) if (!oppsett.blokker.includes(b)) apne.delete(b);
    oppsett.blokker.forEach((b, i) => {
      const type = finnType(b.type);
      const t = esc(type.tittel);
      const kropp = `gen-b${++teller}`;
      const li = document.createElement("li");
      li.className = "gen-blokk";
      li.innerHTML = `<div class="gen-blokk-topp">`
        + `<h3 class="gen-blokk-navn">${t}</h3>`
        + `<div class="gen-antall" role="group" aria-label="Antall oppgaver i ${t}">`
        + `<button type="button" class="gen-ikon" data-handling="faerre" aria-label="Færre oppgaver i ${t}" title="Færre">−</button>`
        + `<input type="number" min="1" max="${MAKS_ANTALL}" step="1" value="${b.antall}" inputmode="numeric" aria-label="Antall oppgaver i ${t}">`
        + `<button type="button" class="gen-ikon" data-handling="flere" aria-label="Flere oppgaver i ${t}" title="Flere">+</button></div>`
        + `<div class="gen-ikoner">${ikonknapp("nye", `Nye tall i ${type.tittel}`)}${ikonknapp("fjern", `Fjern ${type.tittel}`)}</div>`
        + `</div>`
        + `<details class="gen-tilpass"${apne.has(b) ? " open" : ""}><summary>Tilpass <span class="gen-blokk-sammendrag">${esc(sammendrag(b))}</span></summary><div class="gen-blokk-felt" id="${kropp}"></div></details>`;
      const felt = li.querySelector(".gen-blokk-felt");
      const sum = li.querySelector(".gen-blokk-sammendrag");
      const antall = li.querySelector(".gen-antall input");
      li.querySelector("details").addEventListener("toggle", (e) => { if (e.target.open) apne.add(b); else apne.delete(b); });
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
      if (oppsett.blokker.length > 1) {
        felt.insertAdjacentHTML("beforeend", `<div class="gen-flytt"><span>Rekkefølge</span>${ikonknapp("opp", `Flytt ${type.tittel} opp`, i === 0)}${ikonknapp("ned", `Flytt ${type.tittel} ned`, i === oppsett.blokker.length - 1)}</div>`);
      }
      felt.insertAdjacentHTML("beforeend", omType(type));
      // Oppgavene som hører til raden, merkes på arket når du peker på raden eller bruker den
      const pek = (pa) => { for (const o of $("gen-ark").querySelectorAll(`[data-blokk="${oppsett.blokker.indexOf(b)}"]`)) o.classList.toggle("gen-peker", pa); };
      li.addEventListener("pointerenter", () => pek(true));
      li.addEventListener("pointerleave", () => pek(false));
      li.addEventListener("click", (e) => {
        const h = e.target.closest("[data-handling]")?.dataset.handling;
        if (!h) return;
        const n = oppsett.blokker.indexOf(b);
        if (h === "faerre" || h === "flere") { settAntall(b.antall + (h === "flere" ? 1 : -1)); return; }
        if (h === "nye") { b.fro = nyttFro(); oppdater(); annonser(`Nye tall i ${type.tittel}.`, 50); return; }
        if (h === "fjern") {
          oppsett.blokker.splice(n, 1);
          visBlokker(oppsett.blokker.length ? { blokk: Math.min(n, oppsett.blokker.length - 1), knapp: "fjern" } : "velg");
          oppdaterValgte();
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
    if (fokus === "velg") $("gen-s1").focus?.();
    else if (fokus && typeof fokus === "object") {
      const li = liste.children[fokus.blokk];
      const knapp = li?.querySelector(`[data-handling="${fokus.knapp}"]`);
      (knapp && !knapp.disabled ? knapp : li?.querySelector("summary"))?.focus({ preventScroll: true });
      li?.scrollIntoView({ block: "nearest" });
    }
  }

  $("gen-nye-alle").addEventListener("click", () => {
    for (const b of oppsett.blokker) b.fro = nyttFro();
    oppdater();
    annonser("Nye tall i alle oppgavetypene.", 50);
  });
  $("gen-tom").addEventListener("click", () => {
    if (oppsett.blokker.length && !confirm("Fjerne alle oppgavene fra settet?")) return;
    const { tittel, ingress, visning, valg } = oppsett;
    oppsett = { ...tomtOppsett(), tittel, ingress, visning, valg };
    visBlokker("velg");
    oppdaterValgte();
    oppdater();
  });

  // ---------------------------------------------------------------- 3 Bruk settet
  /** Kortene med arkene. Tegnes én gang, så fokus blir stående når læreren bytter. */
  const ARK = Object.values(VISNINGER).filter((v) => v.gruppe === "ark");
  function visArkkort() {
    const kort = (v) => `<label class="gen-arkkort" title="${esc(v.kort || "")}"><input type="radio" name="gen-visning" value="${esc(v.id)}"${v.id === oppsett.visning ? " checked" : ""}>`
      + `<span class="gen-arkkort-navn">${esc(v.tittel)}</span></label>`;
    $("gen-visning").innerHTML = `<div class="gen-arkkortene">${ARK.map(kort).join("")}</div>`;
  }

  /**
   * Skjul kortene for spill som ikke kan lages med oppgavene i settet, selv i den minste størrelsen.
   * Er det valgte kortet skjult, byttes det til arbeidsark. Gir true når visningen ble byttet.
   */
  let sisteMulig = "";
  function visMulige() {
    const nokkel = JSON.stringify(oppsett.blokker);
    if (nokkel === sisteMulig) return false;
    sisteMulig = nokkel;
    const skjulte = [];
    for (const v of ARK) {
      let ok = true;
      if (v.mulig && oppsett.blokker.length) { try { ok = v.mulig(oppsett); } catch (e) { ok = false; } }
      const kort = document.querySelector(`.gen-arkkort:has(input[value="${v.id}"])`);
      if (kort) kort.hidden = !ok;
      if (!ok) skjulte.push(v.tittel);
    }
    const p = $("gen-skjulte");
    p.hidden = !skjulte.length;
    const diagnose = skjulte.some((t) => t === VISNINGER.flervalg.tittel || t === VISNINGER.finnfeilen.tittel);
    const kart = skjulte.includes(VISNINGER.kartlegging.tittel);
    p.textContent = skjulte.length
      ? `Ikke vist nå: ${liste(skjulte)}. Settet har for få oppgaver som passer.`
        + (diagnose ? " Flervalg og «Finn feilen» trenger oppgavetyper med typiske feil." : "")
        + (kart ? " Kartleggingen trenger oppgavetyper som rettes automatisk, for eksempel likninger, faktorisering eller stigningstall." : "")
        + " Legg til flere oppgavetyper, så kommer de tilbake."
      : "";
    if (skjulte.includes(VISNINGER[oppsett.visning].tittel)) {
      const fra = VISNINGER[oppsett.visning].tittel;
      oppsett.visning = "arbeidsark";
      document.querySelector('.gen-arkkort input[value="arbeidsark"]').checked = true;
      visUtforming();
      annonser(`${fra} kan ikke lages med disse oppgavene. Arbeidsark er valgt i stedet.`, 50);
      return true;
    }
    return false;
  }
  const liste = (l) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} og ${l[l.length - 1]}`);

  function visUtforming() {
    const vis = VISNINGER[oppsett.visning];
    $("gen-valgt-navn").textContent = vis.tittel;
    $("gen-valgt-tekst").textContent = vis.beskrivelse;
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
  $("gen-visning").addEventListener("change", (e) => {
    if (e.target.name !== "gen-visning") return;
    oppsett.visning = e.target.value;
    visUtforming();
    // En kartlegging deles med en lenke, ikke på papir
    if (oppsett.visning === "kartlegging") visDel(true);
    oppdater();
    annonser(`${VISNINGER[oppsett.visning].tittel} er valgt.`, 50);
  });
  $("gen-elev-losning").checked = hent("oppgavegenerator-losning", "1") !== "0";
  $("gen-elev-losning").addEventListener("change", (e) => { lagre("oppgavegenerator-losning", e.target.checked ? "1" : "0"); oppdater(); });

  // Svarene under hver oppgave, bare på skjermen
  $("gen-vis-svar").checked = hent("oppgavegenerator-svar", "") === "1";
  $("gen-vis-svar").addEventListener("change", (e) => { lagre("oppgavegenerator-svar", e.target.checked ? "1" : "0"); oppdater(); });
  function visDel(apen) {
    $("gen-del").hidden = !apen;
    $("gen-delknapp").setAttribute("aria-expanded", String(apen));
  }
  $("gen-delknapp").addEventListener("click", () => visDel($("gen-del").hidden));
  // På smale skjermer vises enten valgene eller arket
  function visFane(fane) {
    rot.dataset.vis = fane;
    for (const k of rot.querySelectorAll("[data-fane]")) k.setAttribute("aria-pressed", String(k.dataset.fane === fane));
  }
  rot.querySelector(".gen-faner").addEventListener("click", (e) => {
    const k = e.target.closest("[data-fane]");
    if (!k) return;
    visFane(k.dataset.fane);
    if (rot.getBoundingClientRect().top < 0) rot.scrollIntoView({ block: "start" });
  });

  // ---------------------------------------------------------------- tegning, lenker og QR-kode
  let ventende = 0;
  function oppdater() {
    cancelAnimationFrame(ventende);
    ventende = requestAnimationFrame(tegn);
  }

  /**
   * Lenken til elevsiden, alltid til mattelab.no når siden kjøres lokalt. Elevene trenger bare
   * oppgavene, tittelen og teksten under, ikke valgene for arkene. Lenken pakkes for å bli kortere.
   */
  async function elevLenke() {
    const { v, tittel, ingress, blokker } = oppsett;
    // Kartleggingen trenger lengden og faget, men bare når de ikke er standard, så eldre lenker (og kodene) er de samme
    const kv = valgFor("kartlegging"), kvEgne = Object.fromEntries(VISNINGER.kartlegging.innstillinger.filter((d) => kv[d.id] !== d.standard).map((d) => [d.id, kv[d.id]]));
    const valg = oppsett.visning === "kartlegging" && Object.keys(kvEgne).length ? { valg: { kartlegging: kvEgne } } : {};
    const kode = await tilKortLenke({ v, tittel, ingress, blokker, ...valg });
    const varianter = oppsett.visning === "arbeidsark" ? valgFor("arbeidsark").varianter : 1;
    const q = `?h=${kode}${$("gen-elev-losning").checked ? "" : "&l=0"}${varianter > 1 ? `&v=${varianter}` : ""}`;
    // Kartleggingen har sin egen elevside
    const side = oppsett.visning === "kartlegging" ? "kartlegging.html" : "oppgavesett.html";
    const u = new URL(side + q, location.href);
    const lokal = u.protocol === "file:" || /^(localhost|127\.)/.test(u.hostname);
    return { lokal: u.href, del: lokal ? `https://mattelab.no/${side}` + q : u.href, q };
  }

  let qrLastet = null;
  /** Last QR-biblioteket (qrcode-generator, MIT-lisens) første gang det trengs. */
  function lastQR() {
    if (window.qrcode) return Promise.resolve();
    return (qrLastet ||= new Promise((ok, feil) => {
      const s = document.createElement("script");
      s.src = new URL("../lib/qrcode/qrcode.js", import.meta.url).href;
      s.onload = ok; s.onerror = () => feil(new Error("Fikk ikke lastet QR-koden."));
      document.head.append(s);
    }));
  }
  function qrSvg(tekst) {
    const qr = window.qrcode;
    qr.stringToBytes = qr.stringToBytesFuncs["UTF-8"];
    const q = qr(0, "M");
    q.addData(tekst); q.make();
    const n = q.getModuleCount(), m = 4;
    let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
    return `<svg viewBox="0 0 ${n + 2 * m} ${n + 2 * m}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
  }
  let sisteQR = "";
  async function visQR(tekst) {
    if (tekst === sisteQR) return;
    sisteQR = tekst;
    try { await lastQR(); if (sisteQR === tekst) $("gen-qr").innerHTML = qrSvg(tekst); }
    catch (e) { $("gen-qr").textContent = ""; }
  }

  function tegn() {
    const tom = !oppsett.blokker.length;
    const hefte = tom ? null : lagHefte(oppsett, 0);
    $("gen-status").textContent = tom ? "" : `${hefte.antall} ${hefte.antall === 1 ? "oppgave" : "oppgaver"} fra ${oppsett.blokker.length} ${oppsett.blokker.length === 1 ? "oppgavetype" : "oppgavetyper"}`;

    $("gen-fane-antall").textContent = tom ? "" : `(${hefte.antall})`;

    visMulige();
    const vis = VISNINGER[oppsett.visning];
    const valg = valgFor(vis.id);
    $("gen-ark").innerHTML = vis.vis({ oppsett, valg, lag: (variant) => lagHefte(oppsett, variant), svar: $("gen-vis-svar").checked });
    $("gen-svar-felt").hidden = tom || vis.id !== "arbeidsark";
    $("gen-ark").classList.toggle("tom", tom);
    const harFasit = !!$("gen-ark").querySelector(".ark-fasit");
    // Uten et ark (for få oppgaver i denne størrelsen) blir utskriften blank. Da kan den ikke skrives ut.
    const harArk = !!$("gen-ark").querySelector(".ark");
    for (const id of ["gen-skriv-oppg", "gen-skriv-alt"]) $(id).disabled = tom || !harArk;
    $("gen-kopier-elev").disabled = tom;
    $("gen-skriv-fasit").disabled = tom || !harArk || !harFasit;
    const varsel = !tom && $("gen-ark").querySelector(".ark-varsel");
    $("gen-arkvarsel").hidden = !varsel;
    $("gen-arkvarsel").textContent = varsel ? varsel.textContent.replace(/\.(?=\S)/g, ". ") : "";
    $("gen-skriv-fasit").textContent = vis.id === "arbeidsark" && valg.fasit === "losning" ? "Skriv ut løsningsforslaget" : "Skriv ut fasiten";

    const kode = tilLenke(oppsett);
    const p = new URLSearchParams(location.search);
    for (const n of ["type", "tema", "visning", "oppsett"]) p.delete(n);
    if (tom) p.delete("h"); else p.set("h", kode);
    const q = p.toString();
    history.replaceState(null, "", location.pathname + (q ? "?" + q : "") + location.hash);
    lagre(LAGRING, kode);

    // Lenke til elevene og til sprintøkten
    oppdaterElevLenke(tom);
    const sprint = $("gen-sprint");
    sprint.href = sprint.getAttribute("href").split("?")[0] + (tom ? "" : `?h=${kode}&min=${valgFor("sprint").minutter}`);
    sprint.toggleAttribute("aria-disabled", tom);
    // Samme oppgaver som spill eller aktivitet
    const akt = $("gen-aktivitet");
    akt.href = akt.getAttribute("href").split("?")[0] + (tom ? "" : `?h=${tilLenke({ ...oppsett, visning: "tarsia" })}`);
    // Klassekamp med de samme oppgavene (flervalg med typiske feil, på mobilen)
    const kk = $("gen-klassekamp");
    kk.href = kk.getAttribute("href").split("?")[0] + (tom ? "" : `?h=${kode}`);
    kk.toggleAttribute("aria-disabled", tom);
    // Arbeidsark, flervalg og finn feilen kan vises på storskjermen
    const tavle = $("gen-tavle");
    tavle.hidden = !vis.tavle;
    tavle.href = tavle.getAttribute("href").split("?")[0] + (tom ? "" : `?h=${kode}`);
    tavle.toggleAttribute("aria-disabled", tom);
  }

  let elevNr = 0, sisteElev = "";
  async function oppdaterElevLenke(tom) {
    const a = $("gen-elevlenke"), nr = ++elevNr;
    if (tom) { a.removeAttribute("href"); a.textContent = "Legg til oppgaver først."; $("gen-qr").innerHTML = ""; sisteQR = ""; sisteElev = ""; $("gen-klasse").setAttribute("aria-disabled", "true"); return; }
    const l = await elevLenke();
    if (nr !== elevNr) return; // en nyere endring er på vei
    a.href = l.lokal;
    // Klasseoversikten bruker den samme lenken som elevene, så oppgavene og resultatkodene stemmer
    const k = $("gen-klasse");
    k.href = k.getAttribute("href").split("?")[0].replace(/(klasseoversikt|kartlegging-oversikt)\.html$/, oppsett.visning === "kartlegging" ? "kartlegging-oversikt.html" : "klasseoversikt.html") + l.q;
    k.removeAttribute("aria-disabled");
    a.textContent = l.del.replace(/^https?:\/\//, "");
    sisteElev = l.del;
    visQR(l.del);
  }

  // Utskrift: bare oppgavene, bare fasiten eller alt
  const sidetittel = document.title;
  function skriv(del) {
    document.body.dataset.skriv = del;
    tegn();
    window.print();
  }
  $("gen-skriv-oppg").addEventListener("click", () => skriv("oppgaver"));
  $("gen-skriv-fasit").addEventListener("click", () => skriv("fasit"));
  $("gen-skriv-alt").addEventListener("click", () => skriv("alt"));
  // Nettleseren bruker sidetittelen som filnavn for PDF-en
  addEventListener("beforeprint", () => {
    const del = document.body.dataset.skriv;
    document.title = (oppsett.tittel || "Oppgaver").trim() + (del === "fasit" ? " – fasit" : "");
  });
  addEventListener("afterprint", () => {
    document.title = sidetittel;
    delete document.body.dataset.skriv;
  });

  $("gen-kopier-elev").addEventListener("click", async () => {
    const status = $("gen-lenkestatus");
    try {
      await navigator.clipboard.writeText(sisteElev || (await elevLenke()).del);
      status.textContent = "Lenken er kopiert.";
    } catch (e) {
      status.textContent = "Kunne ikke kopiere. Marker lenken og kopier den.";
    }
  });

  visVelg();
  visBlokker();
  visArkkort();
  visUtforming();
  if (oppsett.visning === "kartlegging") visDel(true);
  tegn();

  // For testene
  window.mattelabOppgavegenerator = { TYPER, VISNINGER, lagHefte, rensOppsett, tilLenke, fraLenke, tilHtml, tegnFigur, sjekk, oppsett: () => oppsett };
}
