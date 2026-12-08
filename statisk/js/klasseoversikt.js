// mattelab.no – klasseoversikt fra resultatkodene til elevene (klasseoversikt.html?h=…).
//
// Elevsiden lager en resultatkode (se oppgavegenerator/elevoppgaver.js). Læreren limer inn kodene fra
// hele klassen, for eksempel kopiert fra en chat, og ser en tabell over hvem som fikk til hvilke oppgaver,
// og hvilke typiske feil som går igjen. Oppgavene lages fra den samme lenken som elevene fikk, så nummereringen
// stemmer. Alt skjer i lærerens nettleser. Kodene lagres bare der, så siden husker dem til neste gang.

import { annonser, lagre, hent } from "./felles.js";
import { rensOppsett, fraKortLenke } from "./oppgavegenerator/hefte.js";
import { VISNINGER, tilHtml, variantNavn } from "./oppgavegenerator/visninger.js";
import { elevOppgaver, settNokkel, lesKoder } from "./oppgavegenerator/elevoppgaver.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const rot = $("ko");
if (rot) {
  const p = new URLSearchParams(location.search);
  const kode = p.get("h") || "";
  const oppsett = rensOppsett((await fraKortLenke(kode)) || {}, VISNINGER);
  const antallVarianter = Math.max(1, Math.min(4, Math.round(Number(p.get("v"))) || 1));
  const sett = settNokkel(kode);
  const lagring = `klasseoversikt-${sett}`;

  if (!oppsett.blokker.length) {
    $("ko-tom").hidden = false;
    rot.hidden = true;
  } else {
    if (oppsett.tittel) $("ko-tittel").textContent = `Klasseoversikt: ${oppsett.tittel}`;
    // Oppgavene som rettes automatisk, per variant, i samme rekkefølge som i koden
    const varianter = Array.from({ length: antallVarianter }, (_, v) => elevOppgaver(oppsett, v).filter((x) => x.fasit));
    $("ko-koder").value = hent(lagring, "");
    $("ko-koder").addEventListener("input", () => { lagre(lagring, $("ko-koder").value); vis(); });
    $("ko-tom-knapp").addEventListener("click", () => {
      if (!confirm("Fjerne alle kodene fra denne siden?")) return;
      $("ko-koder").value = "";
      lagre(lagring, "");
      vis();
      annonser("Kodene er fjernet.", 50);
    });
    vis();

    function vis() {
      const alle = lesKoder($("ko-koder").value);
      const feilSett = alle.filter((k) => k.sett !== sett).length;
      // Samme elev flere ganger: den siste koden gjelder. Koder uten navn telles hver for seg.
      const elever = new Map();
      alle.filter((k) => k.sett === sett && k.variant < antallVarianter && k.status.length === varianter[k.variant].length)
        .forEach((k, i) => elever.set(k.navn ? `${k.navn}|${k.variant}` : `#${i}`, k));
      const liste = [...elever.values()];
      const meldinger = [];
      if (feilSett) meldinger.push(`${feilSett} ${feilSett === 1 ? "kode hører" : "koder hører"} til et annet oppgavesett og er ikke med.`);
      $("ko-melding").textContent = meldinger.join(" ");
      $("ko-antall").textContent = liste.length ? `${liste.length} ${liste.length === 1 ? "elev" : "elever"}.` : "";
      if (!liste.length) { $("ko-tabell").innerHTML = `<p class="merknad">Lim inn kodene fra elevene, så kommer oversikten her.</p>`; $("ko-feil").innerHTML = ""; return; }

      const ids = varianter[0].map((x) => x.id);
      const celle = (c, x) => {
        if (c === "1") return `<td class="ko-riktig"><span aria-hidden="true">✓</span><span class="visuelt-skjult">riktig</span></td>`;
        if (c === "-") return `<td class="ko-tom"><span aria-hidden="true">·</span><span class="visuelt-skjult">ikke svart</span></td>`;
        const typisk = c !== "0";
        return `<td class="ko-feil"${typisk ? ` title="${esc(tittelFor(x, "abcde".indexOf(c)))}"` : ""}><span aria-hidden="true">✗${typisk ? `<sup>${"abcde".indexOf(c) + 1}</sup>` : ""}</span><span class="visuelt-skjult">feil${typisk ? ", typisk feil" : ""}</span></td>`;
      };
      const rad = (k) => {
        const v = varianter[k.variant];
        const riktige = [...k.status].filter((c) => c === "1").length;
        return `<tr><th scope="row">${esc(k.navn || "Uten navn")}</th>${antallVarianter > 1 ? `<td>${variantNavn(k.variant)}</td>` : ""}`
          + [...k.status].map((c, i) => celle(c, v[i])).join("") + `<td class="ko-sum">${riktige} av ${v.length}</td></tr>`;
      };
      // Andel riktige per oppgave (nummereringen er lik i alle variantene)
      const sum = ids.map((_, i) => {
        const svart = liste.filter((k) => k.status[i] !== "-");
        const riktige = svart.filter((k) => k.status[i] === "1").length;
        return { riktige, svart: svart.length };
      });
      $("ko-tabell").innerHTML = `<div class="tabell-rull"><table class="ko-tabell"><caption>Hvem fikk til hvilke oppgaver. ✓ er riktig, ✗ er feil, og et tall ved ✗ er en typisk feil (se under).</caption>`
        + `<thead><tr><th scope="col">Elev</th>${antallVarianter > 1 ? `<th scope="col">Variant</th>` : ""}${ids.map((id) => `<th scope="col">${esc(id)}</th>`).join("")}<th scope="col">Riktige</th></tr></thead>`
        + `<tbody>${liste.map(rad).join("")}</tbody>`
        + `<tfoot><tr><th scope="row">Riktige</th>${antallVarianter > 1 ? "<td></td>" : ""}${sum.map((s) => `<td class="${s.svart && s.riktige / s.svart < 0.5 ? "ko-vanskelig" : ""}">${s.riktige}/${s.svart}</td>`).join("")}<td></td></tr></tfoot></table></div>`;

      // Typiske feil som går igjen: per oppgave og feil, flest først
      const telling = new Map();
      for (const k of liste) [...k.status].forEach((c, i) => {
        const j = "abcde".indexOf(c);
        if (j < 0) return;
        const x = varianter[k.variant][i], nokkel = `${x.id}|${j}`;
        const t = telling.get(nokkel) || { id: x.id, j, antall: 0, hva: tittelFor(x, j, true) };
        t.antall++;
        telling.set(nokkel, t);
      });
      const vanlige = [...telling.values()].sort((a, b) => b.antall - a.antall);
      $("ko-feil").innerHTML = vanlige.length
        ? `<h2>Typiske feil som går igjen</h2><ul class="ko-feilliste">${vanlige.map((t) => `<li><strong>Oppgave ${esc(t.id)}, feil ${t.j + 1}</strong> (${t.antall} ${t.antall === 1 ? "elev" : "elever"}): ${t.hva}</li>`).join("")}</ul>`
          + (antallVarianter > 1 ? `<p class="merknad">Forklaringen er fra den første eleven med feilen. Tallene kan være ulike i de andre variantene.</p>` : "")
        : "";
    }

    /** Forklaringen på typisk feil nummer j i en oppgave, som tekst (title) eller HTML. */
    function tittelFor(x, j, html = false) {
      try {
        const f = x.typeDef.feil(x.o)[j];
        if (!f) return "";
        return html ? tilHtml(f.hva) : f.hva.replace(/\$([^$]*)\$/g, "$1").replace(/\\[a-z]+/g, "").replace(/[{}]/g, "");
      } catch (e) {
        return "";
      }
    }
  }
}
