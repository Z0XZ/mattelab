// mattelab.no – retting av svar i sprintøkten.
//
// En oppgave som kan rettes automatisk, har et fasit-felt:
//   { type: "tall",    verdier: [2, -3], toleranse?, ingen?: true }   løsninger i vilkårlig rekkefølge
//                        margin?: 0.5 godtar svar innenfor ±0,5, for svar med mellomregninger som rundes av
//                        valgfri?: [-3] tall som kan være med i svaret, men ikke må
//   { type: "uttrykk", f: (v) => tall, variabler: ["x"], punkter?, form?: "faktorisert" | "utvidet" | "forenklet" }
//   { type: "par",     navn: ["x", "y"], verdier: [2, -1] }
//   { type: "vektor",  verdier: [3, -2], punkt?: true }      en vektor [3, -2] eller et punkt (3, -2)
//   { type: "egenskap", krav: [{ tekst, sjekk: (g) => bool, melding: (g) => tekst }] }
//   { type: "ulikhet", intervaller: [{ lo, loMed, hi, hiMed }] }  løsningsmengden til en ulikhet, som ulikheter
//                        («x < 1 eller x > 5», «-2 <= x <= 3») eller intervaller («⟨←, 1⟩ ∪ [5, →⟩», «(-∞, 1) U (5, ∞)»)
//   { type: "deler",   deler: [{ navn: "Toppunkt", ord: ["topp"], fasit: { … } }, …], hjelp? }
//                        et svar med flere deler, som «toppunkt (1, 3), bunnpunkt (3, -1)» eller «vokser for …, avtar for …».
//                        Delene finnes med ordene (ord), eller i rekkefølge når svaret ikke har ord: et punkt (x, y) for
//                        deler som er punkter, og resten av svaret for den siste delen.
//   { type: "valg",    valg: [{ verdi: "identitet", ord: ["identitet"] }, …], riktig: "identitet" }  ett ord blant noen få
//   { type: "linje",   punkt: [1, 3], retning: [2, -1] }  en parameterframstilling av en linje. Alle framstillinger
//                        av den samme linja er riktige: «x = 1 + 2t, y = 3 - t», «[x, y] = [5, 1] + s[-4, 2]»
//   uttrykk kan også ha form: "kvotientRest" (polynom + rest/divisor, uten x i noen teller) og "lineaer" (faktorisert helt,
//                        bare lineære faktorer: x(x - 1)(x - 4)). Tall kan ha en enhet etter seg: «6,5 cm», «20 m/s».
//   uttrykk kan også ha form: "enBrok" (én brøk, uten brøker i telleren eller nevneren) og formMelding (egen melding)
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
    .split(";").map((s) => s.trim()).filter(Boolean).flatMap(plussMinus);
}

/** «x = ±2» og «-3 ± sqrt(5)» er to svar. «+-2» regnes som ± bare først i svaret, for 5+-3 er et regnestykke. */
function plussMinus(del) {
  const s = del.replace(/\\pm|\+\/-/g, "±").replace(/(^|=)\s*\+\s*-/, "$1±");
  return s.includes("±") ? [s.replace(/(^|=)\s*±/, "$1").replace(/±/g, "+"), s.replace(/±/g, "-")] : [del];
}

/** Sier eleven at svaret ikke finnes? «ingen», «finnes ikke», «eksisterer ikke», «ikke definert», «udefinert». */
export const sierIngen = (tekst) => /ingen|(finnes|eksisterer|fins)\s+(det\s+)?ikke|ikke\s+(er\s+)?(definert|mulig)|udefinert|ikke\s+noen?\s+(løsning|grense)/i.test(String(tekst));

/** Rydd et vektor- eller punktsvar: «D = (3; -2)», «Toppunkt (3, -2)» og «x = 3, y = -2» → ["3", "-2"]. */
export function vektorDeler(tekst) {
  const xy = String(tekst).match(/^\s*x\s*=\s*(.+?)\s*(?:,\s|;|\bog\b)\s*y\s*=\s*(.+?)\s*\.?\s*$/i);
  if (xy) return [xy[1], xy[2]];
  // Ord foran punktet («Toppunktet er»), men ikke sqrt( og ln( som hører til tallene
  tekst = String(tekst).replace(/^\s*(?:[A-Za-zÆØÅæøå-]{2,}\s*:?\s+|[A-Za-zÆØÅæøå-]{2,}:\s*)+(?=(?:[A-Z]\s*=?\s*)?[[(])/, "").replace(/([\])])\s*\.\s*$/, "$1");
  const deler = delSvar(utenNavn(tekst).replace(/\\left|\\right/g, "").replace(/^\s*[A-Za-z]\s*(?=[[(])/, "").replace(/^\s*[[(]|[\])]\s*$/g, ""));
  // [3,2] uten mellomrom: kommaet skiller koordinatene, ikke desimaler
  if (deler.length === 1 && /^\s*-?\d+,-?\d+\s*$/.test(deler[0])) deler.splice(0, 1, ...deler[0].split(","));
  return deler;
}

/** Svaret slik det ble lest, i TeX, til forhåndsvisning mens eleven skriver. Tom tekst når det ikke kan leses. */
export function svarTex(fasit, tekst) {
  const t = String(tekst ?? "").trim();
  if (!t) return "";
  if (sierIngen(t) && fasit.type === "tall") return "\\text{ingen}";
  try {
    if (fasit.type === "uttrykk" || fasit.type === "egenskap") return tilTex(tolk(utenNavn(t)));
    if (fasit.type === "ulikhet") return ulikhetIntervaller(t) ? t.replace(/<=|≤/g, " \\leq ").replace(/>=|≥/g, " \\geq ").replace(/\beller\b/g, " \\lor ").replace(/\bog\b/g, " \\land ") : "";
    if (fasit.type === "vektor") {
      const d = vektorDeler(t).map((x) => tilTex(tolk(x)));
      return d.length === 2 ? (fasit.punkt ? `(${d.join(", ")})` : `[${d.join(", ")}]`) : "";
    }
    if (fasit.type === "deler") { const d = delerAv(fasit, t); return d ? d.map((x, i) => `\\text{${fasit.deler[i].navn}: } ${svarTex(fasit.deler[i].fasit, x) || "?"}`).join(", \\; ") : ""; }
    if (fasit.type === "valg") { const v = valgAv(fasit, t); return v ? `\\text{${v}}` : ""; }
    if (fasit.type === "linje") { const l = linjeAv(t); return l ? `x = ${tilTex(l.x)}, \\; y = ${tilTex(l.y)}` : ""; }
    const par = fasit.type === "par" && parDeler(fasit, t);
    if (par) return fasit.navn.map((n) => `${n} = ${tilTex(tolk(par[n]))}`).join(", \\; ");
    if (fasit.type === "par") return delSvar(t).map((d) => { const n = d.match(/^\s*([a-zA-Z])\s*=/); return (n ? n[1] + " = " : "") + tilTex(tolk(utenNavn(d))); }).join(", \\; ");
    return delSvar(t).map((d) => tilTex(tolk(utenNavn(d)))).join(", \\; ");
  } catch (e) {
    return "";
  }
}

/** Kort hjelp til hvordan svaret skal skrives, til svarfeltet. */
export function hjelpFor(fasit) {
  if (fasit.type === "par") return `Skriv ${fasit.navn.map((n) => `${n} = …`).join(", ")}`;
  if (fasit.type === "linje") return "Skriv for eksempel x = 1 + 2t, y = 3 - t.";
  if (fasit.type === "valg") return `Skriv ${fasit.valg.map((v) => v.verdi).join(", ").replace(/, ([^,]*)$/, " eller $1")}.`;
  if (fasit.type === "deler") return fasit.hjelp || `Skriv ${fasit.deler.map((d) => `${d.navn.toLowerCase()} …`).join(", ")}.`;
  if (fasit.type === "vektor") return fasit.punkt ? "Skriv punktet som (3, -2)." : "Skriv vektoren som [3, -2].";
  if (fasit.type === "uttrykk") return "Skriv for eksempel 3x^2 - 2x + 1 eller (x + 3)(x - 5). Bruk ^ for potens og sqrt( ) for rot.";
  if (fasit.type === "ulikhet") return "Skriv for eksempel x < 1 eller x > 5, eller -2 <= x <= 3. Bruk <= for ≤ og >= for ≥.";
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

const ENHET = "cm|mm|dm|km|m\\/s|km\\/h|km\\/t|mg\\/l|m|kg|g|s|h|t|°c|°|gb|kr|kroner|prosent|%|prosentpoeng|grader|meter|kilometer|centimeter|liter|sek|sekunder?|min|minutter|minutt|timer?|dager|dag|døgn|uker|måneder|år|kilowattimer?|kwh|personer|innbyggere|besøkende|stk|ganger|runder|løsninger";
const ENHET_BAK = new RegExp(`(\\d|\\))\\s*(?:${ENHET})\\s*(?:²|³|\\^2|\\^3)?(?:\\s*(?:per|pr\\.?|i)\\s+[a-zæøå]+)?\\s*\\.?\\s*$`, "i");
/** Fjern en enhet etter et tall: «6,5 cm» → «6,5», «12 cm²» → «12», «4 timer» → «4», «-13 m/s» → «-13». */
const utenEnhet = (t) => String(t).replace(ENHET_BAK, "$1");

/**
 * Tallene i et svar med navn: «a = 2, b = -1», «K=100 c=1», «Loddrett: x = 1. Vannrett: y = 4.» → { a: "2", b: "-1" }.
 * null når ikke hvert navn står nøyaktig én gang foran et likhetstegn.
 */
export function parDeler(fasit, tekst) {
  const t = String(tekst).replace(/\\approx|≈/g, "="), treff = [...t.matchAll(/(^|[^A-Za-zÆØÅæøå])([A-Za-z])\s*=/g)];
  const ut = {};
  for (const n of fasit.navn) {
    const mine = treff.map((m, i) => ({ m, i })).filter(({ m }) => m[2] === n);
    if (mine.length !== 1) return null;
    const { m, i } = mine[0], fra = m.index + m[0].length, til = i + 1 < treff.length ? treff[i + 1].index + treff[i + 1][1].length : t.length;
    ut[n] = t.slice(fra, til).split(/,\s|;|\.\s|\s(?:og|så)\s/)[0].replace(/[\s,.]+$/, "").trim();
    if (!ut[n]) return null;
  }
  return ut;
}

/** Verdien av et tallsvar. Godtar brøk, rot og desimalkomma. */
function tallverdi(tekst) {
  const tre = tolk(utenEnhet(utenNavn(tekst)));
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
      if (sierIngen(tekst)) return { riktig: !!fasit.ingen };
      if (fasit.ingen) return { riktig: false };
      const lik = likTall(fasit);
      let verdier = delSvar(tekst).map(tallverdi);
      // valgfri: tall som kan være med, men ikke må («x = -3 er en løsning. Finn de andre»)
      if (fasit.valgfri) verdier = verdier.filter((v) => !fasit.valgfri.some((f) => lik(v, f)));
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
      const par = parDeler(fasit, tekst);
      if (par) return { riktig: fasit.navn.every((n, i) => nesten(tallverdi(par[n]), fasit.verdier[i], 1e-9)) };
      const deler = delSvar(tekst);
      if (deler.length !== fasit.navn.length) return { riktig: false, melding: `Skriv ${fasit.navn.map((n) => `${n} = …`).join(", ")}.`, uleselig: true };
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
    if (fasit.type === "valg") {
      const v = valgAv(fasit, tekst);
      if (!v) return { riktig: false, melding: hjelpFor(fasit), uleselig: true };
      return { riktig: v === fasit.riktig };
    }
    if (fasit.type === "linje") {
      const l = linjeAv(tekst);
      if (!l) return { riktig: false, melding: "Skriv for eksempel x = 1 + 2t, y = 3 - t.", uleselig: true };
      const ukjente = [...new Set([...Object.keys(telling(l.x)), ...Object.keys(telling(l.y))])].filter((n) => n !== "e" && n !== "π");
      if (ukjente.length > 1) return { riktig: false, melding: `Bruk bare én parameter, for eksempel t, ikke ${ukjente.join(" og ")}.` };
      const p = ukjente[0] || "t";
      const pkt = (s) => [regn(l.x, { [p]: s }), regn(l.y, { [p]: s })];
      const [p0, p1, p2, p3] = [0, 1, 2, -1.3].map(pkt), d = [p1[0] - p0[0], p1[1] - p0[1]];
      const lineaer = [[p2, 2], [p3, -1.3]].every(([q, s]) => nesten(q[0], p0[0] + s * d[0], 1e-9) && nesten(q[1], p0[1] + s * d[1], 1e-9));
      if (!lineaer || ![...p0, ...d].every(Number.isFinite)) return { riktig: false, melding: `Både x og y skal være på formen tall + tall · ${p}.` };
      if (Math.abs(d[0]) < 1e-12 && Math.abs(d[1]) < 1e-12) return { riktig: false, melding: "Retningsvektoren kan ikke være [0, 0]." };
      const [rx, ry] = fasit.retning, kryss = (a, b) => a[0] * b[1] - a[1] * b[0];
      const skala = Math.hypot(rx, ry) * Math.max(1, Math.hypot(...d), Math.hypot(p0[0] - fasit.punkt[0], p0[1] - fasit.punkt[1]));
      const parallell = Math.abs(kryss(d, fasit.retning)) <= 1e-9 * skala;
      const paa = Math.abs(kryss([p0[0] - fasit.punkt[0], p0[1] - fasit.punkt[1]], fasit.retning)) <= 1e-9 * skala;
      return { riktig: parallell && paa };
    }
    if (fasit.type === "deler") {
      const d = delerAv(fasit, tekst);
      const hjelp = fasit.hjelp || `Skriv ${fasit.deler.map((x) => `${x.navn.toLowerCase()} …`).join(", ")}.`;
      if (!d) return { riktig: false, melding: hjelp, uleselig: true };
      const res = d.map((x, i) => sjekk(fasit.deler[i].fasit, x));
      if (res.every((r) => r.riktig)) return { riktig: true };
      const feil = fasit.deler.filter((_, i) => !res[i].riktig).map((x) => x.navn.toLowerCase());
      if (res.some((r) => r.uleselig)) return { riktig: false, melding: hjelp, uleselig: true };
      return { riktig: false, melding: feil.length < fasit.deler.length ? `Se på ${feil.join(" og ")} en gang til.` : undefined };
    }
    if (fasit.type === "ulikhet") {
      const l = ulikhetIntervaller(tekst);
      if (!l) return { riktig: false, melding: "Skriv svaret som ulikheter, for eksempel x < 1 eller x > 5, eller -2 <= x <= 3.", uleselig: true };
      // «x < 1 og x > 5» betyr ofte «eller» i en oppramsing («vokser for x < 1 og x > 5»)
      if (!ryddIntervaller(l).length && ryddIntervaller(fasit.intervaller).length && /\bog\b/.test(tekst)) { const m = ulikhetIntervaller(tekst.replace(/\bog\b/g, "eller")); if (m) return { riktig: intervallNokkel(m) === intervallNokkel(fasit.intervaller) }; }
      return { riktig: intervallNokkel(l) === intervallNokkel(fasit.intervaller) };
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
    if (fasit.form === "forenklet" && Object.values(telling(tre)).some((n) => n > 1)) return { riktig: false, melding: fasit.formMelding || "Uttrykket er likt, men kan forenkles mer." };
    if (fasit.form === "enBrok" && !erEnBrok(tre)) return { riktig: false, melding: "Uttrykket er likt, men skriv det som én brøk." };
    if (fasit.form === "kvotientRest" && !erKvotientRest(tre)) return { riktig: false, melding: fasit.formMelding || "Uttrykket er likt, men skriv det som et polynom pluss resten delt på divisoren." };
    if (fasit.form === "lineaer" && !erLineaerFaktorisert(tre)) return { riktig: false, melding: fasit.formMelding || "Uttrykket er likt, men kan faktoriseres mer." };
    return { riktig: true };
  } catch (e) {
    if (e instanceof Uttrykksfeil) return { riktig: false, melding: e.message, uleselig: true };
    throw e;
  }
}

// ---------------------------------------------------------------- én brøk og ulikheter

const utenParentes = (n) => (n.t === "parentes" ? utenParentes(n.a) : n);
const harDeling = (n) => !!n && ((n.t === "op" && n.op === "/") || harDeling(n.a) || harDeling(n.b));
/** Er uttrykket én brøk: teller / nevner, uten brøker inni? Et minus foran er lov. */
const harX = (n) => "x" in telling(n);
/** Polynom + rest/divisor: ingen brøk har x i telleren. */
function erKvotientRest(n) {
  if (!n) return true;
  if (n.t === "op" && n.op === "/" && harX(n.a)) return false;
  return erKvotientRest(n.a) && erKvotientRest(n.b);
}
/** Faktorene i et produkt: a · b, (…)^n, −(…). */
function faktorer(n, ut = []) {
  n = utenParentes(n);
  if (n.t === "neg") return faktorer(n.a, ut);
  if (n.t === "op" && n.op === "*") { faktorer(n.a, ut); faktorer(n.b, ut); return ut; }
  if (n.t === "op" && n.op === "^" && !harX(n.b)) return faktorer(n.a, ut);
  ut.push(n);
  return ut;
}
/** Faktorisert helt: et produkt der hver faktor med x er lineær (ax + b). */
function erLineaerFaktorisert(tre) {
  const f = faktorer(tre);
  if (f.length < 2 && !(f.length === 1 && utenParentes(tre).t === "op")) return false;
  return f.every((n) => {
    if (!harX(n)) return true;
    const v = [0.3, 1.1, 2.4, 3.7].map((x) => regn(n, { x }));
    const s1 = (v[1] - v[0]) / 0.8, s2 = (v[2] - v[1]) / 1.3, s3 = (v[3] - v[2]) / 1.3;
    return Math.abs(s1 - s2) < 1e-9 * (1 + Math.abs(s1)) && Math.abs(s2 - s3) < 1e-9 * (1 + Math.abs(s2)) && Math.abs(s1) > 1e-12;
  });
}

function erEnBrok(tre) {
  let n = utenParentes(tre);
  if (n.t === "neg") n = utenParentes(n.a);
  return n.t === "op" && n.op === "/" && !harDeling(n.a) && !harDeling(n.b);
}

const UENDELIG = /^(\+?(∞|inf|uendelig|→))$/i, MINUS_UENDELIG = /^(-(∞|inf|uendelig)|←)$/i;
function endepunkt(t) {
  const s = String(t).trim().replace(/−/g, "-");
  if (UENDELIG.test(s)) return Infinity;
  if (MINUS_UENDELIG.test(s)) return -Infinity;
  const v = regn(tolk(s), {});
  if (!Number.isFinite(v)) throw new Uttrykksfeil("Forstår ikke endepunktet.");
  return v;
}
const rundAv = (x) => (Number.isFinite(x) ? Math.round(x * 1e9) / 1e9 : x);

/** Slå sammen og sorter intervaller, så samme mengde alltid gir samme liste. */
function ryddIntervaller(liste) {
  const l = liste.filter((i) => i.lo < i.hi || (i.lo === i.hi && i.loMed && i.hiMed)).map((i) => ({ ...i, lo: rundAv(i.lo), hi: rundAv(i.hi), loMed: i.loMed && Number.isFinite(i.lo), hiMed: i.hiMed && Number.isFinite(i.hi) }))
    .sort((a, b) => a.lo - b.lo || (b.loMed - a.loMed));
  const ut = [];
  for (const i of l) {
    const s = ut[ut.length - 1];
    if (s && (i.lo < s.hi || (i.lo === s.hi && (s.hiMed || i.loMed)))) {
      if (i.hi > s.hi) { s.hi = i.hi; s.hiMed = i.hiMed; } else if (i.hi === s.hi) s.hiMed = s.hiMed || i.hiMed;
    } else ut.push({ ...i });
  }
  return ut;
}
/** En fast tekst for en mengde, til sammenligning og til nøkler for typiske feil. */
export const intervallNokkel = (liste) => "ul:" + ryddIntervaller(liste).map((i) => `${i.loMed ? "[" : "("}${i.lo};${i.hi}${i.hiMed ? "]" : ")"}`).join("u");

/** Én ulikhet med x: «x < 3», «3 > x», «-2 <= x < 5». Gir et intervall. */
function ulikhetsledd(ledd) {
  const deler = ledd.split(/(<=|>=|<|>)/).map((d) => d.trim());
  const xPlass = deler.findIndex((d, i) => i % 2 === 0 && d === "x");
  if (xPlass < 0 || (deler.length !== 3 && deler.length !== 5)) throw new Uttrykksfeil("Forstår ikke ulikheten.");
  const i = { lo: -Infinity, loMed: false, hi: Infinity, hiMed: false };
  // Hvert par «tall op x» eller «x op tall» gir en grense
  for (let k = 1; k < deler.length; k += 2) {
    const venstre = deler[k - 1], op = deler[k], hoyre = deler[k + 1];
    if (venstre !== "x" && hoyre !== "x") throw new Uttrykksfeil("Forstår ikke ulikheten.");
    const tallet = endepunkt(venstre === "x" ? hoyre : venstre);
    // Snu til «x op tall»
    const o = venstre === "x" ? op : { "<": ">", "<=": ">=", ">": "<", ">=": "<=" }[op];
    if (o === "<" || o === "<=") { i.hi = tallet; i.hiMed = o === "<="; } else { i.lo = tallet; i.loMed = o === ">="; }
  }
  return i;
}

/**
 * Løsningsmengden i et svar på en ulikhet, som intervaller: [{ lo, loMed, hi, hiMed }], eller null når svaret ikke kan leses.
 * Godtar ulikheter med «eller» (∨) og «og», og intervaller med ⟨ ⟩, ( ), [ ] og ∪.
 */
export function ulikhetIntervaller(tekst) {
  let s = String(tekst ?? "").split(/,?\s*alts[åa]\s*/i)[0].trim();
  if (!s) return null;
  s = s.replace(/\$/g, "").replace(/\\left|\\right/g, "").replace(/\\leq|\\le(?![a-z])|≤|=</g, "<=").replace(/\\geq|\\ge(?![a-z])|≥|=>/g, ">=")
    .replace(/\\lt/g, "<").replace(/\\gt/g, ">").replace(/\\langle|〈/g, "⟨").replace(/\\rangle|〉/g, "⟩").replace(/\\cup/g, "∪").replace(/\\in(?![a-z])/g, "∈")
    .replace(/\\infty/g, "∞").replace(/\\leftarrow/g, "←").replace(/\\rightarrow/g, "→").replace(/\\lor|∨|\|\||\s+v\s+/g, " eller ").replace(/\\land|∧|&&/g, " og ")
    .replace(/[{}]/g, "").replace(/−/g, "-");
  try {
    // Intervaller: x ∈ ⟨←, 1⟩ ∪ [5, →⟩
    if (/[∪]|\bU\b|∈/.test(s) || /^[\[\(⟨\]]/.test(s.replace(/^x\s*/, ""))) {
      const deler = s.replace(/^x\s*∈\s*/, "").split(/∪|\bU\b/).map((d) => d.trim()).filter(Boolean);
      const liste = deler.map((d) => {
        const m = d.match(/^([\[\(⟨<\]])\s*([^,;]+?)\s*[,;]\s*([^,;]+?)\s*([\]\)⟩>\[])$/);
        if (!m) throw new Uttrykksfeil("Forstår ikke intervallet.");
        return { lo: endepunkt(m[2]), loMed: m[1] === "[", hi: endepunkt(m[3]), hiMed: m[4] === "]" };
      });
      return liste.length ? liste : null;
    }
    // Ulikheter: «x < 1 eller x > 5», «-2 <= x <= 3», «x > -2 og x < 3»
    const liste = s.split(/\s+eller\s+|\s+or\s+|;/i).map((d) => d.trim()).filter(Boolean).map((d) => {
      const og = d.split(/\s+og\s+|\s+and\s+/i).map(ulikhetsledd);
      return og.reduce((a, b) => ({ lo: Math.max(a.lo, b.lo), loMed: a.lo > b.lo ? a.loMed : b.lo > a.lo ? b.loMed : a.loMed && b.loMed,
        hi: Math.min(a.hi, b.hi), hiMed: a.hi < b.hi ? a.hiMed : b.hi < a.hi ? b.hiMed : a.hiMed && b.hiMed }));
    });
    return liste.length ? liste : null;
  } catch (e) {
    if (e instanceof Uttrykksfeil) return null;
    throw e;
  }
}

// ---------------------------------------------------------------- svar med flere deler

/** Rydd en del av et svar: ord og tegn som skiller delene, foran og bak. */
const ryddDel = (t) => t.split(/\.\s/)[0]
  // Ord foran og bak delen («asymptoter», «y-aksen i», «fra»), men ikke «ingen», ln, lg eller sqrt
  .replace(/^(\s*(?!ingen\b|ln\b|lg\b|sqrt\b)[A-Za-zÆØÅæøå][A-Za-zÆØÅæøå-]+[\s:,]*)+/i, "")
  .replace(/^[\s:=,;.]*((punkt(et)?|er|for|i|når)(?![A-Za-zÆØÅæøå])|:)?[\s:,;]*/i, "")
  .replace(/([\s,;.]+(?!ingen\b)[A-Za-zÆØÅæøå][A-Za-zÆØÅæøå-]+)+[\s,;.]*$/i, "")
  .replace(/[\s,;.]*(og|samt)?[\s,;.]*$/i, "").trim();

/** Del et svar etter delene i fasiten. Gir en tekst per del, eller null. */
export function delerAv(fasit, tekst) {
  const t = String(tekst).replace(/\$/g, " ");
  const liten = t.toLowerCase();
  // Med ord: finn der hver del starter
  const lengde = [];
  const start = fasit.deler.map((d, k) => {
    const treff = (d.ord ?? [d.navn]).map((o) => [liten.indexOf(o.toLowerCase()), o.length]).filter(([i]) => i >= 0).sort((a, b) => a[0] - b[0]);
    lengde[k] = treff.length ? treff[0][1] : 0;
    return treff.length ? treff[0][0] : -1;
  });
  if (start.every((i) => i >= 0) && new Set(start).size === start.length) {
    const rekke = start.map((s, i) => ({ s, i })).sort((a, b) => a.s - b.s), ut = [];
    rekke.forEach(({ s, i }, k) => {
      const slutt = k + 1 < rekke.length ? rekke[k + 1].s : t.length;
      ut[i] = ryddDel(t.slice(s + lengde[i], slutt).replace(/^[A-Za-zÆØÅæøå'’]+/, ""));
    });
    return ut.every(Boolean) ? ut : null;
  }
  // Uten ord (eller bare noen av dem): punkter i rekkefølge, og resten til den ene delen som ikke er et punkt
  const alleOrd = fasit.deler.flatMap((d) => d.ord ?? [d.navn]).map((o) => o.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  // Ordene fjernes, men ikke fra en del som er et valg (der er ordet selve svaret)
  const harValg = fasit.deler.some((d) => d.fasit.type === "valg");
  let rest = alleOrd.length && !harValg ? t.replace(new RegExp(`[A-Za-zÆØÅæøå]*(${alleOrd.join("|")})[A-Za-zÆØÅæøå]*`, "gi"), " ") : t;
  const ut = fasit.deler.map((d) => {
    if (d.fasit.type === "vektor" && d.fasit.punkt) {
      // Første parentes med komma i, med parenteser inni: (−2, −e^(−2))
      for (let i = rest.indexOf("("); i >= 0; i = rest.indexOf("(", i + 1)) {
        let dybde = 0, j = i;
        for (; j < rest.length; j++) { if (rest[j] === "(") dybde++; else if (rest[j] === ")" && --dybde === 0) break; }
        if (j >= rest.length) return null;
        const del = rest.slice(i, j + 1);
        if (!/,/.test(del)) continue;
        rest = rest.slice(0, i) + " ; " + rest.slice(j + 1);
        return del;
      }
      return null;
    }
    return undefined;
  });
  const andre = ut.map((x, i) => (x === undefined ? i : -1)).filter((i) => i >= 0);
  // Bare enkle tall: del i rekkefølge, «6,55 og 29,5»
  if (andre.length > 1 && andre.every((i) => fasit.deler[i].fasit.type === "tall" && fasit.deler[i].fasit.verdier.length === 1)) {
    const tall = delSvar(rest.replace(/;/g, " ")).map((x) => ryddDel(x)).filter((x) => /\d/.test(x));
    if (tall.length !== andre.length) return null;
    andre.forEach((i, k) => { ut[i] = tall[k]; });
    return ut.every(Boolean) ? ut : null;
  }
  if (andre.length > 1 || ut.includes(null)) return null;
  if (andre.length === 1) { const r = rest.replace(/^[\s;,]*(og)?[\s;,]*/i, "").replace(/\s;\s/g, " "); ut[andre[0]] = fasit.deler[andre[0]].fasit.type === "valg" ? r.trim() : ryddDel(r); }
  else if (ryddDel(rest.replace(/;/g, " ").replace(/\bog\b/g, " ")).length) return null;
  return ut.every(Boolean) ? ut : null;
}

// ---------------------------------------------------------------- parameterframstillinger

/** Les en parameterframstilling: «x = 1 + 2t, y = 3 - t» eller «[x, y] = [1, 3] + t[2, -1]». Gir { x, y } som uttrykkstrær, eller null. */
export function linjeAv(tekst) {
  const s = String(tekst).replace(/\$/g, " ").replace(/\\left|\\right/g, "").replace(/\\begin\{cases\}|\\end\{cases\}/g, " ").replace(/\\\\/g, ";").replace(/&/g, " ").trim();
  // Vektorform: [x, y] = [1, 3] + t[2, -1], (x, y) = (1, 3) + t · (2, -1)
  const v = s.replace(/^.*?[\[(]\s*x\s*,\s*y\s*[\])]\s*=\s*/i, "").replace(/^\s*[a-zA-Zℓ]\s*:\s*/, "")
    .match(/^[\[(]([^\[\]()]*)[\])]\s*\+\s*([a-zA-Z])\s*(?:\*|\\cdot|·)?\s*[\[(]([^\[\]()]*)[\])]\s*$/);
  if (v) {
    const p = vektorDeler(`[${v[1]}]`), r = vektorDeler(`[${v[3]}]`);
    if (p.length !== 2 || r.length !== 2) return null;
    try { return { x: tolk(`(${p[0]}) + (${r[0]})*${v[2]}`), y: tolk(`(${p[1]}) + (${r[1]})*${v[2]}`) }; } catch (e) { return null; }
  }
  // Koordinatform: x = …, y = …
  const m = s.match(/(?:^|[^a-zA-Z])x\s*=\s*(.+?)\s*(?:,|;|\bog\b|\n)\s*y\s*=\s*(.+?)\s*[.;]?\s*$/);
  if (!m) return null;
  try { return { x: tolk(m[1]), y: tolk(m[2]) }; } catch (e) { return null; }
}

// ---------------------------------------------------------------- ett ord blant noen få

/**
 * Hvilket valg svaret nevner, eller null når det er uklart. Eleven kan begrunne: «Identitet, fordi uttrykkene er like»
 * er identitet, og «ikke en likning, men en identitet» også. Først ser vi bare på det som står foran begrunnelsen.
 */
export function valgAv(fasit, tekst) {
  const t = String(tekst).toLowerCase().replace(/ikke\s+(?:(?:bare|noen?|noe|en|et|er|det|dette)\s+)*[a-zæøå]+/g, " ");
  // «Verken toppunkt eller bunnpunkt» er ett svar, selv om det nevner de andre valgene
  const verken = fasit.valg.find((v) => (v.ord || []).includes("verken"));
  if (verken && /(^|[^a-zæøå])h?verken /.test(t)) return verken.verdi;
  const finn = (s) => fasit.valg.filter((v) => (v.ord || [v.verdi]).some((o) => new RegExp(`(^|[^a-zæøå])${o.toLowerCase()}`).test(s)));
  for (const del of [...t.split(/[,.;:]|\s(?:fordi|siden|men|da|når|som)\s/), t]) {
    const treff = finn(del);
    if (treff.length) return treff.length === 1 ? treff[0].verdi : null;
  }
  return null;
}
