// mattelab.no – retting av svar i sprintøkten.
//
// En oppgave som kan rettes automatisk, har et fasit-felt:
//   { type: "tall",    verdier: [2, -3], toleranse?, ingen?: true }   løsninger i vilkårlig rekkefølge
//                        margin?: 0.5 godtar svar innenfor ±0,5, for svar med mellomregninger som rundes av
//   { type: "uttrykk", f: (v) => tall, variabler: ["x"], punkter?, form?: "faktorisert" | "utvidet" | "forenklet" }
//   { type: "par",     navn: ["x", "y"], verdier: [2, -1] }
//   { type: "vektor",  verdier: [3, -2], punkt?: true }      en vektor [3, -2] eller et punkt (3, -2)
//   { type: "egenskap", krav: [{ tekst, sjekk: (g) => bool, melding: (g) => tekst }] }
//                        mange svar er riktige: elevens uttrykk i x blir funksjonen g, og hvert krav sjekkes
// og tekst: riktig svar slik en elev kunne skrevet det (brukes av testene).
//
// sjekk(fasit, svar) gir { riktig, melding }. Meldingen forklarer hvorfor et svar ikke kunne
// leses, eller hvorfor et likt uttrykk ikke godtas (for eksempel ikke faktorisert).

import { tolk, regn, telling, erFaktorisert, erUtvidet, tilTex, Uttrykksfeil } from "./uttrykk.js";

/** Del et svar med flere løsninger: «x = 2 og x = -3», «2; -3», «x = 2 ∨ x = -3», «2, -3». */
export function delSvar(tekst) {
  return String(tekst)
    .replace(/\\lor|∨|\bv\b|\beller\b|\bog\b|\\text\{[^}]*\}/g, ";")
    // Komma med mellomrom etter skiller svar. Komma mellom sifre er desimalkomma.
    .replace(/,\s+|,(?=\s*[a-zA-Z-])/g, ";")
    .split(";").map((s) => s.trim()).filter(Boolean);
}

/** Rydd et vektor- eller punktsvar: «D = (3; -2)» → ["3", "-2"]. */
export function vektorDeler(tekst) {
  const deler = delSvar(utenNavn(tekst).replace(/\\left|\\right/g, "").replace(/^\s*[A-Za-z]\s*(?=[[(])/, "").replace(/^\s*[[(]|[\])]\s*$/g, ""));
  // [3,2] uten mellomrom: kommaet skiller koordinatene, ikke desimaler
  if (deler.length === 1 && /^\s*-?\d+,-?\d+\s*$/.test(deler[0])) deler.splice(0, 1, ...deler[0].split(","));
  return deler;
}

/** Svaret slik det ble lest, i TeX, til forhåndsvisning mens eleven skriver. Tom tekst når det ikke kan leses. */
export function svarTex(fasit, tekst) {
  const t = String(tekst ?? "").trim();
  if (!t) return "";
  if (/ingen/i.test(t)) return "\\text{ingen}";
  try {
    if (fasit.type === "uttrykk" || fasit.type === "egenskap") return tilTex(tolk(utenNavn(t)));
    if (fasit.type === "vektor") {
      const d = vektorDeler(t).map((x) => tilTex(tolk(x)));
      return d.length === 2 ? (fasit.punkt ? `(${d.join(", ")})` : `[${d.join(", ")}]`) : "";
    }
    if (fasit.type === "par") return delSvar(t).map((d) => { const n = d.match(/^\s*([a-zA-Z])\s*=/); return (n ? n[1] + " = " : "") + tilTex(tolk(utenNavn(d))); }).join(", \\; ");
    return delSvar(t).map((d) => tilTex(tolk(utenNavn(d)))).join(", \\; ");
  } catch (e) {
    return "";
  }
}

/** Kort hjelp til hvordan svaret skal skrives, til svarfeltet. */
export function hjelpFor(fasit) {
  if (fasit.type === "par") return `Skriv ${fasit.navn.map((n) => `${n} = …`).join(", ")}`;
  if (fasit.type === "vektor") return fasit.punkt ? "Skriv punktet som (3, -2)." : "Skriv vektoren som [3, -2].";
  if (fasit.type === "uttrykk") return "Skriv for eksempel 3x^2 - 2x + 1 eller (x + 3)(x - 5). Bruk ^ for potens og sqrt( ) for rot.";
  if (fasit.type === "egenskap") return "Mange svar er riktige. Skriv funksjonsuttrykket, for eksempel 2(x - 1)^2 + 3, (2x + 1)/(x - 3) eller 5*0.5^x.";
  if (fasit.flere) return "Flere løsninger: skriv «og» mellom, for eksempel x = 2 og x = -3. Ingen løsning: skriv «ingen».";
  if (fasit.kanIngen) return "Skriv tallet, eller «ingen» hvis det ikke finnes.";
  if (fasit.margin != null) return "Rund av til én desimal.";
  if (fasit.desimaler != null) return `Rund av til ${fasit.desimaler === 1 ? "én desimal" : `${fasit.desimaler} desimaler`}, eller skriv eksakt svar, for eksempel ln(3)/2 eller sqrt(13).`;
  return "Brøk skrives 3/4, rot skrives sqrt(3).";
}

/** Fjern «x =», «f'(x) =», «BC ≈» og lignende foran svaret, og enheten etter («25 %», «480 kr», «10 cm»). */
export function utenNavn(tekst) {
  const s = String(tekst).replace(/\\approx|≈/g, "=").replace(/\s*(%|\\%|prosent|kr|cm\^?2|cm²|cm)\s*$/i, "");
  const i = s.lastIndexOf("=");
  return (i >= 0 ? s.slice(i + 1) : s).trim();
}

/** Navnet foran «=» i et svar som «y = -1», eller null. */
const navnForan = (tekst) => { const m = String(tekst).match(/^\s*([a-zA-Z])\s*=/); return m ? m[1] : null; };

const nesten = (u, v, tol) => Number.isFinite(u) && Math.abs(u - v) <= tol * Math.max(1, Math.abs(v));
/** Avrundede svar (desimaler: 1) godtas når de ligger innenfor en halv enhet på siste siffer. */
const likTall = (fasit) => (u, v) => (fasit.margin != null ? Number.isFinite(u) && Math.abs(u - v) <= fasit.margin + 1e-9 : fasit.desimaler != null
  ? Number.isFinite(u) && Math.abs(u - v) <= 0.5 * 10 ** -fasit.desimaler + 1e-9
  : nesten(u, v, fasit.toleranse ?? 1e-9));

/** Verdien av et tallsvar. Godtar brøk, rot og desimalkomma. */
function tallverdi(tekst) {
  const tre = tolk(utenNavn(tekst));
  const v = regn(tre, {});
  if (!Number.isFinite(v)) throw new Uttrykksfeil("Svaret skal være et tall.");
  return v;
}

const ggd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };

/** Rett et svar. */
export function sjekk(fasit, svar) {
  const tekst = String(svar ?? "").trim();
  if (!tekst) return { riktig: false, melding: "Ingen svar." };
  try {
    if (fasit.type === "tall") {
      if (/ingen/i.test(tekst)) return { riktig: !!fasit.ingen };
      if (fasit.ingen) return { riktig: false };
      const lik = likTall(fasit);
      const verdier = delSvar(tekst).map(tallverdi);
      const fasitListe = [...new Set(fasit.verdier.map((x) => Math.round(x * 1e9) / 1e9))];
      const riktig = verdier.length === fasitListe.length && fasitListe.every((f) => verdier.some((v) => lik(v, f)))
        && verdier.every((v) => fasitListe.some((f) => lik(v, f)));
      if (!riktig && verdier.length < fasitListe.length && fasitListe.some((f) => verdier.some((v) => lik(v, f)))) {
        return { riktig: false, melding: `Det finnes ${fasitListe.length} løsninger.` };
      }
      // Brøk som skal forkortes så mye som mulig («Forkort 12/18»): 2/3 er riktig, 4/6 er ikke ferdig
      if (riktig && fasit.forkortet) {
        const m = utenNavn(tekst).replace(/\s/g, "").match(/^(-?\d+)\/(\d+)$/);
        if (!m && !/^-?\d+$/.test(utenNavn(tekst).replace(/\s/g, ""))) return { riktig: false, melding: "Verdien er riktig, men skriv svaret som en brøk, for eksempel 2/3." };
        if (m && ggd(Number(m[1]), Number(m[2])) !== 1) return { riktig: false, melding: "Verdien er riktig, men brøken kan forkortes mer." };
      }
      return { riktig };
    }
    if (fasit.type === "par") {
      const deler = delSvar(tekst);
      if (deler.length !== fasit.navn.length) return { riktig: false, melding: `Skriv ${fasit.navn.map((n) => `${n} = …`).join(", ")}.` };
      const verdier = {};
      deler.forEach((d, i) => { verdier[navnForan(d) || fasit.navn[i]] = tallverdi(d); });
      return { riktig: fasit.navn.every((n, i) => nesten(verdier[n], fasit.verdier[i], 1e-9)) };
    }
    if (fasit.type === "vektor") {
      // Klammer og parenteser rundt er valgfrie: [3, -2], (3, -2), 3, -2
      const deler = vektorDeler(tekst);
      if (deler.length !== 2) return { riktig: false, melding: fasit.punkt ? "Skriv punktet som (x, y)." : "Skriv vektoren som [x, y].", uleselig: true };
      const v = deler.map(tallverdi);
      return { riktig: v.every((x, i) => nesten(x, fasit.verdier[i], 1e-9)) };
    }
    if (fasit.type === "egenskap") {
      // Mange svar er riktige: sjekk egenskapene til elevens funksjon
      const tre = tolk(utenNavn(tekst));
      const ukjente = Object.keys(telling(tre)).filter((n) => n !== "x" && n !== "e" && n !== "π");
      if (ukjente.length) return { riktig: false, melding: `Bruk x, ikke ${ukjente.join(", ")}.` };
      const g = (x) => regn(tre, { x });
      for (const k of fasit.krav) if (!k.sjekk(g)) return { riktig: false, melding: k.melding ? k.melding(g) : `Svaret oppfyller ikke kravet ${k.tekst}.` };
      return { riktig: true };
    }
    // Uttrykk: sammenlign verdiene i flere punkter, og sjekk formen
    const tre = tolk(utenNavn(tekst));
    const vars = fasit.variabler || ["x"];
    const ukjente = Object.keys(telling(tre)).filter((n) => !vars.includes(n) && n !== "e" && n !== "π");
    if (ukjente.length) return { riktig: false, melding: `Bruk ${vars.join(" og ")}, ikke ${ukjente.join(", ")}.` };
    const punkter = fasit.punkter || [-2.3, -0.7, 0.4, 1.3, 2.9];
    const like = punkter.every((p, k) => {
      const v = {};
      vars.forEach((n, j) => { v[n] = vars.length === 1 ? p : 0.4 + 0.37 * (k + 1) * (j + 1); });
      const ventet = fasit.f(v);
      if (!Number.isFinite(ventet)) return true;
      return nesten(regn(tre, v), ventet, 1e-6);
    });
    if (!like) return { riktig: false };
    if (fasit.form === "faktorisert" && !erFaktorisert(tre)) return { riktig: false, melding: "Uttrykket er likt, men ikke faktorisert." };
    if (fasit.form === "utvidet" && !erUtvidet(tre)) return { riktig: false, melding: "Uttrykket er likt, men parentesene er ikke ganget ut." };
    if (fasit.form === "forenklet" && Object.values(telling(tre)).some((n) => n > 1)) return { riktig: false, melding: "Uttrykket er likt, men kan forenkles mer." };
    return { riktig: true };
  } catch (e) {
    if (e instanceof Uttrykksfeil) return { riktig: false, melding: e.message, uleselig: true };
    throw e;
  }
}
