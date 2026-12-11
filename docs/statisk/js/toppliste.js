// mattelab.no – den felles topplisten for klassekamp (toppliste.html). ?liste=1t-algebra velger listen.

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
  }
  $("tl-liste").addEventListener("change", visListe);
  $("tl-periode").addEventListener("change", visListe);
  start();
}
