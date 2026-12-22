// mattelab.no – tarsia og loop-kort fra oppgavegeneratoren.
//
// Begge visningene parer en oppgave med svaret sitt:
// - Tarsia: trekantbrikker med oppgaver og svar langs kantene. Elevene klipper ut brikkene og legger
//   dem sammen slik at hver oppgave ligger inntil svaret. Riktig lagt blir brikkene en stor trekant.
// - Loop-kort («Jeg har …, hvem har …?»): hvert kort har et svar og en ny oppgave. Kortene danner én
//   lukket ring, så hele klassen er med til loopen er tilbake der den startet.
// - Domino: rektangulære brikker med et svar og en ny oppgave, i en kjede fra START til SLUTT.
// - Memory: kort med oppgaver og kort med svar. Elevene finner parene.
// - Bingo: hver elev får et brett med svar. Læreren viser oppgavene på tavla.
// - Skattejakt: poster rundt i rommet. Svaret på én post viser hvilken post som er neste.
// - Repetisjonsstart: fire (eller seks) korte oppgaver fra ulike tema til starten av timen.
// To like svar ville gjort puslespillet tvetydig, så oppgavene trekkes med lagUlike() i hefte.js.
// Figurer får ikke plass på en brikke og kan ikke leses opp, så oppgaver med figur er ikke med.

import { lagUlike, finnType } from "./hefte.js";
import { tegnFigur } from "./figurer.js";
import { tilHtml } from "./tekst.js";
import { lagTilfeldigFra } from "../tilfeldig.js";
import { intervallNokkel } from "../sprint/retting.js";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const settNavn = (i, sett) => (sett > 1 ? String.fromCharCode(65 + i) : "");

/** Synlig lengde: formler telles som halve TeX-lengden (som i sprinttesten). */
export const synligLengde = (s) => String(s).replace(/\$[^$]*\$/g, (m) => "x".repeat(Math.round(m.length / 2))).length;

/** Del en formel ved skilletegn på øverste nivå (ikke inne i {…}). Gir [del, skille, del, …]. */
function delFormel(tex, skille) {
  const ut = [];
  let dybde = 0, start = 0;
  for (let i = 0; i < tex.length; i++) {
    const c = tex[i];
    if (c === "\\") { const m = tex.slice(i).match(/^\\[a-zA-Z]+|^\\./) || ["\\"]; i += m[0].length - 1; if (dybde || !skille.test(m[0])) continue; ut.push(tex.slice(start, i - m[0].length + 1), m[0]); start = i + 1; continue; }
    if (c === "{") dybde++;
    else if (c === "}") dybde--;
    else if (!dybde && skille.test(c)) { ut.push(tex.slice(start, i), c); start = i + 1; }
  }
  ut.push(tex.slice(start));
  return ut;
}

/** Et navn som kan stå foran svaret uten å røpe oppgaven: x, y, AB, f(x), f'(x), ∠A. */
const ER_NAVN = /^\s*(\\angle\s*)?[A-Za-z]{1,2}('|_\{?\w+\}?)?(\(x\))?\s*$/;

/**
 * Svaret uten det som gjentar oppgaven: «$\ln \frac{1}{e^3} = -3$» blir «$-3$», og
 * «$\lim_{x \to 2} … = 4$» blir «$4$». «$x = 5$», «$f'(x) = 2x$» og «$c \approx 4{,}2$» står som de er.
 */
export function kortSvar(o) {
  // En oppgavetype kan gi et eget kort svar, for eksempel «Noen ganger» uten begrunnelsen
  if (o.kortSvar) return o.kortSvar;
  return String(o.svar).trim().replace(/\$([^$]+)\$/g, (_, tex) => {
    const deler = delFormel(tex, /^(\\lor|,)$/);
    for (let i = 0; i < deler.length; i += 2) {
      const ledd = delFormel(deler[i], /^=$/);
      if (ledd.length < 3) continue;
      if (ledd.length === 3 && ER_NAVN.test(ledd[0].replace(/\\[,;:! ]|\\quad/g, ""))) continue;
      deler[i] = (deler[i].match(/^\s*/)[0]) + ledd[ledd.length - 1].trim();
    }
    return `$${deler.join("").trim()}$`;
  }).replace(/\.$/, "");
}

const avrund = (x) => (Number.isFinite(x) ? String(Math.round(x * 1e6) / 1e6) : "?");
/** Nøklene til et svar: verdien fra fasiten (når typen har det) og skrivemåten uten mellomrom. */
export function svarNokler(o, typeDef) {
  const nokler = [kortSvar(o).replace(/\s|\\[,;!]|\\quad/g, "")];
  const f = typeDef.fasit?.(o);
  if (!f) return nokler;
  if (f.type === "tall") nokler.push(f.ingen ? "ingen" : "t:" + [...new Set(f.verdier.map(avrund))].sort().join(";"));
  else if (f.type === "par" || f.type === "vektor") nokler.push(`${f.type}:${f.verdier.map(avrund).join(";")}`);
  else if (f.type === "ulikhet") nokler.push(intervallNokkel(f.intervaller));
  else if (f.type === "valg") nokler.push("valg:" + f.riktig);
  else if (f.type === "uttrykk") {
    const vars = f.variabler || ["x"];
    nokler.push("u:" + [-2.3, -0.7, 0.4, 1.3, 2.9].map((p, k) => {
      const v = {};
      vars.forEach((n, j) => { v[n] = vars.length === 1 ? p : 0.4 + 0.37 * (k + 1) * (j + 1); });
      try { return avrund(f.f(v)); } catch (e) { return "?"; }
    }).join(";"));
  }
  return nokler;
}

/** Oppgaver som passer på en brikke eller et kort: uten figur, og med kort tekst og kort svar. */
const passerFor = (maksTekst, maksSvar, { figur = false } = {}) => (o, typeDef) => !typeDef?.apen && (figur || (!o.figur && !/\$\$|\\begin/.test(o.tekst)))
  && synligLengde(o.tekst) <= maksTekst && synligLengde(kortSvar(o)) <= maksSvar && !/\n/.test(o.svar);

/** Hvilke oppgaver hver aktivitet kan bruke. Aktivitetssiden viser bare oppgavetyper som gir slike oppgaver. */
const PASSER = {
  tarsia: passerFor(48, 24),
  loop: passerFor(110, 40),
  domino: passerFor(70, 24),
  memory: passerFor(60, 24),
  bingo: passerFor(160, 18, { figur: true }),
  skattejakt: passerFor(220, 40, { figur: true }),
};

/** Melding under arket når noe ikke kunne brukes. Skrives ikke ut. */
function varsel(ubrukte, mangler) {
  const deler = [];
  if (mangler) deler.push(mangler);
  if (ubrukte.length) deler.push(`Disse oppgavetypene har ingen oppgaver som passer, fordi de har figur, lang tekst eller langt svar: ${ubrukte.map((t) => `«${t.tittel}»`).join(", ")}.`);
  return deler.length ? `<div class="ark-varsel" role="note">${deler.map((d) => `<p>${esc(d)}</p>`).join("")}</div>` : "";
}

const tom = `<p class="ark-tom">Legg til oppgavetyper, så kommer oppgavene her.</p>`;

// ---------------------------------------------------------------- tarsia

const H = Math.sqrt(3) / 2;

/** Trekantene i en stor trekant med n rader. Hjørnene står med klokka, så kantene kan roteres likt. */
function storTrekant(n) {
  const ut = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      const x = n / 2 - i / 2 + j;
      ut.push([[x, i * H], [x + 0.5, (i + 1) * H], [x - 0.5, (i + 1) * H]]);
      if (j < i) ut.push([[x, i * H], [x + 1, i * H], [x + 0.5, (i + 1) * H]]);
    }
  }
  return { trekanter: ut, b: n, h: n * H };
}

/** Plassene på klippearket: rader med trekanter som vender opp og ned, så klippelinjene går tvers over. */
function klippeark(antall, perRad) {
  const ut = [];
  for (let k = 0; k < antall; k++) {
    const rad = Math.floor(k / perRad), p = k % perRad, x = p / 2, y = rad * H;
    ut.push((p + rad) % 2 === 0
      ? [[x + 0.5, y], [x + 1, y + H], [x, y + H]]
      : [[x, y], [x + 1, y], [x + 0.5, y + H]]);
  }
  return { trekanter: ut, b: (perRad + 1) / 2, h: Math.ceil(antall / perRad) * H };
}

const kantNokkel = (p, q) => [p, q].map(([x, y]) => `${Math.round(x * 100)},${Math.round(y * 100)}`).sort().join("|");

/** 6 og 9 får strek under, så de ikke forveksles når brikken snus. */
const understrek = (tekst) => tekst.replace(/^\$\s*(-?[01689]+)\s*\$$/, (m, t) => (/[69]/.test(t) ? `$\\underline{${t}}$` : m));

/**
 * Tegn brikkene. Hver brikke har tre kanttekster med klokka. rot sier hvor mange steg teksten
 * er flyttet rundt (brikken er dreid). Tekstene står med foten mot kanten, som på en vanlig tarsia.
 */
function tegnTarsia({ trekanter, b, h }, brikker, { maksBredde, klasse = "" }) {
  const pst = (v, tot) => ((v / tot) * 100).toFixed(3);
  const linjer = trekanter.map((t) => `<polygon points="${t.map(([x, y]) => `${x.toFixed(4)},${y.toFixed(4)}`).join(" ")}"/>`).join("");
  const tekster = trekanter.map((t, i) => {
    const br = brikker[i];
    if (!br) return "";
    const sx = (t[0][0] + t[1][0] + t[2][0]) / 3, sy = (t[0][1] + t[1][1] + t[2][1]) / 3;
    let ut = br.navn ? `<span class="ta-nr" style="left:${pst(sx, b)}%;top:${pst(sy, h)}%">${esc(br.navn)}</span>` : "";
    for (let e = 0; e < 3; e++) {
      const tekst = br.kanter[(e + br.rot) % 3];
      if (!tekst) continue;
      const [p, q] = [t[e], t[(e + 1) % 3]], r = t[(e + 2) % 3];
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      const len = Math.hypot(mx - r[0], my - r[1]), ux = (mx - r[0]) / len, uy = (my - r[1]) / len;
      const vinkel = (Math.atan2(-ux, uy) * 180) / Math.PI;
      ut += `<div class="ta-kant" style="left:${pst(mx, b)}%;top:${pst(my, h)}%;transform:rotate(${vinkel.toFixed(2)}deg) translate(-50%,-100%)"><div>${tilHtml(tekst)}</div></div>`;
    }
    return ut;
  }).join("");
  return `<div class="ta ${klasse}" style="aspect-ratio:${b.toFixed(4)}/${h.toFixed(4)};max-width:${maksBredde.toFixed(1)}mm;--s:${(100 / b).toFixed(4)}cqw">`
    + `<svg class="ta-linjer" viewBox="0 0 ${b.toFixed(4)} ${h.toFixed(4)}" preserveAspectRatio="none" aria-hidden="true">${linjer}</svg>${tekster}</div>`;
}

/** Største bredde i mm som får plass på en A4-side (180 × 235 mm til figuren). */
const passBredde = (b, h, hoyde = 235) => Math.min(180, (hoyde * b) / h);

/** Kantene i den store trekanten: de som deles av to brikker (indre), og yttersidene. */
function kanterI(stor) {
  const kanter = new Map();
  stor.trekanter.forEach((t, i) => t.forEach((p, e) => {
    const k = kantNokkel(p, t[(e + 1) % 3]);
    kanter.set(k, [...(kanter.get(k) || []), [i, e]]);
  }));
  const alle = [...kanter.values()];
  return { indre: alle.filter((l) => l.length === 2), ytre: alle.filter((l) => l.length === 1) };
}

const blandRekke = (r, n) => {
  const a = Array.from({ length: n }, (_, i) => i + 1);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(r.tall() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const utenPunktum = (t) => String(t).replace(/\.$/, "");

/**
 * Én tarsia, uten HTML (testene bruker denne direkte). Gir
 *   { stor, klipp, indre, oppgaver, brikker, blandet, ubrukte, mangler }
 * der brikker ligger riktig i den store trekanten (rot 0), og blandet er de samme brikkene
 * i tilfeldig rekkefølge og dreid, slik de står på klippearket. Hver brikke er
 *   { navn, kanter: [{ tekst, oppgave, rolle: "oppgave" | "svar" | "villspor" } | null, …], rot }
 * med kantene med klokka. mangler er en tekst når det ikke fantes nok oppgaver.
 */
export function lagTarsia(oppsett, valg, s = 0) {
  const n = valg.storrelse;
  const stor = storTrekant(n);
  const { indre, ytre } = kanterI(stor);
  const trengs = indre.length + (valg.villspor ? ytre.length : 0);
  const { oppgaver, ubrukte } = lagUlike(oppsett, s, trengs, { passer: PASSER.tarsia, nokkel: svarNokler });
  if (oppgaver.length < indre.length) {
    return { ubrukte, mangler: `Fant bare ${oppgaver.length} oppgaver med ulike svar som passer på brikkene, men tarsiaen trenger ${indre.length}. Legg til flere oppgavetyper, velg flere varianter i oppgavetypene eller velg færre brikker.` };
  }
  const r = lagTilfeldigFra(oppsett.blokker.reduce((a, b) => a + b.fro, 0) + 7 * s + 31);
  const kanter = stor.trekanter.map(() => [null, null, null]);
  const oppg = (o, k) => ({ tekst: utenPunktum(o.tekst), oppgave: k, rolle: "oppgave" });
  const svar = (o, k) => ({ tekst: understrek(kortSvar(o)), oppgave: k, rolle: "svar" });
  indre.forEach(([[i, e], [j, f]], k) => {
    const { o } = oppgaver[k];
    if (r.tall() < 0.5) { kanter[i][e] = oppg(o, k); kanter[j][f] = svar(o, k); }
    else { kanter[i][e] = svar(o, k); kanter[j][f] = oppg(o, k); }
  });
  // Villspor: en oppgave eller et svar uten partner. Svarene er ulike, så de passer ikke noe annet sted.
  if (valg.villspor) {
    ytre.forEach(([[i, e]], k) => {
      const x = oppgaver[indre.length + k];
      if (x) kanter[i][e] = { ...(r.tall() < 0.5 ? oppg(x.o, indre.length + k) : svar(x.o, indre.length + k)), rolle: "villspor" };
    });
  }
  // Brikkene får tilfeldige nummer, og står i nummerrekkefølge på klippearket, dreid tilfeldig
  const kode = settNavn(s, valg.sett);
  const nr = blandRekke(r, kanter.length);
  const brikker = kanter.map((k, i) => ({ navn: kode + nr[i], nummer: nr[i], kanter: k, rot: 0 }));
  const blandet = brikker.map((b) => ({ ...b, rot: Math.floor(r.tall() * 3) })).sort((a, b) => a.nummer - b.nummer);
  const klipp = klippeark(kanter.length, n === 3 ? 3 : 4);
  return { stor, klipp, indre, oppgaver, brikker, blandet, ubrukte, kode };
}

const tarsia = {
  id: "tarsia",
  tittel: "Tarsia",
  beskrivelse: "Trekantbrikker med oppgaver og svar langs kantene. Elevene klipper ut og legger brikkene sammen til en stor trekant. Oppgaver med figur er ikke med.",
  innstillinger: [
    { id: "storrelse", type: "valg", tittel: "Størrelse", standard: 3, valg: [
      { verdi: 2, tekst: "4 brikker (3 oppgaver)" }, { verdi: 3, tekst: "9 brikker (9 oppgaver)" }, { verdi: 4, tekst: "16 brikker (18 oppgaver)" },
    ] },
    { id: "villspor", type: "avpaa", tittel: "Villspor på yttersidene", standard: false },
    { id: "sett", type: "valg", tittel: "Antall sett", standard: 1, valg: [
      { verdi: 1, tekst: "1" }, { verdi: 2, tekst: "2 (A og B)" }, { verdi: 3, tekst: "3" }, { verdi: 4, tekst: "4" },
    ] },
    { id: "fasit", type: "avpaa", tittel: "Fasit på egen side bak", standard: true },
  ],
  vis({ oppsett, valg }) {
    if (!oppsett.blokker.length) return tom;
    const ark = [], fasiter = [];
    let ubrukte = [], mangler = "";
    const tekster = (b) => ({ ...b, kanter: b.kanter.map((k) => k && k.tekst) });
    for (let s = 0; s < valg.sett; s++) {
      const t = lagTarsia(oppsett, valg, s);
      if (s === 0) ubrukte = t.ubrukte;
      if (t.mangler) { mangler = t.mangler; break; }
      const merke = t.kode ? ` <span class="lapp-kode">Sett ${t.kode}</span>` : "";
      ark.push(`<article class="ark ark-tarsia"><header class="ark-hode"><h2 class="ark-tittel">${esc(oppsett.tittel || "Tarsia")}${merke}</h2>`
        + `<p class="ark-ingress">${oppsett.ingress ? tilHtml(oppsett.ingress) + " " : ""}Klipp ut brikkene. Legg dem sammen slik at hver oppgave ligger inntil svaret sitt. Til slutt blir brikkene en stor trekant.</p></header>`
        + tegnTarsia(t.klipp, t.blandet.map(tekster), { maksBredde: passBredde(t.klipp.b, t.klipp.h) }) + `</article>`);
      if (valg.fasit) {
        const liste = t.indre.map((_, k) => `<li>${tilHtml(utenPunktum(t.oppgaver[k].o.tekst))} <span class="ta-pil" aria-hidden="true">→</span><span class="visuelt-skjult">Svar:</span> ${tilHtml(kortSvar(t.oppgaver[k].o))}</li>`).join("");
        fasiter.push(`<article class="ark ark-fasit"><header class="ark-hode"><h2 class="ark-tittel">Fasit: ${esc(oppsett.tittel || "Tarsia")}${merke}</h2>`
          + `<p class="ark-ingress">Tallene viser hvor brikkene ligger. Teksten på brikkene står slik den skal ligge.</p></header>`
          + tegnTarsia(t.stor, t.brikker.map(tekster), { maksBredde: passBredde(t.stor.b, t.stor.h, 150), klasse: "ta-fasit" })
          + `<ol class="ta-par">${liste}</ol></article>`);
      }
    }
    return ark.join("") + fasiter.join("") + varsel(ubrukte, mangler);
  },
};

// ---------------------------------------------------------------- loop-kort

/**
 * Ett sett loop-kort, uten HTML (testene bruker denne direkte). Gir { kort, oppgaver, ubrukte, mangler, kode }.
 * kort[i] = { nr, svar, sporsmal, oppgave: i, svarPa: i - 1 }: kortet har svaret på oppgaven på kortet før,
 * og kortene står i ringens rekkefølge. Numrene er tilfeldige, så rekkefølgen på arket ikke røper ringen.
 */
export function lagLoop(oppsett, valg, s = 0) {
  const { oppgaver, ubrukte } = lagUlike(oppsett, s, valg.kort, { passer: PASSER.loop, nokkel: svarNokler });
  const n = oppgaver.length;
  const mangler = n < valg.kort ? `Fant bare ${n} oppgaver med ulike svar som passer på kortene, så ${n < 3 ? "det blir ingen loop" : `loopen har ${n} kort`}. Legg til flere oppgavetyper eller velg flere varianter i oppgavetypene.` : "";
  if (n < 3) return { kort: [], oppgaver, ubrukte, mangler };
  const r = lagTilfeldigFra(oppsett.blokker.reduce((a, b) => a + b.fro, 0) + 13 * s + 5);
  const nr = blandRekke(r, n);
  const kort = oppgaver.map(({ o }, i) => ({ nr: nr[i], svar: kortSvar(oppgaver[(i + n - 1) % n].o), sporsmal: o.tekst, oppgave: i, svarPa: (i + n - 1) % n }));
  return { kort, oppgaver, ubrukte, mangler, kode: settNavn(s, valg.sett) };
}

/** Svar på loop-kort i full størrelse, så brøker er lette å lese opp. */
const stortSvar = (t) => t.replace(/\$([^$]+)\$/g, (_, x) => `$\\displaystyle ${x}$`);

const loop = {
  id: "loop",
  tittel: "Loop-kort",
  beskrivelse: "«Jeg har …, hvem har …?» Hvert kort har et svar og en ny oppgave, og kortene danner én ring. Åtte kort per ark. Oppgaver med figur er ikke med.",
  innstillinger: [
    { id: "kort", type: "valg", tittel: "Antall kort", standard: 24, valg: [8, 12, 16, 20, 24, 28, 32].map((v) => ({ verdi: v, tekst: String(v) })) },
    { id: "sett", type: "valg", tittel: "Antall sett", standard: 1, valg: [
      { verdi: 1, tekst: "1" }, { verdi: 2, tekst: "2 (A og B)" }, { verdi: 3, tekst: "3" }, { verdi: 4, tekst: "4" },
    ] },
    { id: "fasit", type: "avpaa", tittel: "Fasit på egen side bak", standard: true },
  ],
  vis({ oppsett, valg }) {
    if (!oppsett.blokker.length) return tom;
    const ark = [], fasiter = [];
    let ubrukte = [], mangler = "";
    for (let s = 0; s < valg.sett; s++) {
      const l = lagLoop(oppsett, valg, s);
      if (s === 0) ubrukte = l.ubrukte;
      mangler ||= l.mangler;
      if (!l.kort.length) break;
      const { kort, kode } = l, n = kort.length;
      const html = [...kort].sort((a, b) => a.nr - b.nr).map((k) => `<li class="loop-kort">`
        + `<span class="loop-nr">${esc(kode + k.nr)}</span>`
        + `<p class="loop-etikett">Jeg har</p><p class="loop-svar">${tilHtml(stortSvar(k.svar))}</p>`
        + `<p class="loop-etikett">Hvem har svaret på</p><div class="loop-sporsmal">${tilHtml(k.sporsmal)}</div></li>`).join("");
      const merke = kode ? ` <span class="lapp-kode">Sett ${kode}</span>` : "";
      ark.push(`<article class="ark ark-loop"><h2 class="visuelt-skjult">${esc(oppsett.tittel || "Loop-kort")}${kode ? `, sett ${kode}` : ""}</h2><ol class="loop-kortene">${html}</ol></article>`);
      if (valg.fasit) {
        const rekke = kort.map((k, i) => `<li><span class="loop-fasit-nr">${esc(kode + k.nr)}</span><div>${tilHtml(utenPunktum(k.sporsmal))}</div><div><span class="ta-pil" aria-hidden="true">→</span><span class="visuelt-skjult">Svar:</span> ${tilHtml(kort[(i + 1) % n].svar)} <span class="loop-neste">(kort ${esc(kode + kort[(i + 1) % n].nr)})</span></div></li>`).join("");
        fasiter.push(`<article class="ark ark-fasit"><header class="ark-hode"><h2 class="ark-tittel">Fasit: ${esc(oppsett.tittel || "Loop-kort")}${merke}</h2>`
          + `<p class="ark-ingress">Del ut ett kort til hver elev, eller flere hvis dere er færre enn ${n}. Eleven med kort ${esc(kode + kort[0].nr)} begynner og leser opp oppgaven sin. Den som har svaret, sier «Jeg har …» og leser opp sin oppgave. Loopen er ferdig når den er tilbake ved kort ${esc(kode + kort[0].nr)}.</p></header>`
          + `<ol class="loop-fasit">${rekke}</ol></article>`);
      }
    }
    return ark.join("") + fasiter.join("") + varsel(ubrukte, mangler);
  },
};

// ---------------------------------------------------------------- felles for de nye aktivitetene

const fro = (oppsett) => oppsett.blokker.reduce((a, b) => a + b.fro, 0);
const figur = (o, klasse = "ark-figur") => (o.figur ? `<figure class="${klasse}">${tegnFigur(o.figur)}</figure>` : "");
const bland = (r, liste) => {
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r.tall() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const settValg = { id: "sett", type: "valg", tittel: "Antall sett", standard: 1, valg: [
  { verdi: 1, tekst: "1" }, { verdi: 2, tekst: "2 (A og B)" }, { verdi: 3, tekst: "3" }, { verdi: 4, tekst: "4" },
] };
const fasitValg = { id: "fasit", type: "avpaa", tittel: "Fasit på egen side bak", standard: true };
const fant = (n, hva) => `Fant bare ${n} oppgaver med ulike svar som passer ${hva}. Legg til flere oppgavetyper eller velg flere varianter i oppgavetypene.`;

// ---------------------------------------------------------------- domino

/**
 * Én domino, uten HTML. Brikke i har svaret på oppgave i − 1 til venstre (START på den første)
 * og oppgave i til høyre (SLUTT på den siste), så n oppgaver gir n + 1 brikker i én kjede.
 * Gir { brikker: [{ nr, venstre, hoyre, oppgave }], oppgaver, ubrukte, mangler, kode }, brikkene i kjedens rekkefølge.
 */
export function lagDomino(oppsett, valg, s = 0) {
  const { oppgaver, ubrukte } = lagUlike(oppsett, s, valg.oppgaver, { passer: PASSER.domino, nokkel: svarNokler });
  const n = oppgaver.length;
  const mangler = n < valg.oppgaver ? fant(n, "på brikkene") : "";
  if (n < 2) return { brikker: [], oppgaver, ubrukte, mangler };
  const nr = blandRekke(lagTilfeldigFra(fro(oppsett) + 17 * s + 3), n + 1);
  const brikker = Array.from({ length: n + 1 }, (_, i) => ({
    nr: nr[i],
    venstre: i === 0 ? null : kortSvar(oppgaver[i - 1].o),
    hoyre: i === n ? null : utenPunktum(oppgaver[i].o.tekst),
    oppgave: i < n ? i : null,
  }));
  return { brikker, oppgaver, ubrukte, mangler, kode: settNavn(s, valg.sett) };
}

const domino = {
  id: "domino",
  gruppe: "spill",
  tittel: "Domino",
  beskrivelse: "Brikker med et svar og en ny oppgave. Elevene legger brikkene i en lang kjede fra START til SLUTT. 16 brikker per ark. Oppgaver med figur er ikke med.",
  innstillinger: [
    { id: "oppgaver", type: "valg", tittel: "Antall oppgaver", standard: 12, valg: [8, 12, 16, 20, 24].map((v) => ({ verdi: v, tekst: `${v} (${v + 1} brikker)` })) },
    settValg, fasitValg,
  ],
  vis({ oppsett, valg }) {
    if (!oppsett.blokker.length) return tom;
    const ark = [], fasiter = [];
    let ubrukte = [], mangler = "";
    const halv = (tekst, merke, stor) => `<div>${tekst == null ? `<span class="dom-merke">${merke}</span>` : tilHtml(stor ? stortSvar(tekst) : tekst)}</div>`;
    for (let s = 0; s < valg.sett; s++) {
      const d = lagDomino(oppsett, valg, s);
      if (s === 0) ubrukte = d.ubrukte;
      mangler ||= d.mangler;
      if (!d.brikker.length) break;
      const merke = d.kode ? ` <span class="lapp-kode">Sett ${d.kode}</span>` : "";
      const html = [...d.brikker].sort((a, b) => a.nr - b.nr).map((b) => `<li class="dom-brikke">`
        + `<span class="dom-nr">${esc(d.kode + b.nr)}</span>`
        + `<div class="dom-halv dom-svar">${halv(b.venstre, "Start", true)}</div>`
        + `<div class="dom-halv dom-oppgave">${halv(b.hoyre, "Slutt")}</div></li>`).join("");
      ark.push(`<article class="ark ark-domino"><header class="ark-hode"><h2 class="ark-tittel">${esc(oppsett.tittel || "Domino")}${merke}</h2>`
        + `<p class="ark-ingress">${oppsett.ingress ? tilHtml(oppsett.ingress) + " " : ""}Klipp ut brikkene. Begynn med START. Finn svaret på oppgaven, og legg brikken med det svaret inntil. Fortsett til du kommer til SLUTT.</p></header>`
        + `<ol class="dom-brikker">${html}</ol></article>`);
      if (valg.fasit) {
        const rekke = d.brikker.map((b) => `<li><span class="loop-fasit-nr">${esc(d.kode + b.nr)}</span><div>${b.venstre == null ? "Start" : tilHtml(b.venstre)}</div><div>${b.hoyre == null ? "Slutt" : tilHtml(b.hoyre)}</div></li>`).join("");
        fasiter.push(`<article class="ark ark-fasit"><header class="ark-hode"><h2 class="ark-tittel">Fasit: ${esc(oppsett.tittel || "Domino")}${merke}</h2>`
          + `<p class="ark-ingress">Brikkene i riktig rekkefølge, fra START til SLUTT. Tallet står i hjørnet av brikken.</p></header>`
          + `<ol class="loop-fasit dom-fasit">${rekke}</ol></article>`);
      }
    }
    return ark.join("") + fasiter.join("") + varsel(ubrukte, mangler);
  },
};

// ---------------------------------------------------------------- memory

/** Ett sett memorykort, uten HTML. Gir { kort: [{ type: "oppgave" | "svar", tekst, par }], oppgaver, ubrukte, mangler, kode }, kortene stokket. */
export function lagMemory(oppsett, valg, s = 0) {
  const { oppgaver, ubrukte } = lagUlike(oppsett, s, valg.par, { passer: PASSER.memory, nokkel: svarNokler });
  const n = oppgaver.length;
  const mangler = n < valg.par ? fant(n, "på kortene") : "";
  if (n < 3) return { kort: [], oppgaver, ubrukte, mangler };
  const kort = bland(lagTilfeldigFra(fro(oppsett) + 19 * s + 7), oppgaver.flatMap(({ o }, i) => [
    { type: "oppgave", tekst: utenPunktum(o.tekst), par: i },
    { type: "svar", tekst: kortSvar(o), par: i },
  ]));
  return { kort, oppgaver, ubrukte, mangler, kode: settNavn(s, valg.sett) };
}

const memory = {
  id: "memory",
  gruppe: "spill",
  tittel: "Memory",
  beskrivelse: "Kort med oppgaver og kort med svar, til å klippe ut. Elevene snur to kort om gangen og finner parene, eller sorterer dem med åpne kort. Oppgaver med figur er ikke med.",
  innstillinger: [
    { id: "par", type: "valg", tittel: "Antall par", standard: 10, valg: [6, 8, 10, 12, 15].map((v) => ({ verdi: v, tekst: `${v} (${2 * v} kort)` })) },
    settValg, fasitValg,
  ],
  vis({ oppsett, valg }) {
    if (!oppsett.blokker.length) return tom;
    const ark = [], fasiter = [];
    let ubrukte = [], mangler = "";
    for (let s = 0; s < valg.sett; s++) {
      const m = lagMemory(oppsett, valg, s);
      if (s === 0) ubrukte = m.ubrukte;
      mangler ||= m.mangler;
      if (!m.kort.length) break;
      const merke = m.kode ? ` <span class="lapp-kode">Sett ${m.kode}</span>` : "";
      const html = m.kort.map((k) => `<li class="mem-kort mem-${k.type}"><span class="mem-type">${k.type === "oppgave" ? "Oppgave" : "Svar"}</span>`
        + (m.kode ? `<span class="mem-sett">${m.kode}</span>` : "")
        + `<div class="mem-tekst">${tilHtml(k.type === "svar" ? stortSvar(k.tekst) : k.tekst)}</div></li>`).join("");
      ark.push(`<article class="ark ark-memory"><h2 class="visuelt-skjult">${esc(oppsett.tittel || "Memory")}${m.kode ? `, sett ${m.kode}` : ""}</h2><ol class="mem-kortene">${html}</ol></article>`);
      if (valg.fasit) {
        const liste = m.oppgaver.map(({ o }) => `<li>${tilHtml(utenPunktum(o.tekst))} <span class="ta-pil" aria-hidden="true">→</span><span class="visuelt-skjult">Svar:</span> ${tilHtml(kortSvar(o))}</li>`).join("");
        fasiter.push(`<article class="ark ark-fasit"><header class="ark-hode"><h2 class="ark-tittel">Fasit: ${esc(oppsett.tittel || "Memory")}${merke}</h2>`
          + `<p class="ark-ingress">Legg kortene med baksiden opp. Elevene snur ett oppgavekort og ett svarkort om gangen, og beholder paret hvis svaret passer. Med åpne kort blir det en sorteringsoppgave i stedet.</p></header>`
          + `<ol class="ta-par">${liste}</ol></article>`);
      }
    }
    return ark.join("") + fasiter.join("") + varsel(ubrukte, mangler);
  },
};

// ---------------------------------------------------------------- bingo

/** Ruter og oppgaver i spillet for hver brettstørrelse. 5 × 5 har en fri rute i midten. */
const BINGO = { 3: { ruter: 9, oppgaver: 15 }, 4: { ruter: 16, oppgaver: 24 }, 5: { ruter: 24, oppgaver: 36 } };

/**
 * Bingo, uten HTML. Gir { brett: [[indeks, …], …], oppgaver, ubrukte, mangler } der hvert brett er
 * en liste med indekser i oppgaver, i rekkefølgen på brettet. Brettene er ulike.
 */
export function lagBingo(oppsett, valg) {
  const { ruter, oppgaver: trengs } = BINGO[valg.storrelse];
  const { oppgaver, ubrukte } = lagUlike(oppsett, 0, trengs, { passer: PASSER.bingo, nokkel: svarNokler });
  const n = oppgaver.length;
  const mangler = n >= trengs ? "" : n < ruter + 2
    ? `Fant bare ${n} oppgaver med ulike, korte svar, men brett med ${ruter} ruter trenger minst ${ruter + 2}. Legg til flere oppgavetyper eller velg mindre brett.`
    : `Fant bare ${n} oppgaver med ulike, korte svar, så spillet har ${n} oppgaver i stedet for ${trengs}. Da får elevene bingo raskere.`;
  if (n < ruter + 2) return { brett: [], oppgaver, ubrukte, mangler };
  const r = lagTilfeldigFra(fro(oppsett) + 41);
  const brett = [], brukt = new Set();
  for (let b = 0; b < valg.brett; b++) {
    let valgt, forsok = 0;
    do valgt = blandRekke(r, n).slice(0, ruter).map((i) => i - 1);
    while (brukt.has([...valgt].sort((x, y) => x - y).join()) && ++forsok < 30);
    brukt.add([...valgt].sort((x, y) => x - y).join());
    brett.push(valgt);
  }
  return { brett, oppgaver, ubrukte, mangler };
}

const bingoRegler = "Vis oppgavene én og én. Elevene regner, og krysser av svaret hvis det står på brettet. Den første med en hel rad, kolonne eller diagonal roper «Bingo!». Sjekk svarene mot lista.";

const bingo = {
  id: "bingo",
  gruppe: "spill",
  tittel: "Bingo",
  beskrivelse: "Hver elev får et brett med svar, og alle brettene er ulike. Du viser oppgavene på tavla én og én. To brett per ark med 3 × 3, ellers ett. Oppgavene kan ha figur, men svarene må være korte.",
  innstillinger: [
    { id: "storrelse", type: "valg", tittel: "Brett", standard: 4, valg: [
      { verdi: 3, tekst: "3 × 3 (15 oppgaver)" }, { verdi: 4, tekst: "4 × 4 (24 oppgaver)" }, { verdi: 5, tekst: "5 × 5 (36 oppgaver)" },
    ] },
    { id: "brett", type: "valg", tittel: "Antall brett", standard: 30, valg: [10, 20, 30, 35].map((v) => ({ verdi: v, tekst: String(v) })) },
    fasitValg,
  ],
  vis({ oppsett, valg }) {
    if (!oppsett.blokker.length) return tom;
    const b = lagBingo(oppsett, valg);
    if (!b.brett.length) return varsel(b.ubrukte, b.mangler);
    const k = valg.storrelse;
    const tegnBrett = (liste, i) => {
      const ruter = liste.map((j) => `<div class="bingo-rute"><div>${tilHtml(stortSvar(kortSvar(b.oppgaver[j].o)))}</div></div>`);
      if (k === 5) ruter.splice(12, 0, `<div class="bingo-rute bingo-fri">Fri</div>`);
      return `<section class="bingo-brett" aria-label="Brett ${i + 1}"><header class="bingo-hode"><h2 class="ark-tittel">${esc(oppsett.tittel && oppsett.tittel !== "Oppgaver" ? oppsett.tittel : "Bingo")}</h2><span class="lapp-kode">Brett ${i + 1}</span></header>`
        + `<p class="ark-navn"><span>Navn:</span><span class="ark-linje"></span></p>`
        + `<div class="bingo-ruter${k > 3 ? " bingo-stor" : ""}" style="--n: ${k}">${ruter.join("")}</div></section>`;
    };
    // To brett per ark med 3 × 3, ellers ett, så rutene er store nok til svarene
    const perArk = k === 3 ? 2 : 1, ark = [];
    for (let i = 0; i < b.brett.length; i += perArk) {
      ark.push(`<article class="ark ark-bingo">${b.brett.slice(i, i + perArk).map((l, j) => tegnBrett(l, i + j)).join("")}</article>`);
    }
    let fasit = "";
    if (valg.fasit) {
      const liste = b.oppgaver.map(({ o }) => `<li><div>${tilHtml(o.tekst)}${figur(o, "ark-figur bingo-figur")}</div><div><span class="ta-pil" aria-hidden="true">→</span><span class="visuelt-skjult">Svar:</span> ${tilHtml(kortSvar(o))}</div></li>`).join("");
      fasit = `<article class="ark ark-fasit"><header class="ark-hode"><h2 class="ark-tittel">Bingo: oppgaver og svar</h2>`
        + `<p class="ark-ingress">${bingoRegler} Med «Vis på tavla» i oppgavegeneratoren får du oppgavene én og én på storskjermen.</p></header>`
        + `<ol class="bingo-liste">${liste}</ol></article>`;
    }
    return ark.join("") + fasit + varsel(b.ubrukte, b.mangler);
  },
  /** Oppgavene til storskjermen, én om gangen. */
  tavle({ oppsett, valg }) {
    const b = lagBingo(oppsett, valg);
    return {
      tittel: "Bingo", intro: bingoRegler, mangler: b.mangler,
      kort: b.brett.length ? b.oppgaver.map(({ o }) => ({ html: tilHtml(o.tekst) + figur(o, "ot-figur"), svar: tilHtml(kortSvar(o)) })) : [],
    };
  },
};

// ---------------------------------------------------------------- skattejakt

/**
 * Skattejakt, uten HTML. Postene danner en ring: post i har svaret på oppgaven på posten før,
 * og en ny oppgave. Postene får bokstaver i tilfeldig rekkefølge.
 * Gir { poster: [{ navn, svar, o, oppgave }], oppgaver, ubrukte, mangler }, postene i ringens rekkefølge.
 */
export function lagSkattejakt(oppsett, valg) {
  const { oppgaver, ubrukte } = lagUlike(oppsett, 0, valg.poster, { passer: PASSER.skattejakt, nokkel: svarNokler });
  const n = oppgaver.length;
  const mangler = n < valg.poster ? fant(n, "på postene") : "";
  if (n < 3) return { poster: [], oppgaver, ubrukte, mangler };
  const bokstav = blandRekke(lagTilfeldigFra(fro(oppsett) + 59), n).map((i) => String.fromCharCode(64 + i));
  const poster = oppgaver.map(({ o }, i) => ({ navn: bokstav[i], svar: kortSvar(oppgaver[(i + n - 1) % n].o), o, oppgave: i }));
  return { poster, oppgaver, ubrukte, mangler };
}

const skattejakt = {
  id: "skattejakt",
  gruppe: "spill",
  tittel: "Skattejakt",
  beskrivelse: "Poster til å henge opp rundt i rommet. Svaret på én post står øverst på posten elevene skal gå til. Postene danner en ring, så gruppene kan starte hvor som helst. Med svarark og fasit.",
  innstillinger: [
    { id: "poster", type: "valg", tittel: "Antall poster", standard: 10, valg: [6, 8, 10, 12, 15, 20].map((v) => ({ verdi: v, tekst: String(v) })) },
    { id: "perSide", type: "valg", tittel: "Poster per ark", standard: 1, valg: [{ verdi: 1, tekst: "1 (A4)" }, { verdi: 2, tekst: "2 (A5)" }] },
    fasitValg,
  ],
  vis({ oppsett, valg }) {
    if (!oppsett.blokker.length) return tom;
    const sj = lagSkattejakt(oppsett, valg);
    if (!sj.poster.length) return varsel(sj.ubrukte, sj.mangler);
    const n = sj.poster.length;
    const post = (p) => `<section class="post" aria-label="Post ${p.navn}"><div class="post-topp"><span class="post-navn" aria-hidden="true">${p.navn}</span>`
      + `<div><p class="loop-etikett">Post ${p.navn}. Svaret fra forrige post</p><p class="post-svar">${tilHtml(stortSvar(p.svar))}</p></div></div>`
      + `<p class="loop-etikett">Ny oppgave</p><div class="post-oppgave">${tilHtml(p.o.tekst)}</div>${figur(p.o, "ark-figur post-figur")}`
      + `<p class="post-fot">Skriv svaret på svararket, og finn posten der svaret står øverst.</p></section>`;
    const sortert = [...sj.poster].sort((a, b) => a.navn.localeCompare(b.navn));
    const ark = [];
    for (let i = 0; i < n; i += valg.perSide) ark.push(`<article class="ark ark-poster${valg.perSide === 2 ? " ark-poster-to" : ""}">${sortert.slice(i, i + valg.perSide).map(post).join("")}</article>`);
    const rader = Array.from({ length: n }, (_, i) => `<tr><td>${i + 1}</td><td></td><td></td></tr>`).join("");
    ark.push(`<article class="ark ark-svarark"><header class="ark-hode"><p class="ark-navn"><span>Navn:</span><span class="ark-linje"></span></p>`
      + `<h2 class="ark-tittel">${esc(oppsett.tittel && oppsett.tittel !== "Oppgaver" ? oppsett.tittel : "Skattejakt")}: svarark</h2>`
      + `<p class="ark-ingress">${oppsett.ingress ? tilHtml(oppsett.ingress) + " " : ""}Start ved posten læreren gir dere. Skriv bokstaven på posten, løs oppgaven og skriv svaret. Finn posten der svaret ditt står øverst, og gå dit. Dere er ferdige når dere er tilbake der dere startet.</p></header>`
      + `<table class="svarark"><thead><tr><th scope="col">Nr.</th><th scope="col">Post</th><th scope="col">Svar</th></tr></thead><tbody>${rader}</tbody></table></article>`);
    let fasit = "";
    if (valg.fasit) {
      const rekke = sj.poster.map((p, i) => `<li><span class="loop-fasit-nr">${p.navn}</span><div>${tilHtml(utenPunktum(p.o.tekst))}</div><div><span class="ta-pil" aria-hidden="true">→</span><span class="visuelt-skjult">Svar:</span> ${tilHtml(sj.poster[(i + 1) % n].svar)} <span class="loop-neste">(post ${sj.poster[(i + 1) % n].navn})</span></div></li>`).join("");
      fasit = `<article class="ark ark-fasit"><header class="ark-hode"><h2 class="ark-tittel">Fasit: ${esc(oppsett.tittel && oppsett.tittel !== "Oppgaver" ? oppsett.tittel : "Skattejakt")}</h2>`
        + `<p class="ark-ingress">Heng opp postene i tilfeldig rekkefølge rundt i rommet. Gi gruppene hver sin startpost. Rekkefølgen er en ring: ${sj.poster.map((p) => p.navn).join(" → ")} → ${sj.poster[0].navn}. Kopier ett svarark per gruppe.</p></header>`
        + `<ol class="loop-fasit">${rekke}</ol></article>`;
    }
    return ark.join("") + fasit + varsel(sj.ubrukte, sj.mangler);
  },
};

// ---------------------------------------------------------------- repetisjonsstart

/**
 * Repetisjonsstarter, uten HTML. Rutene fordeles på blokkene i settet: med fire blokker og fire ruter
 * får rute 1 alltid blokk 1 og så videre, så læreren kan legge «forrige time» først. Med flere blokker
 * enn ruter går de på omgang. Hver dag får nye tall.
 * Gir [[{ o, typeDef }, …], …], én liste per dag.
 */
export function lagStart(oppsett, valg) {
  const B = oppsett.blokker.length;
  return Array.from({ length: valg.dager }, (_, d) => Array.from({ length: valg.ruter }, (_, k) => {
    const b = oppsett.blokker[(d * valg.ruter + k) % B];
    const typeDef = finnType(b.type);
    return { o: typeDef.lag(lagTilfeldigFra(b.fro + 7919 * (d + 1) + 131 * k), b.innst), typeDef };
  }));
}

const startRuter = (dag, medSvar) => `<div class="start-ruter" style="--kol: ${dag.length === 6 ? 3 : 2}">` + dag.map(({ o, typeDef }, k) => `<div class="start-rute">`
  + `<p class="start-type"><span class="start-nr">${k + 1}</span> ${esc(typeDef.tittel)}</p>`
  + (medSvar ? `<div class="start-svar">${tilHtml(o.svar)}</div>` : `<div class="start-oppgave">${tilHtml(o.tekst)}</div>${figur(o, "ark-figur start-figur")}`)
  + `</div>`).join("") + `</div>`;

const start = {
  id: "start",
  gruppe: "spill",
  tittel: "Repetisjonsstart",
  beskrivelse: "Fire korte oppgaver fra ulike tema til starten av timen, med nye tall hver dag. Legg for eksempel forrige time, forrige uke, forrige måned og et eldre tema i settet, i den rekkefølgen. Vis dem på tavla eller skriv dem ut.",
  innstillinger: [
    { id: "dager", type: "valg", tittel: "Antall dager", standard: 5, valg: [{ verdi: 1, tekst: "1" }, { verdi: 5, tekst: "5 (en uke)" }, { verdi: 10, tekst: "10 (to uker)" }] },
    { id: "ruter", type: "valg", tittel: "Oppgaver per dag", standard: 4, valg: [{ verdi: 4, tekst: "4" }, { verdi: 6, tekst: "6" }] },
    fasitValg,
  ],
  vis({ oppsett, valg }) {
    if (!oppsett.blokker.length) return tom;
    const dager = lagStart(oppsett, valg);
    const navn = esc(oppsett.tittel && oppsett.tittel !== "Oppgaver" ? oppsett.tittel : "Repetisjon");
    const merke = (d) => (dager.length > 1 ? ` <span class="lapp-kode">Dag ${d + 1}</span>` : "");
    const ark = dager.map((dag, d) => `<article class="ark ark-start"><header class="ark-hode"><h2 class="ark-tittel">${navn}${merke(d)}</h2>`
      + (oppsett.ingress ? `<p class="ark-ingress">${tilHtml(oppsett.ingress)}</p>` : "") + `</header>${startRuter(dag, false)}</article>`);
    const fasit = valg.fasit ? `<article class="ark ark-fasit"><header class="ark-hode"><h2 class="ark-tittel">Fasit: ${navn}</h2></header>`
      + dager.map((dag, d) => `<section class="start-fasit">${dager.length > 1 ? `<h3>Dag ${d + 1}</h3>` : ""}${startRuter(dag, true)}</section>`).join("") + `</article>` : "";
    return ark.join("") + fasit;
  },
  /** Én dag per tavlekort, med svarene bak «Vis svar». */
  tavle({ oppsett, valg }) {
    const dager = lagStart(oppsett, valg);
    return {
      tittel: oppsett.tittel && oppsett.tittel !== "Oppgaver" ? oppsett.tittel : "Repetisjonsstart",
      intro: "Elevene løser oppgavene i starten av timen. Gå gjennom svarene sammen etterpå.",
      enhet: "Dag",
      kort: dager.map((dag) => ({ html: startRuter(dag, false), svar: startRuter(dag, true) })),
    };
  },
};

tarsia.gruppe = "spill";
loop.gruppe = "spill";
for (const [id, p] of Object.entries(PASSER)) ({ tarsia, loop, domino, memory, bingo, skattejakt })[id].passer = p;

/** Standardvalgene til en visning, med noen valg overstyrt. */
export const standardValg = (v, over = {}) => ({ ...Object.fromEntries(v.innstillinger.map((d) => [d.id, d.standard])), ...over });

// mulig(oppsett): kan spillet lages med den minste størrelsen? Hvis ikke, viser generatoren ikke kortet.
// Spillene trenger oppgaver uten figur, med kort tekst og ulike, korte svar.
tarsia.mulig = (o) => !lagTarsia(o, standardValg(tarsia, { storrelse: 2, villspor: false })).mangler;
loop.mulig = (o) => !lagLoop(o, standardValg(loop, { kort: 8 })).mangler;
domino.mulig = (o) => !lagDomino(o, standardValg(domino, { oppgaver: 8 })).mangler;
memory.mulig = (o) => !lagMemory(o, standardValg(memory, { par: 6 })).mangler;
bingo.mulig = (o) => lagBingo(o, standardValg(bingo, { storrelse: 3 })).brett.length > 0;
skattejakt.mulig = (o) => !lagSkattejakt(o, standardValg(skattejakt, { poster: 6 })).mangler;

export { tarsia, loop, domino, memory, bingo, skattejakt, start, varsel, tom, stortSvar };
