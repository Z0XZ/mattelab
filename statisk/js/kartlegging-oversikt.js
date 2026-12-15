// mattelab.no – klasseoversikten for kartleggingen i 1T (kartlegging-oversikt.html?h=…).
// Åpnes fra oppgavegeneratoren med det samme settet som elevene fikk. Leser MLT1-kodene fra elevene (lop/kode1t.js)
// og viser en tabell med elever og emner, typiske feil som går igjen, og grupper per emne med lenker til
// arbeidsark (generatoren med typen på riktig nivå) og øving (kartlegging.html med ?ov=). Under «Hver elev» står fremgangen
// til hver elev som figur, med navnefelt og utskrift (lop/rapport.js). Kodene lagres bare i lærerens nettleser.

import { lagre, hent } from "./felles.js";
import { tilHtml } from "./oppgavegenerator/tekst.js";
import { fraKortLenke, rensOppsett, tilLenke, nyttFro, tomtOppsett } from "./oppgavegenerator/hefte.js";
import { VISNINGER } from "./oppgavegenerator/visninger.js";
import { settNokkel } from "./oppgavegenerator/elevoppgaver.js";
import { emnerFra } from "./lop/emner.js";
import { NIVAER_1T } from "./lop/nivaer1t.js";
import { antallSteg, lagOrdbok, anbefalt, ferdig } from "./lop/motor.js";
import { lesKode, fraKode, sluttsjekk } from "./lop/kode1t.js";
import { rapportHtml, navnHtml, medNavn, kobleTil } from "./lop/rapport.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

async function start() {
  if (!$("ko")) return;
  const h = new URLSearchParams(location.search).get("h") || "";
  const raa = h ? await fraKortLenke(h) : null;
  const oppsett = raa ? rensOppsett(raa, VISNINGER) : null;
  const { emner } = oppsett ? emnerFra(oppsett) : { emner: [] };
  if (!emner.length) { $("ko-ingen").hidden = false; $("ko-innhold").hidden = true; return; }
  const sett = settNokkel(h), lagring = `kartlegging-koder-${sett}`;
  $("ko-tilbake").href += location.search;
  if (oppsett.tittel && oppsett.tittel !== "Oppgaver") $("ko-tittel").textContent = `Kartlegging: ${oppsett.tittel}`;
  $("ko-emner").innerHTML = `Emnene: ${emner.map((e) => esc(e.tittel)).join(", ")}.`;
  let ordbok = null;

  const her = location.hostname === "mattelab.no";
  const ovLenke = (i, n) => (her ? new URL("kartlegging.html", location.href).href : "https://mattelab.no/kartlegging.html") + `?h=${h}&ov=${emner[i].id}&steg=${n}`;
  const arkLenke = (i, n) => {
    const d = NIVAER_1T[emner[i].id];
    const o = { ...tomtOppsett(), tittel: `${emner[i].tittel}, nivå ${n}`, ingress: "",
      blokker: [{ type: emner[i].id, innst: { ...emner[i].typeDef.innstillinger.reduce((a, x) => ({ ...a, [x.id]: x.standard }), {}), [d.innst]: d.nivaer[n - 1].verdier }, antall: 6, samlet: true, fro: nyttFro() }] };
    return `oppgavegenerator.html?h=${tilLenke(o)}`;
  };
  const visTall = (v, m) => (v > m ? "Ferdig" : String(v));

  const SLUTT = sluttsjekk(emner);
  const rekke = emner.map((_, i) => i);

  /** Kodene fra denne kartleggingen, gruppert per elev og sortert etter dato. */
  function lesAlle(tekst) {
    const alle = [...String(tekst).matchAll(/MLT1:[^\s]+/g)].map((m) => lesKode(m[0])).filter(Boolean);
    const her_ = alle.filter((k) => k.sett === sett && k.naa.length === emner.length);
    const elever = new Map();
    for (const k of her_.sort((a, b) => a.sortering.localeCompare(b.sortering))) {
      const n = k.navn || "Uten navn";
      if (!elever.has(n)) elever.set(n, []);
      if (!elever.get(n).some((x) => x.kode === k.kode)) elever.get(n).push(k);
    }
    return { alle, andre: alle.length - her_.length, elever };
  }

  function gaNavn(gammelt, nytt) {
    const liste = lesAlle($("ko-koder").value).elever.get(gammelt) || [];
    const { tekst, navn } = medNavn($("ko-koder").value, liste.map((k) => k.kode), nytt);
    $("ko-koder").value = tekst;
    lagre(lagring, tekst);
    vis();
    return navn;
  }

  /** Fremgangen til én elev, lukket til læreren åpner den. */
  function elevHtml(navn, liste) {
    const k = liste[liste.length - 1], f = fraKode(k.kode, sett, emner.length);
    const viktig = [], g = { ...f, kartlagt: [...f.kartlagt], naa: [...f.naa] };
    for (let n = 0; n < 3; n++) { const a = anbefalt(g, rekke, emner); if (!a) break; viktig.push(a); g.naa[a.i] = antallSteg(emner[a.i]) + 1; }
    const sum = k.naa.reduce((s, v, i) => s + Math.min(antallSteg(emner[i]), v), 0), total = emner.reduce((s, e) => s + antallSteg(e), 0);
    return `<details class="kl-elev ko-elev" data-navn="${esc(navn)}"><summary><span class="ko-elev-navn">${esc(navn)}</span> <span class="merknad">${sum} av ${total} nivåer${liste.length > 1 ? `, ${liste.length} koder` : ""}</span></summary>`
      + navnHtml(navn)
      + rapportHtml({ navn, liste, deler: emner, maks: (i) => antallSteg(emner[i]), ferdig: (i) => ferdig(f, i, antallSteg(emner[i])), viktig,
        ord: { steg: ["nivå", "nivåer"], del: ["emne", "emner"] }, merke: `Kartlegging i 1T${oppsett.tittel && oppsett.tittel !== "Oppgaver" ? `: ${oppsett.tittel}` : ""}`,
        forklaring: "Hvert emne har ett til tre nivåer. Nivå 1 er det enkleste.",
        test: k.test != null ? { riktige: k.test, antall: SLUTT.oppgaver.length, krav: SLUTT.krav, navn: "sluttsjekken" } : null,
        fot: "Eleven øver videre med lenken fra læreren, med forklaringer, hint og oppgaver på sitt nivå. Fremgangen lagres i elevens egen nettleser." })
      + `</details>`;
  }

  function vis() {
    const { alle, andre, elever } = lesAlle($("ko-koder").value);
    $("ko-melding").textContent = alle.length ? `${elever.size} ${elever.size === 1 ? "elev" : "elever"}.${andre ? ` ${andre} ${andre === 1 ? "kode er" : "koder er"} fra en annen kartlegging og er ikke med.` : ""}` : "";
    if (!elever.size) { $("ko-resultat").innerHTML = ""; return; }
    const rader = [...elever.entries()].map(([navn, l]) => ({ navn, k: l[l.length - 1], forste: l[0] }));
    ordbok ||= lagOrdbok(emner, 120);

    // Tabellen: elever og emner
    const hode = emner.map((e) => `<th scope="col">${esc(e.tittel)}</th>`).join("");
    const kropp = rader.map(({ navn, k }) => `<tr><th scope="row">${esc(navn)}</th>${emner.map((e, i) => {
      const m = antallSteg(e), v = k.naa[i];
      const klasse = v > m || v >= m ? "kp-kan" : v === 0 ? "kp-start" : "kp-nesten";
      return `<td class="${klasse}">${visTall(v, m)}${v !== k.kartlagt[i] ? ` <span class="kl-opp">(${k.kartlagt[i]})</span>` : ""}</td>`;
    }).join("")}<td class="kl-tall">${k.test != null ? k.test : ""}</td></tr>`).join("");
    const tabell = `<div class="kl-tabell-ramme"><table class="kl-tabell kp-tabell"><thead><tr><th scope="col">Elev</th>${hode}<th scope="col">Sluttsjekk</th></tr></thead><tbody>${kropp}</tbody></table></div>`
      + `<p class="merknad">Tallet er nivået eleven har mestret nå (av ${emner.map((e) => antallSteg(e)).join(", ")}). I parentes: nivået fra kartleggingen, når eleven har kommet videre.</p>`;

    // Typiske feil som går igjen
    const telling = new Map();
    for (const { k } of rader) for (const n of new Set(k.feil)) telling.set(n, (telling.get(n) || 0) + 1);
    const feil = [...telling.entries()].filter(([n]) => ordbok[n]).sort((a, b) => b[1] - a[1]).slice(0, 10);
    const feilHtml = feil.length ? `<div class="kl-feil"><h2>Typiske feil som går igjen</h2><ul>${feil.map(([n, antall]) => `<li><strong>${antall} ${antall === 1 ? "elev" : "elever"}, ${esc(emner[Number(n[0])].tittel)}, nivå ${n[1]}:</strong> ${tilHtml(ordbok[n])}</li>`).join("")}</ul></div>` : "";

    // Grupper per emne: hvem trenger hvilket nivå
    const grupper = emner.map((e, i) => {
      const m = antallSteg(e), g = new Map();
      for (const { navn, k } of rader) { const v = k.naa[i]; if (v >= m) continue; const n = v + 1; if (!g.has(n)) g.set(n, []); g.get(n).push(navn); }
      const ferdige = rader.filter(({ k }) => k.naa[i] >= m).length;
      const linjer = [...g.entries()].sort((a, b) => a[0] - b[0]).map(([n, navn]) => `<li><strong>Nivå ${n}: ${tilHtml(e.steg[n])}</strong>${n === 1 ? " (mangler grunnlaget)" : ""}<br>${navn.map(esc).join(", ")}<br>`
        + `<a href="${esc(arkLenke(i, n))}">Arbeidsark</a> · <a href="${esc(ovLenke(i, n))}" data-kopier="${esc(ovLenke(i, n))}">Øving (kopier lenken)</a></li>`).join("");
      return `<section class="kp-gruppe"><h3>${esc(e.tittel)}</h3><p class="merknad">${ferdige} av ${rader.length} er på øverste nivå.</p>${linjer ? `<ul>${linjer}</ul>` : ""}</section>`;
    }).join("");

    const hver = [...elever.entries()].map(([navn, l]) => elevHtml(navn, l)).join("");
    $("ko-resultat").innerHTML = `<h2>Elevene</h2>${tabell}${feilHtml}<h2>Grupper per emne</h2><div class="kp-grupper">${grupper}</div>`
      + `<h2>Hver elev</h2><p class="merknad">Åpne en elev for å se fremgangen som figur, gi koden et navn, eller skrive ut fremgangen til eleven, foresatte eller kontaktlæreren.</p><div class="ko-elever">${hver}</div>`;
  }

  $("ko-koder").value = hent(lagring, "") || "";
  $("ko-koder").addEventListener("input", () => { lagre(lagring, $("ko-koder").value); vis(); });
  $("ko-tom").addEventListener("click", () => { $("ko-koder").value = ""; lagre(lagring, ""); vis(); });
  kobleTil($("ko-resultat"), { gaNavn, melding: (t) => { $("ko-melding").textContent = t; } });
  $("ko-resultat").addEventListener("click", async (e) => {
    const a = e.target.closest("[data-kopier]");
    if (!a || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    try { await navigator.clipboard.writeText(a.dataset.kopier); $("ko-melding").textContent = "Lenken til øvingen er kopiert. Send den til elevene i gruppen."; }
    catch (x) { window.open(a.href, "_blank"); }
  });
  vis();
  window.mattelabKartleggingOversikt = { emner, sett };
}
start();
