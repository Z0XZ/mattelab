// mattelab.no – den felles topplisten for klassekamp (toppliste.html). ?liste=1t-algebra velger listen.
// «Dine resultater» viser radene som er lagt til fra denne nettleseren (spiller-id-ene fra kamp.js), og eleven kan fjerne dem.

import { klar, rpc } from "./klassekamp/api.js";
import { listeTittel } from "./klassekamp/felles.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

if ($("tl")) {
  const katalog = JSON.parse($("katalog")?.textContent || "{}");
  const valgt = new URLSearchParams(location.search).get("liste") || "";
  const dato = (d) => new Date(d).toLocaleDateString("nb-NO", { day: "numeric", month: "short", year: "numeric" });

  async function visListe() {
    const liste = $("tl-liste").value;
    if (!liste) return;
    const p = new URLSearchParams(location.search); p.set("liste", liste);
    history.replaceState(null, "", "?" + p.toString());
    try {
      const r = await rpc("ml_kk_toppliste", { p_liste: liste, p_dager: $("tl-periode").value ? Number($("tl-periode").value) : null });
      $("tl-rader").innerHTML = r.rader.map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.navn)}</td><td>${esc(x.skole)}</td><td>${x.poeng}</td><td>${x.riktige} av ${x.antall}</td><td>${esc(dato(x.dato))}</td></tr>`).join("");
      $("tl-tabell").hidden = !r.rader.length;
      $("tl-melding").textContent = r.rader.length ? "" : "Ingen resultater i denne perioden ennå.";
    } catch (e) {
      $("tl-melding").textContent = e.message;
    }
  }

  async function start() {
    if (!klar) { $("tl-melding").textContent = "Klassekampen er ikke satt opp ennå."; return; }
    try {
      const lister = await rpc("ml_kk_lister", {});
      const alle = lister.map((l) => l.liste);
      if (valgt && !alle.includes(valgt) && /^[a-z0-9-]{1,40}$/.test(valgt)) alle.unshift(valgt);
      if (!alle.length) { $("tl-melding").textContent = "Ingen har lagt seg på topplisten ennå. Start en standardkamp under Klassekamp."; return; }
      $("tl-liste").innerHTML = alle.map((l) => `<option value="${esc(l)}"${l === valgt ? " selected" : ""}>${esc(listeTittel(l, katalog.temaer))}</option>`).join("");
      visListe();
    } catch (e) {
      $("tl-melding").textContent = e.message;
    }
    visMine();
  }
  /** Spiller-id-ene i denne nettleseren: én per kamp eleven har vært med i (kamp.js). */
  function mineId() {
    const ut = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const n = localStorage.key(i);
        if (n && n.startsWith("mattelab.klassekamp-spiller-")) { const v = localStorage.getItem(n); if (/^[0-9a-f-]{36}$/i.test(v)) ut.push(v); }
      }
    } catch (e) { /* privat modus */ }
    return [...new Set(ut)].slice(-50);
  }
  let mine = [];
  async function visMine() {
    const id = mineId();
    if (!id.length) { $("tl-mine").hidden = true; return; }
    try { mine = await rpc("ml_kk_mine", { p_spillere: id }); } catch (e) { mine = []; }
    $("tl-mine").hidden = !mine.length;
    $("tl-mine-liste").innerHTML = mine.map((x, i) => `<li>${esc(x.navn)}, ${esc(listeTittel(x.liste, katalog.temaer))}, ${x.poeng} poeng, ${esc(dato(x.dato))} <button type="button" class="knapp lys liten" data-fjern="${i}">Fjern</button></li>`).join("");
  }
  $("tl-mine-liste").addEventListener("click", async (e) => {
    const k = e.target.closest("[data-fjern]");
    if (!k) return;
    const x = mine[Number(k.dataset.fjern)];
    if (!x || !confirm(`Fjerne «${x.navn}» med ${x.poeng} poeng fra topplisten? Resultatet slettes helt.`)) return;
    // Raden hører til én av spiller-id-ene i nettleseren: prøv dem til en passer
    let ok = false;
    for (const s of mineId()) { try { await rpc("ml_kk_fjern_meg", { p_spiller: s, p_id: x.id }); ok = true; break; } catch (e) { /* ikke denne */ } }
    $("tl-mine-melding").textContent = ok ? "Resultatet er fjernet." : "Fikk ikke fjernet resultatet. Prøv igjen.";
    await visMine(); visListe();
  });
  $("tl-liste").addEventListener("change", visListe);
  $("tl-periode").addEventListener("change", visListe);
  start();
}
