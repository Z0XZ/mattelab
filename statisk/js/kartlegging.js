// mattelab.no – kartleggingen i 1T og R1 (kartlegging.html?h=…), elevsiden.
//
// Læreren lager settet i oppgavegeneratoren og velger «Kartlegging». Hver oppgavetype med nivåer (lop/nivaer1t.js)
// blir et emne. Siden er den felles siden for kartlegging og løp (lop/side.js), som i «Klar for 1T».
// Klarer ikke eleven nivå 1 i et emne, lenker siden til grunnlaget i «Klar for 1T».
// Alt lagres bare i nettleseren, per sett. ?ov=<type>&steg=<nivå> åpner øvingen på et nivå (lenkene fra klasseoversikten).

import { fraKortLenke, rensOppsett } from "./oppgavegenerator/hefte.js";
import { VISNINGER } from "./oppgavegenerator/visninger.js";
import { settNokkel } from "./oppgavegenerator/elevoppgaver.js";
import { tegnFigur } from "./oppgavegenerator/figurer.js";
import { ressurserForType } from "./oppgavegenerator/katalog.js";
import { GRUNNLAG } from "./oppgavetyper/grunnlag.js";
import { emnerFra, minutter } from "./lop/emner.js";
import { lagOrdbok, anbefalt } from "./lop/motor.js";
import { lagKode, fraKode, sluttsjekk } from "./lop/kode1t.js";
import { startLop } from "./lop/side.js";
import { antallSteg } from "./lop/motor.js";
import { lagre } from "./felles.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

async function start() {
  if (!$("gr")) return;
  const katalog = JSON.parse($("katalog")?.textContent || "{}");
  const h = new URLSearchParams(location.search).get("h") || "";
  const raa = h ? await fraKortLenke(h) : null;
  const oppsett = raa ? rensOppsett(raa, VISNINGER) : null;
  const { emner } = oppsett ? emnerFra(oppsett) : { emner: [] };
  if (!emner.length) { $("gr").hidden = true; $("gr-ingen").hidden = false; return; }

  const sett = settNokkel(h);
  if (oppsett.tittel && oppsett.tittel !== "Oppgaver") { $("gr-tittel").textContent = `Kartlegging: ${oppsett.tittel}`; document.title = `Kartlegging: ${oppsett.tittel} – mattelab.no`; }
  $("gr-tid").textContent = `Kartleggingen har ${emner.length} ${emner.length === 1 ? "emne" : "emner"} og tar omtrent ${minutter(emner.length)} minutter.`
    + (emner.length > 8 ? " Du kan ta en pause og fortsette senere i den samme nettleseren. Det du har gjort, er lagret." : "");
  // Så eleven finner tilbake fra «Min fremgang» (fremgang.js)
  lagre(`kartlegging-meta-${sett}`, JSON.stringify({ tittel: oppsett.tittel && oppsett.tittel !== "Oppgaver" ? oppsett.tittel : "", h, maks: emner.map(antallSteg), sist: Date.now() }));
  const slutt = sluttsjekk(emner);
  let ordbok = null;

  const lop = startLop({
    deler: emner,
    lagring: { pagaar: `kartlegging-${sett}-pagaar`, fremdrift: `kartlegging-${sett}-fremdrift`, sett: "kartlegging-sett" },
    forklaring: (i, steg) => emner[i].forklaring(steg),
    tegnFigur,
    anbefalt: (f) => anbefalt(f, emner.map((_, i) => i), emner),
    test: {
      oppgaver: slutt.oppgaver, krav: slutt.krav, navn: "sluttsjekken", tittel: "Sluttsjekken", kravKort: "Der klassen er",
      kravTekst: "er du der klassen er", bestaattKort: "Du er der klassen er!",
      info: `${slutt.oppgaver.length} oppgaver fra de øverste nivåene i alle emnene, uten hint. Med ${slutt.krav} riktige er du der klassen er.`,
      bestaatt: `<p class="gr-stor gr-riktig">Du er der klassen er!</p><p>Sterkt jobbet. Send koden din til læreren.</p>`,
    },
    kode: (f, navn) => lagKode(sett, f, navn),
    fraKode: (t) => { const f = fraKode(t, sett, emner.length); if (f?.test) f.test.antall = slutt.oppgaver.length; return f; },
    ordbok: () => (ordbok ||= lagOrdbok(emner, 120)),
    forkunnskap: (i) => {
      const k = emner[i].forkunnskap;
      if (k?.href) return { href: k.href, tekst: k.tekst };
      const del = GRUNNLAG.find((d) => d.id === k?.del);
      return del ? { href: `klar-for-1t.html?ov=${del.id}&steg=${k.steg}`, tekst: `Klar for 1T, ${del.tittel.replace(/^./, (c) => c.toLowerCase())}, steg ${k.steg}` } : null;
    },
    laerMer: (i) => {
      const ids = ressurserForType(katalog, emner[i].typeDef);
      return ids.length ? `<p class="gr-laer-mer">Lær mer: ${ids.map((id) => `<a href="${esc(katalog.ressurser[id].ut)}">${esc(katalog.ressurser[id].tittel)}</a>`).join(", ")}</p>` : "";
    },
    tekster: {
      alleFerdig: "Du er ferdig med alle emnene. Ta sluttsjekken!", alleDelerFerdige: "Alle emnene er ferdige.",
      ukjentKode: "Fant ingen kode til denne kartleggingen. Koden begynner med MLT1:, og du må bruke den samme lenken som før.",
      del: "Emne", nesteDel: "Neste emne", deler: "emner", enDel: "ett emne", utenKalkulator: false, steg: "nivå", steget: "nivået",
    },
  });
  window.mattelabKartlegging = { ...lop, emner, sett };
}
start();
