// mattelab.no – retting av svar i sprintøkten.
//
// En oppgave som kan rettes automatisk, har et fasit-felt:
//   { type: "tall",    verdier: [2, -3], toleranse?, ingen?: true }   løsninger i vilkårlig rekkefølge
//                        margin?: 0.5 godtar svar innenfor ±0,5, for svar med mellomregninger som rundes av
//   { type: "uttrykk", f: (v) => tall, variabler: ["x"], punkter?, form?: "faktorisert" | "utvidet" | "forenklet" }
//   { type: "par",     navn: ["x", "y"], verdier: [2, -1] }
//   { type: "vektor",  verdier: [3, -2], punkt?: true }      en vektor [3, -2] eller et punkt (3, -2)
//   { type: "egenskap", krav: [{ tekst, sjekk: (g) => bool, melding: (g) => tekst }] }
//   { type: "ulikhet", intervaller: [{ lo, loMed, hi, hiMed }] }  løsningsmengden til en ulikhet, som ulikheter
//                        («x < 1 eller x > 5», «-2 <= x <= 3») eller intervaller («⟨←, 1⟩ ∪ [5, →⟩», «(-∞, 1) U (5, ∞)»)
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
    if (fasit.type === "ulikhet") return ulikhetIntervaller(t) ? t.replace(/<=|≤/g, " \\leq ").replace(/>=|≥/g, " \\geq ").replace(/\beller\b/g, " \\lor ").replace(/\bog\b/g, " \\land ") : "";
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
    if (fasit.type === "ulikhet") {
      const l = ulikhetIntervaller(tekst);
      if (!l) return { riktig: false, melding: "Skriv svaret som ulikheter, for eksempel x < 1 eller x > 5, eller -2 <= x <= 3.", uleselig: true };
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
