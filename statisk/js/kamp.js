// mattelab.no – klassekamp, elevsiden (kamp.html). Lærersiden er klassekamp.js.
//
// Eleven skriver koden fra tavla og et kallenavn. Siden spør serveren hvert sekund om hva som vises, og viser spørsmålet
// med knapper for alternativene. Fasiten kommer fra serveren først når læreren viser den.
// Spiller-id-en lagres i nettleseren per kode, så eleven er den samme spilleren hvis siden lastes på nytt.

import { lagre, hent } from "./felles.js";
import { tilHtml } from "./oppgavegenerator/tekst.js";
import { klar, rpc, hentHele } from "./klassekamp/api.js";
import { BOKSTAV, listeTittel } from "./klassekamp/felles.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const rot = $("kamp");
if (rot) {
  const katalog = JSON.parse($("katalog")?.textContent || "{}");
  let kode = "", spiller = "", stopp = () => {}, sist = "", var_med = false, nedtelling = 0, sender = false;
  const nyId = () => (crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)));

  $("kamp-ikke-klar").hidden = klar;
  $("kamp-bli-med").disabled = !klar;
  $("kamp-kode").value = (new URLSearchParams(location.search).get("k") || "").toUpperCase().slice(0, 5);
  $("kamp-navn").value = hent("klassekamp-navn", "") || "";
  $("kamp-kode").addEventListener("input", (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""); });

  function feil(tekst) { $("kamp-feil").textContent = tekst; $("kamp-feil").hidden = !tekst; }

  $("kamp-skjema").addEventListener("submit", async (e) => {
    e.preventDefault();
    feil("");
    const k = $("kamp-kode").value.trim().toUpperCase(), navn = $("kamp-navn").value.trim();
    if (k.length !== 5) { feil("Koden har fem tegn. Den står på tavla."); $("kamp-kode").focus(); return; }
    if (!navn) { feil("Skriv et kallenavn."); $("kamp-navn").focus(); return; }
    const id = hent(`klassekamp-spiller-${k}`, "") || nyId();
    $("kamp-bli-med").disabled = true;
    try {
      const s = await rpc("ml_kk_bli_med", { p_kode: k, p_spiller: id, p_navn: navn });
      kode = k; spiller = id; var_med = true;
      lagre(`klassekamp-spiller-${k}`, id);
      lagre("klassekamp-navn", navn);
      $("kamp-inn").hidden = true;
      $("kamp-spill").hidden = false;
      tegn(s);
      stopp = hentHele(async () => tegn(await rpc("ml_kk_status", { p_kode: kode, p_spiller: spiller })), 1000);
    } catch (x) {
      feil(x.message);
    } finally {
      $("kamp-bli-med").disabled = false;
    }
  });

  /** Tegn det som vises nå. Innholdet tegnes bare på nytt når noe har endret seg, så knappene blir stående. */
  function tegn(s) {
    const t = s.tilstand, meg = s.meg;
    if (!meg) {
      if (var_med) { stopp(); vis("fjernet", `<p class="kamp-stor">Du er ikke med i kampen lenger.</p><p>Læreren har fjernet kallenavnet ditt. Spør læreren, eller bli med på nytt med et annet kallenavn.</p><p><a class="knapp" href="kamp.html?k=${esc(kode)}">Bli med på nytt</a></p>`); }
      return;
    }
    $("kamp-hvem").innerHTML = `<span>${esc(meg.navn)}</span><span>${meg.poeng} poeng</span>`;
    const nokkel = JSON.stringify([t.fase, t.spm, meg.valg, meg.poeng, meg.paListe]);
    if (nokkel === sist) return;
    sist = nokkel;
    clearInterval(nedtelling);
    if (t.fase === "venter") {
      vis("venter", `<p class="kamp-stor">Du er med!</p><p>Vent til læreren starter kampen. ${t.spillere > 1 ? `${t.spillere} er med.` : ""}</p>`);
    } else if (t.fase === "spm" && meg.valg == null && t.gjenstar > 0) {
      vis("spm", `<p class="kamp-nr">Spørsmål ${t.spm + 1} av ${t.antall} <span class="kamp-tid" id="kamp-tid"></span></p>`
        + `<div class="kamp-tekst">${tilHtml(t.tekst)}</div>`
        + `<ol class="kamp-alt">${t.alt.map((a, i) => `<li><button type="button" class="kamp-knapp kk-alt-${i}" data-valg="${i}"><span class="kk-bokstav">${BOKSTAV[i]}</span><span class="kk-alt-tekst">${tilHtml(a)}</span></button></li>`).join("")}</ol>`);
      const slutter = Date.now() + t.gjenstar * 1000;
      const tikk = () => { const el = $("kamp-tid"); if (el) el.textContent = `${Math.max(0, Math.ceil((slutter - Date.now()) / 1000))} s`; };
      tikk();
      nedtelling = setInterval(tikk, 250);
    } else if (t.fase === "spm") {
      vis("levert", meg.valg != null
        ? `<p class="kamp-stor">Svaret ditt: ${BOKSTAV[meg.valg]}</p><p>Vent på de andre.</p>`
        : `<p class="kamp-stor">Tiden er ute</p><p>Vent på neste spørsmål.</p>`);
    } else if (t.fase === "fasit") {
      const riktig = meg.valg != null && meg.valg === t.fasit;
      vis("fasit", (riktig
        ? `<p class="kamp-stor kamp-riktig">Riktig! +${meg.sist} poeng</p>`
        : `<p class="kamp-stor kamp-feil">${meg.valg == null ? "Du svarte ikke" : "Ikke riktig"}</p><p>Riktig svar var ${BOKSTAV[t.fasit]}: ${tilHtml(t.alt[t.fasit])}</p>`)
        + `<p>Du har ${meg.poeng} poeng og er på ${meg.plass}. plass av ${t.spillere}.</p>`);
    } else if (t.fase === "slutt") {
      stopp();
      let html = `<p class="kamp-stor">Kampen er slutt</p><p>Du fikk ${meg.poeng} poeng og ${meg.riktige} riktige, og kom på ${meg.plass}. plass av ${t.spillere}.</p>`;
      if (t.liste && !meg.paListe) {
        html += `<form class="kamp-liste" id="kamp-liste-skjema"><h2>Felles toppliste</h2><p>Vil du stå på topplisten for ${esc(listeTittel(t.liste, katalog.temaer))}? Bare kallenavnet ditt, poengene og skolen (hvis du skriver den) vises.</p>`
          + `<div class="gen-felt"><label for="kamp-skole">Skole (valgfritt)</label><input id="kamp-skole" type="text" maxlength="40" autocomplete="off"></div>`
          + `<p class="kamp-feil" id="kamp-liste-feil" role="alert" hidden></p><button type="submit" class="knapp">Legg meg på topplisten</button></form>`;
      } else if (t.liste) {
        html += `<p>Du står på <a href="toppliste.html?liste=${encodeURIComponent(t.liste)}">den felles topplisten</a>.</p>`;
      }
      vis("slutt", html);
    }
  }

  function vis(hva, html) {
    const el = $("kamp-innhold");
    el.dataset.vis = hva;
    el.innerHTML = html;
  }

  $("kamp-innhold").addEventListener("click", async (e) => {
    const k = e.target.closest("[data-valg]");
    if (!k || sender) return;
    sender = true;
    for (const b of $("kamp-innhold").querySelectorAll("[data-valg]")) { b.disabled = true; b.classList.toggle("kamp-valgt", b === k); }
    try {
      await rpc("ml_kk_svar", { p_kode: kode, p_spiller: spiller, p_spm: Number(sist && JSON.parse(sist)[1]), p_valg: Number(k.dataset.valg) });
    } catch (x) {
      vis("levert", `<p class="kamp-stor">${esc(x.message)}</p>`);
    } finally {
      sender = false;
      sist = "";
      // Et nettverksbrudd her skal ikke se ut som at eleven er fjernet: da venter siden på neste henting
      const s = await rpc("ml_kk_status", { p_kode: kode, p_spiller: spiller }).catch(() => null);
      if (s) tegn(s);
    }
  });

  $("kamp-innhold").addEventListener("submit", async (e) => {
    if (e.target.id !== "kamp-liste-skjema") return;
    e.preventDefault();
    try {
      const r = await rpc("ml_kk_til_toppliste", { p_kode: kode, p_spiller: spiller, p_skole: $("kamp-skole").value.trim() || null });
      vis("liste", `<p class="kamp-stor">Du er på ${r.plass}. plass</p><p>på <a href="toppliste.html?liste=${encodeURIComponent(r.liste)}">den felles topplisten for ${esc(listeTittel(r.liste, katalog.temaer))}</a>.</p>`);
    } catch (x) {
      $("kamp-liste-feil").textContent = x.message; $("kamp-liste-feil").hidden = false;
    }
  });

  // For testene
  window.mattelabKamp = { kode: () => kode };
}
