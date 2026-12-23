// mattelab.no – «Min fremgang»: sprintene, oppgavesettene og det eleven bør øve på, samlet.
//
// Alt hentes fra elevens egen nettleser (localStorage). Ingenting sendes noe sted, og læreren ser det ikke.
//   sprint-historikk:<min>:<type:varianter|…>  [{ dato, riktige, forsokt }]  (sprint.js)
//   oppgavesett-meta-<sett>                     { tittel, sok, sist, riktige, rettes, besvart }  (oppgavesett.js)
//   grunnlag-fremdrift, grunnlag-pagaar         «Klar for 1T» (klar-for-1t.js)
//   kartlegging-<sett>-fremdrift, …-pagaar      kartleggingen fra læreren (kartlegging.js), med kartlegging-meta-<sett>
//   bombank                                     [{ type, varianter, tid }]  (bombank.js)

import { annonser, hent } from "./felles.js";
import { finnType, tilLenke } from "./oppgavegenerator/hefte.js";
import { bomPerType, slettBom } from "./bombank.js";
import { oversikt } from "./lop/motor.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const PREFIKS = "mattelab.";
const dato = (t) => new Date(t).toLocaleDateString("nb-NO", { day: "numeric", month: "short", year: "numeric" });

/** Alle nøklene i lagringen som begynner med start (uten prefikset). */
function nokler(start) {
  const ut = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(PREFIKS + start)) ut.push(k.slice(PREFIKS.length));
    }
  } catch (e) { /* lagring er slått av */ }
  return ut;
}
const lesJson = (k, standard) => { try { return JSON.parse(hent(k, "null")) ?? standard; } catch (e) { return standard; } };

/** Sprintoppsettene med historikk: [{ navn, minutter, okter, beste, forste, siste, sist, lenke }]. */
export function sprinter() {
  return nokler("sprint-historikk:").map((k) => {
    const [, min, deler] = k.match(/^sprint-historikk:(\d+):(.*)$/) || [];
    const h = lesJson(k, []);
    if (!min || !Array.isArray(h) || !h.length) return null;
    const typer = deler.split("|").filter(Boolean).map((d) => {
      const [id, v] = d.split(":");
      return { type: finnType(id), varianter: (v || "").split("+").filter(Boolean) };
    }).filter((t) => t.type);
    if (!typer.length) return null;
    // Lenke tilbake til samme sprint: oppsettet i adressen, som fra oppgavegeneratoren
    const oppsett = { v: 1, tittel: "Oppgaver", blokker: typer.map((t, i) => {
      const def = (t.type.innstillinger || []).find((d) => d.type === "flervalg");
      const innst = def ? { [def.id]: t.varianter.map((v) => (def.valg.find((x) => String(x.verdi) === v) || {}).verdi).filter((v) => v !== undefined) } : {};
      return { type: t.type.id, innst, antall: 1, fro: i + 1 };
    }) };
    return {
      navn: typer.map((t) => t.type.tittel).join(", "), tema: typer[0].type.tema[0], minutter: Number(min),
      okter: h.length, beste: Math.max(...h.map((x) => x.riktige)), forste: h[0].riktige, siste: h[h.length - 1].riktige,
      sist: Date.parse(h[h.length - 1].dato) || 0, lenke: `sprint.html?h=${tilLenke(oppsett)}&min=${min}`,
    };
  }).filter(Boolean).sort((a, b) => b.sist - a.sist);
}

/** Oppgavesettene eleven har åpnet: [{ tittel, sok, sist, riktige, rettes, besvart }]. */
export function oppgavesett() {
  return nokler("oppgavesett-meta-").map((k) => lesJson(k, null)).filter((m) => m && m.sok).sort((a, b) => b.sist - a.sist);
}

/** Kartleggingene eleven har begynt på: [{ navn, lenke, stegord, deler, antallDeler, sist, pagaar, tall }]. tall er null før kartleggingen er ferdig. */
export function kartlegginger() {
  const les = (navn, lenke, maks, start, ord, sist) => {
    const f = lesJson(start + "fremdrift", null), p = lesJson(start + "pagaar", null);
    const har = f && f.naa?.length === maks.length, pagaar = Boolean(p && !p.ferdig && p.antall > 0);
    if (!har && !pagaar) return null;
    return { navn, lenke, ...ord, sist, pagaar, tall: har ? oversikt(f, maks.map((antallSteg) => ({ antallSteg }))) : null, antallDeler: maks.length };
  };
  const gr = les("Klar for 1T", "klar-for-1t.html", Array(8).fill(4), "grunnlag-", { stegord: "steg", deler: "deler" }, 0);
  const andre = nokler("kartlegging-meta-").map((k) => {
    const m = lesJson(k, null), sett = k.slice("kartlegging-meta-".length);
    if (!m?.h || !Array.isArray(m.maks)) return null;
    return les(m.tittel ? `Kartlegging: ${m.tittel}` : "Kartlegging", `kartlegging.html?h=${encodeURIComponent(m.h)}`, m.maks, `kartlegging-${sett}-`, { stegord: "nivåer", deler: "emner" }, m.sist || 0);
  }).filter(Boolean).sort((a, b) => b.sist - a.sist);
  return [gr, ...andre].filter(Boolean);
}
/** Alt eleven har lagret fra kartleggingene. Kodene læreren har limt inn (kartlegging-koder-…) er ikke med. */
const kartNokler = () => [...nokler("grunnlag-"), ...nokler("kartlegging-").filter((k) => !k.startsWith("kartlegging-koder-"))];

const rot = $("fg");
if (rot) {
  function vis() {
    // Øv på det du bommet på
    const bom = bomPerType().map((b) => ({ ...b, type: finnType(b.type) })).filter((b) => b.type);
    $("fg-bom").innerHTML = bom.length
      ? `<ul class="fg-bom-liste">${bom.slice(0, 10).map((b) => `<li><strong>${esc(b.type.tittel)}</strong>: ${b.antall} feil, sist ${dato(b.sist)}</li>`).join("")}</ul>`
        + `<p class="knapperad"><a class="knapp liten" href="sprint.html?ov=1">Øv på disse i sprinten</a> <button type="button" class="knapp lys liten" id="fg-slett-bom">Tøm lista</button></p>`
      : `<p class="merknad">Ingenting her ennå. Når du svarer feil i sprinten eller på et oppgavesett, kommer oppgavetypen hit, så du kan øve på den senere.</p>`;
    $("fg-slett-bom")?.addEventListener("click", () => { if (confirm("Tømme lista over det du har bommet på?")) { slettBom(); vis(); annonser("Lista er tømt.", 50); } });

    // Kartleggingene
    const ka = kartlegginger();
    $("fg-kart").innerHTML = ka.length
      ? `<ul class="fg-kart-liste">${ka.map((k) => `<li><p><strong>${esc(k.navn)}</strong><br>${k.tall
        ? `${k.tall.steg} av ${k.tall.alle} ${k.stegord} mestret, ${k.tall.ferdige} av ${k.antallDeler} ${k.deler} ferdige.${k.pagaar ? " En ny kartlegging er i gang." : ""}`
        : "Kartleggingen er ikke ferdig ennå."}</p><a class="knapp liten" href="${esc(k.lenke)}" aria-label="Fortsett: ${esc(k.navn)}">Fortsett</a></li>`).join("")}</ul>`
      : `<p class="merknad">Ingen kartlegging ennå. Læreren deler den som en lenke. Vil du friske opp grunnlaget selv, kan du ta <a href="klar-for-1t.html">Klar for 1T</a>.</p>`;
    $("fg-slett-kart-rad").hidden = !kartNokler().length;

    // Sprintene
    const sp = sprinter();
    $("fg-sprint").innerHTML = sp.length
      ? `<div class="tabell-rull"><table class="fg-tabell"><caption class="visuelt-skjult">Sprintene dine</caption><thead><tr><th scope="col">Ferdigheter</th><th scope="col">Tid</th><th scope="col">Økter</th><th scope="col">Første</th><th scope="col">Siste</th><th scope="col">Beste</th><th scope="col">Sist</th></tr></thead><tbody>`
        + sp.map((s) => `<tr><th scope="row"><a href="${esc(s.lenke)}">${esc(s.navn)}</a></th><td>${s.minutter} min</td><td>${s.okter}</td><td>${s.forste}</td><td>${s.siste}${s.okter > 1 && s.siste > s.forste ? ` <span class="fg-opp" title="Bedre enn første økt">↑ ${s.siste - s.forste}</span>` : ""}</td><td>${s.beste}</td><td>${dato(s.sist)}</td></tr>`).join("")
        + `</tbody></table></div><p class="merknad">Tallene er antall riktige per økt. Trykk på ferdighetene for å ta samme sprint igjen.</p>`
      : `<p class="merknad">Ingen sprinter ennå. <a href="sprint.html">Prøv en sprint</a>.</p>`;

    // Oppgavesettene
    const os = oppgavesett();
    $("fg-sett").innerHTML = os.length
      ? `<div class="tabell-rull"><table class="fg-tabell"><caption class="visuelt-skjult">Oppgavesettene dine</caption><thead><tr><th scope="col">Oppgavesett</th><th scope="col">Riktige</th><th scope="col">Besvart</th><th scope="col">Sist åpnet</th></tr></thead><tbody>`
        + os.map((m) => `<tr><th scope="row"><a href="oppgavesett.html${esc(m.sok)}">${esc(m.tittel)}</a></th><td>${m.rettes ? `${m.riktige} av ${m.rettes}` : "–"}</td><td>${m.rettes ? `${m.besvart} av ${m.rettes}` : "–"}</td><td>${dato(m.sist)}</td></tr>`).join("")
        + `</tbody></table></div>`
      : `<p class="merknad">Ingen oppgavesett ennå. Læreren deler dem som en lenke.</p>`;
  }

  $("fg-slett-alt").addEventListener("click", () => {
    if (!confirm("Slette sprintene, oppgavesettene og lista over det du har bommet på? De kan ikke hentes tilbake.")) return;
    try {
      for (const k of [...nokler("sprint-historikk:"), ...nokler("oppgavesett-"), "bombank", ...(kartNokler().length ? [] : ["elevnavn"])]) localStorage.removeItem(PREFIKS + k);
    } catch (e) { /* lagring er slått av */ }
    vis();
    annonser("Sprintene og oppgavesettene er slettet.", 50);
  });
  // Kartleggingen har sin egen knapp: et løp kan være flere ukers arbeid
  $("fg-slett-kart").addEventListener("click", () => {
    if (!confirm("Slette kartleggingene og alt du har øvd på der, også Klar for 1T? Det kan ikke hentes tilbake uten koden din. Kopier koden først hvis du er usikker.")) return;
    try {
      for (const k of [...kartNokler(), ...(nokler("oppgavesett-").length ? [] : ["elevnavn"])]) localStorage.removeItem(PREFIKS + k);
    } catch (e) { /* lagring er slått av */ }
    vis();
    annonser("Kartleggingene er slettet.", 50);
  });
  vis();
}
