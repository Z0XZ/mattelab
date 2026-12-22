// mattelab.no – kjenn igjen typiske feil i elevens svar.
//
// Oppgavetypene har feil(oppgave): typiske feilsvar med en forklaring (se oppgavegenerator/typer.js).
// Når en elev svarer feil, sammenlignes svaret med feilsvarene. Passer det med ett av dem, kan eleven
// få en målrettet melding, for eksempel «Glemte dobbeltleddet», i stedet for bare «Ikke riktig ennå».
// Elevsiden og sprinten bruker dette. Ingenting sendes noe sted.

import { delSvar, utenNavn, vektorDeler, sjekk, ulikhetIntervaller, intervallNokkel, sierIngen, parDeler } from "./retting.js";
import { tolk, regn } from "./uttrykk.js";

const PUNKTER = [-2.3, -0.7, 0.4, 1.3, 2.9];
const verdi = (t) => regn(tolk(utenNavn(t)), {});

/**
 * Den typiske feilen som passer elevens svar, eller null.
 * Gir { feil: { svar, hva, steg, nokkel }, indeks } der indeks er plassen i typeDef.feil(o).
 */
export function typiskFeil(typeDef, o, fasit, tekst) {
  const t = String(tekst ?? "").trim();
  if (!typeDef?.feil || !fasit || !t) return null;
  // Et riktig svar er aldri en typisk feil, selv om et feilsvar tilfeldigvis har samme verdi
  try { if (sjekk(fasit, t).riktig) return null; } catch (e) { /* svaret kan ikke leses */ }
  let liste;
  try { liste = typeDef.feil(o); } catch (e) { return null; }
  // Toleranse som i rettingen: avrundede svar godtas innenfor en halv enhet på siste siffer
  const tol = (m) => fasit.margin ?? (fasit.desimaler != null ? 0.5 * 10 ** -fasit.desimaler + 1e-9 : 1e-6 * Math.max(1, Math.abs(m)));
  const like = (a, b) => a.length === b.length && b.every((m) => a.some((x) => Math.abs(x - m) <= tol(m)));
  for (let indeks = 0; indeks < liste.length; indeks++) {
    const f = liste[indeks], k = String(f.nokkel || "");
    try {
      // Feilsvar med en egen fasit (svar med flere deler): godtar den elevens svar, er det denne feilen
      if (f.som) { try { if (sjekk(f.som, t).riktig) return { feil: f, indeks }; } catch (e) { /* prøv nøkkelen */ } }
      if (k === "ingen") { if (sierIngen(t)) return { feil: f, indeks }; continue; }
      // Ulikheter: den samme løsningsmengden, uansett hvordan den er skrevet
      if (k.startsWith("ul:")) { const l = ulikhetIntervaller(t); if (l && intervallNokkel(l) === k) return { feil: f, indeks }; continue; }
      const skille = k.indexOf(":");
      const art = k.slice(0, skille), maal = k.slice(skille + 1).split(";").map(Number);
      if (maal.some((m) => !Number.isFinite(m)) && art !== "u") continue;
      if (art === "t") {
        if (sierIngen(t)) continue;
        const v = [...new Set(delSvar(t).map(verdi).map((x) => Math.round(x * 1e9) / 1e9))];
        if (like(v, maal)) return { feil: f, indeks };
      } else if (art === "par") {
        const navn = fasit.navn || ["x", "y"], v = {}, par = parDeler({ navn }, t);
        if (par) for (const n of navn) v[n] = verdi(par[n]);
        else delSvar(t).forEach((d, i) => { const n = d.match(/^\s*([a-zA-Z])\s*=/); v[n ? n[1] : navn[i]] = verdi(d); });
        const liste2 = navn.map((n) => v[n]);
        if (liste2.every((x, i) => Number.isFinite(x) && Math.abs(x - maal[i]) <= tol(maal[i]))) return { feil: f, indeks };
      } else if (art === "vektor") {
        const v = vektorDeler(t).map((d) => regn(tolk(d), {}));
        if (v.length === 2 && v.every((x, i) => Math.abs(x - maal[i]) <= 1e-6)) return { feil: f, indeks };
      } else if (art === "u") {
        const tre = tolk(utenNavn(t)), vars = fasit.variabler || ["x"];
        let sammenlignet = 0, lik = true;
        PUNKTER.forEach((p, i) => {
          if (!Number.isFinite(maal[i])) return;
          const s = {};
          vars.forEach((n, j) => { s[n] = vars.length === 1 ? p : 0.4 + 0.37 * (i + 1) * (j + 1); });
          const y = regn(tre, s);
          sammenlignet++;
          if (!(Math.abs(y - maal[i]) <= 1e-6 * Math.max(1, Math.abs(maal[i])))) lik = false;
        });
        if (lik && sammenlignet >= 3) return { feil: f, indeks };
      }
    } catch (e) { /* svaret kunne ikke leses som dette feilsvaret */ }
  }
  return null;
}
