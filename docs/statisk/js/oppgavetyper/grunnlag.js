// Oppgavetyper: «Klar for 1T», grunnlaget fra mellomtrinnet og ungdomsskolen som 1T bygger på.
//
// Åtte deler, hver med fire steg fra omtrent mellomtrinnsnivå til starten av 1T. Hver del er en vanlig oppgavetype
// (fag GR), så den virker i oppgavegeneratoren, sprinten og på elevsiden, og kartleggingen (grunnlag/kartlegging.js)
// kan be om en oppgave på et bestemt steg med lagSteg(n, r).
//
// En oppgavemal er en funksjon (r) → { instruks, kort, tekst, svar, losning, data: { fasit, feil } }.
// Tallene velges slik at svarene blir pene, og oppgavene kan løses uten kalkulator.
// Feilsvarene (feil) er typiske misoppfatninger. Eleven får forklaringen når svaret passer med en av dem.

import { tex, ggd, ikkeNull, texBrok, koef, pm, lin, P, nokkelTall, nokkelUttrykk, nokkelUttrykkAB } from "./hjelp.js";
import lineaereLikninger, { lagOppgave as lagLikning } from "./lineaere-likninger.js";

// ---------------------------------------------------------------- felles

/** Et tall i TeX med desimalkomma: 0.25 → 0{,}25, -7 → -7. */
export function tallTex(v) {
  const x = Math.round(v * 1e6) / 1e6;
  return String(x).replace(".", "{,}");
}
/** Et tall slik en elev skriver det: 0.25 → «0,25». */
const tallTekst = (v) => String(Math.round(v * 1e6) / 1e6).replace(".", ",");

/** Et feilsvar som tall. Feilsvar som er like det riktige svaret, tas bort senere. */
const feilTall = (v, hva, steg) => ({ svar: tex(tallTex(v)), hva, ...(steg ? { steg } : {}), nokkel: nokkelTall([v]), verdi: v });
/** Et feilsvar som brøk t/n. */
const feilBrok = (t, n, hva, steg) => ({ svar: tex(texBrok(t, n)), hva, ...(steg ? { steg } : {}), nokkel: nokkelTall([t / n]), verdi: t / n });

/** Bare feilsvar som er gyldige og ulike det riktige svaret og hverandre. */
function rensFeil(feil, riktig) {
  const sett = new Set(), ut = [];
  for (const f of feil) {
    if (!f || f.verdi === undefined) { if (f) ut.push(f); continue; }
    if (!Number.isFinite(f.verdi) || Math.abs(f.verdi - riktig) < 1e-9 || sett.has(f.nokkel)) continue;
    sett.add(f.nokkel);
    const { verdi, ...rest } = f;
    ut.push(rest);
  }
  return ut;
}

/**
 * En oppgave med et tall som svar.
 * { instruks, uttrykk (TeX, til kort), tekst?, verdi, svarTex?, losning, feil: [feilTall(…)], forkortet?, enhet? }
 */
function tallOppgave({ instruks, uttrykk, tekst, verdi, svarTex, losning = [], feil = [], forkortet = false, enhet = "", brok = null }) {
  const kort = uttrykk ? tex(uttrykk) : tekst;
  const svarT = svarTex || tallTex(verdi);
  const fasitTekst = brok ? `${brok[0]}/${brok[1]}` : tallTekst(verdi);
  return {
    instruks, kort, tekst: tekst || `${instruks.replace(/\.$/, "")}: ${kort}`,
    // «cm^2» skrives som \text{ cm}^2, for ^ virker ikke inne i \text{}
    svar: tex(svarT + (enhet ? (enhet.endsWith("^2") ? `\\text{ ${enhet.slice(0, -2)}}^2` : `\\text{ ${enhet}}`) : "")),
    losning,
    data: { fasit: { type: "tall", verdier: [verdi], tekst: fasitTekst, ...(forkortet ? { forkortet: true } : {}) }, feil: rensFeil(feil, verdi), verdi },
  };
}

/**
 * En oppgave med et uttrykk som svar. f(v) gir verdien for variablene. form: "forenklet" | "utvidet" | "faktorisert".
 * feil: [{ svar, hva, f }] der f er feiluttrykket som funksjon av variablene.
 */
function uttrykkOppgave({ instruks, uttrykk, tekst, svarTex, svarTekst, f, variabler = ["x"], form, losning = [], feil = [] }) {
  const kort = uttrykk ? tex(uttrykk) : tekst;
  const nokkel = (g) => (variabler.length === 1 ? nokkelUttrykk((x) => g({ [variabler[0]]: x })) : nokkelUttrykkAB((a, b) => g({ [variabler[0]]: a, [variabler[1]]: b })));
  const riktig = nokkel(f), sett = new Set([riktig]);
  const ut = [];
  for (const x of feil) {
    const k = nokkel(x.f);
    if (sett.has(k)) continue;
    sett.add(k);
    ut.push({ svar: x.svar, hva: x.hva, ...(x.steg ? { steg: x.steg } : {}), nokkel: k });
  }
  return {
    instruks, kort, tekst: tekst || `${instruks.replace(/\.$/, "")}: ${kort}`,
    svar: tex(svarTex), losning,
    data: { fasit: { type: "uttrykk", f, variabler, ...(form ? { form } : {}), tekst: svarTekst }, feil: ut },
  };
}

/** Lag en oppgavetype fra fire steg: { 1: { navn, maler: [r → oppgave] }, … }. */
function lagType({ id, tittel, beskrivelse, tema, steg }) {
  const type = {
    id, tittel, beskrivelse, fag: ["GR"], tema, samles: true, grunnlag: true,
    steg: Object.fromEntries([1, 2, 3, 4].map((n) => [n, steg[n].navn])),
    innstillinger: [
      { id: "steg", type: "flervalg", tittel: "Steg", valg: [1, 2, 3, 4].map((n) => ({ verdi: n, tekst: `${n}: ${steg[n].navn}` })), standard: [1, 2, 3, 4] },
    ],
    /** En oppgave på et bestemt steg (1–4). Kartleggingen og øvingen bruker denne. */
    lagSteg(n, r) {
      const o = r.velg(steg[n].maler)(r);
      o.data.steg = n;
      // Hvert feilsvar har en utregning (til «Finn feilen»). Mangler den, er det oppgaven og feilsvaret.
      const start = /\$/.test(o.kort || "") ? o.kort : o.tekst;
      o.data.feil = (o.data.feil || []).map((f) => (f.steg?.length ? f : { ...f, steg: [start, f.svar] }));
      o.plass = o.plass || 2;
      return o;
    },
    lag(r, innst) { return type.lagSteg(r.velg(innst.steg), r); },
    fasit: (o) => o.data.fasit,
    feil: (o) => o.data.feil || [],
    kontroller(o) {
      const f = o.data.fasit;
      if (f.type === "tall" && !f.verdier.every(Number.isFinite)) return ["svaret er ikke et tall"];
      if (f.type === "tall" && f.verdier.some((v) => Math.abs(v) > 1e7)) return ["svaret er for stort"];
      return o.data.kontroll ? o.data.kontroll() : [];
    },
  };
  return type;
}

const velgUlike = (r, a, b) => { const x = r.heltall(a, b); let y; do y = r.heltall(a, b); while (y === x); return [x, y]; };

// ---------------------------------------------------------------- 1 Tall og regnerekkefølge

const tall = lagType({
  id: "gr-tall", tittel: "Tall og regnerekkefølge", tema: ["tall"],
  beskrivelse: "Gangetabellen, negative tall og regnerekkefølge. Grunnlaget for all regning med uttrykk i 1T.",
  steg: {
    1: { navn: "Gangetabell og deling", maler: [
      (r) => { const a = r.heltall(3, 9), b = r.heltall(3, 9);
        return tallOppgave({ instruks: "Regn ut.", uttrykk: `${a} \\cdot ${b}`, verdi: a * b, losning: [`$${a} \\cdot ${b}$ betyr ${a} grupper med ${b} i hver.`],
          feil: [feilTall(a + b, "La sammen i stedet for å gange."), feilTall(a * (b - 1), "Én rad for lite i gangetabellen."), feilTall(a * (b + 1), "Én rad for mye i gangetabellen.")] }); },
      (r) => { const b = r.heltall(3, 9), q = r.heltall(3, 9), a = b * q;
        return tallOppgave({ instruks: "Regn ut.", uttrykk: `${a} : ${b}`, verdi: q, losning: [`Hvor mange ganger går ${b} opp i ${a}? $${b} \\cdot ${q} = ${a}$.`],
          feil: [feilTall(a - b, "Trakk fra i stedet for å dele."), feilTall(q + 1, "Én for mye. Sjekk med gangetabellen."), feilTall(q - 1, "Én for lite. Sjekk med gangetabellen.")] }); },
    ] },
    2: { navn: "Pluss og minus med negative tall", maler: [
      (r) => { const a = -r.heltall(2, 12), b = r.heltall(1, 15);
        return tallOppgave({ instruks: "Regn ut.", uttrykk: `${a} + ${b}`, verdi: a + b, losning: [`Start på ${a} på tallinja og gå ${b} til høyre.`],
          feil: [feilTall(a - b, "La sammen tallene og beholdt minus. Når du legger til, går du mot høyre på tallinja."), feilTall(-(a + b), "Fikk feil fortegn. Tenk på tallinja.")] }); },
      (r) => { const a = r.heltall(1, 9), b = r.heltall(a + 2, 15);
        return tallOppgave({ instruks: "Regn ut.", uttrykk: `${a} - ${b}`, verdi: a - b, losning: [`Du trekker fra mer enn du har, så svaret blir negativt.`, `$${b} - ${a} = ${b - a}$, så $${a} - ${b} = ${a - b}$.`],
          feil: [feilTall(b - a, "Trakk det minste tallet fra det største og glemte minus."), feilTall(-(a + b), "La sammen tallene.")] }); },
      (r) => { const a = r.heltall(-9, 9), b = r.heltall(2, 9);
        return tallOppgave({ instruks: "Regn ut.", uttrykk: `${a} - (-${b})`, verdi: a + b, losning: ["To minus etter hverandre blir pluss.", tex(`${a} - (-${b}) = ${a} + ${b} = ${a + b}`)],
          feil: [feilTall(a - b, "To minus etter hverandre blir pluss: $-(-" + b + ") = +" + b + "$.")] }); },
    ] },
    3: { navn: "Gange og dele med negative tall, regnerekkefølge", maler: [
      (r) => { const x = ikkeNull(r, -9, 9), y = -r.heltall(2, 9);
        return tallOppgave({ instruks: "Regn ut.", uttrykk: `${P(x)} \\cdot ${P(y)}`, verdi: x * y, losning: ["Pluss ganger minus blir minus. Minus ganger minus blir pluss."],
          feil: [feilTall(-x * y, "Feil fortegn. Pluss ganger minus blir minus, minus ganger minus blir pluss.")] }); },
      (r) => { const y = ikkeNull(r, -9, 9), q = -r.heltall(2, 9), x = y * q;
        return tallOppgave({ instruks: "Regn ut.", uttrykk: `${P(x)} : ${P(y)}`, verdi: q, losning: ["Fortegnsreglene for deling er de samme som for ganging."],
          feil: [feilTall(-q, "Feil fortegn. Fortegnsreglene for deling er de samme som for ganging.")] }); },
      (r) => { const a = r.heltall(2, 9), b = r.heltall(2, 9), c = r.heltall(2, 9);
        return tallOppgave({ instruks: "Regn ut.", uttrykk: `${a} + ${b} \\cdot ${c}`, verdi: a + b * c, losning: ["Gange og dele kommer før pluss og minus.", tex(`${a} + ${b * c} = ${a + b * c}`)],
          feil: [feilTall((a + b) * c, "Regnet fra venstre mot høyre. Gange kommer før pluss.", [tex(`${a} + ${b} \\cdot ${c}`), tex(`${a + b} \\cdot ${c}`), tex(String((a + b) * c))])] }); },
      (r) => { const c = r.heltall(2, 6), k = r.heltall(2, 6), b = c * k, a = r.heltall(b + 1, b + 20);
        return tallOppgave({ instruks: "Regn ut.", uttrykk: `${a} - ${b} : ${c}`, verdi: a - k, losning: ["Dele kommer før minus.", tex(`${a} - ${k} = ${a - k}`)],
          feil: [feilTall((a - b) / c, "Regnet fra venstre mot høyre. Dele kommer før minus.")] }); },
    ] },
    4: { navn: "Regnerekkefølge med parenteser", maler: [
      (r) => { const a = r.heltall(2, 6), b = r.heltall(1, 9), c = r.heltall(b + 1, b + 8), d = r.heltall(1, 12);
        return tallOppgave({ instruks: "Regn ut.", uttrykk: `${a} \\cdot (${b} - ${c}) + ${d}`, verdi: a * (b - c) + d, losning: ["Regn ut parentesen først, så gange, så pluss.", tex(`${a} \\cdot (${b - c}) + ${d} = ${a * (b - c)} + ${d} = ${a * (b - c) + d}`)],
          feil: [feilTall(a * b - c + d, "Ganget bare med det første tallet i parentesen."), feilTall(a * (c - b) + d, "Fortegnsfeil i parentesen.")] }); },
      (r) => { const a = r.heltall(10, 30), b = r.heltall(2, 5), c = r.heltall(2, 6), d = r.heltall(1, 6);
        return tallOppgave({ instruks: "Regn ut.", uttrykk: `${a} - ${b} \\cdot (${c} + ${d})`, verdi: a - b * (c + d), losning: ["Parentesen først, så gange, så minus.", tex(`${a} - ${b} \\cdot ${c + d} = ${a} - ${b * (c + d)} = ${a - b * (c + d)}`)],
          feil: [feilTall((a - b) * (c + d), "Regnet minus før gange. Gange kommer før minus.", [tex(`${a} - ${b} \\cdot (${c} + ${d})`), tex(`${a - b} \\cdot ${c + d}`), tex(String((a - b) * (c + d)))]), feilTall(a - b * c + d, "Ganget bare med det første tallet i parentesen.")] }); },
      (r) => { const a = r.heltall(2, 5), b = -r.heltall(2, 6), c = r.heltall(2, 9);
        return tallOppgave({ instruks: "Regn ut.", uttrykk: `${P(b)}^2 + ${a} \\cdot ${c}`, verdi: b * b + a * c, losning: ["Potensen først, så gange, så pluss.", tex(`${b * b} + ${a * c} = ${b * b + a * c}`)],
          feil: [feilTall(-b * b + a * c, `Minus ganger minus blir pluss: $(${b})^2 = ${b * b}$.`), feilTall(2 * b + a * c, "Ganget med 2 i stedet for å gange tallet med seg selv.")] }); },
    ] },
  },
});

// ---------------------------------------------------------------- 2 Brøk

const brokTekst = (t, n) => tex(texBrok(t, n));
const pentBrok = (t, n) => { const g = ggd(t, n) || 1; let a = t / g, b = n / g; if (b < 0) { a = -a; b = -b; } return [a, b]; };

const brok = lagType({
  id: "gr-brok", tittel: "Brøk", tema: ["tall"],
  beskrivelse: "Hva en brøk er, forkorte og utvide, og regne med brøk. Brøk er overalt i algebra og likninger i 1T.",
  steg: {
    1: { navn: "Hva er en brøk?", maler: [
      (r) => { const n = r.velg([2, 3, 4, 5, 8, 10]), k = r.heltall(1, n - 1), m = r.heltall(2, 12), T = n * m;
        return tallOppgave({ instruks: "Regn ut.", tekst: `Hva er $\\frac{${k}}{${n}}$ av ${T}?`, verdi: k * m, losning: [`Del ${T} i ${n} like deler: $${T} : ${n} = ${m}$.`, `Ta ${k} av delene: $${k} \\cdot ${m} = ${k * m}$.`],
          feil: [feilTall(m, "Fant bare én del. Du skal ha " + k + " av delene."), feilTall(T - k, "Trakk fra telleren.")] }); },
      (r) => { const [t, n] = r.velg([[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [1, 10], [3, 10], [7, 10]]);
        return tallOppgave({ instruks: "Skriv som desimaltall.", uttrykk: `\\frac{${t}}{${n}}`, verdi: t / n, losning: [`$\\frac{${t}}{${n}} = ${t} : ${n} = ${tallTex(t / n)}$.`],
          feil: [feilTall(Number(`${t}.${n}`), "Skrev telleren og nevneren med komma imellom. En brøk er en deling."), feilTall(n / t, "Delte feil vei. Telleren deles på nevneren.")] }); },
    ] },
    2: { navn: "Forkorte og utvide", maler: [
      (r) => { let a, b; do { b = r.heltall(2, 9); a = r.heltall(1, b - 1); } while (ggd(a, b) !== 1); const k = r.heltall(2, 6);
        return tallOppgave({ instruks: "Forkort så mye som mulig.", uttrykk: `\\frac{${k * a}}{${k * b}}`, verdi: a / b, svarTex: `\\frac{${a}}{${b}}`, brok: [a, b], forkortet: true,
          losning: [`Del både telleren og nevneren på ${k}.`, tex(`\\frac{${k * a}}{${k * b}} = \\frac{${a}}{${b}}`)],
          feil: [feilBrok(a, k * b, "Forkortet bare telleren. Del både telleren og nevneren på det samme tallet."), feilBrok(k * a - (k - 1), k * b - (k - 1), "Trakk fra i stedet for å dele. Når du forkorter, deler du på det samme tallet.")] }); },
      (r) => { let a, b; do { b = r.heltall(2, 9); a = r.heltall(1, b - 1); } while (ggd(a, b) !== 1); const k = r.heltall(2, 6), c = b * k;
        return tallOppgave({ instruks: "Finn tallet som mangler.", tekst: `Finn tallet som mangler: $\\frac{${a}}{${b}} = \\frac{?}{${c}}$`, kort: tex(`\\frac{${a}}{${b}} = \\frac{?}{${c}}`), verdi: a * k,
          losning: [`Nevneren er ganget med ${k}. Gang telleren med det samme: $${a} \\cdot ${k} = ${a * k}$.`],
          feil: [feilTall(a + (c - b), "La til det samme som nevneren økte med. Du skal gange med det samme."), feilTall(a, "Telleren må også ganges.")] }); },
    ] },
    3: { navn: "Pluss og minus med brøk", maler: [
      (r) => { const n = r.heltall(3, 11), a = r.heltall(1, n - 2), b = r.heltall(1, n - a - 1), [t, m] = pentBrok(a + b, n);
        return tallOppgave({ instruks: "Regn ut.", uttrykk: `\\frac{${a}}{${n}} + \\frac{${b}}{${n}}`, verdi: (a + b) / n, svarTex: texBrok(t, m), brok: [t, m],
          losning: ["Nevnerne er like. Legg sammen tellerne og behold nevneren.", tex(`\\frac{${a + b}}{${n}}${t !== a + b ? ` = ${texBrok(t, m)}` : ""}`)],
          feil: [feilBrok(a + b, 2 * n, "La sammen nevnerne også. Nevneren sier hvor store delene er, og den endrer seg ikke.")] }); },
      (r) => { const [p, q] = velgUlike(r, 2, 6); const a = r.heltall(1, p - 1), b = r.heltall(1, q - 1), minus = r.tall() < 0.4 && a / p > b / q;
        const t0 = minus ? a * q - b * p : a * q + b * p, [t, m] = pentBrok(t0, p * q), op = minus ? "-" : "+";
        return tallOppgave({ instruks: "Regn ut.", uttrykk: `\\frac{${a}}{${p}} ${op} \\frac{${b}}{${q}}`, verdi: t0 / (p * q), svarTex: texBrok(t, m), brok: [t, m],
          losning: ["Finn en fellesnevner først.", tex(`\\frac{${a * q}}{${p * q}} ${op} \\frac{${b * p}}{${p * q}} = \\frac{${t0}}{${p * q}}${t !== t0 ? ` = ${texBrok(t, m)}` : ""}`)],
          feil: [feilBrok(minus ? a - b : a + b, minus ? p - q || 1 : p + q, `${minus ? "Trakk" : "La sammen"} tellerne og nevnerne hver for seg. Finn fellesnevner først.`, [tex(`\\frac{${a}}{${p}} ${op} \\frac{${b}}{${q}}`), tex(`\\frac{${minus ? a - b : a + b}}{${minus ? p - q : p + q}}`)])] }); },
    ] },
    4: { navn: "Gange og dele med brøk", maler: [
      (r) => { const a = r.heltall(1, 5), b = r.heltall(a + 1, 9), c = r.heltall(1, 5), d = r.heltall(c + 1, 9), [t, m] = pentBrok(a * c, b * d);
        return tallOppgave({ instruks: "Regn ut.", uttrykk: `\\frac{${a}}{${b}} \\cdot \\frac{${c}}{${d}}`, verdi: (a * c) / (b * d), svarTex: texBrok(t, m), brok: [t, m],
          losning: ["Gang teller med teller og nevner med nevner.", tex(`\\frac{${a} \\cdot ${c}}{${b} \\cdot ${d}} = \\frac{${a * c}}{${b * d}}${t !== a * c ? ` = ${texBrok(t, m)}` : ""}`)],
          feil: [feilBrok(a * d, b * c, "Ganget på kryss. Gang teller med teller og nevner med nevner."), feilBrok(a * c, b + d, "La sammen nevnerne. Når du ganger, ganger du nevnerne også.")] }); },
      (r) => { const n = r.heltall(2, 6); let a, b; do { b = r.heltall(3, 9); a = r.heltall(1, b - 1); } while (ggd(a, b) !== 1); const [t, m] = pentBrok(n * a, b);
        return tallOppgave({ instruks: "Regn ut.", uttrykk: `${n} \\cdot \\frac{${a}}{${b}}`, verdi: (n * a) / b, svarTex: texBrok(t, m), brok: [t, m],
          losning: ["Gang bare telleren med tallet.", tex(`\\frac{${n} \\cdot ${a}}{${b}} = ${texBrok(n * a, b)}`)],
          feil: [feilBrok(n * a, n * b, "Ganget både telleren og nevneren. Da får du den samme brøken igjen."), feilBrok(a, n * b, "Ganget nevneren. Gang telleren.")] }); },
      (r) => { const a = r.heltall(1, 5), b = r.heltall(a + 1, 9), c = r.heltall(1, 5), d = r.heltall(c + 1, 9), [t, m] = pentBrok(a * d, b * c);
        return tallOppgave({ instruks: "Regn ut.", uttrykk: `\\frac{${a}}{${b}} : \\frac{${c}}{${d}}`, verdi: (a * d) / (b * c), svarTex: texBrok(t, m), brok: [t, m],
          losning: ["Å dele på en brøk er det samme som å gange med den omvendte brøken.", tex(`\\frac{${a}}{${b}} \\cdot \\frac{${d}}{${c}} = ${texBrok(a * d, b * c)}`)],
          feil: [feilBrok(a * c, b * d, "Ganget i stedet for å dele. Snu den andre brøken og gang."), feilBrok(b * c, a * d, "Snudde feil brøk. Det er brøken du deler på, som skal snus.")] }); },
    ] },
  },
});

// ---------------------------------------------------------------- 3 Desimaltall, prosent og forhold

const prosent = lagType({
  id: "gr-prosent", tittel: "Desimaltall, prosent og forhold", tema: ["prosent"],
  beskrivelse: "Fra brøk og desimaltall til prosent, prosent av et tall, prosentvis endring, vekstfaktor og forhold. Grunnlaget for vekst og modeller i 1T.",
  steg: {
    1: { navn: "Brøk, desimaltall og prosent", maler: [
      (r) => { const d = r.velg([0.25, 0.5, 0.75, 0.1, 0.2, 0.05, 0.4, 0.6, 0.35, 0.08]);
        return tallOppgave({ instruks: "Skriv som prosent.", uttrykk: tallTex(d), verdi: Math.round(d * 100), enhet: "\\%", losning: ["Prosent betyr hundredeler. Gang med 100.", tex(`${tallTex(d)} \\cdot 100 = ${Math.round(d * 100)}\\,\\%`)],
          feil: [feilTall(d, "Glemte å gange med 100."), feilTall(d * 10, "Flyttet kommaet bare én plass. Prosent er hundredeler, så kommaet flyttes to plasser.")] }); },
      (r) => { const p = r.velg([20, 5, 75, 40, 8, 12, 60, 3]);
        return tallOppgave({ instruks: "Skriv som desimaltall.", uttrykk: `${p}\\,\\%`, verdi: p / 100, losning: ["Prosent betyr hundredeler. Del på 100.", tex(`${p} : 100 = ${tallTex(p / 100)}`)],
          feil: [feilTall(p / 10, "Flyttet kommaet bare én plass. Del på 100."), feilTall(p, "Skrev prosenttallet. Som desimaltall må du dele på 100.")] }); },
      (r) => { const [t, n] = r.velg([[1, 4], [3, 4], [1, 5], [2, 5], [1, 2], [1, 10], [3, 10], [3, 5]]);
        return tallOppgave({ instruks: "Skriv som prosent.", uttrykk: `\\frac{${t}}{${n}}`, verdi: (100 * t) / n, enhet: "\\%", losning: [`Gjør om til hundredeler: $\\frac{${t}}{${n}} = \\frac{${(100 * t) / n}}{100} = ${(100 * t) / n}\\,\\%$.`],
          feil: [feilTall(t / n, "Svarte med desimaltallet. Gang med 100 for å få prosent."), feilTall(Number(`${t}${n}`), "Skrev telleren og nevneren etter hverandre.")] }); },
    ] },
    2: { navn: "Prosent av et tall", maler: [
      (r) => { const p = r.velg([10, 20, 25, 50, 5, 15, 30, 75]), T = 20 * r.heltall(2, 20), v = (p * T) / 100;
        return tallOppgave({ instruks: "Regn ut.", tekst: `Hva er ${p} % av ${T}?`, verdi: v, losning: [`${p} % er $\\frac{${p}}{100}$.`, tex(`${T} \\cdot \\frac{${p}}{100} = ${tallTex(v)}`), p % 10 === 0 ? `Eller: 10 % av ${T} er ${T / 10}, og ${p} % er ${p / 10} ganger så mye.` : `Eller: 5 % er halvparten av 10 %.`],
          feil: [feilTall((p * T) / 10, "Delte på 10 i stedet for 100."), feilTall(T - p, "Trakk prosenttallet fra. Du skal finne en del av tallet.")] }); },
    ] },
    3: { navn: "Hvor mange prosent, og ny pris", maler: [
      (r) => { const p = r.velg([10, 20, 25, 40, 50, 60, 75]), hel = r.velg([20, 40, 60, 80, 120, 200]), del = (p * hel) / 100;
        return tallOppgave({ instruks: "Regn ut.", tekst: `Hvor mange prosent er ${tallTekst(del)} av ${hel}?`, verdi: p, enhet: "\\%", losning: ["Del delen på det hele, og gang med 100.", tex(`\\frac{${tallTex(del)}}{${hel}} \\cdot 100 = ${p}\\,\\%`)],
          feil: [feilTall((hel / del) * 100, "Delte feil vei. Del delen på det hele."), feilTall(del / hel, "Glemte å gange med 100.")] }); },
      (r) => { const pris = 100 * r.heltall(2, 12), p = r.velg([10, 20, 25, 30, 50]), opp = r.tall() < 0.5, ny = pris * (1 + (opp ? p : -p) / 100), endring = (pris * p) / 100;
        return tallOppgave({ instruks: "Regn ut.", tekst: `En vare koster ${pris} kr. Prisen ${opp ? "øker" : "settes ned"} med ${p} %. Hva er den nye prisen?`, verdi: ny, enhet: "kr",
          losning: [`${p} % av ${pris} kr er ${endring} kr.`, tex(`${pris} ${opp ? "+" : "-"} ${endring} = ${ny}`)],
          feil: [feilTall(endring, `Fant bare ${opp ? "økningen" : "rabatten"}. ${opp ? "Legg den til" : "Trekk den fra"} den gamle prisen.`), feilTall(pris + (opp ? p : -p), `${opp ? "La til" : "Trakk fra"} prosenttallet, ikke prosenten av prisen.`)] }); },
    ] },
    4: { navn: "Vekstfaktor, prosentvis endring og forhold", maler: [
      (r) => { const p = r.velg([5, 10, 15, 20, 25, 30, 40]), opp = r.tall() < 0.5, v = 1 + (opp ? p : -p) / 100;
        return tallOppgave({ instruks: "Finn vekstfaktoren.", tekst: `Hva er vekstfaktoren når en pris ${opp ? "øker" : "synker"} med ${p} %?`, verdi: v,
          losning: [`Vekstfaktoren er $1 ${opp ? "+" : "-"} ${tallTex(p / 100)} = ${tallTex(v)}$. Ny verdi er gammel verdi ganger vekstfaktoren.`],
          feil: [feilTall(p / 100, "Svarte med endringen. Vekstfaktoren er 1 pluss eller minus endringen."), feilTall(1 + (opp ? -p : p) / 100, opp ? "Når prisen øker, er vekstfaktoren større enn 1." : "Når prisen synker, er vekstfaktoren mindre enn 1.")] }); },
      (r) => { const a = r.velg([40, 50, 80, 200, 250, 400]), p = r.velg([10, 20, 25, 50, -10, -20, -25]), b = (a * (100 + p)) / 100;
        return tallOppgave({ instruks: "Regn ut.", tekst: `En pris endres fra ${a} kr til ${b} kr. Hvor mange prosent ${p > 0 ? "økte" : "sank"} den?`, verdi: Math.abs(p), enhet: "\\%",
          losning: [`Endringen er ${Math.abs(b - a)} kr. Del på den gamle prisen.`, tex(`\\frac{${Math.abs(b - a)}}{${a}} \\cdot 100 = ${Math.abs(p)}\\,\\%`)],
          feil: [feilTall((Math.abs(b - a) / b) * 100, "Delte på den nye prisen. Prosentvis endring regnes av den gamle."), feilTall(Math.abs(b - a), "Svarte med endringen i kroner.")] }); },
      (r) => { const [m, n] = r.velg([[1, 2], [2, 3], [1, 3], [3, 4], [2, 5], [3, 5]]), k = r.heltall(5, 30), T = (m + n) * k;
        return tallOppgave({ instruks: "Regn ut.", tekst: `Del ${T} kr i forholdet ${m} : ${n}. Hvor mye får den som får mest?`, verdi: n * k, enhet: "kr",
          losning: [`Det er $${m} + ${n} = ${m + n}$ deler. Én del er $${T} : ${m + n} = ${k}$ kr.`, `Den som får mest, får ${n} deler: $${n} \\cdot ${k} = ${n * k}$ kr.`],
          feil: [feilTall(T / 2, "Delte likt. I forholdet " + m + " : " + n + " får de ulikt."), feilTall(m * k, "Fant den minste delen."), feilTall((T / n) * m, "Delte på det ene tallet i forholdet. Del på summen av delene.")] }); },
    ] },
  },
});

// ---------------------------------------------------------------- 4 Potenser og kvadratrot

const potenser = lagType({
  id: "gr-potenser", tittel: "Potenser og kvadratrot", tema: ["potenser"],
  beskrivelse: "Kvadrattall, kvadratrot, potenser og regnereglene. Grunnlaget for potensregler og andregradsuttrykk i 1T.",
  steg: {
    1: { navn: "Kvadrattall og kvadratrot", maler: [
      (r) => { const n = r.heltall(2, 12);
        return tallOppgave({ instruks: "Regn ut.", uttrykk: `${n}^2`, verdi: n * n, losning: [`$${n}^2 = ${n} \\cdot ${n} = ${n * n}$.`],
          feil: [feilTall(2 * n, "Ganget med 2. Opphøyd i andre betyr tallet ganget med seg selv."), feilTall(n + 2, "La til 2. Opphøyd i andre betyr tallet ganget med seg selv.")] }); },
      (r) => { const n = r.heltall(2, 12);
        return tallOppgave({ instruks: "Regn ut.", uttrykk: `\\sqrt{${n * n}}`, verdi: n, losning: [`Hvilket tall ganget med seg selv gir ${n * n}? $${n} \\cdot ${n} = ${n * n}$.`],
          feil: [feilTall((n * n) / 2, "Delte på 2. Kvadratroten er tallet som ganget med seg selv gir tallet under rottegnet."), feilTall(n * n * n * n, "Ganget tallet med seg selv. Kvadratroten går motsatt vei.")] }); },
    ] },
    2: { navn: "Potenser", maler: [
      (r) => { const [a, n] = r.velg([[2, 3], [2, 4], [2, 5], [3, 3], [3, 4], [4, 3], [5, 3], [10, 3], [10, 4], [10, 5]]);
        return tallOppgave({ instruks: "Regn ut.", uttrykk: `${a}^${n}`, verdi: a ** n, losning: [tex(`${a}^${n} = ${Array(n).fill(a).join(" \\cdot ")} = ${a ** n}`)],
          feil: [feilTall(a * n, "Ganget grunntallet med eksponenten. Eksponenten sier hvor mange ganger grunntallet skal ganges med seg selv."), feilTall(a ** (n - 1), "Ganget én gang for lite. Eksponenten sier hvor mange faktorer det er.")] }); },
      (r) => { const [a, n] = r.velg([[2, 2], [3, 2], [2, 3], [4, 2], [5, 2], [3, 3], [2, 4]]);
        return tallOppgave({ instruks: "Regn ut.", uttrykk: `(-${a})^${n}`, verdi: (-a) ** n, losning: [tex(`(-${a})^${n} = ${Array(n).fill(`(-${a})`).join(" \\cdot ")} = ${(-a) ** n}`), n % 2 ? "Et oddetall minustegn gir minus." : "Et partall minustegn gir pluss."],
          feil: [feilTall(-((-a) ** n), n % 2 ? "Feil fortegn. Et oddetall minustegn ganget sammen gir minus." : "Minus ganger minus blir pluss."), feilTall(-a * n, "Ganget grunntallet med eksponenten.")] }); },
      (r) => { const a = r.heltall(2, 6);
        return tallOppgave({ instruks: "Regn ut.", uttrykk: `-${a}^2`, verdi: -a * a, losning: [`Potensen gjelder bare ${a}, ikke minustegnet: $-${a}^2 = -(${a} \\cdot ${a}) = ${-a * a}$.`, `Med parentes blir det annerledes: $(-${a})^2 = ${a * a}$.`],
          feil: [feilTall(a * a, `Potensen gjelder bare ${a}, ikke minustegnet. Uten parentes blir svaret negativt.`), feilTall(-2 * a, "Ganget med 2 i stedet for å gange tallet med seg selv.")] }); },
    ] },
    3: { navn: "Regneregler for potenser", maler: [
      (r) => { const m = r.heltall(2, 6), n = r.heltall(2, 6);
        return uttrykkOppgave({ instruks: "Skriv som én potens.", uttrykk: `a^${m} \\cdot a^${n}`, svarTex: `a^{${m + n}}`, svarTekst: `a^${m + n}`, f: (v) => v.a ** (m + n), variabler: ["a"], form: "forenklet",
          losning: ["Når du ganger potenser med samme grunntall, legger du sammen eksponentene.", tex(`a^{${m} + ${n}} = a^{${m + n}}`)],
          feil: [{ svar: tex(`a^{${m * n}}`), hva: "Ganget eksponentene. Når du ganger potenser, legger du dem sammen.", f: (v) => v.a ** (m * n) },
            { svar: tex(`2a^{${m + n}}`), hva: "Fikk med et totall. $a^" + m + " \\cdot a^" + n + "$ er én potens, ikke to.", f: (v) => 2 * v.a ** (m + n) }] }); },
      (r) => { const m = r.heltall(2, 4), n = r.heltall(2, 4);
        return uttrykkOppgave({ instruks: "Skriv som én potens.", uttrykk: `(a^${m})^${n}`, svarTex: `a^{${m * n}}`, svarTekst: `a^${m * n}`, f: (v) => v.a ** (m * n), variabler: ["a"], form: "forenklet",
          losning: ["En potens opphøyd i en ny potens: gang eksponentene.", tex(`a^{${m} \\cdot ${n}} = a^{${m * n}}`)],
          feil: [{ svar: tex(`a^{${m + n}}`), hva: "La sammen eksponentene. En potens opphøyd i en ny potens: gang eksponentene.", f: (v) => v.a ** (m + n) },
            { svar: tex(`a^{${m}}`), hva: "Glemte den ytre eksponenten.", f: (v) => v.a ** m }] }); },
      (r) => { const n = r.heltall(2, 4), k = r.heltall(2, 4), m = n * k;
        return uttrykkOppgave({ instruks: "Skriv som én potens.", uttrykk: `\\frac{a^{${m}}}{a^${n}}`, svarTex: `a^{${m - n}}`, svarTekst: `a^${m - n}`, f: (v) => v.a ** (m - n), variabler: ["a"], form: "forenklet",
          losning: ["Når du deler potenser med samme grunntall, trekker du fra eksponentene.", tex(`a^{${m} - ${n}} = a^{${m - n}}`)],
          feil: [{ svar: tex(`a^{${k}}`), hva: "Delte eksponentene. Når du deler potenser, trekker du dem fra hverandre.", f: (v) => v.a ** k },
            { svar: tex(`a^{${m + n}}`), hva: "La sammen eksponentene. Når du deler potenser, trekker du dem fra hverandre.", f: (v) => v.a ** (m + n) }] }); },
    ] },
    4: { navn: "Null, negative eksponenter og standardform", maler: [
      (r) => { const a = r.heltall(2, 15);
        return tallOppgave({ instruks: "Regn ut.", uttrykk: `${a}^0`, verdi: 1, losning: [`Alle tall unntatt 0 opphøyd i null er 1. Det henger sammen med at $\\frac{${a}^2}{${a}^2} = ${a}^{2-2} = ${a}^0 = 1$.`],
          feil: [feilTall(0, "Opphøyd i null er ikke null. Det er 1."), feilTall(a, "Opphøyd i null er 1, ikke tallet selv.")] }); },
      (r) => { const [a, n] = r.velg([[2, 1], [2, 2], [2, 3], [3, 1], [3, 2], [4, 1], [5, 1], [10, 1], [10, 2]]);
        return tallOppgave({ instruks: "Skriv som brøk eller desimaltall.", uttrykk: `${a}^{-${n}}`, verdi: 1 / a ** n, svarTex: `\\frac{1}{${a ** n}}`, brok: [1, a ** n],
          losning: [tex(`${a}^{-${n}} = \\frac{1}{${a}^${n}} = \\frac{1}{${a ** n}}`), "Negativ eksponent betyr én delt på potensen."],
          feil: [feilTall(-(a ** n), "Negativ eksponent gir ikke et negativt tall. Det betyr én delt på potensen."), feilTall(-a * n, "Ganget grunntallet med eksponenten.")] }); },
      (r) => { const sifre = r.velg([1.5, 2.3, 3.2, 4.7, 6.05, 8.1, 9.6]), n = r.heltall(3, 6), v = Math.round(sifre * 10 ** n);
        return tallOppgave({ instruks: "Skriv som vanlig tall.", uttrykk: `${tallTex(sifre)} \\cdot 10^${n}`, verdi: v, losning: [`Flytt kommaet ${n} plasser mot høyre.`, tex(`${tallTex(sifre)} \\cdot 10^${n} = ${v}`)],
          feil: [feilTall(Math.round(sifre * 10 ** (n - 1)), "Flyttet kommaet én plass for lite."), feilTall(Math.round(sifre * 10 ** (n + 1)), "Flyttet kommaet én plass for mye.")] }); },
    ] },
  },
});

// ---------------------------------------------------------------- 5 Algebra

const algebra = lagType({
  id: "gr-algebra", tittel: "Algebra", tema: ["algebra"],
  beskrivelse: "Sette inn tall i uttrykk, samle like ledd, gange ut parenteser og sette utenfor felles faktor. Grunnlaget for kvadratsetningene og faktorisering i 1T.",
  steg: {
    1: { navn: "Sette inn tall", maler: [
      (r) => { const a = r.heltall(2, 9), b = ikkeNull(r, -9, 9), x = r.heltall(-5, 6);
        const f = [feilTall(-a * x + b, "Glemte fortegnet til " + x + "."), feilTall(a + x + b, `La sammen i stedet for å gange. $${a}x$ betyr $${a} \\cdot x$.`)];
        if (x > 0) f.unshift(feilTall(10 * a + x + b, `Skrev $${a}x$ som tallet ${a}${x}. $${a}x$ betyr $${a} \\cdot x$.`));
        return tallOppgave({ instruks: "Finn verdien.", tekst: `Finn verdien av $${lin(a, b)}$ når $x = ${x}$.`, kort: tex(`${lin(a, b)},\\ x = ${x}`), verdi: a * x + b,
          losning: [`Sett inn ${x} for $x$: $${a} \\cdot ${P(x)}${pm(b)} = ${a * x}${pm(b)} = ${a * x + b}$.`], feil: f }); },
      (r) => { const x = -r.heltall(2, 6), c = r.heltall(-9, 9);
        return tallOppgave({ instruks: "Finn verdien.", tekst: `Finn verdien av $x^2${pm(c)}$ når $x = ${x}$.`, kort: tex(`x^2${pm(c)},\\ x = ${x}`), verdi: x * x + c,
          losning: [`Sett inn med parentes: $(${x})^2${pm(c)} = ${x * x}${pm(c)} = ${x * x + c}$.`],
          feil: [feilTall(-x * x + c, `$(${x})^2 = ${x * x}$. Minus ganger minus blir pluss.`), feilTall(2 * x + c, "Ganget med 2 i stedet for å gange tallet med seg selv.")] }); },
    ] },
    2: { navn: "Samle like ledd", maler: [
      (r) => { const a = r.heltall(2, 9), c = ikkeNull(r, -6, 6), b = r.heltall(1, 9), d = r.heltall(1, 9);
        if (a + c === 0) return algebra.lagSteg(2, r);
        const svar = lin(a + c, b - d);
        return uttrykkOppgave({ instruks: "Trekk sammen.", uttrykk: `${a}x + ${b}${c < 0 ? ` - ${-c}` : ` + ${c}`}x - ${d}`, svarTex: svar, svarTekst: svar.replace(/\s/g, ""), f: (v) => (a + c) * v.x + b - d, form: "forenklet",
          losning: ["Samle $x$-leddene for seg og tallene for seg.", tex(`(${a}${pm(c)})x + (${b} - ${d}) = ${svar}`)],
          feil: [{ svar: tex(`${a + c + b - d}x`), hva: "La sammen $x$-ledd og tall. Bare like ledd kan legges sammen.", f: (v) => (a + c + b - d) * v.x },
            { svar: tex(lin(a - c, b - d)), hva: "Feil fortegn på et av $x$-leddene. Fortegnet foran leddet hører til leddet.", f: (v) => (a - c) * v.x + b - d }] }); },
    ] },
    3: { navn: "Gange ut parenteser", maler: [
      (r) => { const k = ikkeNull(r, -9, 9), b = ikkeNull(r, -9, 9); if (Math.abs(k) === 1) return algebra.lagSteg(3, r);
        const svar = lin(k, k * b);
        return uttrykkOppgave({ instruks: "Gang ut.", uttrykk: `${k}(x${pm(b)})`, svarTex: svar, svarTekst: svar.replace(/\s/g, ""), f: (v) => k * (v.x + b), form: "utvidet",
          losning: [`Gang ${k} med begge leddene i parentesen.`, tex(`${k} \\cdot x + ${P(k)} \\cdot ${P(b)} = ${svar}`)],
          feil: [{ svar: tex(lin(k, b)), hva: "Ganget bare med det første leddet. Tallet foran parentesen skal ganges med alle leddene.", f: (v) => k * v.x + b },
            { svar: tex(lin(k, -k * b)), hva: "Feil fortegn på det andre leddet. Pass på: minus ganger minus blir pluss.", f: (v) => k * v.x - k * b }] }); },
      (r) => { const k = -r.heltall(2, 6), a = r.heltall(2, 5), b = ikkeNull(r, -9, 9), svar = lin(k * a, k * b);
        return uttrykkOppgave({ instruks: "Gang ut.", uttrykk: `${k}(${lin(a, b)})`, svarTex: svar, svarTekst: svar.replace(/\s/g, ""), f: (v) => k * (a * v.x + b), form: "utvidet",
          losning: [`Gang ${k} med begge leddene. Husk fortegnet.`, tex(`${P(k)} \\cdot ${a}x + ${P(k)} \\cdot ${P(b)} = ${svar}`)],
          feil: [{ svar: tex(lin(k * a, -k * b)), hva: "Feil fortegn på det andre leddet. Minus ganger minus blir pluss, minus ganger pluss blir minus.", f: (v) => k * a * v.x - k * b },
            { svar: tex(lin(k * a, b)), hva: "Ganget bare med det første leddet.", f: (v) => k * a * v.x + b }] }); },
    ] },
    4: { navn: "Gange ut og trekke sammen, felles faktor", maler: [
      (r) => { const p = r.heltall(2, 5), q = -r.heltall(2, 5), a = ikkeNull(r, -6, 6), b = ikkeNull(r, -6, 6);
        if (p + q === 0) return algebra.lagSteg(4, r);
        const svar = lin(p + q, p * a + q * b);
        return uttrykkOppgave({ instruks: "Gang ut og trekk sammen.", uttrykk: `${p}(x${pm(a)}) ${q < 0 ? "-" : "+"} ${Math.abs(q)}(x${pm(b)})`, svarTex: svar, svarTekst: svar.replace(/\s/g, ""), f: (v) => p * (v.x + a) + q * (v.x + b), form: "forenklet",
          losning: ["Gang ut begge parentesene. Minustegnet foran den andre parentesen ganges med begge leddene.", tex(`${lin(p, p * a)} ${q < 0 ? "-" : "+"} ${lin(Math.abs(q), Math.abs(q) * b)}`), tex(svar)],
          feil: [{ svar: tex(lin(p + q, p * a - q * b)), hva: "Glemte å gange minustegnet med det siste leddet i parentesen.", f: (v) => (p + q) * v.x + p * a - q * b },
            { svar: tex(lin(p + q, a + b)), hva: "Ganget bare med $x$-leddene. Tallene i parentesene skal også ganges.", f: (v) => (p + q) * v.x + a + b }] }); },
      (r) => { const k = r.heltall(2, 9); let a, b; do { a = r.heltall(1, 6); b = ikkeNull(r, -9, 9); } while (ggd(a, b) !== 1);
        const svar = `${k}(${lin(a, b)})`;
        return uttrykkOppgave({ instruks: "Faktoriser.", uttrykk: lin(k * a, k * b), svarTex: svar, svarTekst: svar.replace(/\s/g, ""), f: (v) => k * (a * v.x + b), form: "faktorisert",
          losning: [`Begge leddene kan deles på ${k}. Sett ${k} utenfor en parentes.`, tex(svar)],
          feil: [{ svar: tex(`${k}(${lin(a, k * b)})`), hva: "Satt tallet utenfor, men glemte å dele det andre leddet på det.", f: (v) => k * (a * v.x + k * b) },
            { svar: tex(`${k}(${lin(k * a, b)})`), hva: "Satt tallet utenfor, men glemte å dele $x$-leddet på det.", f: (v) => k * (k * a * v.x + b) }] }); },
    ] },
  },
});

// ---------------------------------------------------------------- 6 Likninger

const FORMLER = [
  { tekst: "v = \\dfrac{s}{t}", for: "s", svar: "s = vt", svarTekst: "s = v*t", vars: ["v", "t"], f: (v) => v.v * v.t, feil: [{ svar: tex("s = \\dfrac{v}{t}"), hva: "Delte i stedet for å gange. Gang begge sider med $t$.", f: (v) => v.v / v.t }] },
  { tekst: "v = \\dfrac{s}{t}", for: "t", svar: "t = \\dfrac{s}{v}", svarTekst: "t = s/v", vars: ["s", "v"], f: (v) => v.s / v.v, feil: [{ svar: tex("t = \\dfrac{v}{s}"), hva: "Delte feil vei. Gang først med $t$, og del så på $v$.", f: (v) => v.v / v.s }, { svar: tex("t = sv"), hva: "Ganget i stedet for å dele.", f: (v) => v.s * v.v }] },
  { tekst: "A = \\dfrac{g \\cdot h}{2}", for: "h", svar: "h = \\dfrac{2A}{g}", svarTekst: "h = 2A/g", vars: ["A", "g"], f: (v) => (2 * v.A) / v.g, feil: [{ svar: tex("h = \\dfrac{A}{2g}"), hva: "Delte på 2 i stedet for å gange. Gang begge sider med 2 først.", f: (v) => v.A / (2 * v.g) }, { svar: tex("h = \\dfrac{A}{g}"), hva: "Glemte totallet. Gang begge sider med 2.", f: (v) => v.A / v.g }] },
  { tekst: "O = 2l + 2b", for: "l", svar: "l = \\dfrac{O - 2b}{2}", svarTekst: "l = (O - 2b)/2", vars: ["O", "b"], f: (v) => (v.O - 2 * v.b) / 2, feil: [{ svar: tex("l = O - 2b"), hva: "Glemte å dele på 2 til slutt.", f: (v) => v.O - 2 * v.b }, { svar: tex("l = \\dfrac{O}{2} - 2b"), hva: "Delte bare det første leddet på 2. Hele høyresiden skal deles.", f: (v) => v.O / 2 - 2 * v.b }] },
];

/** En lineær likning fra oppgavetypen i 1T, med de typiske feilene derfra. */
function likningFra(variant, r, instruks = "Løs likningen.") {
  const o = lagLikning(variant, r);
  const feil = lineaereLikninger.feil({ data: o }).map((f) => ({ ...f }));
  return {
    instruks, kort: tex(o.uttrykk), tekst: `Løs likningen $${o.uttrykk}$.`, svar: tex(`x = ${o.s}`),
    losning: [...(o.fellesnevner ? [`Gang begge sider med fellesnevneren $${o.fellesnevner}$.`] : variant === "parentes" ? ["Gang ut parentesene først."] : []),
      "Samle $x$-leddene på én side og tallene på den andre. Del til slutt på tallet foran $x$.", tex(`x = ${o.s}`)],
    data: { fasit: { type: "tall", verdier: [o.s], tekst: `x = ${o.s}` }, feil, kontroll: () => (Math.abs(o.v(o.s) - o.h(o.s)) > 1e-9 ? ["løsningen stemmer ikke"] : []) },
  };
}

const likninger = lagType({
  id: "gr-likninger", tittel: "Likninger", tema: ["likninger"],
  beskrivelse: "Fra x + 7 = 12 til likninger med parenteser og brøk, og å snu en formel. Likninger brukes i nesten alle temaene i 1T.",
  steg: {
    1: { navn: "Enkle likninger", maler: [
      (r) => { const x = r.heltall(-5, 15), a = r.heltall(2, 15), b = x + a;
        return tallOppgave({ instruks: "Løs likningen.", tekst: `Løs likningen $x + ${a} = ${b}$.`, uttrykk: `x + ${a} = ${b}`, verdi: x, svarTex: `x = ${x}`,
          losning: [`Trekk fra ${a} på begge sider: $x = ${b} - ${a} = ${x}$.`], feil: [feilTall(b + a, "La til i stedet for å trekke fra. Gjør det motsatte på begge sider.")] }); },
      (r) => { const x = r.heltall(-9, 12), a = r.heltall(2, 9);
        return tallOppgave({ instruks: "Løs likningen.", tekst: `Løs likningen $${a}x = ${a * x}$.`, uttrykk: `${a}x = ${a * x}`, verdi: x, svarTex: `x = ${x}`,
          losning: [`Del begge sider på ${a}: $x = \\frac{${a * x}}{${a}} = ${x}$.`], feil: [feilTall(a * x - a, `Trakk fra ${a}. $${a}x$ betyr ${a} ganger $x$, så du må dele.`), feilTall(a * a * x, "Ganget i stedet for å dele.")] }); },
    ] },
    2: { navn: "Likninger i to steg", maler: [(r) => likningFra("enkel", r)] },
    3: { navn: "x på begge sider og parenteser", maler: [(r) => likningFra("beggeSider", r), (r) => likningFra("parentes", r)] },
    4: { navn: "Likninger med brøk, og formler", maler: [
      (r) => likningFra("brok", r),
      (r) => { const F = r.velg(FORMLER);
        return uttrykkOppgave({ instruks: `Løs formelen for $${F.for}$.`, tekst: `Løs formelen $${F.tekst}$ for $${F.for}$.`, kort: tex(F.tekst), svarTex: F.svar, svarTekst: F.svarTekst, f: F.f, variabler: F.vars,
          losning: ["Gjør det samme på begge sider til bokstaven står alene."], feil: F.feil }); },
    ] },
  },
});

// ---------------------------------------------------------------- 7 Koordinatsystem og lineære funksjoner

const funksjoner = lagType({
  id: "gr-funksjoner", tittel: "Koordinatsystem og lineære funksjoner", tema: ["funksjoner"],
  beskrivelse: "Koordinater, verdier av en funksjon, stigningstall og konstantledd, og å finne uttrykket til en rett linje. Grunnlaget for funksjoner i 1T.",
  steg: {
    1: { navn: "Koordinater og funksjonsverdier", maler: [
      (r) => { const x = ikkeNull(r, -6, 6), y = ikkeNull(r, -6, 6);
        const ord = (v, pos, neg) => `${Math.abs(v)} ${v > 0 ? pos : neg}`;
        return { instruks: "Skriv koordinatene.", kort: `${ord(x, "til høyre", "til venstre")} og ${ord(y, "opp", "ned")}`, tekst: `Et punkt ligger ${ord(x, "til høyre", "til venstre")} for origo og ${ord(y, "opp", "ned")}. Skriv koordinatene til punktet.`,
          svar: tex(`(${x}, ${y})`), losning: ["Den første koordinaten er $x$ (til høyre eller venstre), den andre er $y$ (opp eller ned)."],
          data: { fasit: { type: "vektor", verdier: [x, y], punkt: true, tekst: `(${x}, ${y})` },
            feil: [...(x === y ? [] : [{ svar: tex(`(${y}, ${x})`), hva: "Byttet om $x$ og $y$. Den første koordinaten er alltid $x$.", nokkel: `vektor:${y};${x}` }]),
              { svar: tex(`(${x}, ${-y})`), hva: "Feil fortegn på $y$. Opp er positiv $y$, ned er negativ $y$.", nokkel: `vektor:${x};${-y}` }] } }; },
      (r) => { const a = ikkeNull(r, -5, 5), b = r.heltall(-9, 9), x = r.heltall(-4, 5);
        return tallOppgave({ instruks: "Regn ut.", tekst: `$f(x) = ${lin(a, b)}$. Finn $f(${x})$.`, kort: tex(`f(x) = ${lin(a, b)},\\ f(${x})`), verdi: a * x + b,
          losning: [`Sett inn ${x} for $x$: $${a} \\cdot ${P(x)}${pm(b)} = ${a * x + b}$.`], feil: [feilTall(a + x + b, "La sammen i stedet for å gange. $" + koef(a) + "x$ betyr " + a + " ganger $x$."), feilTall(a * x, "Glemte konstantleddet.")] }); },
    ] },
    2: { navn: "Stigningstall og konstantledd", maler: [
      (r) => { const a = ikkeNull(r, -6, 6), b = ikkeNull(r, -9, 9);
        if (a === b) return funksjoner.lagSteg(2, r);
        return tallOppgave({ instruks: "Finn stigningstallet.", tekst: `Hva er stigningstallet til linja $y = ${lin(a, b)}$?`, kort: tex(`y = ${lin(a, b)}`), verdi: a,
          losning: [`I $y = ax + b$ er $a$ stigningstallet og $b$ konstantleddet. Her er $a = ${a}$.`], feil: [feilTall(b, "Svarte med konstantleddet. Stigningstallet er tallet foran $x$."), feilTall(-a, "Feil fortegn. Fortegnet foran $x$ hører med til stigningstallet.")] }); },
      (r) => { const a = ikkeNull(r, -6, 6), b = ikkeNull(r, -9, 9);
        if (a === b) return funksjoner.lagSteg(2, r);
        return tallOppgave({ instruks: "Finn konstantleddet.", tekst: `Hvor skjærer linja $y = ${lin(a, b)}$ $y$-aksen? Skriv $y$-verdien.`, kort: tex(`y = ${lin(a, b)}`), verdi: b,
          losning: [`Linja skjærer $y$-aksen der $x = 0$: $y = ${a} \\cdot 0${pm(b)} = ${b}$.`], feil: [feilTall(a, "Svarte med stigningstallet. Linja skjærer $y$-aksen i konstantleddet."), feilTall(-b, "Feil fortegn. Fortegnet foran tallet hører med til konstantleddet.")] }); },
    ] },
    3: { navn: "Stigningstall fra to punkter", maler: [
      (r) => { const a = ikkeNull(r, -4, 4), x1 = r.heltall(-4, 2), dx = r.heltall(1, 4), x2 = x1 + dx, y1 = r.heltall(-6, 6), y2 = y1 + a * dx;
        return tallOppgave({ instruks: "Finn stigningstallet.", tekst: `En rett linje går gjennom $(${x1}, ${y1})$ og $(${x2}, ${y2})$. Finn stigningstallet.`, kort: tex(`(${x1}, ${y1}),\\ (${x2}, ${y2})`), verdi: a,
          losning: ["Stigningstallet er endringen i $y$ delt på endringen i $x$.", tex(`a = \\frac{${y2} - ${P(y1)}}{${x2} - ${P(x1)}} = \\frac{${y2 - y1}}{${dx}} = ${a}`)],
          feil: [feilTall(dx / (y2 - y1), "Delte feil vei. Det er endringen i $y$ delt på endringen i $x$."), feilTall(-a, "Feil fortegn. Trekk fra i samme rekkefølge over og under brøkstreken.")] }); },
    ] },
    4: { navn: "Finn uttrykket", maler: [
      (r) => { const a = ikkeNull(r, -4, 4), b = ikkeNull(r, -8, 8), x1 = r.heltall(1, 3), x2 = x1 + r.heltall(1, 3), y1 = a * x1 + b, y2 = a * x2 + b, svar = lin(a, b);
        return uttrykkOppgave({ instruks: "Finn uttrykket.", tekst: `En rett linje går gjennom $(${x1}, ${y1})$ og $(${x2}, ${y2})$. Finn uttrykket $y = ax + b$.`, kort: tex(`(${x1}, ${y1}),\\ (${x2}, ${y2})`),
          svarTex: `y = ${svar}`, svarTekst: `y = ${svar.replace(/\s/g, "")}`, f: (v) => a * v.x + b,
          losning: [`Stigningstallet: $a = \\frac{${y2} - ${P(y1)}}{${x2} - ${x1}} = ${a}$.`, `Sett inn punktet $(${x1}, ${y1})$: $${y1} = ${a} \\cdot ${x1} + b$, så $b = ${b}$.`],
          feil: [{ svar: tex(`y = ${lin(a, y1)}`), hva: "Brukte $y$-verdien til punktet som konstantledd. Konstantleddet er $y$-verdien der $x = 0$.", f: (v) => a * v.x + y1 },
            { svar: tex(`y = ${lin(-a, b + 2 * a * x1)}`), hva: "Feil fortegn på stigningstallet. Trekk fra i samme rekkefølge over og under brøkstreken.", f: (v) => -a * v.x + b + 2 * a * x1 }] }); },
      (r) => { const start = 10 * r.heltall(3, 9), km = r.heltall(8, 15);
        return uttrykkOppgave({ instruks: "Skriv et uttrykk.", tekst: `En taxitur koster ${start} kr i startpris og ${km} kr per kilometer. Skriv et uttrykk for prisen for $x$ kilometer.`, kort: `Startpris ${start} kr, ${km} kr per km`,
          svarTex: `${km}x + ${start}`, svarTekst: `${km}x + ${start}`, f: (v) => km * v.x + start,
          losning: [`Prisen per kilometer ganges med antall kilometer: $${km}x$. Startprisen kommer i tillegg.`],
          feil: [{ svar: tex(`${start}x + ${km}`), hva: "Byttet om startprisen og prisen per kilometer. Det som ganges med $x$, er prisen per kilometer.", f: (v) => start * v.x + km }, { svar: tex(`${km + start}x`), hva: "La startprisen til prisen per kilometer. Startprisen betales bare én gang.", f: (v) => (km + start) * v.x }] }); },
    ] },
  },
});

// ---------------------------------------------------------------- 8 Areal, Pytagoras og formlikhet

const TRIPLER = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [7, 24, 25], [12, 16, 20]];
const geometri = lagType({
  id: "gr-geometri", tittel: "Areal, Pytagoras og formlikhet", tema: ["geometri"],
  beskrivelse: "Areal og omkrets, Pytagoras og formlike trekanter. Grunnlaget for trigonometri i 1T.",
  steg: {
    1: { navn: "Areal og omkrets", maler: [
      (r) => { const l = r.heltall(3, 12), b = r.heltall(2, l - 1);
        return tallOppgave({ instruks: "Finn arealet.", tekst: `Et rektangel er ${l} cm langt og ${b} cm bredt. Finn arealet.`, kort: `${l} cm og ${b} cm`, verdi: l * b, enhet: "cm^2",
          losning: [`Areal = lengde · bredde = $${l} \\cdot ${b} = ${l * b}$ cm².`], feil: [feilTall(2 * l + 2 * b, "Regnet ut omkretsen. Arealet er lengde ganger bredde.")] }); },
      (r) => { const g = r.heltall(2, 12), h = 2 * r.heltall(2, 6);
        return tallOppgave({ instruks: "Finn arealet.", tekst: `En trekant har grunnlinje ${g} cm og høyde ${h} cm. Finn arealet.`, kort: `$g = ${g}$ cm, $h = ${h}$ cm`, verdi: (g * h) / 2, enhet: "cm^2",
          losning: [`Areal = $\\frac{g \\cdot h}{2} = \\frac{${g} \\cdot ${h}}{2} = ${(g * h) / 2}$ cm².`], feil: [feilTall(g * h, "Glemte å dele på 2. En trekant er halvparten av et rektangel.")] }); },
    ] },
    2: { navn: "Pytagoras: finn den lengste siden", maler: [
      (r) => { const [a, b, c] = r.velg(TRIPLER);
        return tallOppgave({ instruks: "Finn hypotenusen.", tekst: `En rettvinklet trekant har katetene ${a} cm og ${b} cm. Finn hypotenusen.`, kort: `Katetene ${a} cm og ${b} cm`, verdi: c, enhet: "cm",
          losning: [`Pytagoras: $c^2 = ${a}^2 + ${b}^2 = ${a * a} + ${b * b} = ${c * c}$.`, `$c = \\sqrt{${c * c}} = ${c}$ cm.`],
          feil: [feilTall(a + b, "La sammen sidene. Pytagoras gjelder kvadratene av sidene."), feilTall(c * c, "Glemte å ta kvadratroten til slutt.")] }); },
    ] },
    3: { navn: "Pytagoras: finn en katet", maler: [
      (r) => { const [a, b, c] = r.velg(TRIPLER);
        return tallOppgave({ instruks: "Finn den ukjente kateten.", tekst: `En rettvinklet trekant har hypotenusen ${c} cm og den ene kateten ${a} cm. Finn den andre kateten.`, kort: `Hypotenus ${c} cm, katet ${a} cm`, verdi: b, enhet: "cm",
          losning: [`Pytagoras: $b^2 = ${c}^2 - ${a}^2 = ${c * c} - ${a * a} = ${b * b}$.`, `$b = \\sqrt{${b * b}} = ${b}$ cm.`],
          feil: [{ svar: tex(`\\sqrt{${c * c + a * a}}`), hva: "La sammen kvadratene. Når du finner en katet, trekker du fra.", nokkel: nokkelTall([Math.sqrt(c * c + a * a)]), verdi: Math.sqrt(c * c + a * a) },
            feilTall(c - a, "Trakk fra sidene. Trekk fra kvadratene, og ta kvadratroten.")] }); },
    ] },
    4: { navn: "Formlike trekanter", maler: [
      (r) => { const k = r.velg([2, 3, 4, 1.5, 2.5]), a = 2 * r.heltall(2, 6), b = 2 * r.heltall(2, 7), ka = a * k, kb = b * k;
        return tallOppgave({ instruks: "Finn siden.", tekst: `Trekantene $ABC$ og $DEF$ er formlike. $AB$ svarer til $DE$, og $BC$ svarer til $EF$. $AB = ${a}$, $BC = ${b}$ og $DE = ${tallTex(ka)}$. Finn $EF$.`,
          kort: tex(`AB = ${a},\\ BC = ${b},\\ DE = ${tallTex(ka)}`), verdi: kb,
          losning: [`Forholdet mellom trekantene er $\\frac{DE}{AB} = \\frac{${tallTex(ka)}}{${a}} = ${tallTex(k)}$.`, `$EF = ${tallTex(k)} \\cdot ${b} = ${tallTex(kb)}$.`],
          feil: [feilTall(b + (ka - a), "La til forskjellen. I formlike trekanter ganges alle sidene med det samme tallet."), feilTall(b / k, "Delte i stedet for å gange. Den store trekanten har de lengste sidene.")] }); },
    ] },
  },
});

/** De åtte delene, i den rekkefølgen de bygger på hverandre. */
export const GRUNNLAG = [tall, brok, prosent, potenser, algebra, likninger, funksjoner, geometri];
