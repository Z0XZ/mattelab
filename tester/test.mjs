// Tester for mattelab.no i headless Chrome.
// Kjør: python3 bygg.py && npm test
// Krever Google Chrome installert (playwright-core bruker den, laster ikke ned egen nettleser).
// Skjermbilder lagres i tester/resultater/ (ikke versjonskontrollert).

import { chromium } from "playwright-core";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { ELEVSVAR } from "./elevsvar.mjs";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DOCS = path.join(ROT, "docs");
const RES = path.join(ROT, "tester", "resultater");
fs.mkdirSync(RES, { recursive: true });

// ---------------------------------------------------------------- enkel webtjener for docs/
const TYPER = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".json": "application/json", ".txt": "text/plain", ".webp": "image/webp" };
const tjener = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  const fil = path.join(DOCS, p);
  if (!fil.startsWith(DOCS) || !fs.existsSync(fil) || fs.statSync(fil).isDirectory()) { res.writeHead(404); res.end("404"); return; }
  res.writeHead(200, { "Content-Type": TYPER[path.extname(fil)] || "application/octet-stream" });
  fs.createReadStream(fil).pipe(res);
});
await new Promise((r) => tjener.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${tjener.address().port}/`;

const SIDER = [];
(function finn(dir) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) { if (f !== "statisk") finn(p); }
    else if (f.endsWith(".html")) SIDER.push(path.relative(DOCS, p).split(path.sep).join("/"));
  }
})(DOCS);

// ---------------------------------------------------------------- testrammeverk
let ok = 0, feil = 0;
const feilmeldinger = [];
/** Kryss av (eller fjern) en oppgavetype i oppgavegeneratoren. Temaet åpnes først, hvis det er lukket. */
async function velgType(side, id, pa = true) {
  const boks = side.locator(`#gen-velg [data-type="${id}"]`);
  if (!(await boks.isVisible())) await side.click(`#gen-temaer [data-tema="${await boks.evaluate((x) => x.closest("[data-temaliste]").dataset.temaliste)}"]`);
  await (pa ? boks.check() : boks.uncheck());
}
/** Åpne et tema i oppgavegeneratoren, og trykk «Velg alle» (eller «Fjern alle» når alle er med). */
async function velgTema(side, tema) {
  if (!(await side.isVisible(`[data-alle="${tema}"]`))) await side.click(`#gen-temaer [data-tema="${tema}"]`);
  await side.click(`[data-alle="${tema}"]`);
  await side.waitForTimeout(150);
}
/** Legg til oppgavetyper på aktivitetssiden, under «Velg oppgavetyper selv». */
async function leggTilTyper(side, ids) {
  for (const id of ids) {
    const d = side.locator(".akt-selv");
    if (!(await d.evaluate((x) => x.open))) await d.locator("summary").click();
    await side.check(`#akt-innhold [data-type="${id}"]`);
    await side.waitForTimeout(60);
  }
}
/** Velg en visning i steg 3 i oppgavegeneratoren eller en aktivitet på aktivitetssiden (kortene har radioknapper). */
const velgArk = (side, navn) => side.locator(`.gen-arkkort:has(.gen-arkkort-navn:text-is("${navn}")) input`).check();

function sjekk(betingelse, navn, detalj = "") {
  if (betingelse) { ok++; console.log("  ✓ " + navn); }
  else { feil++; feilmeldinger.push(navn + (detalj ? ` — ${detalj}` : "")); console.log("  ✗ " + navn + (detalj ? `  [${detalj}]` : "")); }
}

const nettleser = await chromium.launch({ channel: "chrome", headless: true });

async function nySide(valg = {}) {
  const kontekst = await nettleser.newContext({ viewport: { width: 1280, height: 900 }, ...valg });
  // Testene sender aldri noe til den ekte serveren (Supabase for klassekamp)
  await kontekst.route("https://*.supabase.co/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  const side = await kontekst.newPage();
  const problemer = [];
  side.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") problemer.push(`console.${m.type()}: ${m.text()}`); });
  side.on("pageerror", (e) => problemer.push("JS-feil: " + e.message));
  side.on("requestfailed", (r) => problemer.push("feilet: " + r.url()));
  side.on("response", (r) => { if (r.status() >= 400) problemer.push(`${r.status()}: ${r.url()}`); });
  return { side, kontekst, problemer };
}

// ---------------------------------------------------------------- 1. alle sider: feil, lenker, mobilbredde
console.log("\n1. Alle sider: JS-feil, døde lenker og bredde");
const lenker = new Set();
for (const navn of SIDER) {
  for (const bredde of [1280, 360]) {
    const { side, kontekst, problemer } = await nySide({ viewport: { width: bredde, height: 800 } });
    await side.goto(BASE + navn, { waitUntil: "networkidle" });
    await side.waitForTimeout(150);
    sjekk(problemer.length === 0, `${navn} @ ${bredde}px: ingen feil i konsollen eller nettverket`, problemer.join(" | "));
    const { sw, cw } = await side.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    sjekk(sw <= cw, `${navn} @ ${bredde}px: ingen vannrett rulling`, `scrollWidth ${sw} > ${cw}`);
    if (bredde === 360) {
      // Finn elementer som stikker utenfor skjermen (hjelp ved feilsøking)
      const utenfor = await side.evaluate(() => Array.from(document.querySelectorAll("body *")).filter((e) => {
        const r = e.getBoundingClientRect(); return r.width > 0 && r.right > document.documentElement.clientWidth + 1 && !e.closest(".katex-display, .tabell-rull, .divisjon-rull, .tabell-rull-liten, .forskrift, .former p, .utregning, .likning, .katex-mathml, svg, .kort-bunke");
      }).slice(0, 5).map((e) => e.tagName + "." + e.className));
      sjekk(utenfor.length === 0, `${navn} @ 360px: ingen elementer utenfor skjermkanten`, utenfor.join(", "));
      await side.screenshot({ path: path.join(RES, navn.replace(/\//g, "_") + "-360.png"), fullPage: true });
    } else {
      for (const h of await side.$$eval("a[href]", (as) => as.map((a) => a.href))) lenker.add(h);
    }
    // Alle kontroller skal ha et tilgjengelig navn
    const umerket = await side.evaluate(() => Array.from(document.querySelectorAll("input, select, button, textarea")).filter((el) => {
      if (el.closest("[hidden]")) return false;
      const navn = el.getAttribute("aria-label") || (el.labels && el.labels.length && el.labels[0].textContent.trim()) || el.textContent.trim() || el.getAttribute("title");
      return !navn;
    }).map((el) => el.outerHTML.slice(0, 80)));
    sjekk(umerket.length === 0, `${navn} @ ${bredde}px: alle kontroller har etikett`, umerket.join(" | "));
    await kontekst.close();
  }
}

console.log("\n2. Interne lenker");
{
  const { side, kontekst } = await nySide();
  for (const url of lenker) {
    if (!url.startsWith(BASE)) continue;
    const svar = await side.request.get(url.split("#")[0]);
    sjekk(svar.status() === 200, `lenke ${url.replace(BASE, "/")} svarer 200`, String(svar.status()));
  }
  await kontekst.close();
}

// ---------------------------------------------------------------- 3. tallformat i felles.js
console.log("\n3. Tallformat");
{
  const { side, kontekst } = await nySide();
  await side.goto(BASE + "index.html");
  const r = await side.evaluate(async () => {
    const f = await import("./statisk/js/felles.js");
    return {
      a: f.tall(-2.5), b: f.tall(12345.678, 2), c: f.tall(-0.0001), d: f.tall(3), e: f.tall(1234),
      g: f.tolkTall("−2,5"), h: f.tolkTall("abc"), i: f.tallOmtrent(1 / 3), j: f.tallOmtrent(0.5), k: f.rens(0.1 + 0.2),
    };
  });
  sjekk(r.a === "−2,5", "−2,5 med ekte minustegn og komma", r.a);
  sjekk(r.b === "12 345,68", "tusenskille med mellomrom", r.b);
  sjekk(r.c === "0", "ingen «−0»", r.c);
  sjekk(r.d === "3" && r.e === "1234", "heltall uten desimaler; firesifret tall uten tusenskille", `${r.d} ${r.e}`);
  sjekk(r.g === -2.5 && Number.isNaN(r.h), "tolker «−2,5» og avviser tekst");
  sjekk(r.i === "≈ 0,33" && r.j === "0,5", "≈ bare når tallet er avrundet", `${r.i} / ${r.j}`);
  sjekk(r.k === 0.3, "rens fjerner flyttallsstøy");
  await kontekst.close();
}

// ---------------------------------------------------------------- 4. andregradsfunksjonen
console.log("\n4. Andregradsfunksjonen: verdier og spesialtilfeller");
{
  const { side, kontekst, problemer } = await nySide();
  const URL_ = BASE + "utforskere/andregradsfunksjonen.html";
  await side.goto(URL_, { waitUntil: "networkidle" });
  const verdi = async (dt) => side.evaluate((dt) => {
    const d = Array.from(document.querySelectorAll("#verdier dt")).find((x) => x.textContent === dt);
    return d ? d.nextElementSibling.textContent.replace(/\s+/g, " ").trim() : null;
  }, dt);
  const settABC = async (a, b, c) => {
    for (const [n, v] of [["a", a], ["b", b], ["c", c]]) {
      await side.fill(`#glider-${n}-tall`, v);
      await side.press(`#glider-${n}-tall`, "Enter");
    }
    await side.waitForTimeout(50);
  };
  const M = "−";

  // Standard: x² − 2x − 3
  sjekk((await verdi("Nullpunkter")) === `x = ${M}1 og x = 3`, "standard: nullpunkter −1 og 3", await verdi("Nullpunkter"));
  sjekk((await verdi("Bunnpunkt")) === `(1, ${M}4)`, "standard: bunnpunkt (1, −4)", await verdi("Bunnpunkt"));

  await settABC("2", "-8", "6");
  sjekk((await verdi("Nullpunkter")) === "x = 1 og x = 3", "2x² − 8x + 6: nullpunkter 1 og 3", await verdi("Nullpunkter"));
  sjekk((await verdi("Bunnpunkt")) === `(2, ${M}2)`, "2x² − 8x + 6: bunnpunkt (2, −2)", await verdi("Bunnpunkt"));
  sjekk((await verdi("f(x) < 0 når")) === "1 < x < 3", "2x² − 8x + 6: f(x) < 0 når 1 < x < 3", await verdi("f(x) < 0 når"));
  sjekk((await verdi("Diskriminant")).includes("16"), "2x² − 8x + 6: D = 16", await verdi("Diskriminant"));
  sjekk(/a=2&b=-8&c=6/.test(side.url()), "adressen oppdateres med a, b og c", side.url());
  const forskrift = await side.textContent("#forskrift .katex-mathml annotation");
  sjekk(forskrift === "f(x) = 2x^2 - 8x + 6", "funksjonsuttrykket skrives riktig", forskrift);

  await settABC("-1", "0", "4");
  sjekk((await verdi("Toppunkt")) === "(0, 4)", "a < 0 gir toppunkt", await verdi("Toppunkt"));
  sjekk((await verdi("f(x) > 0 når")) === `${M}2 < x < 2`, "−x² + 4: f(x) > 0 når −2 < x < 2", await verdi("f(x) > 0 når"));

  await settABC("1", "-4", "4");
  sjekk((await verdi("Antall nullpunkter")).startsWith("1"), "D = 0: ett nullpunkt", await verdi("Antall nullpunkter"));
  sjekk((await side.textContent("#melding")).includes("D = 0"), "D = 0: forklarende melding vises");
  sjekk((await verdi("f(x) > 0 når")) === "alle x unntatt x = 2", "D = 0: fortegn", await verdi("f(x) > 0 når"));

  await settABC("1", "-4", "5");
  sjekk((await verdi("Nullpunkter")) === "Ingen", "D < 0: ingen nullpunkter");
  sjekk((await side.textContent("#melding")).includes("D < 0"), "D < 0: forklarende melding vises");

  await settABC("0", "2", "1");
  sjekk((await side.textContent("#melding")).includes("lineær"), "a = 0: melding om lineær funksjon");
  sjekk((await verdi("Nullpunkter")) === `x = ${M}0,5`, "a = 0: nullpunkt −0,5", await verdi("Nullpunkter"));
  sjekk((await verdi("Diskriminant")) === "Finnes ikke når a = 0", "a = 0: ingen diskriminant");
  await settABC("0", "0", "3");
  sjekk((await side.textContent("#melding")).includes("konstant"), "a = b = 0: konstant funksjon");
  await settABC("0", "0", "0");
  sjekk((await verdi("Nullpunkter")) === "Alle x er nullpunkter", "a = b = c = 0: alle x er nullpunkter");

  // Punkter utenfor tegneområdet (oppgave 6, a = 0,01)
  await settABC("0,01", "2", "1");
  sjekk((await verdi("Bunnpunkt")) === `(${M}100, ${M}99)`, "a = 0,01: bunnpunkt (−100, −99)", await verdi("Bunnpunkt"));
  sjekk((await verdi("Nullpunkter")) === `x ≈ ${M}199,5 og x ≈ ${M}0,5`, "a = 0,01: nullpunkter med ≈", await verdi("Nullpunkter"));
  sjekk(await side.isVisible("#utenfor"), "punkter utenfor tegneområdet gir melding");
  sjekk((await side.$$(".g-utenfor")).length > 0, "pil ved kanten for punkt utenfor");
  await side.click("#vis-alt");
  sjekk(!(await side.isVisible("#utenfor")), "«Vis hele grafen» viser alle punktene");

  // Oppgave 6-tallene, regnet ut i verktoy/fasit/andregrad.py
  for (const [a, topp, n] of [["0,5", `(${M}2, ${M}1)`, `x ≈ ${M}3,41 og x ≈ ${M}0,59`], ["0,1", `(${M}10, ${M}9)`, `x ≈ ${M}19,49 og x ≈ ${M}0,51`]]) {
    await settABC(a, "2", "1");
    sjekk((await verdi("Bunnpunkt")) === topp && (await verdi("Nullpunkter")) === n, `oppgave 6, a = ${a}`, `${await verdi("Bunnpunkt")} ${await verdi("Nullpunkter")}`);
  }

  // Tastatur: piltast på glidebryteren
  await settABC("1", "0", "0");
  await side.focus("#glider-a");
  await side.keyboard.press("ArrowRight");
  sjekk((await side.inputValue("#glider-a-tall")) === "1,1", "piltast høyre øker a med 0,1", await side.inputValue("#glider-a-tall"));
  await side.waitForTimeout(700);
  const live = await side.evaluate(() => Array.from(document.querySelectorAll("[aria-live]")).map((e) => e.textContent).join(" "));
  sjekk(live.includes("a = 1,1") && live.includes("Bunnpunkt"), "aria-live leser opp nye verdier", live);

  // Ugyldig tekst i tallfeltet
  await side.fill("#glider-b-tall", "abc");
  sjekk((await side.getAttribute("#glider-b-tall", "aria-invalid")) === "true", "ugyldig tall markeres");
  await side.press("#glider-b-tall", "Enter");
  sjekk((await side.inputValue("#glider-b-tall")) === "0", "ugyldig tall settes tilbake ved Enter");

  // Oppgavelenke
  await side.click("#oppgave-3 a.oppsettlenke");
  sjekk((await verdi("Nullpunkter")) === "x = 1 og x = 3", "oppgavelenken setter a, b og c");

  // Tilfeldige verdier: nullpunktene må gi f(x) ≈ 0 og stemme med fortegnet til D
  const fuzz = await side.evaluate(() => {
    const { analyser } = window.mattelabAndregrad;
    const feil = [];
    for (let i = 0; i < 5000; i++) {
      const t = () => Math.round((Math.random() * 20 - 10) * 10) / 10;
      const a = t(), b = t(), c = t();
      const r = analyser(a, b, c);
      if (a === 0) continue;
      const forventet = r.D > 0 ? 2 : r.D === 0 ? 1 : 0;
      if (r.nullpunkter.length !== forventet) feil.push(`antall ${a},${b},${c}`);
      for (const x of r.nullpunkter) {
        const skala = Math.abs(a * x * x) + Math.abs(b * x) + Math.abs(c) + 1;
        if (Math.abs(a * x * x + b * x + c) / skala > 1e-9) feil.push(`f(x)≠0 ${a},${b},${c}`);
      }
      if (Math.abs(a * r.xs * r.xs + b * r.xs + c - r.ys) > 1e-9 * (1 + Math.abs(r.ys))) feil.push(`toppunkt ${a},${b},${c}`);
    }
    return feil;
  });
  sjekk(fuzz.length === 0, "5000 tilfeldige (a, b, c): nullpunkter og toppunkt stemmer", fuzz.slice(0, 5).join("; "));

  // Nedlasting av figuren
  for (const [knapp, filnavn, start] of [["#last-ned-svg", "andregradsfunksjon.svg", "<svg"], ["#last-ned-png", "andregradsfunksjon.png", "\x89PNG"]]) {
    const [nedlasting] = await Promise.all([side.waitForEvent("download"), side.click(knapp)]);
    const fil = path.join(RES, filnavn);
    await nedlasting.saveAs(fil);
    const innhold = fs.readFileSync(fil);
    sjekk(nedlasting.suggestedFilename() === filnavn && innhold.subarray(0, 4).toString("latin1") === start && innhold.length > 2000,
      `nedlasting gir gyldig ${filnavn.split(".")[1].toUpperCase()}`, `${nedlasting.suggestedFilename()} ${innhold.length} byte`);
  }

  // «Matematikken bak» er lukket fra start og kan åpnes
  sjekk(!(await side.getAttribute("#matematikken", "open")) && !(await side.isVisible("#matematikken .teori-innhold")), "teoridelen er lukket fra start");
  await side.click("#matematikken > summary");
  sjekk(await side.isVisible("#matematikken .teori-innhold h3"), "teoridelen kan åpnes");

  // Elevark: PDF uten fasit
  const pdfUrl = await side.getAttribute(".elevark-lenke a[href$='.pdf']", "href");
  const pdfSvar = await side.request.get(new URL(pdfUrl, side.url()).href);
  const pdf = await pdfSvar.body();
  sjekk(pdfSvar.status() === 200 && pdf.subarray(0, 5).toString("latin1") === "%PDF-", "elevarket lastes ned som PDF", pdfUrl);
  const pdfFil = path.join(RES, "elevark.pdf");
  fs.writeFileSync(pdfFil, pdf);
  const pdfTekst = execFileSync("pdftotext", ["-layout", pdfFil, "-"]).toString();
  // Nummer og første ord i hver oppgavetittel (uten KaTeX sin skjulte MathML) skal stå i PDF-en
  const titler = await side.$$eval(".oppgave > h3", (h) => h.map((x) => {
    const k = x.cloneNode(true); k.querySelectorAll(".katex-mathml").forEach((m) => m.remove());
    return k.textContent.trim().replace(/^(\d+)/, "$1 ").split(/\s+/).slice(0, 2).join(" ");
  }));
  sjekk(titler.length === 6 && titler.every((t) => new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(" ", "\\s+")).test(pdfTekst)), "alle oppgavene er med i elevarket", titler.join(" | "));
  const steg = (pdfTekst.match(/Gjett|Test|Forklar/g) || []).length;
  sjekk(steg >= 18, "elevarket har Gjett, Test og Forklar for hver oppgave", String(steg));
  const fasitbiter = ["Løsningsforslag", "Bunnpunktene blir", "199,499", "Tallet c legges til", "Parabelen er symmetrisk om symmetrilinja"];
  sjekk(fasitbiter.every((b) => !pdfTekst.includes(b)), "elevarket inneholder ikke fasit", fasitbiter.filter((b) => pdfTekst.includes(b)).join(", "));
  sjekk(!pdfTekst.includes("{{") && !pdfTekst.includes("$"), "ingen plassholdere eller rå formler i elevarket");
  const texSvar = await side.request.get(new URL(await side.getAttribute(".elevark-tex", "href"), side.url()).href);
  sjekk(texSvar.status() === 200 && (await texSvar.text()).includes("\\documentclass"), "LaTeX-kilden kan lastes ned");

  // Lenke med verdier i adressen
  await side.goto(URL_ + "?a=2&b=-8&c=6", { waitUntil: "networkidle" });
  sjekk((await verdi("Bunnpunkt")) === `(2, ${M}2)`, "verdier leses fra adressen");
  sjekk(problemer.length === 0, "ingen JS-feil under interaksjonen", problemer.join(" | "));
  await side.screenshot({ path: path.join(RES, "andregrad-lys.png"), fullPage: false });
  await kontekst.close();
}

// ---------------------------------------------------------------- 5. mørk modus
console.log("\n5. Mørk modus");
{
  const farger = async (skjema, tvang) => {
    const { side, kontekst } = await nySide({ colorScheme: skjema });
    if (tvang) await side.addInitScript((t) => localStorage.setItem("mattelab.tema", t), tvang);
    await side.goto(BASE + "utforskere/andregradsfunksjonen.html?a=1&b=-2&c=-3", { waitUntil: "networkidle" });
    const r = await side.evaluate(() => ({
      bg: getComputedStyle(document.body).backgroundColor,
      graf: getComputedStyle(document.querySelector(".g-graf")).stroke,
      gbg: getComputedStyle(document.querySelector(".g-bakgrunn")).fill,
      tekst: document.getElementById("temaknapp").textContent,
    }));
    if (skjema === "dark" && !tvang) await side.screenshot({ path: path.join(RES, "andregrad-mork.png") });
    await kontekst.close();
    return r;
  };
  const lys = await farger("light"), mork = await farger("dark"), tvungetLys = await farger("dark", "lys");
  sjekk(lys.bg !== mork.bg, "bakgrunnen bytter ved mørk modus", `${lys.bg} / ${mork.bg}`);
  sjekk(lys.graf !== mork.graf && lys.gbg !== mork.gbg, "grafen bytter farger ved mørk modus", `${lys.graf} / ${mork.graf}`);
  sjekk(tvungetLys.bg === lys.bg, "valgt lys modus overstyrer systemets mørke modus");
}

// ---------------------------------------------------------------- 5b. temasidene og menyen
console.log("\n5b. Tema, «Til læreren» og menyen");
{
  const { side, kontekst, problemer } = await nySide();
  const temaer = JSON.parse(fs.readFileSync(path.join(ROT, "data", "temaer.json"), "utf8")).temaer;
  await side.goto(BASE + "tema/index.html", { waitUntil: "networkidle" });
  sjekk(JSON.stringify(await side.$$eval(".meny a", (l) => l.map((a) => a.textContent.trim()))) === '["Tema","Til læreren","Opplegg"]', "menyen: Tema, Til læreren og Opplegg");
  sjekk(await side.locator(".tema-kort").count() === temaer.length && await side.locator(".tema-omrade").count() === 3, `tema: oversikten har alle ${temaer.length} temaene i tre områder`);
  sjekk(await side.locator('.bunn a[href$="om.html"]').count() === 1 && await side.locator('.bunn a[href$="om.html#personvern"]').count() === 1, "bunnteksten lenker til «Om» og personvern");
  await side.selectOption("#fagvalg", "R1"); await side.waitForTimeout(150);
  const synligeTema = await side.$$eval(".tema-kortene > li", (l) => l.filter((x) => !x.hidden).length);
  sjekk(synligeTema === temaer.filter((t) => t.fag.includes("R1")).length, `tema: med R1 valgt vises bare de ${synligeTema} temaene i R1`);
  await side.selectOption("#fagvalg", "");
  for (const t of temaer) {
    const r = await side.request.get(BASE + `tema/${t.id}.html`);
    if (r.status() !== 200) sjekk(false, `tema: siden for ${t.id} finnes`);
  }
  await side.goto(BASE + "tema/funksjoner.html", { waitUntil: "networkidle" });
  const alle = await side.locator(".sim-kort-liste > li:visible").count();
  await side.selectOption("#fagvalg", "R1"); await side.waitForTimeout(150);
  const r1 = await side.locator(".sim-kort-liste > li:visible").count();
  sjekk(alle > r1 && r1 > 0 && await side.locator(".tema-maalliste li:visible").count() > 0 && await side.locator('.tema-maalliste li[data-fag="1T"]:visible').count() === 0, `temaside: fagvalget viser bare R1 (${r1} av ${alle}), også blant kompetansemålene`);
  await side.selectOption("#fagvalg", "");
  sjekk((await side.getAttribute(".tema-lag a.knapp >> nth=0", "href")).endsWith("oppgavegenerator.html?tema=funksjoner") && (await side.getAttribute(".tema-lag a.knapp >> nth=1", "href")).endsWith("aktivitet.html?tema=funksjoner"), "temaside: knappene lager arbeidsark og aktivitet om temaet");
  await side.goto(BASE + "utforskere/potenser.html", { waitUntil: "networkidle" });
  sjekk((await side.textContent(".brodsmuler")).trim() === "Tema / Potenser · 1T" && (await side.getAttribute(".brodsmuler a >> nth=1", "href")).endsWith("tema/potenser.html") && (await side.textContent('.meny [aria-current="page"]')) === "Tema", "brødsmuler: en utforsker lenker til temasiden sin, og «Tema» er valgt i menyen");
  await side.goto(BASE + "lag.html?fag=1T#kartlegg", { waitUntil: "networkidle" });
  sjekk(new URL(side.url()).pathname.endsWith("laerer.html") && side.url().includes("fag=1T") && side.url().endsWith("#kartlegg"), "den gamle «Lag til timen» sender videre til «Til læreren»");
  sjekk((await side.textContent('.meny [aria-current="page"]')) === "Til læreren" && await side.locator('.lag-hoved a[href$="oppgavegenerator.html"]').count() === 1 && await side.locator('.lag-hoved a[href$="aktivitet.html"]').count() === 1 && await side.locator('#i-timen a[href$="sprint.html"]').count() === 1 && await side.locator('#i-timen a[href$="klassekamp.html"]').count() === 1, "Til læreren: valgt i menyen, med klassekamp og sprint i timen og generatoren og aktiviteter under «Lag eget materiell»");
  const snarveier = await side.$$eval(".laerer-snarveier a", (l) => l.map((a) => a.getAttribute("href")));
  sjekk(snarveier.length === 6 && (await Promise.all(snarveier.map((h) => side.locator(h).count()))).every((n) => n === 1), "Til læreren: snarveiene øverst går til hver sin del av siden");
  sjekk(await side.locator('#kartlegg a[href*="visning=kartlegging"]').count() === 1 && await side.locator('#kartlegg a[href$="klar-for-1t-laerer.html"]').count() === 1, "Til læreren: kartleggingen i 1T og Klar for 1T står under «Kartlegg og følg opp»");
  await side.goto(BASE + "oppgavegenerator.html?tema=algebra", { waitUntil: "networkidle" });
  const blokker = await side.$$eval(".gen-blokk-navn", (l) => l.map((x) => x.textContent));
  sjekk(blokker.length >= 3 && (await side.inputValue("#gen-tittel")) === "Algebra" && !side.url().includes("tema="), `generator: ?tema=algebra gir et nytt sett med ${blokker.length} oppgavetyper og tittelen «Algebra»`);
  // Et tema åpner en liste. Ingenting legges i settet før du krysser av eller trykker «Velg alle»
  await side.goto(BASE + "oppgavegenerator.html?fag=1T&tema=potenser", { waitUntil: "networkidle" });
  const pot = side.locator('#gen-temaer [data-tema="likninger"]');
  const forPot = await side.locator(".gen-blokk").count();
  await pot.click();
  sjekk((await pot.getAttribute("aria-expanded")) === "true" && await side.isVisible('[data-temaliste="likninger"]') && await side.isHidden('[data-temaliste="algebra"]') && await side.locator(".gen-blokk").count() === forPot, "generator: et tema åpner lista over oppgavetypene, uten å endre settet");
  await velgType(side, "lineaere-likninger"); await side.waitForTimeout(100);
  sjekk(await side.locator(".gen-blokk").count() === forPot + 1 && (await pot.textContent()).includes("1/"), "generator: avkrysning legger én oppgavetype i settet, og temaknappen teller");
  await velgTema(side, "likninger");
  const alleLikninger = await side.locator('[data-temaliste="likninger"] [data-type]').count();
  sjekk(await side.locator(".gen-blokk").count() === forPot + alleLikninger && (await side.textContent('[data-alle="likninger"]')) === "Fjern alle", "generator: «Velg alle» legger til resten av temaet");
  await velgTema(side, "likninger");
  sjekk(await side.locator(".gen-blokk").count() === forPot, "generator: «Fjern alle» fjerner bare det temaet");
  const plass = await side.evaluate(() => { const p = document.querySelector("#gen-panel").getBoundingClientRect(), a = document.querySelector("#gen-ark").getBoundingClientRect(); return { ved: a.left > p.right - 1, topp: Math.round(a.top + scrollY) }; });
  sjekk(plass.ved && plass.topp < 450 && await side.isVisible(".gen-verktoy #gen-skriv-oppg") && await side.isVisible("#gen-ark .ark"), "generator: arket står ved siden av valgene, øverst på siden", JSON.stringify(plass));
  await velgTema(side, "likninger"); // et langt ark, så det er noe å rulle
  await side.evaluate(() => scrollTo(0, 1500)); await side.waitForTimeout(100);
  sjekk(await side.evaluate(() => { const t = (q) => Math.round(document.querySelector(q).getBoundingClientRect().top); return Math.abs(t("#gen-panel")) < 3 && Math.abs(t(".gen-verktoy")) < 3; }), "generator: valgene og utskriftsknappene blir stående når arket rulles");
  const kuttet = [];
  for (const width of [900, 1024, 1280]) {
    await side.setViewportSize({ width, height: 900 }); await side.waitForTimeout(100);
    const n = await side.$$eval("#gen-ark .ark-deler .ark-tekst", (l) => l.filter((e) => e.scrollWidth > e.clientWidth + 1).length);
    if (n) kuttet.push(`${width} px: ${n}`);
  }
  sjekk(!kuttet.length, "generator: ingen likninger kuttes når arket er smalt", kuttet.join(", "));
  await side.setViewportSize({ width: 360, height: 800 });
  await side.evaluate(() => scrollTo(0, 0));
  const forst = await side.isVisible("#gen-panel") && await side.isHidden("#gen-ark");
  const bredde1 = await side.evaluate(() => document.documentElement.scrollWidth);
  await side.click('[data-fane="ark"]');
  sjekk(forst && await side.isHidden("#gen-panel") && await side.isVisible("#gen-ark .ark") && bredde1 <= 360 && await side.evaluate(() => document.documentElement.scrollWidth) <= 360, "generator: på mobil er valgene og arket to faner, uten sidelengs rulling", String(bredde1));
  await side.setViewportSize({ width: 1280, height: 900 });
  await side.selectOption("#fagvalg", "");
  await side.goto(BASE + "aktivitet.html?tema=algebra", { waitUntil: "networkidle" });
  const typer = await side.evaluate(() => window.mattelabAktivitet.oppsett().blokker.map((b) => b.type));
  sjekk(typer.length >= 3 && await side.evaluate((l) => l.every((t) => window.mattelabAktivitet.passer("tarsia", t)), typer), `aktivitet: ?tema=algebra gir en aktivitet med ${typer.length} typer som passer`);
  // Forsiden: fire valg og fagkort som leder til temaene
  await side.goto(BASE + "index.html", { waitUntil: "networkidle" });
  sjekk(JSON.stringify(await side.$$eval(".forside-valg a", (l) => l.map((a) => a.getAttribute("href").replace(/^(\.\.\/)*/, "")))) === '["tema/index.html","laerer.html","sprint.html","opplegg/index.html"]', "forsiden: «Hva vil du gjøre i dag?» har fire valg");
  sjekk(JSON.stringify(await side.$$eval("#elever a", (l) => l.map((a) => a.getAttribute("href")))) === '["kamp.html","sprint.html","fremgang.html","klar-for-1t.html"]', "forsiden: «For elever» har Klassekamp, sprint, Min fremgang og Klar for 1T");
  sjekk((await side.textContent(".fag-kort.gr .status")).trim() !== "", "forsiden: Klar for 1T-kortet har en beskrivelse");
  // 404-siden vises også for adresser i undermapper, så alle lenkene må gå fra roten
  const f404 = fs.readFileSync(path.join(ROT, "docs", "404.html"), "utf8");
  sjekk([...f404.matchAll(/(?:href|src)="([^"]+)"/g)].every((m) => /^(\/|https?:|#)/.test(m[1])), "404-siden: alle lenker går fra roten");
  // Deling, titler, forhåndslasting og id-er på alle sidene
  const titler = new Map(), mangler = [], dobbel = [];
  for (const s of SIDER) {
    const h = fs.readFileSync(path.join(ROT, "docs", s), "utf8"), tittel = h.match(/<title>(.*?)<\/title>/)[1];
    titler.set(tittel, [...(titler.get(tittel) || []), s]);
    if (!h.includes('property="og:title"') || !h.includes("https://mattelab.no/statisk/bilde/deling.png")) mangler.push(s);
    const ider = [...h.replace(/<script[\s\S]*?<\/script>/g, "").matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    if (new Set(ider).size !== ider.length) dobbel.push(s);
  }
  const like = [...titler.values()].filter((l) => l.length > 1);
  sjekk(like.length === 0, "titler: alle sidene har ulik tittel", JSON.stringify(like));
  sjekk(mangler.length === 0 && fs.existsSync(path.join(ROT, "docs", "statisk", "bilde", "deling.png")), "deling: alle sidene har tittel og bilde", mangler.join(", "));
  sjekk(dobbel.length === 0, "id-er: ingen id står to ganger på samme side", dobbel.join(", "));
  for (const s of ["utforskere/vektorer.html", "utforskere/funksjon-og-derivert.html"]) {
    await side.goto(BASE + s, { waitUntil: "networkidle" });
    const d = await side.evaluate(() => { const l = [...document.querySelectorAll("[id]")].map((e) => e.id); return { d: l.filter((x, i) => l.indexOf(x) !== i), e: [...document.querySelectorAll("label[for]")].filter((x) => !document.getElementById(x.htmlFor)?.matches("input,select,textarea,output")).map((x) => x.htmlFor) }; });
    sjekk(d.d.length === 0 && d.e.length === 0, `${s}: unike id-er, og alle etiketter hører til et felt`, JSON.stringify(d));
  }
  {
    // Forhåndslastingen er riktig når alle modulene siden henter (uten QR-biblioteket, som hentes ved behov), står i <head>
    const hentet = new Set(), lytt = (q) => { if (q.url().endsWith(".js") && !q.url().includes("/lib/qrcode/")) hentet.add(new URL(q.url()).pathname); };
    side.on("request", lytt);
    await side.goto(BASE + "oppgavegenerator.html", { waitUntil: "networkidle" });
    side.off("request", lytt);
    const pre = await side.$$eval('link[rel="modulepreload"], script[type="module"][src]', (l) => l.map((e) => new URL(e.href || e.src).pathname));
    sjekk(hentet.size > 50 && [...hentet].every((x) => pre.includes(x)) && pre.every((x) => hentet.has(x)), "forhåndslasting: lista stemmer med modulene siden bruker", [...hentet].filter((x) => !pre.includes(x)).join(", "));
  }
  await side.goto(BASE + "index.html", { waitUntil: "networkidle" });
  sjekk((await side.getAttribute(".fag-kort.r1", "href")).endsWith("tema/index.html?fag=R1"), "forsiden: fagkortet leder til temaene i faget");
  // Ferdige ressurser med en «lag selv»-variant lenker til verktøyet
  for (const [navn, til] of [["fire-representasjoner", "aktivitet.html?aktivitet=representasjoner"], ["finn-feilen-potenser", "oppgavegenerator.html?type=potensregler&visning=finnfeilen"], ["alltid-noen-ganger-aldri", "oppgavegenerator.html?type=alltid-noen-ganger-aldri"]]) {
    await side.goto(BASE + `varierende/${navn}.html`, { waitUntil: "networkidle" });
    sjekk((await side.getAttribute(".lag-flere a", "href")).endsWith(til), `${navn}: lenker til «lag flere med nye tall»`);
  }
  await side.goto(BASE + "oppgavegenerator.html?type=derivasjonsregler&visning=finnfeilen", { waitUntil: "networkidle" });
  sjekk(await side.locator('.gen-arkkort input[value="finnfeilen"]').isChecked() && await side.locator("#gen-ark .ff-losning").count() > 0 && !side.url().includes("visning="), "generator: ?visning=finnfeilen velger arket, og adressen ryddes");
  sjekk(problemer.length === 0, "tema og menyen: ingen feil", problemer.join(" | "));
  await kontekst.close();
}

// ---------------------------------------------------------------- 6. uten JavaScript
console.log("\n6. Uten JavaScript");
{
  const { side, kontekst } = await nySide({ javaScriptEnabled: false });
  await side.goto(BASE + "utforskere/andregradsfunksjonen.html");
  sjekk(await side.isVisible("text=Utforskeren trenger JavaScript"), "melding om at utforskeren trenger JavaScript");
  sjekk(await side.isVisible("#oppgave-6"), "oppgavene vises");
  sjekk(await side.isVisible(".katex >> nth=0"), "formlene vises (ferdig tegnet)");
  sjekk(!(await side.isVisible("#graf")), "den tomme grafen er skjult");
  sjekk(!(await side.isVisible("#fagvalg")), "fagvalget er skjult (krever JS)");
  sjekk(!(await side.isVisible("#matematikken .teori-innhold")), "teoridelen er lukket også uten JS");
  await side.click("#matematikken > summary");
  sjekk(await side.isVisible("#matematikken .teori-innhold h3"), "teoridelen kan åpnes uten JS");
  await side.click("#oppgave-1 summary");
  sjekk(await side.isVisible("#oppgave-1 details ul"), "løsningsforslag kan åpnes uten JS");
  await side.goto(BASE + "utforskere/index.html");
  const kort = await side.$$eval(".sim-kort-liste > li", (k) => k.filter((x) => x.offsetParent).length);
  sjekk(kort === 27, "oversikten viser alle 27 utforskere", String(kort));
  await kontekst.close();
}

// ---------------------------------------------------------------- 7. filter og fagvalg
console.log("\n7. Filter og fagvalg");
{
  const { side, kontekst, problemer } = await nySide();
  const synlige = () => side.$$eval(".sim-kort-liste > li", (k) => k.filter((x) => !x.hidden).length);
  await side.goto(BASE + "utforskere/index.html?fag=R1", { waitUntil: "networkidle" });
  sjekk((await synlige()) === 9, "?fag=R1 viser 9 utforskere", String(await synlige()));
  sjekk((await side.inputValue("#fagvalg")) === "R1", "?fag=R1 setter fagvalget i menyen");
  sjekk((await side.getAttribute('.filter-knapp[data-fag="R1"]', "aria-pressed")) === "true", "R1-knappen i filteret er valgt");
  sjekk(await side.isHidden('.tema-blokk[data-blokk="algebra"]'), "temablokker uten treff skjules");
  await side.goto(BASE + "om.html");
  sjekk((await side.inputValue("#fagvalg")) === "R1", "fagvalget huskes på andre sider");
  const menyLenke = await side.getAttribute('.meny a[href*="tema/index"]', "href");
  sjekk(menyLenke.includes("fag=R1"), "menylenken tar med fagvalget", menyLenke);
  await side.selectOption("#fagvalg", "");
  await side.goto(BASE + "utforskere/index.html");
  sjekk((await synlige()) === 27, "«Alle fag» viser alle", String(await synlige()));
  await side.click('.filter-knapp[data-tema="derivasjon"]');
  sjekk((await synlige()) === 6, "tema Derivasjon viser 6", String(await synlige()));
  sjekk(side.url().includes("tema=derivasjon"), "temavalget står i adressen", side.url());
  sjekk((await side.getAttribute('.filter-knapp[data-tema="derivasjon"]', "aria-pressed")) === "true", "temaknappen har aria-pressed");
  sjekk((await side.textContent(".filter-antall")) === "Viser 6 av 27", "antall treff vises", await side.textContent(".filter-antall"));
  await side.click('.filter-knapp[data-tema=""]');
  await side.fill("#filter-sok", "toppunkt");
  sjekk((await synlige()) === 1, "søk «toppunkt» gir 1 treff", String(await synlige()));
  sjekk(side.url().includes("q=toppunkt"), "søket står i adressen");
  await side.fill("#filter-sok", "finnesikke");
  sjekk(await side.isVisible(".filter-tom"), "melding ved ingen treff");
  await side.click(".filter-tom button");
  sjekk((await synlige()) === 27, "«Vis alt» nullstiller filteret");
  await side.click('.filter-knapp[data-fag="1T"]');
  sjekk((await side.inputValue("#fagvalg")) === "1T", "fagknapp i filteret oppdaterer menyen");
  sjekk(problemer.length === 0, "ingen JS-feil i filteret", problemer.join(" | "));
  await kontekst.close();
}

// ---------------------------------------------------------------- 8. forsiden
console.log("\n8. Forsiden");
{
  const { side, kontekst, problemer } = await nySide();
  await side.goto(BASE + "index.html", { waitUntil: "networkidle" });
  const tall_ = () => side.textContent("#forside-tall");
  sjekk((await tall_()).includes("(1, \u22124)") && (await tall_()).includes("\u22121 og 3"), "liten utforsker viser bunnpunkt og nullpunkter", await tall_());
  // Regnet ut med kode: a = 1, b = −2, c = 2 gir D = −4 og bunnpunkt (1, 1)
  await side.fill("#glider-forside-c-tall", "2");
  await side.press("#glider-forside-c-tall", "Enter");
  sjekk((await tall_()).includes("Ingen") && (await tall_()).includes("\u22124") && (await tall_()).includes("(1, 1)"), "c = 2 gir ingen nullpunkter, D = −4 og bunnpunkt (1, 1)", await tall_());
  await side.fill("#glider-forside-c-tall", "1");
  await side.press("#glider-forside-c-tall", "Enter");
  sjekk((await tall_()).includes("Nullpunkter1") && (await tall_()).includes("D0"), "c = 1 gir D = 0 og ett nullpunkt", await tall_());
  const fagkort = await side.$$eval(".fag-kort", (k) => k.map((x) => x.querySelector("h3").textContent.trim()));
  sjekk(fagkort.length === 3 && fagkort[0].startsWith("Matematikk 1T") && fagkort[2].startsWith("Klar for 1T"), "tre fagkort: 1T, R1 og Klar for 1T", fagkort.join(" | "));
  sjekk(problemer.length === 0, "ingen JS-feil på forsiden", problemer.join(" | "));
  await kontekst.close();
}

// ---------------------------------------------------------------- 9. alle utforskerne
// Forventede tall er regnet ut i verktoy/fasit/*.py.
console.log("\n9. De andre utforskerne: verdier, spesialtilfeller, oppgavelenker og elevark");
const M = "−";
const UTFORSKERE = {
  "lineaer-funksjon": {
    oppgaver: 5,
    verdier: [
      ["", "Nullpunkt", `x = ${M}2`],
      ["?modus=punkter&x1=1&y1=2&x2=4&y2=8", "Stigningstall", "a = 2"],
      ["?modus=punkter&x1=-2&y1=5&x2=2&y2=-1", "Stigningstall", `a = ${M}1,5`],
      ["?modus=punkter&x1=-2&y1=5&x2=2&y2=-1", "Konstantledd", "b = 2"],
      ["?modus=ab&a=-2.5&b=20", "Nullpunkt", "x = 8"],
      ["?modus=ab&a=0&b=3", "Nullpunkt", "Ingen"],
      ["?modus=punkter&x1=2&y1=1&x2=2&y2=5", "Stigningstall", "Finnes ikke (Δx = 0)"],
    ],
    meldinger: [["?modus=punkter&x1=2&y1=1&x2=2&y2=5", "loddrett"], ["?modus=punkter&x1=2&y1=1&x2=2&y2=1", "To like punkter"], ["?modus=ab&a=0&b=3", "vannrett"]],
  },
  likningssett: {
    oppgaver: 5,
    verdier: [
      ["", "Løsning", "x = 2 og y = 1"],
      ["?a1=3&b1=2&c1=6&a2=1&b2=-2&c2=1", "Løsning", "x = 1,75 og y ≈ 0,38"],
      ["?a1=3&b1=2&c1=590&a2=1&b2=4&c2=480", "Løsning", "x = 140 og y = 85"],
      ["?a1=1&b1=2&c1=4&a2=1&b2=2&c2=1", "Løsning", "Ingen"],
      ["?a1=1&b1=2&c1=4&a2=2&b2=4&c2=8", "Løsning", "Uendelig mange"],
      ["?a1=3&b1=1&c1=3&a2=2&b2=1&c2=1", "Løsning", `x = 2 og y = ${M}3`],
      ["?a1=2&b1=1&c1=3&a2=2&b2=1&c2=1", "a₁b₂ − a₂b₁", "0"],
    ],
    meldinger: [["?a1=1&b1=2&c1=4&a2=1&b2=2&c2=1", "Parallelle"], ["?a1=1&b1=2&c1=4&a2=2&b2=4&c2=8", "Samme linje"], ["?a1=0&b1=0&c1=3&a2=1&b2=1&c2=1", "Ingen punkter"]],
  },
  kvadratsetningene: {
    oppgaver: 5,
    verdier: [
      ["", "(a + b)²", "25"],
      ["", "Vanlig feil: a² + b²", "13 (mangler 2ab = 12)"],
      ["?modus=sum&a=50&b=1", "(a + b)²", "2601"],
      ["?modus=diff&a=50&b=1", "(a − b)²", "2401"],
      ["?modus=konj&a=50&b=1", "(a + b)(a − b)", "2499"],
      ["?modus=diff&a=5&b=2", "(a − b)²", "9"],
      ["?modus=diff&a=2&b=5", "(a − b)²", "9"],
      ["?modus=konj&a=5&b=3", "(a + b)(a − b)", "16"],
      ["?modus=konj&a=3&b=5", "(a + b)(a − b)", `${M}16`],
      ["?modus=sum&a=4&b=3", "(a + b)²", "49"],
    ],
    meldinger: [["?modus=diff&a=2&b=5", "b > a"], ["?modus=konj&a=3&b=5", "negativ"], ["?modus=sum&a=0&b=0", "Det er ingen figur"]],
  },
  "rasjonale-funksjoner": {
    oppgaver: 5,
    verdier: [
      ["", "Loddrett asymptote", "x = 1"],
      ["", "Vannrett asymptote", "y = 2"],
      ["", "Nullpunkt", `x = ${M}0,5`],
      ["?a=0&b=1&c=1&d=0", "Vannrett asymptote", "y = 0"],
      ["?a=2&b=-4&c=1&d=-2", "Grafen", "y = 2 med et hull i x = 2"],
      ["?a=15&b=200&c=1&d=0", "Vannrett asymptote", "y = 15"],
      ["?a=15&b=200&c=1&d=0", "Skjærer y-aksen i", "Ingen (x = 0 er ikke med)"],
      ["?a=1&b=1&c=0&d=0", "Definert for", "Ingen x (nevneren er alltid 0)"],
      ["?a=2&b=1&c=0&d=2", "Nullpunkt", `x = ${M}0,5`],
    ],
    meldinger: [["?a=2&b=-4&c=1&d=-2", "forkortes"], ["?a=2&b=1&c=0&d=2", "lineær"], ["?a=1&b=1&c=0&d=0", "c = d = 0"]],
    tekst: [["", "#grensetabell", ["302", `${M}2998`, "3002", "ikke definert"]]],
  },
  vekst: {
    oppgaver: 5,
    verdier: [
      ["", "f(10)", "≈ 61,92"],
      ["", "N(10)", "≈ 49,16"],
      ["", "Vendepunkt", "t ≈ 16,15, N = 100"],
      ["?modus=eksp&N0=1000&p=5&t=10", "f(10)", "≈ 1628,89"],
      ["?modus=eksp&N0=1000&p=5&t=10", "Doblingstid", "T ≈ 14,21"],
      ["?modus=eksp&N0=10&p=20&t=0", "Doblingstid", "T ≈ 3,8"],
      ["?modus=eksp&N0=400&p=-15&t=6", "f(6)", "≈ 150,86"],
      ["?modus=eksp&N0=400&p=-15&t=6", "Halveringstid", "T ≈ 4,27"],
      ["?modus=begge&N0=10&p=20&K=200&t=20", "f(20)", "≈ 383,38"],
      ["?modus=begge&N0=10&p=20&K=200&t=20", "N(20)", "≈ 133,73"],
      ["?modus=logistisk&N0=300&p=20&K=200&t=5", "N(5)", "≈ 230,94"],
      ["?modus=eksp&N0=10&p=0&t=5", "Dobling/halvering", "Ingen (p = 0)"],
    ],
    meldinger: [["?modus=logistisk&N0=300&p=20&K=200&t=5", "over bæreevnen"], ["?modus=eksp&N0=10&p=0&t=5", "p = 0"]],
  },
  "sekant-tangent": {
    oppgaver: 5,
    verdier: [
      ["", "Stigningstall sekant", "a = 3"],
      ["", "Stigningstall tangent", "f′(1) = 2"],
      ["?fn=x2&x0=1&h=2", "Stigningstall sekant", "a = 4"],
      ["?fn=x2&x0=1&h=0.01", "Stigningstall sekant", "a = 2,01"],
      ["?fn=x2&x0=1&h=-0.1", "Stigningstall sekant", "a = 1,9"],
      ["?fn=kubisk&x0=1&h=0.5", "Stigningstall tangent", "f′(1) = 0"],
      ["?fn=kubisk&x0=2&h=0.5", "Stigningstall tangent", "f′(2) = 9"],
      ["?fn=abs&x0=0&h=-0.5", "Stigningstall sekant", `a = ${M}1`],
      ["?fn=abs&x0=0&h=0.5", "Stigningstall tangent", "Finnes ikke"],
      ["?fn=rot&x0=0&h=0.01", "Stigningstall sekant", "a = 10"],
      ["?fn=rot&x0=0.5&h=-1", "Sekant", "Finnes ikke (Q er utenfor definisjonsmengden)"],
      ["?fn=x2&x0=1&h=0", "Sekant", "Finnes ikke (h = 0)"],
    ],
    meldinger: [["?fn=abs&x0=0&h=0.5", "Knekk"], ["?fn=rot&x0=0&h=0.5", "Loddrett tangent"], ["?fn=x2&x0=1&h=0", "h = 0"], ["?fn=rot&x0=-1&h=0.5", "definisjonsmengden"]],
    tekst: [["?fn=x2&x0=1&h=1", "#tabell", ["2,001", "1,999", "2,1", "1,9"]]],
  },
  "funksjon-og-derivert": {
    oppgaver: 5,
    verdier: [
      ["", "Toppunkt", `(${M}1, 2)`],
      ["", "Bunnpunkt", `(1, ${M}2)`],
      ["", "f′(2)", "9 (tangentens stigningstall)"],
      ["?a=1&b=0&c=0&d=0&x0=0", "Terrassepunkt", "(0, 0)"],
      ["?a=1&b=0&c=3&d=0&x0=0", "Stasjonære punkter", "Ingen (f′(x) ≠ 0 for alle x)"],
      ["?a=1&b=-3&c=0&d=4&x0=1", "Toppunkt", "(0, 4)"],
      ["?a=1&b=-3&c=0&d=4&x0=1", "Bunnpunkt", "(2, 0)"],
      ["?a=1&b=-3&c=0&d=4&x0=1", "Vendepunkt", "(1, 2)"],
      ["?a=1&b=-3&c=0&d=4&x0=1", `f′(1)`, `${M}3 (tangentens stigningstall)`],
      ["?a=4&b=-40&c=100&d=0&x0=1", "Toppunkt", "(≈ 1,67, ≈ 74,07)"],
      ["?a=4&b=-40&c=100&d=0&x0=1", "f′(1)", "32 (tangentens stigningstall)"],
      ["?a=0&b=1&c=-2&d=0&x0=0", "Bunnpunkt", `(1, ${M}1)`],
      ["?a=0&b=0&c=0&d=2&x0=0", "Stasjonære punkter", "Alle x (f er konstant)"],
    ],
    meldinger: [["?a=1&b=0&c=0&d=0&x0=0", "Terrassepunkt"], ["?a=1&b=0&c=3&d=0&x0=0", "Ingen ekstremalpunkter"], ["?a=0&b=1&c=-2&d=0&x0=0", "andregradsfunksjon"]],
    tekst: [["", "#fortegn", ["topp", "bunn", "vokser", "avtar"]]],
  },
  trekant: {
    oppgaver: 5,
    verdier: [
      ["?modus=SVS&b=5&c=7&A=60", "a", "6,24"],
      ["?modus=SVS&b=5&c=7&A=60", "Areal", "15,16"],
      ["?modus=SVS&b=5&c=7&A=90", "a", "8,6"],
      ["?modus=SSS&a=3&b=4&c=5", "C", "90°"],
      ["?modus=SSS&a=3&b=4&c=5", "Type", "rettvinklet"],
      ["?modus=SSS&a=3&b=4&c=5", "A", "36,87°"],
      ["?modus=SSS&a=2&b=3&c=6", "Trekant", "Finnes ikke"],
      ["?modus=VSV&A=40&B=75&c=10", "a", "7,09"],
      ["?modus=VSV&A=40&B=75&c=10", "b", "10,66"],
      ["?modus=VSV&A=100&B=80&c=10", "Trekant", "Finnes ikke"],
      ["?modus=SSV&a=6&b=8&A=40", "B", "58,99°"],
      ["?modus=SSV&a=6&b=8&A=40", "c", "9,22"],
      ["?modus=SSV&a=6&b=8&A=40&valgt=2", "B", "121,01°"],
      ["?modus=SSV&a=6&b=8&A=40&valgt=2", "c", "3,04"],
      ["?modus=SSV&a=9&b=8&A=40", "B", "34,85°"],
      ["?modus=SSV&a=4&b=8&A=40", "Trekant", "Finnes ikke"],
      ["?modus=SVS&b=40&c=55&A=110", "Areal", "1033,66"],
      ["?modus=SSS&a=5&b=5&c=5", "Type", "spissvinklet og likesidet"],
    ],
    meldinger: [["?modus=SSV&a=6&b=8&A=40", "To trekanter"], ["?modus=SSV&a=4&b=8&A=40", "sinus kan aldri"], ["?modus=SSS&a=2&b=3&c=6", "trekantulikheten"], ["?modus=SSS&a=2&b=3&c=5", "flat"], ["?modus=VSV&A=100&B=80&c=10", "Vinkelsummen"]],
  },
  vektorer: {
    oppgaver: 5,
    verdier: [
      ["", "u · v", "5"],
      ["", "|w|", "5"],
      ["", "Vinkel mellom u og v", "θ = 45°"],
      ["?modus=kombinasjon&u1=3&u2=1&v1=-1&v2=3&s=1&t=1", "Ortogonale?", "Ja (u · v = 0)"],
      ["?modus=kombinasjon&u1=2&u2=1&v1=6&v2=3&s=1&t=1", "Parallelle?", "Ja (u₁v₂ − u₂v₁ = 0)"],
      ["?modus=kombinasjon&u1=2&u2=1&v1=6&v2=3&s=1&t=1", "Vinkel mellom u og v", "θ = 0°"],
      ["?modus=kombinasjon&u1=2&u2=1&v1=-4&v2=-2&s=1&t=1", "Vinkel mellom u og v", "θ = 180°"],
      ["?modus=kombinasjon&u1=3&u2=1&v1=1&v2=2&s=1.2&t=1.4", "w = su + tv", "[5, 4]"],
      ["?modus=kombinasjon&u1=0&u2=0&v1=1&v2=2&s=1&t=1", "Vinkel mellom u og v", "Ikke definert"],
      ["?modus=parameter&x0=1&y0=2&r1=2&r2=1&t=3", "Punkt for t", "(7, 5)"],
      ["?modus=parameter&x0=1&y0=2&r1=2&r2=1&t=2", "Punkt for t", "(5, 4)"],
    ],
    meldinger: [["?modus=kombinasjon&u1=2&u2=1&v1=6&v2=3&s=1&t=1", "Parallelle"], ["?modus=kombinasjon&u1=0&u2=0&v1=1&v2=2&s=1&t=1", "Nullvektor"], ["?modus=parameter&x0=1&y0=2&r1=0&r2=0&t=1", "nullvektoren"]],
    tekst: [["?modus=parameter&x0=1&y0=2&r1=2&r2=1&t=3", "#formler", ["y=0,5x+1,5"]]],
  },
  "brok-som-areal": {
    oppgaver: 5,
    verdier: [
      ["", "Svar (forkortet)", "1/2"],
      ["?modus=pluss&t1=1&n1=2&t2=1&n2=3", "Svar (forkortet)", "5/6"],
      ["?modus=pluss&t1=1&n1=2&t2=1&n2=3", "Felles nevner", "6"],
      ["?modus=dele&t1=3&n1=4&t2=1&n2=8", "Svar (forkortet)", "6"],
      ["?modus=dele&t1=2&n1=3&t2=1&n2=4", "Svar (forkortet)", "8/3"],
      ["?modus=dele&t1=2&n1=3&t2=1&n2=4", "Blandet tall", "2 og 2/3"],
      ["?modus=gange&t1=3&n1=4&t2=1&n2=2", "Svar (forkortet)", "3/8"],
      ["?modus=gange&t1=3&n1=4&t2=3&n2=2", "Svar (forkortet)", "9/8"],
    ],
    meldinger: [["?modus=dele&t1=1&n1=2&t2=0&n2=3", "Vi kan ikke dele"], ["?modus=gange&t1=12&n1=1&t2=1&n2=2", "Figuren blir for stor"]],
  },
  algebrabrikker: {
    oppgaver: 5,
    verdier: [
      ["", "Produktet", "x² + 5x + 6"],
      ["?a=1&b=0&c=1&d=3", "Produktet", "x² + 3x"],
      ["?a=1&b=3&c=1&d=3", "Produktet", "x² + 6x + 9"],
      ["?a=1&b=3&c=1&d=-3", "Produktet", `x² ${M} 9`],
      ["?a=1&b=3&c=1&d=-3", "Nullpar (x-brikker)", "3"],
      ["?a=2&b=-1&c=1&d=4", "Produktet", `2x² + 7x ${M} 4`],
      ["?a=2&b=-1&c=1&d=4", "x-brikker", "8 positive, 1 negativ"],
      ["?a=2&b=-1&c=1&d=4", "Enerbrikker", "4 negative"],
    ],
    meldinger: [["?a=1&b=3&c=1&d=-3", "Nullpar"], ["?a=0&b=0&c=1&d=2", "En faktor er 0"], ["?a=0&b=2&c=1&d=1", "En faktor uten x"]],
  },
  faktorisering: {
    oppgaver: 5,
    verdier: [
      ["", "Faktorisert", "(x + 2)(x + 3)"],
      ["?b=1&c=-6", "Faktorisert", `(x ${M} 2)(x + 3)`],
      ["?b=1&c=-6", "Nullpunkter", `x = ${M}3 og x = 2`],
      ["?b=-7&c=12", "Faktorisert", `(x ${M} 4)(x ${M} 3)`],
      ["?b=4&c=5", "Faktorisert", "Ikke med hele tall"],
      ["?b=4&c=5", "b² − 4c", `${M}4`],
      ["?b=6&c=9", "Faktorisert", "(x + 3)²"],
      ["?b=0&c=-9", "Faktorisert", `(x ${M} 3)(x + 3)`],
    ],
    meldinger: [["?b=4&c=5", "Kan ikke faktoriseres"], ["?b=6&c=9", "Like tall"], ["?b=0&c=-9", "konjugatsetningen"], ["?b=5&c=0", "c = 0"], ["?b=1&c=-1", "Ingen hele tall passer"]],
  },
  potenser: {
    oppgaver: 5,
    verdier: [
      ["", "Eksponent i svaret", "7"],
      ["", "Verdi", "128"],
      ["?modus=kvotient&g=2&m=5&n=2", "Verdi", "8"],
      ["?modus=kvotient&g=2&m=2&n=5", "Eksponent i svaret", `${M}3`],
      ["?modus=kvotient&g=2&m=2&n=5", "Verdi", "1/8 = 0,125"],
      ["?modus=kvotient&g=2&m=3&n=3", "Verdi", "1"],
      ["?modus=potens&g=2&m=3&n=2", "Verdi", "64"],
      ["?modus=monster&g=10&m=-1", "Verdi", "1/10 = 0,1"],
    ],
    meldinger: [["?modus=kvotient&g=2&m=3&n=3", "Eksponent 0"], ["?modus=kvotient&g=2&m=2&n=5", "Negativ eksponent"], ["?modus=potens&g=2&m=2&n=-1", "n < 0"]],
  },
  "fullstendig-kvadrat": {
    oppgaver: 5,
    verdier: [
      ["", "Fullført", `(x + 3)² ${M} 4`],
      ["", "Bunnpunkt", `(${M}3, ${M}4)`],
      ["", "Løsninger av likningen = 0", `x = ${M}5 og x = ${M}1`],
      ["?b=-4&c=1", "Fullført", `(x ${M} 2)² ${M} 3`],
      ["?b=-4&c=1", "Løsninger av likningen = 0", "x ≈ 0,27 og x ≈ 3,73"],
      ["?b=5&c=4", "Fullført", `(x + 5/2)² ${M} 9/4`],
      ["?b=2&c=5", "Løsninger av likningen = 0", "Ingen"],
      ["?b=6&c=9", "Fullført", "(x + 3)²"],
    ],
    meldinger: [["?b=2&c=5", "Ingen løsning"], ["?b=6&c=9", "q = 0"], ["?b=0&c=-4", "b = 0"], ["?b=5&c=4", "oddetall"]],
  },
  "abc-formelen": {
    oppgaver: 5,
    verdier: [
      ["", "b² − 4ac", "16"],
      ["", "Løsninger", `x = ${M}1 og x = 3`],
      ["", "Symmetrilinje", "x = 1"],
      ["", "Avstand til nullpunktene", "√D / 2|a| = 2"],
      ["?a=1&b=-2&c=1", "Antall løsninger", "1"],
      ["?a=1&b=-2&c=3", "Løsninger", "Ingen"],
      ["?a=2&b=-8&c=6", "Symmetrilinje", "x = 2"],
      ["?a=-1&b=4&c=-3", "Løsninger", "x = 1 og x = 3"],
      ["?a=0&b=2&c=1", "Løsninger", `x = ${M}0,5`],
    ],
    meldinger: [["?a=1&b=-2&c=3", "b² − 4ac < 0"], ["?a=1&b=-2&c=1", "b² − 4ac = 0"], ["?a=0&b=2&c=1", "a = 0"]],
  },  polynomfunksjoner: {
    oppgaver: 5,
    verdier: [
      ["", "Skjærer y-aksen i", "(0, 6)"],
      ["", "Nullpunkter", `x = ${M}2, x = 1, x = 3`],
      ["", "Topp- og bunnpunkter", `topp ≈ (${M}0,79, 8,21), bunn ≈ (2,12, ${M}4,06)`],
      ["?grad=3&a=1&r1=1&r2=1&r3=-2", "Nullpunkter", `x = ${M}2, x = 1 (dobbelt)`],
      ["?grad=3&a=1&r1=1&r2=1&r3=-2", "Topp- og bunnpunkter", `topp ≈ (${M}1, 4), bunn ≈ (1, 0)`],
      ["?grad=3&a=0.5&r1=-1&r2=2&r3=4", "Skjærer y-aksen i", "(0, 4)"],
      ["?grad=3&a=1&r1=1&r2=1&r3=1", "Topp- og bunnpunkter", "Ingen"],
      ["?grad=4&a=1&r1=-2&r2=-1&r3=1&r4=2", "Topp- og bunnpunkter", `bunn ≈ (${M}1,58, ${M}2,25), topp ≈ (0, 4), bunn ≈ (1,58, ${M}2,25)`],
      ["?grad=4&a=-1&r1=-2&r2=1&r3=3&r4=4", "Når x → −∞", `f(x) → ${M}∞`],
      ["?grad=4&a=-1&r1=-2&r2=1&r3=3&r4=4", "Skjærer y-aksen i", "(0, 24)"],
    ],
    meldinger: [["?grad=3&a=1&r1=1&r2=1&r3=-2", "berører"], ["?grad=3&a=1&r1=1&r2=1&r3=1", "terrassepunkt"], ["?grad=2&a=0&r1=1&r2=2", "a = 0"], ["?grad=1&a=2&r1=3", "lineær"]],
    tekst: [["", "#fortegn", [`x<${M}2`, `${M}2<x<1`, "1<x<3", "x>3"]], ["", "#utvidet", ["f(x)=x3−2x2−5x+6"]]],
  },
  potensfunksjoner: {
    oppgaver: 5,
    verdier: [
      ["", "Definert for", "x ≥ 0"],
      ["", "f(4)", "2"],
      ["?a=1&b=1/3", "f(−8)", `${M}2`],
      ["?a=1&b=1/3", "Definert for", "alle x"],
      ["?a=1&b=-1/2", "Definert for", "x > 0"],
      ["?a=1&b=-1/2", "f(4)", "0,5"],
      ["?a=1&b=-2", "f(4)", "0,0625"],
      ["?a=1&b=-2", "Asymptoter", "x = 0 og y = 0"],
      ["?a=2.01&b=1/2", "f(4)", "4,02"],
      ["?a=-1&b=2", "For x > 0", "avtar"],
    ],
    meldinger: [["?a=1&b=1/2", "Kvadratrot"], ["?a=1&b=1/3", "Tredjerot"], ["?a=1&b=-1", "Negativ eksponent"], ["?a=0&b=2", "a = 0"]],
  },
  polynomdivisjon: {
    oppgaver: 5,
    verdier: [
      ["", "Svar (kvotient)", `x² − x − 6`],
      ["", "Rest", "0"],
      ["?c3=0&c2=1&c1=3&c0=5&r=2", "Svar (kvotient)", "x + 5"],
      ["?c3=0&c2=1&c1=3&c0=5&r=2", "Rest", "15"],
      ["?c3=0&c2=1&c1=3&c0=5&r=2", "P(2)", "15"],
      ["?c3=1&c2=0&c1=-7&c0=6&r=1", "Svar (kvotient)", `x² + x − 6`],
      ["?c3=0&c2=1&c1=1&c0=-1&r=1", "Asymptoter", "x = 1 og y = x + 2"],
      ["?c3=0&c2=1&c1=1&c0=-1&r=1", "Rest", "1"],
    ],
    meldinger: [["", "går opp"], ["?c3=0&c2=1&c1=3&c0=5&r=2", "Restteoremet"], ["?c3=0&c2=0&c1=0&c0=4&r=1", "er et tall"]],
    tekst: [["?c3=1&c2=0&c1=-7&c0=6&r=1", "#oppstilling", ["(x3+0x2−7x+6):(x−1)=x2+x−6", "−(x3−x2)", "−(−6x+6)"]]],
  },
  andregradsulikheter: {
    oppgaver: 5,
    verdier: [
      ["", "Løsning", `x < ${M}1 eller x > 3`],
      ["", "Som intervall", `⟨←, ${M}1⟩ ∪ ⟨3, →⟩`],
      ["?a=1&b=-2&c=-3&rel=le", "Som intervall", `[${M}1, 3]`],
      ["?a=-1&b=1&c=6&rel=ge", "Løsning", `${M}2 ≤ x ≤ 3`],
      ["?a=1&b=2&c=5&rel=gt", "Løsning", "alle x"],
      ["?a=1&b=2&c=5&rel=lt", "Som intervall", "∅"],
      ["?a=1&b=-4&c=4&rel=le", "Løsning", "x = 2"],
      ["?a=1&b=-4&c=4&rel=gt", "Løsning", "x < 2 eller x > 2"],
      ["?a=-5&b=20&c=-15&rel=gt", "Løsning", "1 < x < 3"],
      ["?a=0&b=-2&c=4&rel=ge", "Som intervall", "⟨←, 2]"],
    ],
    meldinger: [["?a=1&b=2&c=5&rel=gt", "Ingen nullpunkter"], ["?a=1&b=-4&c=4&rel=le", "Ett nullpunkt"], ["?a=0&b=-2&c=4&rel=ge", "snur"]],
    tekst: [["?a=-1&b=1&c=6&rel=ge", "#fortegn", ["a=−1", "f(x)−0+0−"]]],
  },
  "modellering-og-regresjon": {
    oppgaver: 5,
    utenGlider: true,
    verdier: [
      ["", "R²", "0,9995"],
      ["?sett=taxi&modell=lineaer&x=30", "f(30)", "≈ 667,4"],
      ["?sett=bakterier&modell=lineaer", "R²", "0,896"],
      ["?sett=bakterier&modell=eksponentiell&x=8", "f(8)", "≈ 3128"],
      ["?sett=bakterier&modell=eksponentiell", "Vekstfaktor", "1,507 (+50,71 % per enhet)"],
      ["?sett=bil&modell=eksponentiell&x=9", "f(9)", "≈ 92,91"],
      ["?sett=bil&modell=andregrad&x=15", "f(15)", "≈ 176,4"],
      ["?sett=kast&modell=andregrad&x=5", "f(5)", `≈ ${M}36,11`],
      ["?sett=kast&modell=lineaer", "R²", "0,2244"],
      ["?sett=pendel&modell=potens&x=4", "R²", "0,9998"],
      ["?sett=pendel&modell=potens&x=4", "f(4)", "≈ 4,007"],
      ["?sett=bil&modell=potens", "Modell", "Ingen"],
      ["?sett=egne&modell=lineaer&data=1_2~2_4~3_6", "R²", "1"],
    ],
    meldinger: [["?sett=kast&modell=andregrad&x=5", "Utenfor dataene"], ["?sett=bil&modell=potens", "positive x"], ["?sett=egne&modell=eksponentiell&data=1_-2~2_4~3_6", "større enn 0"]],
    tekst: [["", "#forskrift", ["f(x)=18,97x+98,33"]], ["?sett=bakterier&modell=eksponentiell", "#forskrift", ["f(x)=117,5⋅1,507x"]], ["?sett=kast&modell=andregrad", "#forskrift", ["f(x)=−4,905x2+17x+1,512"]], ["?sett=pendel&modell=potens", "#forskrift", ["f(x)=2,005⋅x0,4993"]]],
  },
  "stigningstallfunksjonen": {
    oppgaver: 5,
    verdier: [
      ["", "f′(x₀)", "9 (stigningstallet til tangenten)"],
      ["", "Tangenten", "y = 9x + 16"],
      ["?fn=kubisk&x0=1", "f i x₀", "vannrett tangent"],
      ["?fn=eksp&x0=0", "Tangenten", "y = x + 1"],
      ["?fn=ln&x0=2", "f′(x₀)", "0,5 (stigningstallet til tangenten)"],
      ["?fn=ln&x0=1", "Tangenten", `y = x ${M} 1`],
      ["?fn=fjerde&x0=-1", "f′(x₀)", "3 (stigningstallet til tangenten)"],
      ["?fn=inv&x0=2", "f′(x₀)", `${M}0,25 (stigningstallet til tangenten)`],
      ["?fn=abs&x0=0", "f′(x₀)", "Finnes ikke"],
      ["?fn=ln&x0=-1", "P", "Finnes ikke"],
    ],
    meldinger: [["?fn=abs&x0=0", "Knekk"], ["?fn=rot&x0=0", "Loddrett tangent"], ["?fn=eksp&x0=1", "like stort"], ["?fn=ln&x0=-1", "definisjonsmengden"], ["?fn=kubisk&x0=1", "Vannrett tangent"]],
  },
  "omvendte-funksjoner": {
    oppgaver: 4,
    verdier: [
      ["", "P på f", "(1, ≈ 2,718)"],
      ["", "f′(a)", "≈ 2,718"],
      ["", "g′ i Q", "≈ 0,368"],
      ["", "f′(a) · g′ i Q", "1"],
      ["?par=kvadrat&a=2", "Q på g", "(4, 2)"],
      ["?par=kvadrat&a=2", "g′ i Q", "0,25"],
      ["?par=kvadrat&a=0", "g′ i Q", "Finnes ikke (loddrett tangent)"],
      ["?par=kvadrat&a=-1", "P", "Finnes ikke"],
      ["?par=lineaer&a=0", "Q på g", "(1, 0)"],
      ["?par=lineaer&a=0", "g′ i Q", "0,5"],
      ["?par=kubikk&a=2", "g′ i Q", "≈ 0,083"],
    ],
    meldinger: [["?par=kvadrat&a=0", "Vannrett blir loddrett"], ["?par=kubikk&a=0", "Vannrett blir loddrett"], ["?par=eksp&a=1", "Se på Q"], ["?par=kvadrat&a=-1", "Utenfor"]],
  },
  logaritmer: {
    oppgaver: 5,
    verdier: [
      ["", "P på aˣ", "(1, 2)"],
      ["", "Q på logₐ x", "(2, 1)"],
      ["?modus=speil&a=2&x0=3", "Q på logₐ x", "(8, 3)"],
      ["?modus=speil&a=2&x0=-1", "Q på logₐ x", "(0,5, −1)"],
      ["?modus=speil&a=3&x0=1", "logₐ 4", "≈ 1,262"],
      ["?modus=speil&a=10&x0=1", "logₐ 8", "≈ 0,903"],
      ["?modus=speil&a=0.5&x0=1", "logₐ 2", "−1"],
      ["?modus=e&a=2&x0=1", "f′(x₀) / f(x₀)", "≈ 0,693"],
      ["?modus=e&a=3&x0=1", "ln a", "≈ 1,099"],
      ["?modus=e&a=2.72&x0=1", "f′(x₀)", "≈ 2,722"],
    ],
    meldinger: [["?modus=speil&a=1&x0=1", "Grunntallet 1"], ["?modus=speil&a=0.5&x0=1", "mellom 0 og 1"], ["?modus=e&a=2.72&x0=1", "Nesten e"]],
  },
  "delte-funksjoner": {
    oppgaver: 5,
    verdier: [
      ["", "Fra venstre", "1"],
      ["", "Kontinuerlig?", "Ja"],
      ["", "Deriverbar?", "Nei"],
      ["?a=1&m=2&q=-1", "Deriverbar?", "Ja"],
      ["?a=1&m=1&q=2", "Fra høyre", "3"],
      ["?a=1&m=1&q=2", "Kontinuerlig?", "Nei"],
      ["?a=-1&m=-2&q=-1", "Deriverbar?", "Ja"],
      ["?a=-1&m=-2&q=-1", "f′ fra venstre", "−2"],
      ["?a=0&m=0&q=1", "Fra høyre", "1"],
    ],
    meldinger: [["", "Knekk"], ["?a=1&m=2&q=-1", "Glatt skjøt"], ["?a=1&m=1&q=2", "Hopp"]],
  },
  sinussetningen: {
    oppgaver: 5,
    verdier: [
      ["", "Antall trekanter", "2"],
      ["", "B1", "41,8°"],
      ["", "B2", "138,2°"],
      ["", "sin B", "0,667"],
      ["?A=30&b=8&a=4", "B", "90°"],
      ["?A=30&b=8&a=3", "Antall trekanter", "0"],
      ["?A=30&b=8&a=10", "B", "23,6°"],
      ["?A=120&b=5&a=7", "B", "38,2°"],
      ["?A=120&b=5&a=4.5", "Antall trekanter", "0"],
    ],
    meldinger: [["", "To trekanter"], ["?A=30&b=8&a=4", "rett vinkel"], ["?A=30&b=8&a=3", "Ingen trekant"], ["?A=120&b=5&a=4.5", "Ingen trekant"], ["?A=30&b=8&a=10", "Én trekant"]],
  },
  halveringsmetoden: {
    oppgaver: 5,
    verdier: [
      ["", "Intervallet", "[1, 2]"],
      ["?funksjon=x2&a=1&b=2&n=3", "Intervallet", "[1,375, 1,5]"],
      ["?funksjon=x2&a=1&b=2&n=10", "Lengden", "0,000977"],
      ["?funksjon=x2&a=1&b=2&n=10", "Midtpunktet m", "1,414551"],
      ["?funksjon=x3&a=2&b=3&n=10", "Midtpunktet m", "2,094238"],
      ["?funksjon=eks&a=1&b=2&n=10", "Intervallet", "[1,584961, 1,585938]"],
      ["?funksjon=x2&a=-1&b=1&n=3", "Intervallet", "Ugyldig"],
    ],
    meldinger: [["", "Start"], ["?funksjon=x2&a=1&b=2&n=10", "Nøyaktig nok"], ["?funksjon=x2&a=-1&b=1&n=3", "Samme fortegn"], ["?funksjon=x2&a=2&b=1&n=0", "Snu intervallet"]],
  },
};

for (const [id, oppsett] of Object.entries(UTFORSKERE)) {
  const { side, kontekst, problemer } = await nySide();
  const URL_ = BASE + `utforskere/${id}.html`;
  const verdi = (dt) => side.evaluate((dt) => {
    const d = Array.from(document.querySelectorAll("#verdier dt")).find((x) => x.textContent === dt);
    return d ? d.nextElementSibling.textContent.replace(/\s+/g, " ").trim() : null;
  }, dt);
  let feilVerdier = [];
  for (const [sok, dt, forventet] of oppsett.verdier) {
    await side.goto(URL_ + sok, { waitUntil: "networkidle" });
    const fikk = await verdi(dt);
    if (fikk !== forventet) feilVerdier.push(`${sok || "standard"} ${dt}: fikk «${fikk}», ventet «${forventet}»`);
  }
  sjekk(feilVerdier.length === 0, `${id}: ${oppsett.verdier.length} verdier stemmer med fasit`, feilVerdier.join(" | "));
  const feilMeld = [];
  for (const [sok, tekst] of oppsett.meldinger) {
    await side.goto(URL_ + sok, { waitUntil: "networkidle" });
    const m = await side.evaluate(() => { const e = document.getElementById("melding"); return e && !e.hidden ? e.textContent : ""; });
    if (!m.includes(tekst)) feilMeld.push(`${sok}: mangler «${tekst}»`);
  }
  sjekk(feilMeld.length === 0, `${id}: ${oppsett.meldinger.length} spesialtilfeller gir forklarende melding`, feilMeld.join(" | "));
  for (const [sok, sel, biter] of oppsett.tekst || []) {
    await side.goto(URL_ + sok, { waitUntil: "networkidle" });
    const t = (await side.evaluate((s) => { const e = document.querySelector(s); const k = e.cloneNode(true); k.querySelectorAll(".katex-mathml").forEach((m) => m.remove()); return k.textContent.replace(/\s+/g, ""); }, sel));
    const mangler = biter.filter((b) => !t.includes(b.replace(/\s+/g, "")));
    sjekk(mangler.length === 0, `${id}: ${sel} viser riktige tall`, mangler.join(", "));
  }

  // Oppgavelenkene skal sette verdier uten feil, og adressen skal oppdateres
  await side.goto(URL_, { waitUntil: "networkidle" });
  const lenker = await side.$$eval("a.oppsettlenke", (l) => l.map((a) => a.getAttribute("href")));
  let lenkeFeil = [];
  for (let i = 0; i < lenker.length; i++) {
    // Lenker som brytes over to linjer har midtpunktet utenfor selve lenken, så vi klikker med JavaScript.
    await side.locator("a.oppsettlenke").nth(i).evaluate((a) => a.click());
    await side.waitForTimeout(30);
    const forventet = new URLSearchParams(lenker[i].split("#")[0].slice(1));
    const naa = new URLSearchParams(new URL(side.url()).search);
    for (const [k, val] of forventet) if (k !== "tilpass" && naa.get(k) !== val && Number(naa.get(k)) !== Number(val)) lenkeFeil.push(`${lenker[i]}: ${k}=${naa.get(k)}`);
  }
  sjekk(lenker.length > 0 && lenkeFeil.length === 0, `${id}: alle ${lenker.length} oppgavelenker setter verdiene`, lenkeFeil.slice(0, 3).join(" | "));

  // Tastatur: piltast på første synlige glidebryter endrer verdien
  await side.goto(URL_, { waitUntil: "networkidle" });
  if (oppsett.utenGlider) {
    // Utforskere med nedtrekkslister i stedet for glidebrytere: endring i lista leses opp
    await side.selectOption("#modell", "andregrad");
    await side.waitForTimeout(700);
    const live = await side.evaluate(() => Array.from(document.querySelectorAll("[aria-live]")).map((e) => e.textContent).join(" "));
    sjekk(live.includes("Andregrad"), `${id}: aria-live leser opp endringen`, live);
  } else {
  const glider = side.locator('.glider:not([hidden]) input[type="range"]').first();
  const tallfelt = side.locator('.glider:not([hidden]) input[type="text"]').first();
  const før = await tallfelt.inputValue();
  await glider.focus();
  await side.keyboard.press("ArrowRight");
  sjekk((await tallfelt.inputValue()) !== før, `${id}: piltast på glidebryteren endrer verdien`, `${før} → ${await tallfelt.inputValue()}`);
  await side.waitForTimeout(700);
  const live = await side.evaluate(() => Array.from(document.querySelectorAll("[aria-live]")).map((e) => e.textContent).join(" "));
  sjekk(live.length > 5, `${id}: aria-live leser opp endringen`, live);
  }

  // Nedlasting av figuren (SVG)
  const [nedlasting] = await Promise.all([side.waitForEvent("download"), side.click("#last-ned-svg")]);
  const svgFil = path.join(RES, `${id}.svg`);
  await nedlasting.saveAs(svgFil);
  sjekk(fs.readFileSync(svgFil, "utf8").startsWith("<svg"), `${id}: figuren kan lastes ned som SVG`);

  // Teori lukket, oppgaver og elevark uten fasit
  sjekk(!(await side.getAttribute("#matematikken", "open")), `${id}: «Matematikken bak» er lukket fra start`);
  const antall = await side.$$eval(".oppgave", (o) => o.length);
  sjekk(antall === oppsett.oppgaver, `${id}: ${oppsett.oppgaver} oppgaver`, String(antall));
  const pdfUrl = await side.getAttribute(".elevark-lenke a[href$='.pdf']", "href");
  const pdfSvar = await side.request.get(new URL(pdfUrl, side.url()).href);
  const pdfFil = path.join(RES, `elevark-${id}.pdf`);
  fs.writeFileSync(pdfFil, await pdfSvar.body());
  const pdfTekst = execFileSync("pdftotext", ["-layout", pdfFil, "-"]).toString().replace(/\s+/g, " ");
  const titler = await side.$$eval(".oppgave > h3", (h) => h.map((x) => {
    const k = x.cloneNode(true); k.querySelectorAll(".katex-mathml, .oppgave-nr").forEach((m) => m.remove());
    return k.textContent.trim().split(/\s+/)[0];
  }));
  sjekk(titler.every((t) => pdfTekst.includes(t)), `${id}: alle oppgavetitlene står i elevarket`, titler.filter((t) => !pdfTekst.includes(t)).join(", "));
  const steg = (pdfTekst.match(/Gjett|Test|Forklar/g) || []).length;
  sjekk(steg >= 3 * oppsett.oppgaver, `${id}: elevarket har alle stegene`, String(steg));
  // Biter av løsningsforslagene (lengste ord-rekke uten formler) skal ikke stå i elevarket
  const fasitbiter = await side.$$eval(".fasit-innhold p", (ps) => ps.map((p) => {
    const k = p.cloneNode(true); k.querySelectorAll(".katex").forEach((m) => m.replaceWith("|"));
    return k.textContent.split("|").map((t) => t.trim()).sort((a, b) => b.length - a.length)[0];
  }).filter((t) => t && t.split(/\s+/).length >= 4));
  const lekket = fasitbiter.filter((b) => pdfTekst.includes(b.replace(/\s+/g, " ")));
  sjekk(fasitbiter.length >= oppsett.oppgaver && lekket.length === 0, `${id}: elevarket inneholder ikke fasit (${fasitbiter.length} biter sjekket)`, lekket.slice(0, 2).join(" | "));
  sjekk(!pdfTekst.includes("{{") && !pdfTekst.includes("$"), `${id}: ingen plassholdere eller rå formler i elevarket`);

  sjekk(problemer.length === 0, `${id}: ingen JS-feil under testingen`, problemer.join(" | "));
  await side.screenshot({ path: path.join(RES, `${id}-lys.png`) });
  await kontekst.close();
}

// ---------------------------------------------------------------- 10. tilfeldige verdier mot matematikken
console.log("\n10. Tilfeldige verdier");
{
  const { side, kontekst } = await nySide();
  const sjekkFuzz = async (id, fn, navn) => {
    await side.goto(BASE + `utforskere/${id}.html`, { waitUntil: "networkidle" });
    const feil = await side.evaluate(fn);
    sjekk(feil.length === 0, navn, feil.slice(0, 4).join("; "));
  };
  await sjekkFuzz("likningssett", () => {
    const { los } = window.mattelabLikningssett; const feil = [];
    const t = () => Math.round((Math.random() * 20 - 10) * 2) / 2;
    for (let i = 0; i < 3000; i++) {
      const v = { a1: t(), b1: t(), c1: t(), a2: t(), b2: t(), c2: t() };
      const r = los(v);
      if (r.type === "én") {
        for (const [a, b, c] of [[v.a1, v.b1, v.c1], [v.a2, v.b2, v.c2]]) if (Math.abs(a * r.x + b * r.y - c) > 1e-9 * (1 + Math.abs(c))) feil.push(JSON.stringify(v));
      } else if (r.det !== 0 && r.grunn !== "tom" && r.grunn !== "en-linje" && r.grunn !== "alle") feil.push("det≠0 men ikke én: " + JSON.stringify(v));
    }
    return feil;
  }, "likningssett: 3000 tilfeldige likningssett, løsningen passer i begge likningene");
  await sjekkFuzz("rasjonale-funksjoner", () => {
    const { analyser } = window.mattelabRasjonal; const feil = [];
    const t = () => Math.round((Math.random() * 20 - 10) * 2) / 2;
    for (let i = 0; i < 3000; i++) {
      const [a, b, c, d] = [t(), t(), t(), t()];
      const r = analyser(a, b, c, d);
      if (r.type !== "rasjonal") continue;
      const h = 1e-6;
      if (Math.sign(r.f(r.xv + h)) !== Math.sign(r.hoyreGrense) || Math.sign(r.f(r.xv - h)) !== Math.sign(r.venstreGrense)) feil.push(`grenser ${a},${b},${c},${d}`);
      if (Math.abs(r.f(1e7) - r.yv) > 1e-4) feil.push(`asymptote ${a},${b},${c},${d}`);
      // Nullpunktet er avrundet til 10 desimaler, så vi sjekker telleren relativt til størrelsen
      if (r.nullpunkt !== undefined && Math.abs(a * r.nullpunkt + b) > 1e-8 * (Math.abs(a) + Math.abs(b))) feil.push(`nullpunkt ${a},${b},${c},${d}`);
    }
    return feil;
  }, "rasjonale funksjoner: 3000 tilfeldige, asymptoter, grenser og nullpunkter stemmer");
  await sjekkFuzz("funksjon-og-derivert", () => {
    const { analyser } = window.mattelabDerivert; const feil = [];
    const t = () => Math.round((Math.random() * 10 - 5) * 2) / 2;
    for (let i = 0; i < 3000; i++) {
      const [a, b, c, d] = [t(), t(), t(), t()];
      const r = analyser(a, b, c, d);
      for (const p of r.punkter) {
        if (Math.abs(r.df(p.x)) > 1e-8 * (1 + Math.abs(a) + Math.abs(b) + Math.abs(c))) feil.push(`f'≠0 ${a},${b},${c},${d}`);
        const e = 1e-3, v = r.f(p.x - e), h = r.f(p.x + e);
        if (p.type === "toppunkt" && !(v < p.y + 1e-9 && h < p.y + 1e-9)) feil.push(`topp ${a},${b},${c},${d}`);
        if (p.type === "bunnpunkt" && !(v > p.y - 1e-9 && h > p.y - 1e-9)) feil.push(`bunn ${a},${b},${c},${d}`);
      }
    }
    return feil;
  }, "funksjon og derivert: 3000 tilfeldige, f′ = 0 i stasjonære punkter og riktig type");
  await sjekkFuzz("trekant", () => {
    const { los } = window.mattelabTrekant; const feil = [];
    const RAD = Math.PI / 180;
    for (let i = 0; i < 3000; i++) {
      const b = 0.5 + Math.random() * 10, c = 0.5 + Math.random() * 10, A = 1 + Math.random() * 178;
      const t = los("SVS", { b, c, A }).losninger[0];
      if (Math.abs(t.A + t.B + t.C - 180) > 1e-9) feil.push("vinkelsum");
      const k = [t.a / Math.sin(t.A * RAD), t.b / Math.sin(t.B * RAD), t.c / Math.sin(t.C * RAD)];
      if (Math.max(...k) - Math.min(...k) > 1e-7 * k[0]) feil.push(`sinussetningen ${b},${c},${A}`);
      const s = los("SSS", { a: t.a, b: t.b, c: t.c }).losninger[0];
      if (!s || Math.abs(s.A - A) > 1e-6) feil.push(`SSS tilbake ${b},${c},${A}`);
      const v = los("VSV", { A: t.A, B: t.B, c: t.c }).losninger[0];
      if (!v || Math.abs(v.a - t.a) > 1e-7 * t.a) feil.push(`VSV tilbake ${b},${c},${A}`);
      const q = los("SSV", { a: t.a, b: t.b, A: t.A }).losninger;
      if (!q.some((x) => Math.abs(x.c - t.c) < 1e-6 * t.c)) feil.push(`SSV finner ikke trekanten ${b},${c},${A}`);
    }
    return feil;
  }, "trekant: 3000 tilfeldige, vinkelsum, sinussetningen og alle fire metodene gir samme trekant");
  await sjekkFuzz("vektorer", () => {
    const { prikk, lengde, vinkel } = window.mattelabVektorer; const feil = [];
    for (let i = 0; i < 3000; i++) {
      const u = [Math.random() * 10 - 5, Math.random() * 10 - 5], v = [Math.random() * 10 - 5, Math.random() * 10 - 5];
      const th = vinkel(u, v) * Math.PI / 180;
      const d = [u[0] - v[0], u[1] - v[1]];
      // Cosinussetningen: |u − v|² = |u|² + |v|² − 2|u||v|cos θ
      if (Math.abs(lengde(d) ** 2 - (lengde(u) ** 2 + lengde(v) ** 2 - 2 * lengde(u) * lengde(v) * Math.cos(th))) > 1e-6) feil.push("vinkel");
      if (Math.abs(prikk(u, u) - lengde(u) ** 2) > 1e-9) feil.push("lengde");
    }
    return feil;
  }, "vektorer: 3000 tilfeldige, vinkelen stemmer med cosinussetningen");
  await sjekkFuzz("brok-som-areal", () => {
    const { regn } = window.mattelabBrok; const feil = [];
    const n = () => 1 + Math.floor(Math.random() * 12), t = () => Math.floor(Math.random() * 13);
    for (let i = 0; i < 3000; i++) {
      const [t1, n1, t2, n2] = [t(), n(), t(), n()];
      const sjekk = (modus, fasit) => {
        const r = regn(modus, t1, n1, t2, n2);
        if (r.udefinert) { if (t2 !== 0 || modus !== "dele") feil.push(modus); return; }
        const [a, b] = r.svar;
        // Forkortet, positiv nevner, og riktig verdi (kryssmultiplikasjon gir eksakt sjekk med heltall)
        const g = (x, y) => (y ? g(y, x % y) : Math.abs(x));
        if (b <= 0 || g(a, b) !== 1 && a !== 0) feil.push(`${modus} ikke forkortet ${a}/${b}`);
        if (a * fasit[1] !== b * fasit[0]) feil.push(`${modus} ${t1}/${n1},${t2}/${n2}: ${a}/${b}`);
      };
      sjekk("pluss", [t1 * n2 + t2 * n1, n1 * n2]);
      sjekk("gange", [t1 * t2, n1 * n2]);
      if (t2) sjekk("dele", [t1 * n2, n1 * t2]); else sjekk("dele", [0, 1]);
    }
    return feil;
  }, "brøk: 3000 tilfeldige, pluss, gange og dele gir riktig forkortet brøk");
  await sjekkFuzz("algebrabrikker", () => {
    const { gangUt } = window.mattelabBrikker; const feil = [];
    const h = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
    for (let i = 0; i < 3000; i++) {
      const [a, b, c, d] = [h(0, 3), h(-6, 6), h(0, 3), h(-6, 6)];
      const r = gangUt(a, b, c, d), k = r.brikker;
      for (const x of [-2.5, 0.7, 3]) if (Math.abs((a * x + b) * (c * x + d) - (r.A * x * x + r.B * x + r.C)) > 1e-9) feil.push(`${a},${b},${c},${d}`);
      // Brikkene: antall x-brikker i rektangelet er a·|d| + |b|·c, og netto er ad + bc
      if (k.xPos + k.xNeg !== a * Math.abs(d) + Math.abs(b) * c || k.x !== r.B || k.x2 !== r.A || k.en !== r.C) feil.push(`brikker ${a},${b},${c},${d}`);
    }
    return feil;
  }, "algebrabrikker: 3000 tilfeldige, produktet og brikketellingen stemmer");
  await sjekkFuzz("faktorisering", () => {
    const { faktoriser } = window.mattelabFaktorisering; const feil = [];
    for (let b = -12; b <= 12; b++) for (let c = -36; c <= 36; c++) {
      const r = faktoriser(b, c);
      // Finnes det hele tall m, n med m + n = b og mn = c? Da er nullpunktene −m og −n hele tall.
      const hele = r.D >= 0 && Number.isInteger(Math.sqrt(r.D)) && (b + Math.sqrt(r.D)) % 2 === 0;
      if (!!r.treff !== hele) feil.push(`b=${b} c=${c}: treff ${JSON.stringify(r.treff)}`);
      if (r.treff) {
        const [m, n] = r.treff;
        if (m + n !== b || m * n !== c) feil.push(`b=${b} c=${c}: ${m},${n}`);
      }
      for (const [m, n] of r.par) if (m * n !== c && c !== 0) feil.push(`par ${m},${n} for c=${c}`);
      if (new Set(r.par.map((p) => p.join())).size !== r.par.length) feil.push(`dobbelt par c=${c}`);
    }
    return feil;
  }, "faktorisering: alle b og c på glidebryterne, produkt og sum stemmer, ingen par mangler eller er doble");
  await sjekkFuzz("fullstendig-kvadrat", () => {
    const { fullfor } = window.mattelabFullstendig; const feil = [];
    for (let b = -10; b <= 10; b++) for (let c = -20; c <= 20; c++) {
      const r = fullfor(b, c);
      for (const x of [-3.3, 0, 1.7]) if (Math.abs((x + r.p) ** 2 + r.q - (x * x + b * x + c)) > 1e-9) feil.push(`${b},${c}`);
      for (const x of r.losninger) if (Math.abs(x * x + b * x + c) > 1e-9) feil.push(`løsning ${b},${c}`);
      if ((r.q > 0) !== (r.losninger.length === 0)) feil.push(`antall ${b},${c}`);
    }
    return feil;
  }, "fullstendig kvadrat: alle b og c på glidebryterne, (x + p)² + q er identisk med uttrykket");
  await sjekkFuzz("abc-formelen", () => {
    const { abc } = window.mattelabAbc; const feil = [];
    const t = () => Math.round((Math.random() * 20 - 10) * 2) / 2;
    for (let i = 0; i < 3000; i++) {
      const a = t() || 1, b = t(), c = t();
      const r = abc(a, b, c);
      for (const x of r.nullpunkter) if (Math.abs(a * x * x + b * x + c) > 1e-7 * (1 + Math.abs(b * x) + Math.abs(c))) feil.push(`${a},${b},${c}`);
      if (r.antall === 2 && Math.abs((r.nullpunkter[1] - r.nullpunkter[0]) / 2 - r.avstand) > 1e-9) feil.push(`avstand ${a},${b},${c}`);
      if (r.antall !== (r.D > 0 ? 2 : r.D === 0 ? 1 : 0)) feil.push(`antall ${a},${b},${c}`);
    }
    return feil;
  }, "abc-formelen: 3000 tilfeldige, løsningene passer i likningen og pilene er halve avstanden");
  await sjekkFuzz("potenser", () => {
    const { faktorer, verdi } = window.mattelabPotenser; const feil = [];
    for (const modus of ["produkt", "kvotient", "potens"]) for (let m = -5; m <= 6; m++) for (let n = -5; n <= 6; n++) {
      if (modus === "potens" && n < 0) continue;
      const f = faktorer(modus, m, n);
      const regel = modus === "produkt" ? m + n : modus === "kvotient" ? m - n : m * n;
      if (f.eksponent !== regel) feil.push(`${modus} ${m},${n}`);
      for (const g of [2, 3, 10]) {
        const [t, nv] = verdi(g, f.eksponent);
        const direkte = modus === "produkt" ? g ** m * g ** n : modus === "kvotient" ? g ** m / g ** n : (g ** m) ** n;
        if (Math.abs(t / nv - direkte) > 1e-9 * Math.max(1, direkte)) feil.push(`verdi ${modus} ${g},${m},${n}`);
      }
    }
    return feil;
  }, "potenser: alle eksponenter på glidebryterne, tellingen gir samme eksponent og verdi som reglene");
  // Øvingene: oppgavene lages fra svaret, og fasiten må passe med oppgaven
  await side.goto(BASE + "varierende/fullfor-kvadratet.html", { waitUntil: "networkidle" });
  sjekk((await side.evaluate(async () => {
    const { lagOppgave } = window.mattelabFullfor; const { lagTilfeldig } = await import("../statisk/js/ovelse.js"); const feil = [];
    const r = lagTilfeldig();
    for (let i = 0; i < 4000; i++) {
      const niva = 1 + (i % 4), o = lagOppgave(niva, r);
      for (const x of [-2.3, 0.4, 3]) if (Math.abs(o.a * (x + o.p) ** 2 + o.q - (o.a * x * x + o.b * x + o.c)) > 1e-9) feil.push(`identitet nivå ${niva}`);
      if (niva === 2 && Math.abs(o.b % 2) !== 1) feil.push("nivå 2 skal ha odde b");
      if (niva === 1 && o.b % 2 !== 0) feil.push("nivå 1 skal ha partall b");
      if (niva !== 2 && !Number.isInteger(o.c)) feil.push(`c er ikke et helt tall: ${o.c}`);
      if (niva === 4 && o.a === 1) feil.push("nivå 4 skal ha a ≠ 1");
      if (niva === 3) for (const x of o.losninger) if (Math.abs(x * x + o.b * x + o.c) > 1e-9) feil.push("løsning");
    }
    return feil;
  })).length === 0, "fullfør kvadratet: 4000 tilfeldige oppgaver, (x + p)² + q stemmer på alle nivåene");
  await side.goto(BASE + "varierende/finn-feilen-potenser.html", { waitUntil: "networkidle" });
  sjekk((await side.evaluate(async () => {
    const { lagOppgave } = window.mattelabFinnFeilen; const { lagTilfeldig } = await import("../statisk/js/ovelse.js"); const feil = [];
    const r = lagTilfeldig(); let utenFeil = 0;
    for (let i = 0; i < 3000; i++) {
      const o = lagOppgave(r);
      if (o.feilSteg < 0) { utenFeil++; if (o.linjer.join() !== o.riktig.join()) feil.push("uten feil, men ulike linjer"); continue; }
      // Linjene før feilen er like de riktige; linjen med feilen er ulik
      for (let k = 0; k < o.feilSteg; k++) if (o.linjer[k] !== o.riktig[k]) feil.push(`steg ${k} før feilen er endret: ${o.oppgave}`);
      if (o.linjer[o.feilSteg] === o.riktig[o.feilSteg]) feil.push(`feilen synes ikke: ${o.oppgave} ${o.linjer.join(" | ")}`);
      if (!o.forklaring) feil.push("mangler forklaring");
    }
    if (utenFeil < 300 || utenFeil > 900) feil.push(`andel uten feil: ${utenFeil}/3000`);
    return feil;
  })).length === 0, "finn feilen: 3000 tilfeldige oppgaver, feilen står i riktig steg og synes");
  await sjekkFuzz("polynomfunksjoner", () => {
    const { analyser } = window.mattelabPolynom; const feil = [];
    const t = () => Math.round((Math.random() * 12 - 6) * 2) / 2;
    for (let i = 0; i < 2000; i++) {
      const n = 1 + Math.floor(Math.random() * 4);
      const a = Math.round((Math.random() * 6 - 3) * 10) / 10 || 1;
      const rotter = Array.from({ length: n }, t);
      const r = analyser(a, rotter);
      const prod = (x) => a * rotter.reduce((s, q) => s * (x - q), 1);
      for (const x of [-2.3, 0.7, 3.1]) if (Math.abs(r.f(x) - prod(x)) > 1e-7 * (1 + Math.abs(prod(x)))) feil.push(`utvidet ${a} ${rotter}`);
      for (const iv of r.intervaller) {
        const m = !Number.isFinite(iv.fra) ? iv.til - 0.5 : !Number.isFinite(iv.til) ? iv.fra + 0.5 : (iv.fra + iv.til) / 2;
        if (Math.sign(prod(m)) !== iv.fortegn) feil.push(`fortegn ${a} ${rotter}`);
      }
      // I topp- og bunnpunktene er den deriverte null
      for (const e of r.ekstremal) {
        const h = 1e-5, d = (prod(e.x + h) - prod(e.x - h)) / (2 * h);
        if (Math.abs(d) > 1e-3 * (1 + Math.abs(a) * 100)) feil.push(`ekstremal ${a} ${rotter} x=${e.x} f'=${d}`);
      }
      if (n % 2 === 1 && r.hoyre === r.venstre) feil.push(`ender ${a} ${rotter}`);
    }
    return feil;
  }, "polynomfunksjoner: 2000 tilfeldige, utvidet form, fortegn, topp- og bunnpunkter og ender stemmer");
  await sjekkFuzz("polynomdivisjon", () => {
    const { analyser } = window.mattelabPolynomdivisjon; const feil = [];
    const t = (k) => Math.round(Math.random() * 2 * k - k);
    for (let i = 0; i < 3000; i++) {
      const v = { c3: t(5), c2: t(10), c1: t(10), c0: t(10), r: t(5) };
      const r = analyser(v);
      const P = (x) => v.c3 * x ** 3 + v.c2 * x ** 2 + v.c1 * x + v.c0;
      const Q = (x) => r.kvotient.reduce((s, c, j) => s + c * x ** j, 0);
      for (const x of [-1.7, 0.3, 2.9]) if (Math.abs(P(x) - ((x - v.r) * Q(x) + r.restTall)) > 1e-8 * (1 + Math.abs(P(x)))) feil.push(JSON.stringify(v));
      if (r.restTall !== P(v.r)) feil.push("restteoremet " + JSON.stringify(v));
    }
    return feil;
  }, "polynomdivisjon: 3000 tilfeldige, P(x) = (x − r)Q(x) + R og R = P(r)");
  await sjekkFuzz("andregradsulikheter", () => {
    const { los } = window.mattelabUlikheter; const feil = [];
    const t = () => Math.round((Math.random() * 10 - 5) * 2) / 2;
    const rel = ["gt", "ge", "lt", "le"];
    const oppfylt = (y, q) => (q === "gt" ? y > 0 : q === "ge" ? y >= 0 : q === "lt" ? y < 0 : y <= 0);
    for (let i = 0; i < 1500; i++) {
      const [a, b, c] = [t(), t(), t()], q = rel[i % 4];
      const L = los(a, b, c, q);
      const med = (x) => L.deler.some((d) => ("punkt" in d ? Math.abs(d.punkt - x) < 1e-12
        : (x > d.fra || (d.fraMed && x === d.fra)) && (x < d.til || (d.tilMed && x === d.til))));
      // Tilfeldige punkter, og nullpunktene selv
      const punkter = [...Array.from({ length: 40 }, () => Math.random() * 30 - 15), ...L.null_];
      for (const x of punkter) {
        const y = a * x * x + b * x + c;
        if (Math.abs(y) < 1e-9 && !L.null_.includes(x)) continue;
        if (oppfylt(L.null_.includes(x) ? 0 : y, q) !== med(x)) { feil.push(`${a},${b},${c} ${q} x=${x}`); break; }
      }
    }
    return feil;
  }, "andregradsulikheter: 1500 tilfeldige, løsningsmengden stemmer i tilfeldige punkter og i nullpunktene");
  await sjekkFuzz("modellering-og-regresjon", () => {
    const { tilpass } = window.mattelabRegresjon; const feil = [];
    const xs = [0.5, 1, 2, 3, 4.5, 6];
    for (let i = 0; i < 300; i++) {
      const a = Math.round(Math.random() * 40 + 1) / 10, b = Math.round(Math.random() * 30 - 15) / 10, c = Math.round(Math.random() * 20 - 10) / 10;
      const sjekkModell = (navn, f, k) => {
        const m = tilpass(navn, xs, xs.map(f));
        if (!m.ok || Object.entries(k).some(([n, v]) => Math.abs(m.k[n] - v) > 1e-6 * (1 + Math.abs(v))) || Math.abs(m.r2 - 1) > 1e-9) feil.push(`${navn} ${a} ${b} ${c}`);
      };
      sjekkModell("lineaer", (x) => a * x + b, { a, b });
      sjekkModell("andregrad", (x) => a * x * x + b * x + c, { a, b, c });
      sjekkModell("eksponentiell", (x) => a * (1 + Math.abs(b) / 10) ** x, { a, b: 1 + Math.abs(b) / 10 });
      sjekkModell("potens", (x) => a * x ** b, { a, b });
    }
    return feil;
  }, "regresjon: 300 tilfeldige eksakte data, alle fire modellene finner tallene igjen og R² = 1");
  await sjekkFuzz("stigningstallfunksjonen", () => {
    const { analyser, FUNKSJONER } = window.mattelabStigningstallfunksjon; const feil = [];
    for (const fn of Object.keys(FUNKSJONER)) {
      const F = FUNKSJONER[fn];
      for (let i = 0; i <= 100; i++) {
        const x = -5 + i / 10;
        const r = analyser(fn, x);
        if (!r.definert || r.d === null) continue;
        // Den deriverte stemmer med en symmetrisk differansekvotient, og tangenten går gjennom punktet
        const h = 1e-5, num = (F.f(x + h) - F.f(x - h)) / (2 * h);
        if (Number.isFinite(num) && Math.abs(num - r.d) > 1e-4 * (1 + Math.abs(r.d))) feil.push(`${fn} x=${x}: ${r.d} mot ${num}`);
        if (Math.abs(r.a * x + r.b - r.y0) > 1e-9 * (1 + Math.abs(r.y0))) feil.push(`tangent ${fn} x=${x}`);
      }
    }
    // Der den deriverte ikke finnes
    if (analyser("abs", 0).d !== null || analyser("rot", 0).d !== null || analyser("ln", 0).definert || analyser("inv", 0).definert) feil.push("unntak");
    return feil;
  }, "stigningstallfunksjonen: f′ stemmer med differansekvotienten og tangenten går gjennom punktet for alle ni funksjonene");
  await sjekkFuzz("omvendte-funksjoner", () => {
    const { analyser, PAR } = window.mattelabOmvendt; const feil = [];
    for (const [navn, P] of Object.entries(PAR)) {
      for (let i = -20; i <= 20; i++) {
        const a = i / 10, r = analyser(navn, a);
        if (!r.definert) continue;
        // g er den omvendte: g(f(a)) = a, og g′(f(a)) · f′(a) = 1 der f′(a) ≠ 0
        if (Math.abs(P.g(r.b) - a) > 1e-9 * (1 + Math.abs(a))) feil.push(`${navn} g(f(${a}))`);
        const h = 1e-6, num = (P.g(r.b + h) - P.g(r.b - h)) / (2 * h);
        if (r.gd !== null && Math.abs(r.b) > 0.05 && Math.abs(num - r.gd) > 1e-4 * (1 + Math.abs(r.gd))) feil.push(`${navn} g′ i ${r.b}: ${r.gd} mot ${num}`);
        if (r.gd === null && r.fd !== 0) feil.push(`${navn} loddrett ${a}`);
      }
    }
    return feil;
  }, "omvendte funksjoner: g(f(a)) = a og g′(f(a)) = 1/f′(a) for alle fire parene");
  await sjekkFuzz("potensfunksjoner", () => {
    const { analyser, EKSPONENTER } = window.mattelabPotensfunksjon; const feil = [];
    for (const bt of Object.keys(EKSPONENTER)) {
      const [p, q] = EKSPONENTER[bt];
      for (const a of [-2, 0.5, 3]) {
        const r = analyser(a, bt);
        for (const x of [0.25, 1, 2.5, 9]) if (Math.abs(r.f(x) - a * x ** (p / q)) > 1e-9 * (1 + Math.abs(a * x ** (p / q)))) feil.push(`${bt} ${a} x=${x}`);
        // Negative x: bare definert når nevneren er odde, og f(−x) = ±f(x) etter telleren
        const fm = r.f(-8), fp = r.f(8);
        if (q % 2 === 0 ? !Number.isNaN(fm) : Math.abs(fm - (p % 2 === 0 ? fp : -fp)) > 1e-9 * (1 + Math.abs(fp))) feil.push(`negativ x ${bt} ${a}`);
        if (Number.isFinite(r.f(0)) === (p < 0)) feil.push(`x = 0 ${bt}`);
      }
    }
    return feil;
  }, "potensfunksjoner: verdier, negative x og x = 0 stemmer for alle eksponentene");
  await kontekst.close();
}

// ---------------------------------------------------------------- 11. lærersiden
console.log("\n11. Lærersiden");
{
  const { side, kontekst } = await nySide();
  await side.goto(BASE + "laerer.html", { waitUntil: "networkidle" });
  const kort = await side.$$eval(".sim-kort", (l) => l.map((a) => a.getAttribute("href")));
  sjekk(kort.length >= 8 && ["oppgavegenerator.html", "sprint.html", "kompetansemaal.html"].every((h) => kort.includes(h)), "lærersiden er en oversikt med kort til generatoren, sprint og kompetansemålene", kort.join(", "));
  sjekk(await side.locator(".sim-kort .sim-ikon").count() === kort.length, "lærersiden: alle kortene har ikon");
  await side.goto(BASE + "kompetansemaal.html", { waitUntil: "networkidle" });
  const koblet = new Set(await side.$$eval(".km-kobling a", (a) => a.map((x) => x.getAttribute("href"))));
  const utforskere = SIDER.filter((s) => s.startsWith("utforskere/") && !s.endsWith("index.html"));
  const mangler = utforskere.filter((u) => !koblet.has(u));
  sjekk(mangler.length <= 2, `kompetansemålsiden lenker til nesten alle de ${utforskere.length} utforskerne`, mangler.join(", "));
  sjekk(Array.from(koblet).some((h) => h.startsWith("varierende/")), "kompetansemålsiden lenker også til varierende undervisning");
  await kontekst.close();
}

// ---------------------------------------------------------------- 12. kortsett
console.log("\n12. Kortsett: løsning på brettet, dra og slipp, bytte, tastatur og utskrift");
for (const navn of SIDER.filter((s) => s.startsWith("varierende/") && fs.readFileSync(path.join(DOCS, s), "utf8").includes('id="kortsett"'))) {
  const id = navn.split("/").pop().replace(".html", "");
  const { side, kontekst, problemer } = await nySide();
  await side.goto(BASE + navn, { waitUntil: "networkidle" });
  const info = await side.evaluate(() => ({ ...window.mattelabKortsett, flytt: null, bunke: null, brett: null, antall: document.querySelectorAll("button.kort").length }));

  // Løs settet med trykk: velg et kort, trykk så på en ledig plass eller en boks
  const status = await side.evaluate(({ type }) => {
    const kort = Array.from(document.querySelectorAll("button.kort"));
    const leggPaa = (k, knapp) => { k.click(); knapp.click(); };
    if (type === "grupper") {
      const grupper = {};
      for (const k of kort) (grupper[k.dataset.svar] ||= []).push(k);
      const rader = Array.from(document.querySelectorAll(".kort-rad"));
      Object.values(grupper).forEach((g, i) => g.forEach((k, j) => leggPaa(k, rader[i].querySelectorAll(".plass-knapp")[j])));
    } else if (type === "sorter") {
      for (const k of kort) leggPaa(k, document.querySelector(`.kort-kategori[data-kategori="${k.dataset.svar.split(" ")[0]}"] .kategori-knapp`));
    } else {
      const plasser = Array.from(document.querySelectorAll(".plass-knapp"));
      for (const k of kort) leggPaa(k, plasser[Number(k.dataset.svar) - 1]);
    }
    document.getElementById("kort-sjekk").click();
    return document.getElementById("kort-status").textContent;
  }, info);
  sjekk(/^Alle|^Hele/.test(status), `${id}: settet kan løses med trykk, og «Sjekk» sier at alt er riktig`, status);
  sjekk((await side.textContent("#kort-fremdrift")) === `${info.antall} av ${info.antall} kort plassert`, `${id}: telleren viser at alle kortene er plassert`);

  // Lag én feil og sjekk at den blir merket
  const feil = await side.evaluate(({ type, n }) => {
    document.getElementById("kort-nullstill").click();
    const kort = Array.from(document.querySelectorAll("#kort-bunke button.kort"));
    if (type === "grupper") {
      const forste = kort[0];
      const andre = kort.filter((k) => k.dataset.svar !== forste.dataset.svar).slice(0, n - 1);
      const plasser = document.querySelectorAll(".kort-rad")[0].querySelectorAll(".plass-knapp");
      [forste, ...andre].forEach((k, i) => { k.click(); plasser[i].click(); });
    } else if (type === "sorter") {
      const k = kort.find((x) => x.dataset.svar.split(" ").length === 1);
      const galt = Array.from(document.querySelectorAll(".kort-kategori")).find((b) => b.dataset.kategori !== k.dataset.svar);
      k.click(); galt.querySelector(".kategori-knapp").click();
    } else {
      kort.sort((a, b) => b.dataset.svar - a.dataset.svar)[0].click();
      document.querySelector(".plass-knapp").click();
    }
    document.getElementById("kort-sjekk").click();
    return { status: document.getElementById("kort-status").textContent, merket: document.querySelectorAll(".feil").length };
  }, info);
  sjekk(feil.merket > 0 && /^0 av 1/.test(feil.status), `${id}: en feil blir merket med tekst og stiplet kant`, JSON.stringify(feil));

  // Ekte dra og slipp med musa: første kort i bunken til første ledige plass eller boks
  await side.evaluate(() => document.getElementById("kort-nullstill").click());
  const kortet = side.locator("#kort-bunke button.kort").first();
  const nr = await kortet.getAttribute("data-nr");
  const mal = side.locator(".plass-knapp, .kategori-knapp").first();
  await mal.scrollIntoViewIfNeeded();
  await kortet.scrollIntoViewIfNeeded();
  const a = await kortet.boundingBox(), m = await mal.boundingBox();
  await side.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await side.mouse.down();
  await side.mouse.move(a.x + a.width / 2 + 30, a.y + a.height / 2 + 20, { steps: 4 });
  await side.mouse.move(m.x + m.width / 2, m.y + m.height / 2, { steps: 10 });
  await side.mouse.up();
  await side.waitForTimeout(50);
  const dratt = await side.evaluate((nr) => ({
    paaBrett: !!document.querySelector(`#kort-brett button.kort[data-nr="${nr}"]`),
    valgt: document.querySelectorAll('button.kort[aria-pressed="true"]').length,
    spokelse: document.querySelectorAll(".kort-spokelse").length,
  }), nr);
  sjekk(dratt.paaBrett && !dratt.valgt && !dratt.spokelse, `${id}: et kort kan dras med musa og slippes på brettet`, JSON.stringify(dratt));

  // Bytte: et valgt kort som trykkes på et kort på brettet, bytter plass med det
  if (info.type !== "sorter") {
    const byttet = await side.evaluate((nr) => {
      const paaBrett = document.querySelector(`#kort-brett button.kort[data-nr="${nr}"]`);
      const annet = document.querySelector("#kort-bunke button.kort");
      annet.click(); paaBrett.click();
      return { annet: !!annet.closest("#kort-brett"), forste: !!paaBrett.closest("#kort-bunke") };
    }, nr);
    sjekk(byttet.annet && byttet.forste, `${id}: kort bytter plass når et kort legges på et opptatt sted`, JSON.stringify(byttet));
  }

  // Tastatur: Enter på et kort velger det, Enter på en plass legger det der, Esc avbryter
  await side.evaluate(() => document.getElementById("kort-nullstill").click());
  await side.focus("#kort-bunke button.kort");
  await side.keyboard.press("Enter");
  const valgtNr = await side.evaluate(() => document.querySelector('button.kort[aria-pressed="true"]')?.dataset.nr);
  await side.keyboard.press("Escape");
  const etterEsc = await side.evaluate(() => document.querySelectorAll('button.kort[aria-pressed="true"]').length);
  await side.focus("#kort-bunke button.kort");
  await side.keyboard.press("Enter");
  await side.focus(".plass-knapp, .kategori-knapp");
  await side.keyboard.press("Enter");
  const lagtMedTastatur = await side.evaluate((nr) => !!document.querySelector(`#kort-brett button.kort[data-nr="${nr}"]`), valgtNr);
  sjekk(valgtNr && etterEsc === 0 && lagtMedTastatur, `${id}: kort kan velges, avbrytes og legges med tastaturet`);

  // Teksten passer på alle kortene
  const forStore = await side.evaluate(() => Array.from(document.querySelectorAll(".kort-innhold:not(.kort-figur)")).filter((i) => {
    const k = i.closest(".kort"), st = getComputedStyle(k);
    return i.scrollWidth > i.clientWidth + 1 || i.getBoundingClientRect().height > k.clientHeight - parseFloat(st.paddingTop) - parseFloat(st.paddingBottom) + 1;
  }).map((i) => i.closest(".kort").dataset.nr));
  sjekk(forStore.length === 0, `${id}: teksten passer inni alle kortene`, forStore.join(", "));

  // Utskrift og fasit
  const lenker = await side.$$eval(".kortsett .elevark-lenke a", (a) => a.map((x) => x.getAttribute("href")));
  const tekst = {};
  for (const l of lenker.filter((x) => x.endsWith(".pdf"))) {
    const svar = await side.request.get(new URL(l, side.url()).href);
    const fil = path.join(RES, path.basename(l));
    fs.writeFileSync(fil, await svar.body());
    tekst[l.includes("fasit") ? "fasit" : "kort"] = execFileSync("pdftotext", ["-layout", fil, "-"]).toString();
  }
  const koder = Array.from({ length: info.antall }, (_, i) => `${info.kode}-${String(i + 1).padStart(2, "0")}`);
  const manglerKort = koder.filter((k) => !tekst.kort?.includes(k));
  sjekk(manglerKort.length === 0, `${id}: alle ${info.antall} kortene står i utskriften med kode`, manglerKort.join(", "));
  const manglerFasit = koder.filter((k) => !tekst.fasit?.includes(k));
  sjekk(manglerFasit.length === 0 && tekst.fasit.includes("Fasit"), `${id}: fasiten nevner alle kortene`, manglerFasit.join(", "));
  sjekk(!/\{\{|\$/.test(tekst.kort + tekst.fasit), `${id}: ingen plassholdere eller rå formler i PDF-ene`);
  sjekk(problemer.length === 0, `${id}: ingen JS-feil`, problemer.join(" | "));
  await kontekst.close();
}

// Dra og slipp med berøring på mobil (ett sett er nok)
{
  const { side, kontekst, problemer } = await nySide({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await side.goto(BASE + "varierende/identiteter.html", { waitUntil: "networkidle" });
  const kortet = side.locator("#kort-bunke button.kort").first();
  const nr = await kortet.getAttribute("data-nr");
  await kortet.scrollIntoViewIfNeeded();
  const mal = side.locator(".plass-knapp").first();
  const a = await kortet.boundingBox(), m = await mal.boundingBox();
  // Berøring sendes som pointer-hendelser med pointerType «touch»
  const cdp = await kontekst.newCDPSession(side);
  const trykk = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  await trykk("touchStart", a.x + a.width / 2, a.y + a.height / 2);
  for (let i = 1; i <= 12; i++) await trykk("touchMove", a.x + a.width / 2 + (m.x + m.width / 2 - a.x - a.width / 2) * i / 12, a.y + a.height / 2 + (m.y + m.height / 2 - a.y - a.height / 2) * i / 12);
  await trykk("touchEnd");
  await side.waitForTimeout(100);
  sjekk(await side.evaluate((nr) => !!document.querySelector(`#kort-brett button.kort[data-nr="${nr}"]`), nr), "kortsett på mobil: et kort kan dras opp fra stripa med fingeren");
  sjekk(problemer.length === 0, "kortsett på mobil: ingen JS-feil", problemer.join(" | "));
  await kontekst.close();
}

// ---------------------------------------------------------------- 13. tavleoppgaver
console.log("\n13. Tavleoppgaver: ett spørsmål om gangen, piltaster og lenker");
for (const navn of SIDER.filter((s) => s.startsWith("varierende/") && fs.readFileSync(path.join(DOCS, s), "utf8").includes('class="tavle-ramme"'))) {
  const id = navn.split("/").pop().replace(".html", "");
  const { side, kontekst, problemer } = await nySide();
  await side.goto(BASE + navn, { waitUntil: "networkidle" });
  const synlige = () => side.$$eval(".tavle-kort", (k) => k.filter((x) => !x.hidden).length);
  const antall = await side.$$eval(".tavle-kort", (k) => k.length);
  sjekk((await synlige()) === 1, `${id}: bare ett av ${antall} spørsmål vises`);
  sjekk(await side.$$eval(".tavle-svar", (d) => d.every((x) => !x.open)), `${id}: svarforslagene er lukket`);
  await side.keyboard.press("ArrowRight");
  await side.keyboard.press("ArrowRight");
  sjekk(new URL(side.url()).hash === "#t3" && (await side.textContent(".tavle-teller")).includes(`3 av ${antall}`), `${id}: piltast går til neste spørsmål, og adressen viser hvilket`);
  await side.goto("about:blank");
  await side.goto(BASE + navn + "#t2", { waitUntil: "networkidle" });
  sjekk((await side.evaluate(() => window.mattelabTavle.gjeldende())) === 1, `${id}: lenke til spørsmål 2 åpner spørsmål 2`);
  await side.click(".tavle-alle");
  sjekk((await synlige()) === antall, `${id}: «Vis alle» viser alle spørsmålene`);
  sjekk(problemer.length === 0, `${id}: ingen JS-feil`, problemer.join(" | "));
  await kontekst.close();
}

// ---------------------------------------------------------------- 14. øvinger
console.log("\n14. Øvinger: riktige og gale svar");
{
  const { side, kontekst, problemer } = await nySide();
  await side.goto(BASE + "varierende/finn-feilen-potenser.html?frø=7", { waitUntil: "networkidle" });
  for (let i = 0; i < 6; i++) {
    const o = await side.evaluate(() => window.mattelabFinnFeilen.gjeldende());
    if (o.feilSteg >= 0) {
      const annet = o.feilSteg === 0 ? 1 : 0;
      await side.click(`.steg-knapp[data-steg="${annet}"]`);
      sjekk((await side.textContent("#ff-tilbake")).includes("Ikke helt"), `finn feilen: et riktig steg gir «Ikke helt» (oppgave ${i + 1})`);
      await side.click(`.steg-knapp[data-steg="${o.feilSteg}"]`);
    } else {
      await side.click("#ff-ingen");
    }
    sjekk((await side.textContent("#ff-tilbake")).includes("Riktig!"), `finn feilen: riktig valg gir «Riktig!» (oppgave ${i + 1})`);
    await side.click("#ff-ny");
  }
  for (const niva of [1, 2, 3, 4]) {
    await side.goto(BASE + `varierende/fullfor-kvadratet.html?niva=${niva}&frø=${niva * 11}`, { waitUntil: "networkidle" });
    const o = await side.evaluate(() => window.mattelabFullfor.gjeldende());
    const svar = [];
    if (o.a !== 1) svar.push([String(2 * o.p)]);
    svar.push([String(o.p).replace(".", ",")], [String(o.p * o.p).replace(".", ",")], [String(o.p), String(o.q)]);
    // Første steg: ett galt svar gir hint
    await side.fill(".fk-steg:last-child input[type=text]", "1000");
    await side.click(".fk-steg:last-child .fk-sjekk");
    sjekk((await side.textContent(".fk-steg:last-child .ovelse-tilbake")).includes("Ikke riktig"), `fullfør kvadratet nivå ${niva}: galt svar gir hint`);
    for (const s of svar) {
      const felt = side.locator(".fk-steg:last-child input[type=text]");
      for (let j = 0; j < s.length; j++) await felt.nth(j).fill(s[j]);
      await side.click(".fk-steg:last-child .fk-sjekk");
    }
    if (niva === 3) {
      if (o.ingenLosning) await side.check(".fk-steg:last-child .fk-ingen");
      else { const f = side.locator(".fk-steg:last-child input[type=text]"); await f.nth(0).fill(o.losninger[1].toFixed(2).replace(".", ",")); await f.nth(1).fill(o.losninger[0].toFixed(2)); }
      await side.click(".fk-steg:last-child .fk-sjekk");
    }
    const ferdig = await side.textContent("#fk-ferdig");
    sjekk(ferdig.includes("Ferdig"), `fullfør kvadratet nivå ${niva}: riktige svar gjennom alle stegene gir «Ferdig»`, ferdig);
  }
  // Stigningstall og konstantledd: riktige svar gjennom alle stegene på alle nivåene
  for (const niva of [1, 2, 3, 4]) {
    for (const fro of [3, 8]) {
      await side.goto(BASE + `varierende/stigningstall-og-konstantledd.html?niva=${niva}&frø=${fro * 13 + niva}`, { waitUntil: "networkidle" });
      const o = await side.evaluate(() => window.mattelabStigningstall.gjeldende());
      if (fro === 3) {
        // Δx og Δy byttet om, eller Δx/Δy i stedet for Δy/Δx, gir egne tilbakemeldinger
        if (niva !== 3) {
          const f = side.locator(".fk-steg:last-child input[type=text]");
          await f.nth(0).fill(String(-o.dx)); await f.nth(1).fill(String(-o.dy));
          await side.click(".fk-steg:last-child .fk-sjekk");
          sjekk((await side.textContent(".fk-steg:last-child .ovelse-tilbake")).includes("motsatt rekkefølge"), `stigningstall nivå ${niva}: motsatt rekkefølge gir egen tilbakemelding`);
        } else {
          await side.fill(".fk-steg:last-child input[type=text]", "1000");
          await side.click(".fk-steg:last-child .fk-sjekk");
          sjekk((await side.textContent(".fk-steg:last-child .ovelse-tilbake")).includes("Ikke riktig"), `stigningstall nivå ${niva}: galt svar gir hint`);
        }
      }
      for (const s of o.svar) {
        const felt = side.locator(".fk-steg:last-child input[type=text]");
        // Skriv svaret som brøk når det trengs (for eksempel 2/3), ellers med desimalkomma
        const somTekst = (x) => { const n = [1, 2, 3, 4].find((d) => Math.abs(Math.round(x * d) - x * d) < 1e-9); return n === 1 || !n ? String(x).replace(".", ",") : `${Math.round(x * n)}/${n}`; };
        for (let j = 0; j < s.length; j++) await felt.nth(j).fill(somTekst(s[j]));
        await side.click(".fk-steg:last-child .fk-sjekk");
      }
      const ferdig = await side.textContent("#sg-ferdig");
      const ok = ferdig.includes("Ferdig") && o.svar.every((s) => s.every(Number.isFinite));
      sjekk(ok, `stigningstall nivå ${niva} (frø ${fro * 13 + niva}): riktige svar gir «Ferdig», a = ${o.a}, b = ${o.b}`, ferdig);
    }
  }
  // Oppgavene er laget baklengs: punktene ligger på linja
  const baklengs = await side.evaluate(() => {
    const { lagOppgave } = window.mattelabStigningstall; const feil = [];
    let s = 1;
    const r = { tall: () => { s = (s * 16807) % 2147483647; return s / 2147483647; } };
    r.heltall = (a, b) => a + Math.floor(r.tall() * (b - a + 1)); r.velg = (l) => l[Math.floor(r.tall() * l.length)];
    for (let i = 0; i < 2000; i++) {
      const o = lagOppgave(1 + (i % 4), r);
      if (Math.abs(o.a * o.x1 + o.b - o.y1) > 1e-9 || Math.abs(o.a * o.x2 + o.b - o.y2) > 1e-9 || o.dx === 0) feil.push(JSON.stringify(o));
      if (o.niva === 3 && o.tabellY.some((y, k) => Math.abs(y - (o.a * o.tabellX[k] + o.b)) > 1e-9)) feil.push("tabell");
      if (o.niva <= 2 && !Number.isInteger(o.y1)) feil.push("y ikke heltall: " + JSON.stringify(o));
    }
    return feil;
  });
  sjekk(baklengs.length === 0, "stigningstall: 2000 tilfeldige oppgaver, punktene og tabellene ligger på linja", baklengs.slice(0, 2).join(" | "));
  // Likningen til tangenten: riktige svar gjennom alle stegene, og egen tilbakemelding på fortegnsfeil i b
  for (const niva of [1, 2, 3, 4]) {
    for (const fro of [5, 11]) {
      await side.goto(BASE + `varierende/tangentlikning.html?niva=${niva}&frø=${fro * 17 + niva}`, { waitUntil: "networkidle" });
      const o = await side.evaluate(() => window.mattelabTangentlikning.gjeldende());
      for (let i = 0; i < o.svar.length; i++) {
        const felt = side.locator(".fk-steg:last-child input[type=text]");
        if (fro === 5 && i === o.svar.length - 1 && o.y0 + o.a * o.x0 !== o.b) {
          await felt.nth(0).fill(String(o.y0 + o.a * o.x0));
          await side.click(".fk-steg:last-child .fk-sjekk");
          sjekk((await side.textContent(".fk-steg:last-child .ovelse-tilbake")).includes("fortegnet"), `tangentlikning nivå ${niva}: fortegnsfeil i b gir egen tilbakemelding`);
        }
        await felt.nth(0).fill(String(o.svar[i][0]));
        await side.click(".fk-steg:last-child .fk-sjekk");
      }
      const ferdig = await side.textContent("#tl-ferdig");
      sjekk(ferdig.includes("Ferdig"), `tangentlikning nivå ${niva} (frø ${fro * 17 + niva}): riktige svar gir «Ferdig», y = ${o.a}x + ${o.b}`, ferdig);
    }
  }
  const tangentFeil = await side.evaluate(() => {
    const { lagOppgave } = window.mattelabTangentlikning; const feil = [];
    let s = 7;
    const r = { tall: () => { s = (s * 16807) % 2147483647; return s / 2147483647; } };
    r.heltall = (a, b) => a + Math.floor(r.tall() * (b - a + 1)); r.velg = (l) => l[Math.floor(r.tall() * l.length)];
    for (let i = 0; i < 2000; i++) {
      const o = lagOppgave(1 + (i % 4), r);
      if (o.a * o.x0 + o.b !== o.y0) feil.push("punktet: " + JSON.stringify(o));
      if (o.p) {
        const f = (x) => o.p.reduce((sum, c, k) => sum + c * x ** k, 0), h = 1e-6;
        if (f(o.x0) !== o.y0 || Math.abs((f(o.x0 + h) - f(o.x0 - h)) / (2 * h) - o.a) > 1e-5) feil.push("f eller f′: " + JSON.stringify(o));
        if (o.niva === 4 && (o.a !== o.k || o.p[2] === 0)) feil.push("nivå 4: " + JSON.stringify(o));
      }
      if (!o.svar.flat().every(Number.isInteger) || o.svar.flat().some((x) => Math.abs(x) > 60)) feil.push("svar: " + JSON.stringify(o.svar));
    }
    return feil;
  });
  sjekk(tangentFeil.length === 0, "tangentlikning: 2000 tilfeldige oppgaver, tangenten går gjennom punktet og har stigningstall f′(x₀)", tangentFeil.slice(0, 2).join(" | "));
  // Derivasjonsregler: riktige svar gir «Riktig», en kjent feil gir egen tilbakemelding
  for (const niva of [1, 2, 3, 4, 5, 6]) {
    for (const fro of [2, 9]) {
      await side.goto(BASE + `varierende/derivasjonsregler.html?niva=${niva}&frø=${fro * 19 + niva}`, { waitUntil: "networkidle" });
      const o = await side.evaluate(() => { const o = window.mattelabDerivasjonsregler.gjeldende(); return { svar: o.svar, feil: o.feil.map((f) => f.svar), type: o.type }; });
      const felt = side.locator("#dr-svar input[type=text]");
      const kjent = o.feil.find((f) => f.some((v, j) => v !== o.svar[j]));
      if (kjent) {
        for (let j = 0; j < kjent.length; j++) await felt.nth(j).fill(String(kjent[j]).replace(".", ","));
        await side.click("#dr-svar .fk-sjekk");
        sjekk((await side.textContent("#dr-tilbake")).includes("Nesten"), `derivasjonsregler nivå ${niva} (${o.type}): typisk feil gir egen tilbakemelding`);
      }
      for (let j = 0; j < o.svar.length; j++) await felt.nth(j).fill(String(o.svar[j]).replace(".", ","));
      await side.click("#dr-svar .fk-sjekk");
      const t = await side.textContent("#dr-tilbake");
      sjekk(t.includes("Riktig"), `derivasjonsregler nivå ${niva} (frø ${fro * 19 + niva}, ${o.type}): riktige svar gir «Riktig»`, t.slice(0, 80));
    }
  }
  const regelFeil = await side.evaluate(() => {
    const { lagOppgave } = window.mattelabDerivasjonsregler; const feil = [];
    let s = 11;
    const r = { tall: () => { s = (s * 16807) % 2147483647; return s / 2147483647; } };
    r.heltall = (a, b) => a + Math.floor(r.tall() * (b - a + 1)); r.velg = (l) => l[Math.floor(r.tall() * l.length)];
    const typer = new Set();
    for (let i = 0; i < 3000; i++) {
      const o = lagOppgave(1 + (i % 6), r);
      typer.add(o.type + o.variant);
      const d = o.df(o.svar);
      for (const x of o.punkter) {
        const h = 1e-5, num = (o.f(x + h) - o.f(x - h)) / (2 * h);
        if (!Number.isFinite(num) || Math.abs(num - d(x)) > 1e-4 * (1 + Math.abs(num))) { feil.push(`${o.type}${o.variant} ${o.ftex} x=${x}`); break; }
      }
    }
    if (typer.size !== 15) feil.push(`bare ${typer.size} av 15 oppgavetyper`);
    return feil;
  });
  sjekk(regelFeil.length === 0, "derivasjonsregler: 3000 tilfeldige oppgaver, f′ med fasiten stemmer med numerisk derivert av f", regelFeil.slice(0, 2).join(" | "));
  sjekk(problemer.length === 0, "øvingene: ingen JS-feil", problemer.join(" | "));
  await kontekst.close();
}

// ---------------------------------------------------------------- 15. undervisningsopplegg
console.log("\n15. Undervisningsopplegg: tidsplan, kompetansemål og elevark");
{
  const km = JSON.parse(fs.readFileSync(path.join(ROT, "data", "kompetansemaal.json"), "utf8"));
  const alleMaal = Object.values(km.fag).flatMap((f) => f.maal);
  const opplegg = SIDER.filter((s) => s.startsWith("opplegg/") && !s.endsWith("index.html"));
  sjekk(opplegg.length === 18, "det finnes atten undervisningsopplegg", String(opplegg.length));
  for (const navn of opplegg) {
    const id = navn.split("/").pop().replace(".html", "");
    const { side, kontekst, problemer } = await nySide();
    await side.goto(BASE + navn, { waitUntil: "networkidle" });
    const info = await side.evaluate(() => {
      const deler = Array.from(document.querySelectorAll(".tidsdel"));
      return {
        varighet: Number(document.querySelector(".opplegg-merke span").textContent.replace(/\D/g, "")),
        minutter: deler.map((d) => Number(d.dataset.min)),
        tider: deler.map((d) => d.querySelector(".tidsdel-tid").textContent),
        linje: document.querySelectorAll(".tidslinje li").length,
        maal: Array.from(document.querySelectorAll(".maal-sitat li")).map((l) => l.textContent.replace(/^.*?mål \d+\s*/, "").replace(/^«|»$/g, "")),
        lukket: Array.from(document.querySelectorAll(".tidsdel details, details.fasit")).every((d) => !d.open),
      };
    });
    const sum = info.minutter.reduce((a, b) => a + b, 0);
    sjekk([45, 90, 135].includes(info.varighet) && sum === info.varighet, `${id}: delene er ${sum} minutter, som er varigheten`, `${info.varighet}`);
    sjekk(info.linje === info.minutter.length && info.tider.at(-1).startsWith(`${info.varighet - info.minutter.at(-1)}–${info.varighet} min`), `${id}: tidslinja og klokkeslettene stemmer`, info.tider.join(", "));
    sjekk(info.maal.length > 0 && info.maal.every((m) => alleMaal.includes(m)), `${id}: kompetansemålene er sitert ordrett`, info.maal.filter((m) => !alleMaal.includes(m)).join(" | "));
    sjekk(info.lukket, `${id}: svar og løsningsforslag er lukket fra start`);
    // Elevarket: alle oppgavetitlene og deloppgavene, men ingen fasit
    const pdfUrl = await side.getAttribute(".elevark-lenke a[href$='.pdf']", "href");
    const pdfFil = path.join(RES, `opplegg-${id}.pdf`);
    fs.writeFileSync(pdfFil, await (await side.request.get(new URL(pdfUrl, side.url()).href)).body());
    const pdfTekst = execFileSync("pdftotext", ["-layout", pdfFil, "-"]).toString().replace(/\s+/g, " ");
    const titler = await side.$$eval(".oppgave > h3", (h) => h.map((x) => { const k = x.cloneNode(true); k.querySelectorAll(".katex-mathml, .oppgave-nr").forEach((m) => m.remove()); return k.textContent.trim().split(/\s+/)[0]; }));
    sjekk(titler.every((t) => pdfTekst.includes(t)) && pdfTekst.includes("a)") && pdfTekst.includes("Opplegget ligger på"), `${id}: elevarket har oppgavene med deloppgaver a), b) …`, titler.filter((t) => !pdfTekst.includes(t)).join(", "));
    const fasitbiter = await side.$$eval(".fasit-innhold p", (ps) => ps.map((p) => {
      const k = p.cloneNode(true); k.querySelectorAll(".katex").forEach((m) => m.replaceWith("|"));
      return k.textContent.split("|").map((t) => t.trim()).sort((a, b) => b.length - a.length)[0];
    }).filter((t) => t && t.split(/\s+/).length >= 4));
    const lekket = fasitbiter.filter((b) => pdfTekst.includes(b.replace(/\s+/g, " ")));
    sjekk(lekket.length === 0, `${id}: elevarket inneholder ikke fasit (${fasitbiter.length} biter sjekket)`, lekket.slice(0, 2).join(" | "));
    sjekk(problemer.length === 0, `${id}: ingen JS-feil`, problemer.join(" | "));
    await kontekst.close();
  }
  // Oversikten står i rekkefølgen fra «rekkefolge»
  const { side, kontekst } = await nySide();
  await side.goto(BASE + "opplegg/index.html", { waitUntil: "networkidle" });
  const titler = await side.$$eval(".sim-kort-tittel", (t) => t.map((x) => x.textContent));
  sjekk(titler[0] === "Hva er en funksjon?" && titler[9] === "Repetisjon av funksjoner" && titler[10] === "Fra vekstfart til den deriverte" && titler[11] === "Tangenten og definisjonen av den deriverte" && titler[12] === "Vekstfart, den deriverte og tangenten" && titler[13] === "Kontinuitet og deriverbarhet" && titler[14] === "Derivasjon av polynomer og kjerneregelen" && titler.at(-1) === "Omvendte funksjoner og deriverte", "oversikten over opplegg står i undervisningsrekkefølge, ett fag om gangen", titler.join(" · "));
  sjekk((await side.$$eval(".fag-merke.varighet", (m) => m.length)) === 18, "hvert opplegg viser varigheten på kortet");
  await kontekst.close();
}

// ---------------------------------------------------------------- 16. oppgavegeneratoren
console.log("\n16. Oppgavegeneratoren: oppgavetyper, fasit, lenker og utskrift");
{
  const { side, kontekst, problemer } = await nySide();
  await side.goto(BASE + "oppgavegenerator.html", { waitUntil: "networkidle" });
  // Alle oppgavetypene med tilfeldige innstillinger: felt, formler og fasit
  const kontrakt = await side.evaluate(() => {
    const { TYPER, tilHtml, tegnFigur, sjekk: sjekkSvar } = window.mattelabOppgavegenerator;
    const ut = {};
    // TeX fra derivasjonsreglene til JavaScript, så den ryddige f′ kan regnes ut
    const gruppe = (s, i) => { let d = 0; for (let j = i; j < s.length; j++) { if (s[j] === "{") d++; else if (s[j] === "}" && --d === 0) return [s.slice(i + 1, j), j + 1]; } throw new Error("klamme: " + s); };
    const tilJs = (s) => {
      s = s.replace(/\\left\(/g, "(").replace(/\\right\)/g, ")").replace(/\\ln x/g, "\\ln(x)");
      let o = "", i = 0;
      while (i < s.length) {
        if (s.startsWith("\\dfrac", i)) { const [a, j] = gruppe(s, i + 6); const [b, k] = gruppe(s, j); o += `((${tilJs(a)})/(${tilJs(b)}))`; i = k; }
        else if (s.startsWith("\\sqrt", i)) { const [a, j] = gruppe(s, i + 5); o += `Math.sqrt(${tilJs(a)})`; i = j; }
        else if (s.startsWith("\\ln", i)) { o += "Math.log"; i += 3; }
        else if (s[i] === "^") { if (s[i + 1] === "{") { const [a, j] = gruppe(s, i + 1); o += `**(${tilJs(a)})`; i = j; } else { o += "**" + s[i + 1]; i += 2; } }
        else if (s[i] === "e") { o += "Math.E"; i++; }
        else if (s[i] === " ") i++;
        else { o += s[i]; i++; }
      }
      return o.replace(/(^|\()-/g, "$1-1*").replace(/([0-9x)E])(?=[x(M])/g, "$1*");
    };
    for (const t of TYPER) {
      const feil = [];
      let s = 4242;
      const r = { tall: () => { s = (s * 16807) % 2147483647; return s / 2147483647; } };
      r.heltall = (a, b) => a + Math.floor(r.tall() * (b - a + 1)); r.velg = (l) => l[Math.floor(r.tall() * l.length)];
      for (let n = 0; n < 1500; n++) {
        const innst = {};
        for (const d of t.innstillinger) {
          if (d.type === "flervalg") { const v = d.valg.map((x) => x.verdi).filter(() => r.tall() < 0.5); innst[d.id] = v.length ? v : [r.velg(d.valg).verdi]; }
          else if (d.type === "valg") innst[d.id] = r.velg(d.valg).verdi;
          else innst[d.id] = r.tall() < 0.5;
        }
        const o = t.lag(r, innst);
        const tekster = [o.tekst, o.svar, o.kort || "", ...(o.losning || [])];
        if (typeof o.tekst !== "string" || typeof o.svar !== "string" || !o.tekst || !o.svar) { feil.push("mangler tekst eller svar"); break; }
        const alt = tekster.join(" ");
        // «null» er et norsk ord (nullpunkt), så det sjekkes bare inne i formlene
        const formler = (alt.match(/\$[^$]+\$/g) || []).join(" ");
        if (/undefined|NaN|\[object/.test(alt) || /null/.test(formler)) { feil.push("ugyldig tekst: " + alt.slice(0, 120)); break; }
        if ((alt.match(/\$/g) || []).length % 2) { feil.push("ulikt antall $: " + alt.slice(0, 120)); break; }
        if (n < 300) {
          const html = tekster.map(tilHtml).join("");
          if (html.includes("katex-error")) { feil.push("KaTeX-feil: " + alt.slice(0, 160)); break; }
        }
        const k = t.kontroller(o);
        if (k.length) { feil.push(k[0] + " " + JSON.stringify(innst)); break; }
        if (o.figur) {
          const svg = tegnFigur(o.figur);
          if (!o.figur.beskrivelse || !svg.startsWith("<svg") || /NaN|undefined/.test(svg) || !svg.includes('role="img"')) { feil.push("figuren er ugyldig eller mangler beskrivelse"); break; }
        }
        if (t.fasit) {
          // Fasiten godtar sitt eget svar
          const f = t.fasit(o);
          if (f && !f.ingen && f.tekst != null && !sjekkSvar(f, f.tekst).riktig) { feil.push(`fasiten godtar ikke «${f.tekst}»`); break; }
        }
        if (o.data?.dftex) {
          const fd = new Function("x", "return " + tilJs(o.data.dftex)), d = o.data.df(o.data.svar);
          if (o.data.punkter.some((x) => !(Math.abs(fd(x) - d(x)) <= 1e-9 * (1 + Math.abs(d(x)))))) { feil.push(`ryddig f′ stemmer ikke: ${o.data.ftex} → ${o.data.dftex}`); break; }
        }
      }
      ut[t.id] = feil;
    }
    return ut;
  });
  sjekk(Object.keys(kontrakt).length === 58, "oppgavegenerator: 58 oppgavetyper (50 og 8 i Klar for 1T)", Object.keys(kontrakt).join(", "));
  for (const [id, f] of Object.entries(kontrakt)) {
    sjekk(f.length === 0, `oppgavegenerator: ${id}, 1500 oppgaver med tilfeldige innstillinger: tekst, formler og fasit stemmer`, f.join(" | "));
  }
  // Steg 1: fagfilteret viser temaene som rammer med avkrysning
  await side.selectOption("#fagvalg", "R1");
  const r1tema = await side.$$eval("#gen-temaer [data-tema]", (l) => l.map((x) => x.firstChild.textContent.trim()));
  sjekk(r1tema.includes("Vektorer") && r1tema.includes("Grenseverdier og kontinuitet") && !r1tema.includes("Trigonometri"), "oppgavegenerator: R1 viser temaene i R1", r1tema.join(", "));
  await side.selectOption("#fagvalg", "1T");
  sjekk(await side.locator('[data-type="vektorer"]').count() === 0 && await side.locator('[data-type="grafer"]').count() === 1, "oppgavegenerator: 1T skjuler R1-typene");
  await velgType(side, "derivasjonsregler");
  const regler1T = await side.evaluate(() => window.mattelabOppgavegenerator.oppsett().blokker[0].innst.regler);
  sjekk(JSON.stringify(regler1T) === '["polynom"]', "oppgavegenerator: derivasjonsregler lagt til for 1T har bare polynomer", JSON.stringify(regler1T));
  await side.selectOption("#fagvalg", "");
  sjekk(await side.isChecked('[data-type="derivasjonsregler"]'), "oppgavegenerator: avkrysningen står når faget byttes");
  await velgType(side, "tangentlikning");
  await velgType(side, "fullfor-kvadratet");
  await side.waitForTimeout(100);
  // Steg 2: settet med fasit under hver oppgave
  sjekk((await side.textContent("#gen-status")).includes("14 oppgaver") && await side.locator(".gen-blokk").count() === 3, "oppgavegenerator: 6 + 4 + 4 oppgaver i 3 blokker", await side.textContent("#gen-status"));
  await side.waitForTimeout(100);
  const utenSvar = await side.locator("#gen-ark .ark-svar").count();
  await side.locator("#gen-vis-svar").check();
  await side.waitForTimeout(150);
  sjekk(utenSvar === 0 && await side.locator("#gen-ark .ark-svar").count() === 14, "oppgavegenerator: «Vis svarene her» viser svaret under hver av de 14 oppgavene");
  await side.emulateMedia({ media: "print" });
  sjekk(await side.locator("#gen-ark .ark-svar").first().isHidden(), "oppgavegenerator: svarene under oppgavene kommer ikke med på utskriften");
  await side.emulateMedia({ media: "screen" });
  await side.locator("#gen-vis-svar").uncheck();
  await side.waitForTimeout(150);
  sjekk(await side.locator("#gen-ark .ark-arbeidsark > .ark-oppgaver > .ark-oppgave").count() === 9, "oppgavegenerator: arket har de samme 9 oppgavene");
  sjekk(await side.locator("#gen-ark .ark-fasitliste > li").count() === 9, "oppgavegenerator: fasiten har 9 oppgaver");
  sjekk(await side.locator(".katex-error").count() === 0, "oppgavegenerator: ingen feil i formlene");
  // Tilpass: antall og nivå
  await side.locator(".gen-blokk").nth(1).locator(".gen-tilpass > summary").click();
  sjekk(await side.locator(".gen-blokk").nth(1).locator("details.gen-tilpass").evaluate((d) => d.open), "oppgavegenerator: «Tilpass» kan åpnes");
  await side.locator(".gen-blokk").nth(1).locator('input[type=number]').fill("2");
  await side.locator(".gen-blokk").nth(1).getByLabel("Finn punktet med gitt stigningstall").check();
  await side.waitForTimeout(100);
  sjekk((await side.textContent("#gen-status")).includes("12 oppgaver"), "oppgavegenerator: antall kan endres", await side.textContent("#gen-status"));
  // Lenken gir det samme settet
  const url = side.url(), ark = await side.innerHTML("#gen-ark");
  sjekk(url.includes("h="), "oppgavegenerator: oppsettet står i adressen");
  const { side: s2, kontekst: k2 } = await nySide();
  await s2.goto(url, { waitUntil: "networkidle" });
  sjekk(await s2.innerHTML("#gen-ark") === ark, "oppgavegenerator: samme lenke gir nøyaktig det samme arket i en ny nettleser");
  await k2.close();
  // Nye tall, flytting og fjerning
  await side.locator(".gen-blokk").nth(0).getByRole("button", { name: /Nye tall/ }).click();
  await side.waitForTimeout(100);
  sjekk(await side.innerHTML("#gen-ark") !== ark, "oppgavegenerator: «Nye tall» gir nye oppgaver");
  await side.locator(".gen-blokk").nth(0).locator(".gen-tilpass > summary").click();
  await side.locator(".gen-blokk").nth(0).getByRole("button", { name: /Flytt .* ned/ }).click();
  const rekke = await side.evaluate(() => window.mattelabOppgavegenerator.oppsett().blokker.map((b) => b.type).join(","));
  sjekk(rekke === "tangentlikning,derivasjonsregler,fullfor-kvadratet", "oppgavegenerator: blokker kan flyttes", rekke);
  sjekk(/Flytt .* ned/.test(await side.evaluate(() => document.activeElement.getAttribute("aria-label"))), "oppgavegenerator: fokus følger blokken som ble flyttet");
  await side.locator(".gen-blokk").nth(0).getByRole("button", { name: /Flere oppgaver/ }).click();
  await side.waitForTimeout(100);
  sjekk((await side.textContent("#gen-status")).includes("13 oppgaver"), "oppgavegenerator: pluss-knappen gir én oppgave til", await side.textContent("#gen-status"));
  await side.locator(".gen-blokk").nth(2).getByRole("button", { name: /Fjern/ }).click();
  sjekk(await side.locator(".gen-blokk").count() === 2 && !(await side.isChecked('[data-type="fullfor-kvadratet"]')), "oppgavegenerator: blokker kan fjernes, og avkrysningen i steg 1 forsvinner");
  // Steg 3: fasit av og på, løsningsforslag og varianter
  const velg = (etikett, valg) => side.locator("#gen-visning-valg .gen-felt", { hasText: etikett }).locator("select").selectOption({ label: valg });
  await velg("Fasit", "Ingen fasit");
  await side.waitForTimeout(100);
  sjekk(await side.locator("#gen-ark .ark-fasit").count() === 0 && await side.isDisabled("#gen-skriv-fasit"), "oppgavegenerator: fasiten kan slås av");
  await velg("Fasit", "Løsningsforslag bak i heftet");
  await side.waitForTimeout(100);
  sjekk((await side.textContent("#gen-ark .ark-fasit")).includes("Løsningsforslag") && (await side.textContent("#gen-skriv-fasit")) === "Skriv ut løsningsforslaget", "oppgavegenerator: løsningsforslag bak i heftet, og knappen sier «Skriv ut løsningsforslaget»");
  await velg("Varianter", "2 (A og B)");
  await side.waitForTimeout(100);
  const varianter = await side.$$eval("#gen-ark .ark-arbeidsark", (l) => l.map((x) => x.querySelector(".ark-oppgaver").innerHTML));
  sjekk(varianter.length === 2 && varianter[0] !== varianter[1] && await side.locator("#gen-ark .ark-fasit").count() === 2, "oppgavegenerator: variant A og B med ulike tall og hver sin fasit");
  sjekk((await side.textContent("#gen-ark .ark-arbeidsark .ark-tittel")).includes("Variant A"), "oppgavegenerator: variantene er merket");
  await velg("Varianter", "1");
  // Sprintark: fem ark med nye tall, svarlinjer og rute for antall riktige
  await velgArk(side, "Sprintark");
  await side.waitForTimeout(100);
  await side.selectOption("#gen-visning-valg select >> nth=0", { label: "5 (en uke)" });
  await side.waitForTimeout(150);
  const sprintark = await side.$$eval("#gen-ark .ark-sprint", (l) => l.map((x) => x.querySelector(".sprint-liste").innerHTML));
  sjekk(sprintark.length === 5 && new Set(sprintark).size === 5, "oppgavegenerator: 5 sprintark med ulike tall", String(sprintark.length));
  sjekk((await side.textContent("#gen-ark .sprint-poeng")).includes("av"), "oppgavegenerator: sprintarket har rute for antall riktige");
  sjekk(await side.locator("#gen-ark .sprint-svar").count() === await side.locator("#gen-ark .sprint-fasit li").count(), "oppgavegenerator: én svarlinje og ett fasitsvar per sprintoppgave");
  // Exit-lapper med ulike tall
  await velgArk(side, "Exit-lapper");
  await side.waitForTimeout(100);
  const lapper = await side.$$eval("#gen-ark .lapp", (l) => l.map((x) => x.querySelector(".ark-oppgaver").innerHTML));
  sjekk(lapper.length === 4 && new Set(lapper).size === 4, "oppgavegenerator: 4 exit-lapper med ulike tall", String(lapper.length));
  sjekk(await side.locator("#gen-ark .lapp-fasit").count() === 4, "oppgavegenerator: fasit for hver lapp");
  sjekk((await side.textContent("#gen-skriv-fasit")) === "Skriv ut fasiten", "oppgavegenerator: knappen heter «Skriv ut fasiten» også etter at arket er tegnet på nytt", await side.textContent("#gen-skriv-fasit"));
  // Utskrift: bare arket, uten blank første side. Oppgaver og fasit hver for seg.
  await velgArk(side, "Arbeidsark");
  await side.waitForTimeout(100);
  await side.emulateMedia({ media: "print" });
  const synlig = await side.evaluate(() => ({
    velg: getComputedStyle(document.querySelector(".gen-panel")).display,
    topp: getComputedStyle(document.querySelector(".topp")).display,
    h1: getComputedStyle(document.querySelector("main h1")).display,
    ark: getComputedStyle(document.querySelector("#gen-ark")).display,
    forst: document.querySelector("#gen-ark").getBoundingClientRect().top,
  }));
  sjekk(synlig.velg === "none" && synlig.topp === "none" && synlig.h1 === "none" && synlig.ark !== "none", "oppgavegenerator: utskrift viser bare arket", JSON.stringify(synlig));
  const tellArk = () => side.evaluate(() => [...document.querySelectorAll("#gen-ark > .ark")].filter((a) => getComputedStyle(a).display !== "none").map((a) => a.classList.contains("ark-fasit") ? "F" : "O").join(""));
  await side.evaluate(() => { document.body.dataset.skriv = "oppgaver"; });
  sjekk(await tellArk() === "O", "oppgavegenerator: «Skriv ut oppgavene» skriver bare ut oppgavene", await tellArk());
  const pdf = await side.pdf({ preferCSSPageSize: true });
  sjekk(pdf.length > 10000, "oppgavegenerator: kan lages som PDF", `${pdf.length} byte`);
  await side.evaluate(() => { document.body.dataset.skriv = "fasit"; });
  sjekk(await tellArk() === "F", "oppgavegenerator: «Skriv ut fasiten» skriver bare ut fasiten", await tellArk());
  const pdfFasit = await side.pdf({ preferCSSPageSize: true });
  const sider = (b) => (b.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
  sjekk(sider(pdfFasit) === 1, "oppgavegenerator: fasiten alene blir én side, uten blank side foran", `${sider(pdfFasit)} sider`);
  await side.evaluate(() => { delete document.body.dataset.skriv; });
  await side.emulateMedia({ media: "screen" });
  sjekk(problemer.length === 0, "oppgavegenerator: ingen JS-feil", problemer.join(" | "));
  await kontekst.close();
  // Tarsia og loop-kort: oppgaver og svar passer sammen, alle svarene er ulike, og ingen oppgaver har figur
  {
    const { side: t, kontekst: kt, problemer: pt } = await nySide();
    await t.goto(BASE + "oppgavegenerator.html", { waitUntil: "networkidle" });
    const r = await t.evaluate(async () => {
      const { lagTarsia, lagLoop, kortSvar, svarNokler } = await import(new URL("statisk/js/oppgavegenerator/spill.js", location.href).href);
      const { TYPER, standardInnst } = await import(new URL("statisk/js/oppgavegenerator/hefte.js", location.href).href);
      const feil = [];
      // Kortsvaret gjentar ikke oppgaven
      const ks = (svar) => kortSvar({ svar });
      const ventet = [
        ["$\\ln \\dfrac{1}{e^{3}} = -3$", "$-3$"], ["$\\lim_{x \\to 2} \\dfrac{x^2 - 4}{x - 2} = \\lim_{x \\to 2} (x + 2) = 4$", "$4$"],
        ["$x = -5 \\lor x = 0$", "$x = -5 \\lor x = 0$"], ["$x = -3,\\ y = 1$", "$x = -3,\\ y = 1$"], ["$f'(x) = 6x - 2$", "$f'(x) = 6x - 2$"],
        ["$f'(-3) = -31$", "$-31$"], ["$|\\overrightarrow{AB}| = \\sqrt{106} \\approx 10{,}30$", "$\\sqrt{106} \\approx 10{,}30$"],
        ["$c \\approx 11{,}6$", "$c \\approx 11{,}6$"], ["$\\sin 45^\\circ = \\frac{\\sqrt{2}}{2}$", "$\\frac{\\sqrt{2}}{2}$"], ["Ingen løsning", "Ingen løsning"],
      ];
      for (const [inn, ut] of ventet) if (ks(inn) !== ut) feil.push(`kortSvar(${inn}) = ${ks(inn)}, ventet ${ut}`);
      // Mange tilfeldige sett med alle typene i hvert fag
      let tarsiaer = 0, looper = 0;
      for (const fag of ["1T", "R1"]) {
        const typer = TYPER.filter((t) => t.fag.includes(fag));
        for (let k = 0; k < 15; k++) {
          const valgte = typer.filter((_, i) => (i * 7 + k * 3) % 4 === 0);
          const oppsett = { blokker: valgte.map((t, i) => ({ type: t.id, innst: standardInnst(t, fag), antall: 4, samlet: false, fro: 1000 * k + i + 1 })) };
          for (const storrelse of [3, 4]) {
            const ta = lagTarsia(oppsett, { storrelse, villspor: k % 2 === 0, sett: 1 }, 0);
            if (ta.mangler) continue;
            tarsiaer++;
            // Hver indre kant har én oppgave og svaret på den samme oppgaven, på hver sin brikke
            const kanter = new Map();
            ta.brikker.forEach((b, i) => b.kanter.forEach((kant, e) => { if (kant && kant.rolle !== "villspor") kanter.set(kant.oppgave, [...(kanter.get(kant.oppgave) || []), { i, kant }]); }));
            if (kanter.size !== ta.indre.length) feil.push(`tarsia ${fag}: ${kanter.size} par, ventet ${ta.indre.length}`);
            for (const [nr, l] of kanter) {
              const roller = l.map((x) => x.kant.rolle).sort().join(",");
              if (l.length !== 2 || roller !== "oppgave,svar" || l[0].i === l[1].i) feil.push(`tarsia ${fag}: oppgave ${nr} har ${roller}`);
            }
            // Ingen figurer, og ingen like svar
            const svar = ta.oppgaver.map(({ o, typeDef }) => svarNokler(o, typeDef)).flat();
            if (new Set(svar).size !== svar.length) feil.push(`tarsia ${fag}: like svar`);
            if (ta.oppgaver.some(({ o }) => o.figur)) feil.push(`tarsia ${fag}: oppgave med figur`);
            // Klippearket har de samme brikkene, bare dreid og stokket
            const ring = (k, rot) => [0, 1, 2].map((e) => (k[(e + rot) % 3] || {}).tekst || "").join("|");
            const fasit = new Set(ta.brikker.map((b) => [0, 1, 2].map((r) => ring(b.kanter, r)).sort()[0]));
            const klippet = new Set(ta.blandet.map((b) => [0, 1, 2].map((r) => ring(b.kanter, (b.rot + r) % 3)).sort()[0]));
            if ([...fasit].some((x) => !klippet.has(x)) || ta.blandet.length !== ta.brikker.length) feil.push(`tarsia ${fag}: klippearket har andre brikker enn fasiten`);
          }
          const l = lagLoop(oppsett, { kort: 24, sett: 1 }, 0);
          if (!l.kort.length) continue;
          looper++;
          const n = l.kort.length;
          // Kortene danner én ring: svaret på oppgaven på kort i står på kort i + 1
          l.kort.forEach((kort, i) => { if (kort.svar !== kortSvar(l.oppgaver[(i + n - 1) % n].o)) feil.push(`loop ${fag}: kort ${kort.nr} har feil svar`); });
          if (new Set(l.kort.map((k) => k.nr)).size !== n || Math.max(...l.kort.map((k) => k.nr)) !== n) feil.push(`loop ${fag}: kortnumrene er ikke 1–${n}`);
          const svar = l.oppgaver.map(({ o, typeDef }) => svarNokler(o, typeDef)).flat();
          if (new Set(svar).size !== svar.length) feil.push(`loop ${fag}: like svar`);
          if (new Set(l.kort.map((k) => k.svar)).size !== n) feil.push(`loop ${fag}: to kort har samme svar`);
          if (l.oppgaver.some(({ o }) => o.figur)) feil.push(`loop ${fag}: oppgave med figur`);
        }
      }
      return { feil: feil.slice(0, 8), tarsiaer, looper };
    });
    sjekk(r.feil.length === 0 && r.tarsiaer >= 40 && r.looper >= 20, `tarsia og loop: ${r.tarsiaer} tarsiaer og ${r.looper} looper der hver oppgave ligger inntil svaret sitt, alle svarene er ulike og ingen oppgaver har figur`, r.feil.join(" | "));
    // Visningene på siden: brikker, kort, fasit og varsel om typer som ikke passer
    await t.goto(BASE + "aktivitet.html", { waitUntil: "networkidle" });
    await velgArk(t, "Tarsia");
    await leggTilTyper(t, ["kvadratsetningene", "faktorisering", "lineaere-likninger", "potensregler"]);
    await t.waitForTimeout(150);
    sjekk(await t.locator("#akt-ark .ark-tarsia .ta-nr").count() === 9 && await t.locator("#akt-ark .ark-fasit .ta-nr").count() === 9, "tarsia: 9 brikker på klippearket og 9 i fasiten");
    sjekk(await t.locator("#akt-ark .ark-tarsia .ta-kant").count() === 18 && await t.locator("#akt-ark .ta-par li").count() === 9, "tarsia: 9 oppgaver og 9 svar på brikkene, og 9 par i fasiten");
    sjekk(await t.locator('#akt-innhold [data-type="funksjonsgraf"]').count() === 0 && !(await t.evaluate(() => window.mattelabAktivitet.passer("tarsia", "funksjonsgraf"))), "tarsia: oppgavetyper med figur, som «Les av grafen», står ikke i lista");
    await t.selectOption("#akt-visning-valg select >> nth=0", { label: "16 brikker (18 oppgaver)" });
    await t.getByLabel("Villspor på yttersidene").check();
    await t.waitForTimeout(150);
    sjekk(await t.locator("#akt-ark .ark-tarsia .ta-kant").count() === 48, "tarsia: 16 brikker med villspor har tekst på alle 48 kantene", String(await t.locator("#akt-ark .ark-tarsia .ta-kant").count()));
    sjekk(await t.locator(".katex-error").count() === 0, "tarsia: ingen feil i formlene");
    // Brikkene får plass: ingen kanttekst stikker utenfor trekanten sin
    const utenfor = await t.evaluate(() => {
      let n = 0;
      for (const ta of document.querySelectorAll("#akt-ark .ark-tarsia .ta")) {
        const boks = ta.getBoundingClientRect();
        for (const k of ta.querySelectorAll(".ta-kant > div")) { const b = k.getBoundingClientRect(); if (b.left < boks.left - 2 || b.right > boks.right + 2 || b.top < boks.top - 2 || b.bottom > boks.bottom + 2) n++; }
      }
      return n;
    });
    sjekk(utenfor === 0, "tarsia: ingen tekst stikker ut av arket", `${utenfor} tekster utenfor`);
    await velgArk(t, "Loop-kort");
    await t.waitForTimeout(150);
    sjekk(await t.locator("#akt-ark .loop-kort").count() === 24 && await t.locator("#akt-ark .loop-fasit li").count() === 24, "loop: 24 kort og 24 linjer i fasiten");
    await t.evaluate(() => { document.body.dataset.skriv = "oppgaver"; });
    await t.emulateMedia({ media: "print" });
    const pdfLoop = await t.pdf({ preferCSSPageSize: true });
    const siderLoop = (pdfLoop.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
    sjekk(siderLoop === 3, "loop: 24 kort blir 3 sider med 8 kort på hver", `${siderLoop} sider`);
    await t.emulateMedia({ media: "screen" });
    await t.setViewportSize({ width: 360, height: 800 });
    await t.evaluate(() => { delete document.body.dataset.skriv; });
    await velgArk(t, "Tarsia");
    await t.waitForTimeout(150);
    sjekk(await t.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "tarsia og loop: ingen sideveis rulling på 360 px");
    sjekk(pt.length === 0, "tarsia og loop: ingen JS-feil", pt.join(" | "));
    await kt.close();
  }
  // Domino, memory, bingo, skattejakt og repetisjonsstart: oppbyggingen stemmer for mange tilfeldige sett
  {
    const { side: a, kontekst: ka, problemer: pa } = await nySide();
    await a.goto(BASE + "oppgavegenerator.html", { waitUntil: "networkidle" });
    const r = await a.evaluate(async () => {
      const { lagDomino, lagMemory, lagBingo, lagSkattejakt, lagStart, kortSvar, svarNokler } = await import(new URL("statisk/js/oppgavegenerator/spill.js", location.href).href);
      const { TYPER, standardInnst } = await import(new URL("statisk/js/oppgavegenerator/hefte.js", location.href).href);
      const feil = [], antall = { domino: 0, memory: 0, bingo: 0, skattejakt: 0, start: 0 };
      const ulike = (l) => { const n = l.flatMap(({ o, typeDef }) => svarNokler(o, typeDef)); return new Set(n).size === n.length; };
      const er1n = (l, n) => l.length === n && new Set(l).size === n && Math.min(...l) === 1 && Math.max(...l) === n;
      for (const fag of ["1T", "R1"]) {
        const typer = TYPER.filter((t) => t.fag.includes(fag));
        for (let k = 0; k < 12; k++) {
          const valgte = typer.filter((_, i) => (i * 5 + k * 3) % 3 === 0);
          const oppsett = { blokker: valgte.map((t, i) => ({ type: t.id, innst: standardInnst(t, fag), antall: 4, samlet: false, fro: 3000 * k + i + 7 })) };
          // Domino: én kjede fra START til SLUTT
          const d = lagDomino(oppsett, { oppgaver: 16, sett: 1 }, 0);
          if (d.brikker.length) {
            antall.domino++;
            const n = d.oppgaver.length;
            if (d.brikker.length !== n + 1 || d.brikker[0].venstre !== null || d.brikker[n].hoyre !== null) feil.push(`domino ${fag}: START og SLUTT mangler`);
            d.brikker.slice(1).forEach((b, i) => { if (b.venstre !== kortSvar(d.oppgaver[i].o)) feil.push(`domino ${fag}: brikke ${b.nr} har feil svar`); });
            if (!er1n(d.brikker.map((b) => b.nr), n + 1)) feil.push(`domino ${fag}: numrene er ikke 1–${n + 1}`);
            if (!ulike(d.oppgaver) || d.oppgaver.some(({ o }) => o.figur)) feil.push(`domino ${fag}: like svar eller figur`);
          }
          // Memory: hvert par har ett oppgavekort og ett svarkort
          const m = lagMemory(oppsett, { par: 12, sett: 1 }, 0);
          if (m.kort.length) {
            antall.memory++;
            for (let i = 0; i < m.oppgaver.length; i++) {
              const par = m.kort.filter((x) => x.par === i).map((x) => x.type).sort().join(",");
              if (par !== "oppgave,svar") feil.push(`memory ${fag}: par ${i} har ${par}`);
            }
            if (m.kort.length !== 2 * m.oppgaver.length || !ulike(m.oppgaver)) feil.push(`memory ${fag}: feil antall kort eller like svar`);
          }
          // Bingo: ulike brett, ingen svar to ganger på samme brett, og alle svarene er ulike
          for (const storrelse of [3, 4, 5]) {
            const b = lagBingo(oppsett, { storrelse, brett: 30 });
            if (!b.brett.length) continue;
            antall.bingo++;
            const ruter = { 3: 9, 4: 16, 5: 24 }[storrelse];
            if (b.brett.length !== 30 || b.brett.some((l) => l.length !== ruter || new Set(l).size !== ruter || l.some((j) => j < 0 || j >= b.oppgaver.length))) feil.push(`bingo ${fag} ${storrelse}: feil på et brett`);
            if (new Set(b.brett.map((l) => [...l].sort((x, y) => x - y).join())).size < 29) feil.push(`bingo ${fag} ${storrelse}: like brett`);
            if (!ulike(b.oppgaver) || b.oppgaver.some(({ o }) => synlig(kortSvar(o)) > 18)) feil.push(`bingo ${fag} ${storrelse}: like eller lange svar`);
          }
          // Skattejakt: postene danner en ring, og bokstavene er ulike
          const sj = lagSkattejakt(oppsett, { poster: 12, perSide: 1 });
          if (sj.poster.length) {
            antall.skattejakt++;
            const n = sj.poster.length;
            sj.poster.forEach((p, i) => { if (p.svar !== kortSvar(sj.oppgaver[(i + n - 1) % n].o)) feil.push(`skattejakt ${fag}: post ${p.navn} har feil svar`); });
            if (new Set(sj.poster.map((p) => p.navn)).size !== n || !ulike(sj.oppgaver)) feil.push(`skattejakt ${fag}: like bokstaver eller svar`);
          }
          // Repetisjonsstart: rute k på dag d kommer fra blokk (d · ruter + k) mod antall blokker
          const st = lagStart(oppsett, { dager: 5, ruter: 4 });
          antall.start++;
          st.forEach((dag, d) => dag.forEach((x, k) => { if (x.typeDef.id !== oppsett.blokker[(d * 4 + k) % oppsett.blokker.length].type) feil.push(`start ${fag}: dag ${d + 1} rute ${k + 1}`); }));
          if (st.length !== 5 || JSON.stringify(st[0].map((x) => x.o.tekst)) === JSON.stringify(st[1].map((x) => x.o.tekst))) feil.push(`start ${fag}: samme oppgaver to dager`);
        }
      }
      function synlig(t) { return String(t).replace(/\$[^$]*\$/g, (m) => "x".repeat(Math.round(m.length / 2))).length; }
      return { feil: feil.slice(0, 8), antall };
    });
    sjekk(r.feil.length === 0 && Object.values(r.antall).every((n) => n >= 10), `domino, memory, bingo, skattejakt og repetisjonsstart: kjeder, par, brett og ringer stemmer for mange tilfeldige sett (${JSON.stringify(r.antall)})`, r.feil.join(" | "));
    // Generatoren har bare arkene. Spillene og aktivitetene står på aktivitetssiden.
    sjekk(JSON.stringify(await a.$$eval(".gen-arkkort input", (l) => l.map((g) => g.value))) === '["arbeidsark","lapper","sprint","flervalg","finnfeilen","kartlegging"]', "oppgavegenerator: steg 3 har arkene: arbeidsark, exit-lapper, sprintark, flervalg, finn feilen og kartlegging");
    sjekk(await a.locator('.gen-arkkort input[value="arbeidsark"]').isChecked() && (await a.textContent("#gen-valgt-navn")) === "Arbeidsark", "oppgavegenerator: det valgte kortet er avkrysset, og navnet står over innstillingene");
    await a.goto(BASE + "aktivitet.html", { waitUntil: "networkidle" });
    sjekk(JSON.stringify(await a.$$eval('input[name="akt-aktivitet"]', (l) => l.map((g) => g.value))) === '["tarsia","domino","memory","representasjoner","loop","bingo","skattejakt","start"]', "aktivitet: åtte aktiviteter, brikker og kort først og hele klassen til slutt");
    await velgArk(a, "Repetisjonsstart");
    await leggTilTyper(a, ["kvadratsetningene", "faktorisering", "lineaere-likninger", "andregradslikninger", "grafer"]);
    const tell = async (visning, velger) => { await velgArk(a, visning); await a.waitForTimeout(150); return a.locator(`#akt-ark ${velger}`).count(); };
    sjekk(await tell("Domino", ".dom-brikke") === 13 && await a.locator("#akt-ark .dom-fasit li").count() === 13, "domino: 12 oppgaver gir 13 brikker, og fasiten har alle i rekkefølge");
    sjekk(await a.isHidden("#akt-tavle"), "domino: ingen «Vis på tavla»");
    sjekk(await tell("Memory", ".mem-kort") === 20 && await a.locator("#akt-ark .mem-oppgave").count() === 10, "memory: 10 par gir 10 oppgavekort og 10 svarkort");
    sjekk(await tell("Bingo", ".bingo-brett") === 30 && await a.locator("#akt-ark .bingo-brett").first().locator(".bingo-rute").count() === 16, "bingo: 30 brett med 4 × 4 ruter");
    sjekk(await a.isVisible("#akt-tavle") && (await a.getAttribute("#akt-tavle", "href")).includes("oppgavetavle.html?h="), "bingo: «Vis på tavla» lenker til tavlesiden med settet");
    const bingoLenke = await a.getAttribute("#akt-tavle", "href");
    sjekk(await tell("Skattejakt", ".post") === 10 && await a.locator("#akt-ark .svarark tbody tr").count() === 10, "skattejakt: 10 poster og svarark med 10 linjer");
    sjekk(await tell("Repetisjonsstart", ".ark-start") === 5 && await a.locator("#akt-ark .ark-start").first().locator(".start-rute").count() === 4, "repetisjonsstart: 5 dager med 4 oppgaver");
    const startLenke = await a.getAttribute("#akt-tavle", "href");
    sjekk(await a.locator(".katex-error").count() === 0, "nye aktiviteter: ingen feil i formlene");
    // Utskrift: bare elevarkene, riktig antall sider
    const sider = async (visning) => {
      await velgArk(a, visning); await a.waitForTimeout(150);
      await a.evaluate(() => { document.body.dataset.skriv = "oppgaver"; });
      await a.emulateMedia({ media: "print" });
      const pdf = await a.pdf({ preferCSSPageSize: true });
      await a.emulateMedia({ media: "screen" });
      return (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
    };
    sjekk(await sider("Domino") === 1, "domino: 13 brikker får plass på ett ark");
    sjekk(await sider("Memory") === 1, "memory: 20 kort får plass på ett ark");
    sjekk(await sider("Skattejakt") === 11, "skattejakt: 10 poster på hvert sitt ark, og svararket");
    sjekk(await sider("Repetisjonsstart") === 5, "repetisjonsstart: én side per dag");
    await a.evaluate(() => { delete document.body.dataset.skriv; });
    // Tavlesiden
    const tv = await ka.newPage();
    tv.on("pageerror", (e) => pa.push("tavle: " + e.message));
    await tv.goto(new URL(startLenke, BASE + "oppgavegenerator.html").href, { waitUntil: "networkidle" });
    sjekk((await tv.textContent(".tavle-teller")) === "Dag 1 av 5" && await tv.locator(".tavle-kort:not([hidden]) .tavle-sporsmal .start-rute").count() === 4, "tavla: repetisjonsstarten vises én dag om gangen med fire oppgaver", await tv.textContent(".tavle-teller"));
    await tv.keyboard.press("ArrowRight");
    sjekk((await tv.textContent(".tavle-teller")) === "Dag 2 av 5", "tavla: piltasten går til neste dag");
    await tv.locator(".tavle-kort:not([hidden]) .tavle-svar > summary").click();
    sjekk(await tv.locator(".tavle-kort:not([hidden]) .tavle-svar .start-svar").count() === 4, "tavla: «Vis svar» viser de fire svarene");
    await tv.goto(new URL(bingoLenke, BASE + "oppgavegenerator.html").href, { waitUntil: "networkidle" });
    sjekk((await tv.textContent(".tavle-teller")) === "Spørsmål 1 av 24" && (await tv.textContent("h1")) === "Bingo", "tavla: bingo viser 24 oppgaver én og én", await tv.textContent(".tavle-teller"));
    await tv.goto(BASE + "oppgavetavle.html", { waitUntil: "networkidle" });
    sjekk(await tv.isHidden("#ot") && (await tv.textContent("#ot-intro")).includes("Vis på tavla"), "tavla: uten sett forklarer siden hvordan den brukes");
    await tv.setViewportSize({ width: 360, height: 800 });
    await tv.goto(new URL(startLenke, BASE + "oppgavegenerator.html").href, { waitUntil: "networkidle" });
    sjekk(await tv.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "tavla: ingen sideveis rulling på 360 px");
    await a.setViewportSize({ width: 360, height: 800 });
    for (const v of ["Domino", "Memory", "Bingo", "Skattejakt"]) { await velgArk(a, v); await a.waitForTimeout(100); }
    sjekk(await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "nye aktiviteter: ingen sideveis rulling på 360 px");
    sjekk(pa.length === 0, "nye aktiviteter og tavla: ingen JS-feil", pa.join(" | "));
    await ka.close();
  }
  // Typiske feil, flervalg, finn feilen, fire representasjoner, gi et eksempel og hvilken passer ikke inn
  {
    const { side: d, kontekst: kd, problemer: pd } = await nySide();
    await d.goto(BASE + "oppgavegenerator.html", { waitUntil: "networkidle" });
    const r = await d.evaluate(async () => {
      const url = (f) => new URL(f, location.href).href;
      const { feilsvar, lagFlervalg, lagFinnFeilen } = await import(url("statisk/js/oppgavegenerator/diagnose.js"));
      const { lagRepresentasjoner } = await import(url("statisk/js/oppgavegenerator/representasjoner.js"));
      const { svarNokler, kortSvar } = await import(url("statisk/js/oppgavegenerator/spill.js"));
      const { TYPER, standardInnst } = await import(url("statisk/js/oppgavegenerator/hefte.js"));
      const { tilHtml } = await import(url("statisk/js/oppgavegenerator/tekst.js"));
      const { sjekk } = await import(url("statisk/js/sprint/retting.js"));
      const { tolk, regn } = await import(url("statisk/js/sprint/uttrykk.js"));
      const { lagTilfeldigFra } = await import(url("statisk/js/tilfeldig.js"));
      const feil = [], tall = {};
      // Typiske feil: aldri likt det riktige svaret, med forklaring og utregning, og gyldig TeX
      for (const t of TYPER.filter((x) => x.feil)) {
        const def = t.innstillinger.find((x) => x.type === "flervalg");
        let med2 = 0, n = 0;
        for (const v of def.valg) {
          for (let i = 0; i < 150; i++) {
            const o = t.lag(lagTilfeldigFra(i * 7919 + v.verdi.length), { ...standardInnst(t), [def.id]: [v.verdi] });
            const fs = feilsvar(o, t), rett = new Set([...svarNokler(o, t), kortSvar(o).replace(/\s|\\[,;!]|\\quad/g, "")]);
            // Andelen regnes blant oppgavene som har typiske feil (noen varianter har ingen ennå)
            if (fs.length) n++;
            if (fs.length >= 2) med2++;
            for (const f of fs) {
              const alt = [f.svar, f.hva, ...f.steg].join(" ");
              if (rett.has(f.nokkel) || !f.hva || !f.steg.length || /undefined|NaN|\[object/.test(alt) || (alt.match(/\$/g) || []).length % 2) { feil.push(`${t.id}/${v.verdi}: ugyldig feilsvar ${f.svar}`); break; }
              if (i < 40 && tilHtml(alt).includes("katex-error")) { feil.push(`${t.id}/${v.verdi}: KaTeX-feil i ${alt.slice(0, 80)}`); break; }
            }
          }
        }
        tall[t.id] = Math.round((100 * med2) / n);
      }
      // Flervalg og finn feilen: ett riktig alternativ, og feilsvaret i elevløsningen er et ekte feilsvar
      const typer = ["kvadratsetningene", "faktorisering", "lineaere-likninger", "andregradslikninger", "potensregler", "vekstfart", "derivasjonsregler", "vektorer"];
      for (let k = 0; k < 6; k++) {
        const oppsett = { blokker: typer.map((id, i) => { const t = TYPER.find((x) => x.id === id); return { type: id, innst: standardInnst(t, "R1"), antall: 3, samlet: false, fro: 500 * k + i + 1 }; }) };
        const fv = lagFlervalg(oppsett, { alternativer: 4 });
        for (const x of fv.oppgaver) {
          if (x.valg.filter((a) => a.riktig).length !== 1 || x.valg[x.riktig].svar !== kortSvar(x.o) || x.valg.length < 3) feil.push("flervalg: feil alternativer");
          const tekster = x.valg.map((a) => a.svar.replace(/\s/g, ""));
          if (new Set(tekster).size !== tekster.length) feil.push(`flervalg: to like alternativer ${tekster.join(" | ")}`);
        }
        if (fv.oppgaver.length < 15) feil.push(`flervalg: bare ${fv.oppgaver.length} av 24 oppgaver`);
        const ff = lagFinnFeilen(oppsett);
        for (const x of ff.oppgaver) if (!x.feil || svarNokler(x.o, x.typeDef).includes(x.feil.nokkel)) feil.push("finn feilen: feilen er ikke en feil");
      }
      // Fire representasjoner: graf, uttrykk, tabell og beskrivelse viser samme funksjon
      const fraTex = (t) => t.replace(/^f\(x\) = /, "").replace(/\\tfrac\{1\}\{2\}/g, "(1/2)").replace(/\{,\}/g, ".").replace(/\\cdot/g, "*");
      for (const funksjoner of ["lineaer", "andregrad", "eksponentiell", "blandet"]) {
        for (let k = 0; k < 20; k++) {
          const { funksjoner: fs, kort } = lagRepresentasjoner({ blokker: [{ fro: 31 * k + 3 }] }, { funksjoner, antall: 8, tomme: k % 2 === 1 });
          if (fs.length !== 8 || kort.length !== 32) { feil.push(`representasjoner ${funksjoner}: ${fs.length} funksjoner`); continue; }
          if (k % 2 === 1 && kort.filter((x) => x.tom).length !== 8) feil.push("representasjoner: ikke ett tomt kort per gruppe");
          for (const f of fs) {
            const tre = tolk(fraTex(f.uttrykk));
            if (![-2, -1, 0, 1, 2, 3].every((x) => Math.abs(regn(tre, { x }) - f.f(x)) < 1e-9)) feil.push(`representasjoner: uttrykket ${f.uttrykk} stemmer ikke`);
            const tall0 = f.familie === "eksponentiell" ? f.f(0) : f.familie === "lineaer" ? f.f(0) : f.f(0);
            if (!f.beskrivelse.includes(`$${String(tall0).replace(".", "{,}")}$`)) feil.push(`representasjoner: beskrivelsen nevner ikke f(0) = ${tall0}: ${f.beskrivelse}`);
          }
          const tabeller = fs.map((f) => f.xs.map(f.f).join());
          if (new Set(fs.map((f) => f.uttrykk)).size !== 8 || new Set(fs.map((f) => f.beskrivelse)).size !== 8) feil.push("representasjoner: to like funksjoner");
          void tabeller;
        }
      }
      // Gi et eksempel: andre riktige svar godtas, feil svar får en melding
      const gi = TYPER.find((x) => x.id === "gi-et-eksempel");
      const proever = [];
      for (const [variant, frø] of [["bunnpunkt", 3], ["nullpunkter", 4], ["linje", 5], ["eksponentiell", 6], ["asymptoter", 7], ["derivert", 8], ["tredjegrad", 9]]) {
        const o = gi.lag(lagTilfeldigFra(frø), { varianter: [variant] }), k = o.data.krav, f = gi.fasit(o);
        const riktige = {
          bunnpunkt: [`5(x - ${k.p})^2 + ${k.q}`, `0.5*(x-${k.p})^2+${k.q}`], nullpunkter: [`-3(x - ${k.rotter?.[0]})(x - ${k.rotter?.[1]})`],
          linje: [`${k.stiger ? 7 : -7}(x - ${k.x0}) + ${k.y0}`], eksponentiell: [`${k.c}*${k.vokser ? 1.2 : 0.8}^x`],
          asymptoter: [`${k.q} + 5/(x - ${k.p})`, `(${k.q}x + 1 - ${k.q * k.p})/(x - ${k.p})`], derivert: [`2(x-${k.x0})^2 + ${k.k}(x - ${k.x0}) + ${k.y0}`],
          tredjegrad: [`-(x - ${k.rotter?.[0]})(x - ${k.rotter?.[1]})(x - ${k.rotter?.[2]})`],
        }[variant];
        const gale = { bunnpunkt: [`-(x - ${k.p})^2 + ${k.q}`, `(x - ${k.p})^2 + ${k.q + 1}`], nullpunkter: [`(x + ${k.rotter?.[0]})(x - ${k.rotter?.[1]})`], linje: [`${k.stiger ? -1 : 1}(x - ${k.x0}) + ${k.y0}`], eksponentiell: [`${k.c}*${k.vokser ? 0.5 : 2}^x`], asymptoter: [`${k.q + 1} + 1/(x - ${k.p})`], derivert: [`(x-${k.x0})^2 + ${k.y0}`], tredjegrad: [`(x - ${k.rotter?.[0]})(x - ${k.rotter?.[1]})`] }[variant];
        for (const s of [f.tekst, ...riktige]) { const res = sjekk(f, s); if (!res.riktig) feil.push(`gi et eksempel/${variant}: «${s}» ble ikke godtatt (${res.melding})`); proever.push(s); }
        for (const s of gale) { const res = sjekk(f, s); if (res.riktig || !res.melding) feil.push(`gi et eksempel/${variant}: «${s}» ble godtatt eller mangler melding`); }
      }
      return { feil: feil.slice(0, 10), tall, proever: proever.length };
    });
    sjekk(r.feil.length === 0, `typiske feil: feilsvarene er aldri like det riktige, har forklaring og utregning, og gyldig TeX (andel med minst to feilsvar: ${JSON.stringify(r.tall)})`, r.feil.join(" | "));
    sjekk(Object.values(r.tall).every((x) => x >= 40), "typiske feil: minst 40 % av oppgavene med typiske feil har to eller flere, så de kan bli flervalg", JSON.stringify(r.tall));
    // Visningene på siden
    for (const id of ["kvadratsetningene", "lineaere-likninger", "grafer", "gi-et-eksempel"]) await velgType(d, id);
    await velgArk(d, "Flervalg med typiske feil"); await d.waitForTimeout(150);
    const fvAntall = await d.locator("#gen-ark .ark-flervalg .ark-oppgave").count();
    sjekk(fvAntall >= 8 && await d.locator("#gen-ark .ark-flervalg .fv-valg").count() === fvAntall && await d.locator("#gen-ark .fv-forklaring").count() === fvAntall, "flervalg: hver oppgave har alternativer, og fasiten forklarer feilsvarene", String(fvAntall));
    sjekk((await d.textContent("#gen-ark .ark-varsel")).includes("«Gi et eksempel» har mange riktige svar"), "flervalg: sier fra om oppgavetyper med mange riktige svar, som ikke kan bli flervalg");
    sjekk(await d.locator("#gen-ark .ark-flervalg .ark-figur svg.fig").count() > 0, "flervalg: oppgaver med figur er med, for eksempel «Les av grafen»");
    sjekk(await d.isVisible("#gen-tavle"), "flervalg: kan vises på tavla");
    const fvLenke = await d.getAttribute("#gen-tavle", "href");
    await velgArk(d, "Finn feilen"); await d.waitForTimeout(150);
    sjekk(await d.locator("#gen-ark .ff-losning").count() >= 8, "finn feilen: hver oppgave har en elevløsning med en feil");
    const rp = await kd.newPage();
    rp.on("pageerror", (e) => pd.push("representasjoner: " + e.message));
    await rp.goto(BASE + "aktivitet.html?aktivitet=representasjoner", { waitUntil: "networkidle" });
    sjekk(await rp.locator("#akt-ark .rep-kort").count() === 24 && await rp.locator("#akt-ark .rep-graf svg.fig").count() === 6 && await rp.locator("#akt-ark .rep-rad").count() === 6, "fire representasjoner: 6 funksjoner gir 24 kort med 6 grafer, og fasiten har 6 rader, uten å velge oppgavetyper");
    sjekk(await rp.locator("#akt-innhold [data-type]").count() === 0 && (await rp.textContent("#akt-innhold")).includes("Funksjoner"), "fire representasjoner: steg 2 spør om funksjoner, ikke om oppgavetyper");
    const forRep = await rp.locator("#akt-ark .rep-uttrykk").allTextContents();
    await rp.click("#akt-nye"); await rp.waitForTimeout(200);
    sjekk(JSON.stringify(await rp.locator("#akt-ark .rep-uttrykk").allTextContents()) !== JSON.stringify(forRep), "fire representasjoner: «Nye tall» gir nye funksjoner");
    await rp.close();
    sjekk(await d.locator(".katex-error").count() === 0, "nye ark: ingen feil i formlene");
    await velgArk(d, "Arbeidsark"); await d.waitForTimeout(150);
    sjekk(await d.isVisible("#gen-tavle"), "arbeidsark: kan vises på tavla");
    const arkLenke = await d.getAttribute("#gen-tavle", "href");
    const tv = await kd.newPage();
    tv.on("pageerror", (e) => pd.push("tavle: " + e.message));
    await tv.goto(new URL(fvLenke, BASE + "oppgavegenerator.html").href, { waitUntil: "networkidle" });
    sjekk(await tv.locator(".tavle-kort:not([hidden]) .tavle-valg li").count() >= 3, "tavla: flervalg viser alternativene");
    await tv.locator(".tavle-kort:not([hidden]) .tavle-svar > summary").click();
    sjekk(/er riktig/.test(await tv.textContent(".tavle-kort:not([hidden]) .tavle-svar")), "tavla: «Vis svar» sier hvilken bokstav som er riktig");
    await tv.goto(new URL(arkLenke, BASE + "oppgavegenerator.html").href, { waitUntil: "networkidle" });
    sjekk(/av (\d+)/.test(await tv.textContent(".tavle-teller")), "tavla: arbeidsarket vises én oppgave om gangen", await tv.textContent(".tavle-teller"));
    // Elevsiden retter «gi et eksempel» etter egenskapene
    await velgType(d, "kvadratsetningene", false); await velgType(d, "lineaere-likninger", false); await velgType(d, "grafer", false);
    await velgType(d, "gi-et-eksempel");
    await d.locator(".gen-blokk").first().locator(".gen-tilpass > summary").click();
    for (const c of await d.locator(".gen-blokk").first().locator(".gen-chips input").all()) if (await c.isChecked() && (await c.evaluate((x) => x.closest("label").textContent)).indexOf("bunnpunkt") < 0) await c.uncheck({ force: true });
    await d.waitForTimeout(150);
    const elev = await kd.newPage();
    elev.on("pageerror", (e) => pd.push("elev: " + e.message));
    await elev.goto(new URL(await d.getAttribute("#gen-elevlenke", "href"), BASE + "oppgavegenerator.html").href, { waitUntil: "networkidle" });
    const oppg = await elev.locator("li", { has: elev.locator("form input") }).first();
    const punkt = (await oppg.textContent()).match(/bunnpunkt i\s*\((−?-?\d+),\s*(−?-?\d+)\)/);
    if (punkt) {
      const [p, q] = [punkt[1], punkt[2]].map((x) => Number(x.replace("−", "-")));
      const svar = async (t) => { await oppg.locator("form input").fill(t); await oppg.locator("form input").press("Enter"); await elev.waitForTimeout(150); return oppg.locator(".os-melding").textContent(); };
      sjekk((await svar(`4(x - (${p}))^2 + (${q})`)).startsWith("Riktig"), "elevsiden: et annet riktig eksempel godtas");
      sjekk(/ikke/.test(await svar("x^2 + 100")), "elevsiden: et feil eksempel får en melding om hvilket krav som ikke holder", await oppg.locator(".os-melding").textContent());
    } else sjekk(false, "elevsiden: fant oppgaven om bunnpunkt", await oppg.textContent());
    // Alltid, noen ganger eller aldri: alle påstandene i alle tema, og flervalg med de tre svarene
    const anga = await d.evaluate(async () => {
      const m = await import(new URL("statisk/js/oppgavetyper/alltid-noen-ganger-aldri.js", location.href).href);
      const { lagTilfeldigFra } = await import(new URL("statisk/js/tilfeldig.js", location.href).href);
      const feil = [], svar = {};
      for (const v of Object.keys(m.PASTANDER)) for (let i = 0; i < m.PASTANDER[v].length * 40; i++) {
        const o = m.default.lag(lagTilfeldigFra(i * 31 + v.length), { varianter: [v] });
        feil.push(...m.default.kontroller(o));
        svar[o.data.svar] = (svar[o.data.svar] || 0) + 1;
        if (/\$[^$]*[.,]\$/.test(o.kort)) feil.push(`punktum eller komma inne i formelen: ${o.kort}`);
      }
      return { feil: feil.slice(0, 5), svar, antall: Object.values(m.PASTANDER).flat().length };
    });
    sjekk(anga.feil.length === 0 && Object.keys(anga.svar).length === 3, `alltid, noen ganger eller aldri: alle ${anga.antall} påstandene er klassifisert riktig når mange verdier prøves (${JSON.stringify(anga.svar)})`, anga.feil.join(" | "));
    sjekk(pd.length === 0, "nye ark, tavla og elevsiden: ingen JS-feil", pd.join(" | "));
    await kd.close();
  }
  // Figurer: «Les av grafen», trekanter og vektorer i settet og på arket
  {
    const { side: f, kontekst: kf, problemer: pf } = await nySide();
    await f.goto(BASE + "oppgavegenerator.html", { waitUntil: "networkidle" });
    for (const id of ["grafer", "trekantsetninger", "vektorer"]) await velgType(f, id);
    await f.locator(".gen-blokk").nth(2).locator(".gen-tilpass > summary").click();
    await f.locator(".gen-blokk").nth(2).getByLabel("Les av vektorer i en figur").check();
    await f.waitForTimeout(150);
    const fig = await f.evaluate(() => ({
      ark: document.querySelectorAll("#gen-ark .ark-figur svg.fig").length,
      utenTekst: [...document.querySelectorAll("svg.fig")].filter((s) => !s.getAttribute("aria-label") || s.getAttribute("aria-label") === "Figur").length,
    }));
    sjekk(fig.ark >= 8, "oppgavegenerator: figurene står på arket", JSON.stringify(fig));
    sjekk(fig.utenTekst === 0, "oppgavegenerator: alle figurene har en tekst til skjermlesere");
    // Figuren kan slås av i trekantsetningene
    await f.locator(".gen-blokk").nth(1).locator(".gen-tilpass > summary").click();
    await f.locator(".gen-blokk").nth(1).getByLabel("Med figur").uncheck();
    await f.waitForTimeout(100);
    sjekk(await f.locator('#gen-ark [data-blokk="1"] .ark-figur').count() === 0, "oppgavegenerator: figuren kan slås av");
    await f.setViewportSize({ width: 360, height: 800 });
    sjekk(await f.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth) <= 0, "oppgavegenerator: ingen sidelengs rulling på 360 px med figurer");
    sjekk(pf.length === 0, "oppgavegenerator: ingen JS-feil med figurer", pf.join(" | "));
    await kf.close();
  }
  // R1-typene med figurer: hver oppgave har figur, og grensene viser åpne og fylte punkter
  {
    const { side: f, kontekst: kf, problemer: pf } = await nySide();
    await f.goto(BASE + "oppgavegenerator.html", { waitUntil: "networkidle" });
    await f.selectOption("#fagvalg", "R1");
    const ids = ["derivertgraf", "grensergraf", "vektorfigurer", "vekstgraf"];
    for (const id of ids) await velgType(f, id);
    for (let i = 0; i < ids.length; i++) await f.locator(".gen-blokk").nth(i).locator(".gen-antall input").fill("10");
    await f.waitForTimeout(200);
    const r1 = await f.evaluate(() => [...document.querySelectorAll(".gen-blokk")].map((_, i) => ({ oppg: document.querySelectorAll(`#gen-ark [data-blokk="${i}"]`).length, fig: document.querySelectorAll(`#gen-ark [data-blokk="${i}"] .ark-figur svg.fig`).length })));
    sjekk(r1.every((x) => x.oppg === 10 && x.fig === 10), "oppgavegenerator: de fire R1-typene med figur har figur i hver oppgave", JSON.stringify(r1));
    sjekk(await f.locator('#gen-ark [data-blokk="1"] .fig-punkt-apen').count() > 0, "oppgavegenerator: grenser fra graf viser åpne punkter");
    sjekk(await f.locator(".katex-error").count() === 0, "oppgavegenerator: ingen feil i formlene i R1-typene med figur");
    sjekk(pf.length === 0, "oppgavegenerator: ingen JS-feil i R1-typene med figur", pf.join(" | "));
    await kf.close();
  }
  // 1T-typene med figurer: hver oppgave har figur, og skissene har mål og vinkler
  {
    const { side: f, kontekst: kf, problemer: pf } = await nySide();
    await f.goto(BASE + "oppgavegenerator.html", { waitUntil: "networkidle" });
    await f.selectOption("#fagvalg", "1T");
    const ids = ["likningergraf", "funksjonsgraf", "vekstfartgraf", "trigfigurer", "vekstgraf", "derivertgraf"];
    for (const id of ids) await velgType(f, id);
    for (let i = 0; i < ids.length; i++) await f.locator(".gen-blokk").nth(i).locator(".gen-antall input").fill("10");
    await f.waitForTimeout(200);
    const t1 = await f.evaluate(() => [...document.querySelectorAll(".gen-blokk")].map((_, i) => ({ oppg: document.querySelectorAll(`#gen-ark [data-blokk="${i}"]`).length, fig: document.querySelectorAll(`#gen-ark [data-blokk="${i}"] .ark-figur svg.fig`).length })));
    sjekk(t1.every((x) => x.oppg === 10 && x.fig === 10), "oppgavegenerator: de seks 1T-typene med figur har figur i hver oppgave", JSON.stringify(t1));
    const skisse = f.locator('#gen-ark [data-blokk="3"]');
    sjekk(await skisse.locator("svg.fig-skisse").count() === 10 && await skisse.locator("svg.fig-skisse .fig-maal").count() >= 30, "oppgavegenerator: trigonometri i sammensatte figurer tegner skisser med mål og vinkler");
    sjekk(await f.locator('#gen-ark [data-blokk="2"]').locator("svg.fig text.fig-navn", { hasText: /^t$/ }).count() === 10, "oppgavegenerator: vekstfart fra graf har t på førsteaksen");
    // Med 1T valgt er variantene som bare er for R1, ikke med som standard
    const valgt = await f.evaluate(() => window.mattelabOppgavegenerator.oppsett().blokker.find((b) => b.type === "vekstgraf").innst.varianter);
    sjekk(!valgt.includes("logistisk") && !valgt.includes("bareevne") && valgt.includes("prosent"), "oppgavegenerator: vekstmodeller i 1T har ikke logistisk vekst som standard", JSON.stringify(valgt));
    // Rasjonale funksjoner i 1T: alltid én brøk (ax + b)/(cx + d), aldri a/(x − b) + c eller h + k/(x − p)
    const rasj = await f.evaluate(() => {
      const { TYPER } = window.mattelabOppgavegenerator, ut = [];
      let s = 7;
      const r = { tall: () => { s = (s * 16807) % 2147483647; return s / 2147483647; } };
      r.heltall = (a, b) => a + Math.floor(r.tall() * (b - a + 1)); r.velg = (l) => l[Math.floor(r.tall() * l.length)];
      const rf = TYPER.find((t) => t.id === "rasjonale-funksjoner"), gr = TYPER.find((t) => t.id === "grafer");
      const forT1 = rf.innstillinger[0].valg.filter((v) => !v.fag || v.fag.includes("1T")).map((v) => v.verdi);
      if (forT1.includes("omskriv")) ut.push("omskriv er med i 1T");
      for (let i = 0; i < 200; i++) {
        const o = rf.lag(r, { varianter: forT1 }), g = gr.lag(r, { varianter: ["rasjonal"] });
        for (const t of [o.tekst, o.svar, g.tekst, g.svar]) if (/\\dfrac\{[^{}]*\}\{[^{}]*\}\s*[+-]\s*[0-9a-z]|x - b\} \+ c/.test(t)) ut.push(t.slice(0, 80));
      }
      return [...new Set(ut)].slice(0, 3);
    });
    sjekk(rasj.length === 0, "oppgavegenerator: rasjonale funksjoner i 1T står alltid som én brøk", rasj.join(" | "));
    sjekk(await f.locator(".katex-error").count() === 0, "oppgavegenerator: ingen feil i formlene i 1T-typene med figur");
    await f.setViewportSize({ width: 360, height: 800 });
    sjekk(await f.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth) <= 0, "oppgavegenerator: ingen sidelengs rulling på 360 px med skisser");
    sjekk(pf.length === 0, "oppgavegenerator: ingen JS-feil i 1T-typene med figur", pf.join(" | "));
    await kf.close();
  }
  // Lenke til elevene: QR-kode, pakket lenke, svar som rettes
  {
    const { side: l, kontekst: kl, problemer: pl } = await nySide();
    await l.goto(BASE + "oppgavegenerator.html", { waitUntil: "networkidle" });
    for (const id of ["kvadratsetningene", "lineaere-likninger", "grafer", "andregradsfunksjoner", "passer-ikke-inn"]) await velgType(l, id);
    await l.locator("#gen-visning-valg .gen-felt", { hasText: "Varianter" }).locator("select").selectOption({ label: "2 (A og B)" });
    await l.waitForTimeout(400);
    const tekst = await l.textContent("#gen-elevlenke"), href = await l.getAttribute("#gen-elevlenke", "href");
    sjekk(/^mattelab\.no\/oppgavesett\.html\?h=z/.test(tekst) && tekst.includes("&v=2"), "oppgavesett: lenken går til mattelab.no, er pakket og har to varianter", tekst.slice(0, 60));
    sjekk(tekst.length < l.url().length, "oppgavesett: elevlenken er kortere enn lenken til generatoren", `${tekst.length} mot ${l.url().length}`);
    sjekk(await l.locator("#gen-qr svg").count() === 1, "oppgavesett: QR-kode til lenken");
    const e = await kl.newPage();
    await e.goto(href, { waitUntil: "networkidle" });
    const liste = await e.evaluate(() => window.mattelabOppgavesett.oppgaver().map((x) => ({ id: x.id, svar: x.fasit?.tekst ?? null })));
    const rettes = liste.filter((x) => x.svar !== null);
    const ventet = await l.evaluate(() => window.mattelabOppgavegenerator.oppsett().blokker.reduce((n, b) => n + b.antall, 0));
    const selvSjekk = liste.length - rettes.length;
    sjekk(liste.length === ventet && selvSjekk >= 1 && rettes.length >= 10, `oppgavesett: alle ${ventet} oppgavene, ${rettes.length} rettes automatisk, og ${selvSjekk} uten automatisk fasit (som «Hvilken passer ikke inn?») sjekker eleven selv`, `${liste.length}, ${rettes.length}`);
    sjekk(await e.locator("#os-variant option").count() === 2, "oppgavesett: eleven kan velge variant A eller B");
    for (const [i, x] of rettes.entries()) { await e.fill(`#os-${x.id}`, i === 0 ? "999" : x.svar); await e.press(`#os-${x.id}`, "Enter"); }
    await e.waitForTimeout(150);
    sjekk(await e.locator(".os-del.riktig").count() === rettes.length - 1 && await e.locator(".os-del.feil").count() === 1, "oppgavesett: riktige svar godtas og et galt svar gir melding", await e.textContent("#os-status"));
    sjekk((await e.textContent("#os-status")).includes(`Riktig: ${rettes.length - 1} av ${rettes.length}`), "oppgavesett: status teller riktige", await e.textContent("#os-status"));
    // Uleselig svar teller ikke som feil
    await e.fill(`#os-${rettes[1].id}`, "(x + 2");
    await e.press(`#os-${rettes[1].id}`, "Enter");
    sjekk((await e.locator(`[data-id="${rettes[1].id}"] .os-melding`).textContent()).includes("sluttparentes"), "oppgavesett: et svar som ikke kan leses, gir forklaring");
    // Vis svar og løsningsforslag
    const selv = liste.find((x) => x.svar === null);
    await e.locator(`[data-id="${selv.id}"] [data-vis="svar"]`).click();
    sjekk(await e.locator(`[data-id="${selv.id}"] [data-boks="svar"]`).isVisible(), "oppgavesett: «Vis svar» på oppgaver eleven sjekker selv");
    // Svarene huskes
    await e.reload({ waitUntil: "networkidle" });
    sjekk(await e.locator(".os-del.riktig").count() === rettes.length - 1, "oppgavesett: svarene huskes i nettleseren");
    // Uten løsningsforslag
    await e.goto(href.replace("&v=2", "&l=0&v=2"), { waitUntil: "networkidle" });
    sjekk(await e.locator("[data-steg]").count() === 0, "oppgavesett: l=0 skjuler løsningsforslaget");
    await e.goto(BASE + "oppgavesett.html", { waitUntil: "networkidle" });
    sjekk(await e.isVisible("#os-tom"), "oppgavesett: tom lenke gir en forklaring");
    sjekk(pl.length === 0, "oppgavesett: ingen JS-feil", pl.join(" | "));
    await kl.close();
  }
  // Typiske feil, steg for steg, bombank, resultatkode, klasseoversikt, fremgang og kompetansemål
  {
    const { side: g, kontekst: kg, problemer: pg } = await nySide();
    await g.goto(BASE + "oppgavegenerator.html", { waitUntil: "networkidle" });
    // Gjenkjenning av typiske feil: feilsvarene selv, skrevet som en elev ville skrevet dem, kjennes igjen
    const gjenkjent = await g.evaluate(async () => {
      const url = (f) => new URL(f, location.href).href;
      const { typiskFeil } = await import(url("statisk/js/sprint/typiskfeil.js"));
      const { TYPER, standardInnst } = await import(url("statisk/js/oppgavegenerator/hefte.js"));
      const { lagTilfeldigFra } = await import(url("statisk/js/tilfeldig.js"));
      const { sjekk: rett } = await import(url("statisk/js/sprint/retting.js"));
      let prov = 0, treff = 0, galt = 0;
      const eksempel = [];
      for (const t of TYPER.filter((x) => x.feil && x.fasit)) {
        for (let i = 0; i < 60; i++) {
          const o = t.lag(lagTilfeldigFra(i * 97 + 11), standardInnst(t));
          const f = t.fasit(o);
          if (!f) continue;
          for (const fe of t.feil(o)) {
            if (!/^t:/.test(fe.nokkel)) continue;
            const v = fe.nokkel.slice(2).split(";").map(Number);
            if (v.some((x) => !Number.isFinite(x))) continue;
            const tekst = v.map((x) => String(x)).join(" og ");
            // Feilsvar innenfor avrundingen av det riktige svaret er ikke feil, og telles ikke
            if (rett(f, tekst).riktig) continue;
            prov++;
            const r = typiskFeil(t, o, f, tekst);
            // To feilsvar som er like innenfor avrundingen, kan ikke skilles: begge teller som gjenkjent
            const naer = (a, b) => { const x = a.slice(2).split(";").map(Number), y = b.slice(2).split(";").map(Number); return x.length === y.length && x.every((z, i) => Math.abs(z - y[i]) <= (f.margin ?? (f.desimaler != null ? 0.5 * 10 ** -f.desimaler : 1e-6))); };
            if (r && (r.feil.nokkel === fe.nokkel || naer(r.feil.nokkel, fe.nokkel))) treff++;
            else if (r) { galt++; if (eksempel.length < 3) eksempel.push(`${t.id}: ${fe.svar}`); }
          }
          // Det riktige svaret er aldri en typisk feil
          if (f.tekst && typiskFeil(t, o, f, f.tekst)) { galt++; if (eksempel.length < 3) eksempel.push(`${t.id}: riktig svar ${f.tekst} ble tatt for en feil`); }
        }
      }
      return { prov, treff, galt, eksempel };
    });
    sjekk(gjenkjent.prov > 500 && gjenkjent.treff / gjenkjent.prov > 0.95 && gjenkjent.galt === 0, `typiske feil: ${gjenkjent.treff} av ${gjenkjent.prov} feilsvar kjennes igjen når eleven skriver dem, og riktige svar tas aldri for en feil`, gjenkjent.eksempel.join(" | "));
    // Kompetansemål: velg et mål, og typene som hører til, legges i settet
    await g.selectOption("#fagvalg", "1T");
    await g.locator("#gen-maalvelger > summary").click();
    const maalKnapper = g.locator("#gen-maalliste button[data-maal]:not([disabled])");
    sjekk(await maalKnapper.count() >= 4 && (await g.textContent("#gen-maalliste")).includes("«"), "kompetansemål: generatoren viser målene for 1T, sitert, med oppgavetypene som hører til", String(await maalKnapper.count()));
    const knappTekst = await maalKnapper.first().textContent(), antallTyper = Number(knappTekst.match(/\d+/)[0]);
    await maalKnapper.first().click();
    await g.waitForTimeout(200);
    sjekk(await g.locator(".gen-blokk").count() === antallTyper, `kompetansemål: «${knappTekst}» legger ${antallTyper} oppgavetyper i settet`, String(await g.locator(".gen-blokk").count()));
    g.once("dialog", (d) => d.accept());
    await g.click("#gen-tom");
    await g.waitForTimeout(150);
    await velgType(g, "kvadratsetningene");
    await g.waitForTimeout(500);
    const klasse = await g.getAttribute("#gen-klasse", "href"), elevHref = await g.getAttribute("#gen-elevlenke", "href");
    sjekk(klasse.includes("klasseoversikt.html?h=") && klasse.split("?")[1] === elevHref.split("?")[1], "klasseoversikt: lenken har nøyaktig det samme oppsettet som elevlenken");
    // Elevsiden: en typisk feil gir forklaring, et annet galt svar gir den vanlige meldingen
    const e = await kg.newPage();
    e.on("pageerror", (x) => pg.push("elev: " + x.message));
    await e.goto(elevHref, { waitUntil: "networkidle" });
    const info = await e.evaluate(() => window.mattelabOppgavesett.oppgaver().filter((x) => x.fasit).map((x) => ({ id: x.id, rett: x.fasit.tekst, feil: x.typeDef.feil(x.o).map((f) => f.svar) })));
    const tilElev = (t) => t.replace(/\$/g, "").replace(/[{}]/g, "").replace(/\\cdot/g, "*");
    const svar = async (id, t) => { await e.fill(`#os-${id}`, t); await e.press(`#os-${id}`, "Enter"); await e.waitForTimeout(150); return e.locator(`[data-id="${id}"] .os-melding`).textContent(); };
    const m1 = await svar(info[0].id, tilElev(info[0].feil[0]));
    sjekk(m1.includes("vanlig feil"), "typiske feil: et svar som passer med en typisk feil, gir en forklaring på elevsiden", m1);
    const m2 = await svar(info[1].id, "1234");
    sjekk(m2.startsWith("Ikke riktig ennå") && !m2.includes("vanlig feil"), "typiske feil: et annet galt svar gir den vanlige meldingen", m2);
    // Prøv en lignende oppgave: samme type med nye tall, rett under, og den teller ikke i resultatet
    const statusFor = await e.textContent("#os-status");
    const lignKnapp = e.locator(`[data-id="${info[1].id}"] > .os-knapper [data-lignende]`);
    sjekk(await lignKnapp.isVisible() && await e.locator(`[data-id="${info[2].id}"] > .os-knapper [data-lignende]`).isHidden(), "lignende oppgave: knappen kommer etter et feil svar, ikke før");
    await lignKnapp.click();
    await e.waitForTimeout(150);
    const lign = await e.evaluate(() => window.mattelabOppgavesett.sisteLignende);
    const ekstra = e.locator(`[data-id="${lign.id}"]`);
    sjekk(await ekstra.count() === 1 && lign.type === "kvadratsetningene" && (await ekstra.locator(".os-tekst").textContent()) !== (await e.locator(`[data-id="${info[1].id}"] > .os-tekst`).textContent()), "lignende oppgave: en ny oppgave av samme type med nye tall står under");
    await ekstra.locator("input").fill(lign.svar);
    await ekstra.locator("input").press("Enter");
    await e.waitForTimeout(150);
    sjekk((await ekstra.getAttribute("class")).includes("riktig") && (await e.textContent("#os-status")) === statusFor, "lignende oppgave: rettes som vanlig, men teller ikke i statusen", await e.textContent("#os-status"));
    // Et riktig svar på den lignende oppgaven fjernet en bom. En ny feil gir noe å øve på igjen.
    await svar(info[3].id, "1234");
    await svar(info[2].id, info[2].rett);
    await e.reload({ waitUntil: "networkidle" });
    sjekk((await e.locator(`[data-id="${info[0].id}"] .os-melding`).textContent()).includes("vanlig feil"), "typiske feil: forklaringen står der også etter at siden lastes på nytt");
    // Løsningsforslaget ett steg om gangen
    const del = e.locator(`[data-id="${info[0].id}"]`), trapp = del.locator("[data-steg]");
    const synlige = () => del.locator('[data-boks="losning"] p[data-nr]:visible').count();
    const totalt = await del.locator('[data-boks="losning"] p[data-nr]').count();
    await trapp.click();
    sjekk(await synlige() === 1 && (totalt === 1 || (await trapp.textContent()).startsWith("Vis neste steg")), "steg for steg: første klikk viser bare første steg", `${await synlige()} av ${totalt}, «${await trapp.textContent()}»`);
    for (let i = 1; i < totalt; i++) await trapp.click();
    sjekk(await synlige() === totalt && (await trapp.textContent()) === "Skjul løsningsforslaget", "steg for steg: til slutt vises alle stegene og svaret", `${await synlige()} av ${totalt}`);
    await trapp.click();
    sjekk(await synlige() === 0 && (await trapp.textContent()) === "Vis første steg", "steg for steg: løsningsforslaget kan skjules igjen");
    // Resultatkoden
    await e.fill("#os-navn", "Kari Nordmann");
    const kode = await e.textContent("#os-kode");
    const status = "a010" + "-".repeat(info.length - 4);
    sjekk(new RegExp(`^MLK1:[a-z0-9-]+:0:${status}:Kari_Nordmann$`).test(kode), "resultatkode: navnet, og typisk feil, feil, riktig og ikke svart per oppgave", kode);
    // Klasseoversikten: lim inn en chat med to koder og en kode fra et annet sett
    const k = await kg.newPage();
    k.on("pageerror", (x) => pg.push("klasse: " + x.message));
    await k.goto(new URL(klasse, BASE + "oppgavegenerator.html").href, { waitUntil: "networkidle" });
    const kode2 = kode.replace(`:${status}:`, `:1111${"-".repeat(info.length - 4)}:`).replace("Kari_Nordmann", "Ola");
    await k.fill("#ko-koder", `Kari: ${kode}\nOla sier: ${kode2} takk!\nMLK1:annet:0:11:Per`);
    await k.waitForTimeout(200);
    sjekk(await k.locator(".ko-tabell tbody tr").count() === 2 && (await k.textContent("#ko-melding")).includes("annet oppgavesett"), "klasseoversikt: finner kodene i en chat, og en kode fra et annet sett er ikke med");
    sjekk(await k.locator(".ko-tabell tbody tr").first().locator(".ko-feil sup").count() === 1 && (await k.locator(".ko-tabell tfoot td").first().textContent()) === "1/2", "klasseoversikt: tabellen viser typiske feil og andelen riktige per oppgave");
    sjekk((await k.textContent("#ko-feil")).includes(`Oppgave ${info[0].id}, feil 1`), "klasseoversikt: typiske feil som går igjen, står under tabellen med forklaring", await k.textContent("#ko-feil"));
    await k.reload({ waitUntil: "networkidle" });
    sjekk(await k.locator(".ko-tabell tbody tr").count() === 2, "klasseoversikt: kodene huskes i lærerens nettleser");
    // Oppfølgingssett: tre oppgaver fikk bare halvparten riktig, så de kommer med, to ganger hver
    sjekk((await k.textContent("#ko-oppf-tekst")).includes(`${info[0].id}, ${info[1].id}`) && await k.isHidden("#ko-tavle-lenke"), "oppfølging: oppgavene under 60 % riktig står i lista, og tavla trenger minst to elever med samme feil", await k.textContent("#ko-oppf-tekst"));
    const oppf = await kg.newPage();
    oppf.on("pageerror", (x) => pg.push("oppfølging: " + x.message));
    await oppf.goto(new URL(await k.getAttribute("#ko-oppf-lenke", "href"), BASE + "klasseoversikt.html").href, { waitUntil: "networkidle" });
    sjekk((await oppf.textContent("#gen-status")).includes("6 oppgaver") && (await oppf.inputValue("#gen-tittel")).startsWith("Oppfølging"), "oppfølging: settet åpnes i generatoren med to nye oppgaver per svake oppgave", await oppf.textContent("#gen-status"));
    await k.selectOption("#ko-oppf-type", "flervalg");
    await oppf.goto(new URL(await k.getAttribute("#ko-oppf-lenke", "href"), BASE + "klasseoversikt.html").href, { waitUntil: "networkidle" });
    sjekk(await oppf.locator("#gen-ark .ark-flervalg").count() === 1, "oppfølging: settet kan lages som flervalg med typiske feil");
    // Feilene på tavla: to elever med samme typiske feil
    await k.fill("#ko-koder", `${kode}\n${kode2}\n${kode.replace("Kari_Nordmann", "Per")}`);
    await k.waitForTimeout(200);
    sjekk(await k.isVisible("#ko-tavle-lenke"), "feil på tavla: lenken kommer når minst to elever har samme typiske feil");
    const tv = await kg.newPage();
    tv.on("pageerror", (x) => pg.push("feiltavle: " + x.message));
    await tv.goto(new URL(await k.getAttribute("#ko-tavle-lenke", "href"), BASE + "klasseoversikt.html").href, { waitUntil: "networkidle" });
    sjekk((await tv.textContent(".tavle-teller")) === "Spørsmål 1 av 1" && (await tv.textContent(".tavle-kort:not([hidden])")).includes("Mange svarte") && !(await tv.textContent("main")).includes("Kari"), "feil på tavla: oppgaven og feilsvaret vises uten navn", await tv.textContent(".tavle-teller"));
    await tv.locator(".tavle-kort:not([hidden]) summary").click();
    sjekk((await tv.textContent(".tavle-kort:not([hidden]) .tavle-svar")).includes("Riktig svar"), "feil på tavla: «Vis svar» gir forklaringen og det riktige svaret");
    // Min fremgang
    const f = await kg.newPage();
    f.on("pageerror", (x) => pg.push("fremgang: " + x.message));
    await f.goto(BASE + "fremgang.html", { waitUntil: "networkidle" });
    sjekk((await f.textContent("#fg-sett")).includes(`1 av ${info.length}`), "fremgang: oppgavesettet står med antall riktige", await f.textContent("#fg-sett"));
    sjekk((await f.textContent("#fg-bom")).includes("Kvadratsetningene"), "fremgang: det eleven bommet på, står i lista");
    // Sprinten foreslår det eleven bommet på
    const sp = await kg.newPage();
    sp.on("pageerror", (x) => pg.push("sprint: " + x.message));
    await sp.goto(BASE + "sprint.html", { waitUntil: "networkidle" });
    sjekk(await sp.isVisible("#sp-bom") && (await sp.textContent("#sp-bom-liste")).includes("Kvadratsetningene"), "bommer: sprinten foreslår å øve på det eleven bommet på");
    await sp.goto(BASE + "sprint.html?ov=1", { waitUntil: "networkidle" });
    sjekk((await sp.textContent("#sp-valgt")).includes("Kvadratsetningene") && await sp.isVisible("#sp-fra-lenke"), "bommer: sprint.html?ov=1 velger ferdighetene eleven har bommet på", await sp.textContent("#sp-valgt"));
    await f.reload({ waitUntil: "networkidle" });
    sjekk((await f.textContent("#fg-sprint")).includes("Ingen sprinter"), "fremgang: uten sprinter står det en forklaring");
    f.once("dialog", (d) => d.accept());
    await f.click("#fg-slett-alt");
    await f.waitForTimeout(150);
    sjekk((await f.textContent("#fg-sett")).includes("Ingen oppgavesett") && (await f.textContent("#fg-bom")).includes("Ingenting her"), "fremgang: «Slett sprintene og oppgavesettene» sletter dem");
    // Kartleggingene: egen liste og egen sletteknapp. Kodene læreren har limt inn, skal aldri slettes herfra.
    sjekk((await f.textContent("#fg-kart")).includes("Ingen kartlegging") && await f.isHidden("#fg-slett-kart"), "fremgang: uten kartlegging står det en forklaring, og ingen sletteknapp");
    await f.evaluate(() => {
      const s = (k, v) => localStorage.setItem("mattelab." + k, typeof v === "string" ? v : JSON.stringify(v)), tom = { v: 2, feil: [], feilTekst: {}, test: null, ov: {}, dato: 1 };
      s("grunnlag-fremdrift", { ...tom, kartlagt: [4, 2, 0, 0, 0, 0, 0, 0], naa: [4, 3, 5, 0, 0, 0, 0, 0] });
      s("kartlegging-meta-abc", { tittel: "Skolestart <b>", h: "XyZ", maks: [3, 3], sist: 5 });
      s("kartlegging-abc-pagaar", { ferdig: false, antall: 2 });
      s("kartlegging-meta-def", { tittel: "Bare åpnet", h: "Q", maks: [3], sist: 6 });
      s("kartlegging-koder-abc", "MLT1:lærerens"); s("klar-for-1t-koder", "MLG2:lærerens"); s("sprint-historikk:2:x", []); s("elevnavn", "Kari");
    });
    await f.reload({ waitUntil: "networkidle" });
    const kart = await f.$$eval("#fg-kart li", (l) => l.map((x) => x.textContent + "|" + x.querySelector("a").getAttribute("href")));
    sjekk(kart.length === 2 && kart[0].includes("11 av 32 steg mestret, 2 av 8 deler ferdige") && kart[0].endsWith("|klar-for-1t.html") && kart[1].includes("Skolestart <b>") && kart[1].includes("ikke ferdig") && kart[1].endsWith("|kartlegging.html?h=XyZ"), "fremgang: kartleggingene står med fremgang og lenke tilbake", JSON.stringify(kart));
    const finnes = () => f.evaluate(() => Object.keys(localStorage).map((k) => k.replace("mattelab.", "")).sort());
    f.once("dialog", (d) => d.accept());
    await f.click("#fg-slett-alt");
    let igjen = await finnes();
    sjekk(["grunnlag-fremdrift", "kartlegging-abc-pagaar", "elevnavn"].every((k) => igjen.includes(k)) && !igjen.includes("sprint-historikk:2:x"), "fremgang: sletting av sprintene lar kartleggingene og navnet stå", igjen.join(", "));
    f.once("dialog", (d) => d.dismiss());
    await f.click("#fg-slett-kart");
    sjekk((await finnes()).includes("grunnlag-fremdrift"), "fremgang: kartleggingene blir stående når eleven angrer");
    f.once("dialog", (d) => d.accept());
    await f.click("#fg-slett-kart");
    igjen = await finnes();
    sjekk(!igjen.some((k) => /^grunnlag-|^kartlegging-(?!koder-)|^elevnavn/.test(k)) && igjen.includes("kartlegging-koder-abc") && igjen.includes("klar-for-1t-koder"), "fremgang: «Slett kartleggingene» sletter løpet, men ikke lærerens koder", igjen.join(", "));
    await f.setViewportSize({ width: 360, height: 800 });
    await k.setViewportSize({ width: 360, height: 800 });
    sjekk(await f.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && await k.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "fremgang og klasseoversikt: ingen sideveis rulling på 360 px");
    sjekk(pg.length === 0, "typiske feil, fremgang og klasseoversikt: ingen JS-feil", pg.join(" | "));
    await kg.close();
  }
  // Lenke fra øvingen: ?type= legger til typen
  const { side: s3, kontekst: k3 } = await nySide();
  await s3.goto(BASE + "oppgavegenerator.html?type=tangentlikning", { waitUntil: "networkidle" });
  sjekk(await s3.locator(".gen-blokk").count() === 1 && !s3.url().includes("type="), "oppgavegenerator: ?type= legger til oppgavetypen");
  await k3.close();
  // Aktivitetssiden: bare det som passer, ?type=, videresending av gamle lenker, verditabeller og utskrift
  {
    const { side: sp, kontekst: ksp, problemer: psp } = await nySide();
    await sp.goto(BASE + "aktivitet.html", { waitUntil: "networkidle" });
    sjekk(await sp.locator('input[value="tarsia"]').isChecked() && (await sp.textContent("#akt-melding")) === "Velg et tema i steg 2." && await sp.isDisabled("#akt-skriv-oppg"), "aktivitet: uten oppgaver ber siden om et tema, og utskrift er slått av");
    // Temaknappene legger til alle typene i temaet som passer, og fjerner dem igjen
    const algebra = sp.locator('.akt-temaknapp[data-tema="algebra"]');
    await algebra.click(); await sp.waitForTimeout(250);
    const n = await sp.locator(".akt-valgt").count();
    sjekk(n >= 3 && (await algebra.getAttribute("aria-pressed")) === "true" && await sp.locator("#akt-ark .ta-nr").count() === 18 && await sp.isEnabled("#akt-skriv-oppg"), `aktivitet: «Algebra» legger ${n} oppgavetyper i tarsiaen, og arket kommer med en gang`);
    const valgteTyper = await sp.evaluate(() => window.mattelabAktivitet.oppsett().blokker.map((b) => b.type));
    sjekk(await sp.evaluate((l) => l.every((t) => window.mattelabAktivitet.passer("tarsia", t)), valgteTyper), "aktivitet: alle typene fra temaknappen passer til tarsia");
    await sp.locator('.akt-temaknapp[data-tema="algebra"]').click(); await sp.waitForTimeout(250);
    sjekk(await sp.locator(".akt-valgt").count() === 0, "aktivitet: et nytt trykk på temaet fjerner typene igjen");
    // Kompetansemål
    await sp.selectOption("#akt-maal", { index: 1 }); await sp.waitForTimeout(250);
    sjekk(await sp.locator(".akt-valgt").count() >= 1, "aktivitet: et kompetansemål legger til oppgavetypene som passer");
    // «Lag arbeidsark med de samme oppgavene» tar med oppgavene til generatoren
    const gen = await sp.getAttribute("#akt-generator", "href");
    const g2 = await ksp.newPage();
    await g2.goto(new URL(gen, BASE + "aktivitet.html").href, { waitUntil: "networkidle" });
    sjekk(new URL(g2.url()).pathname.endsWith("oppgavegenerator.html") && await g2.locator(".gen-blokk").count() === await sp.locator(".akt-valgt").count() && await g2.locator('.gen-arkkort input[value="arbeidsark"]').isChecked(), "aktivitet: «Lag arbeidsark» åpner generatoren med de samme oppgavetypene");
    // En gammel lenke til generatoren med et spill sendes videre hit, med de samme oppgavene
    const gammel = await g2.evaluate(async () => { const m = await import("./statisk/js/oppgavegenerator/hefte.js"); const o = m.tomtOppsett(); o.visning = "domino"; o.blokker.push(m.nyBlokk(m.finnType("kvadratsetningene"))); return m.tilLenke(o); });
    await g2.goto(BASE + "oppgavegenerator.html?h=" + gammel, { waitUntil: "networkidle" });
    sjekk(new URL(g2.url()).pathname.endsWith("aktivitet.html") && await g2.locator('input[value="domino"]').isChecked() && await g2.locator(".akt-valgt").count() === 1, "aktivitet: en gammel generatorlenke til domino åpnes på aktivitetssiden med de samme oppgavene");
    // Generatoren lenker hit med settet
    await g2.goto(BASE + "oppgavegenerator.html", { waitUntil: "networkidle" });
    await velgType(g2, "potensregler"); await g2.waitForTimeout(250);
    sjekk((await g2.getAttribute("#gen-aktivitet", "href")).includes("aktivitet.html?h="), "oppgavegenerator: lenken til «Lag en aktivitet» tar med settet");
    await g2.close();
    // ?type= med en figurtype: siden velger den første aktiviteten der typen passer, ikke tarsia
    await sp.evaluate(() => localStorage.removeItem("mattelab.aktivitet"));
    await sp.goto(BASE + "aktivitet.html?type=funksjonsgraf", { waitUntil: "networkidle" });
    const valgt = await sp.locator('input[name="akt-aktivitet"]:checked').getAttribute("value");
    sjekk(valgt !== "tarsia" && await sp.evaluate((v) => window.mattelabAktivitet.passer(v, "funksjonsgraf"), valgt) && await sp.locator(".akt-valgt").count() === 1, `aktivitet: ?type=funksjonsgraf velger en aktivitet der typen passer (${valgt})`);
    // En type som ikke passer etter bytte av aktivitet, er merket
    await velgArk(sp, "Tarsia"); await sp.waitForTimeout(250);
    sjekk(await sp.locator(".akt-passer-ikke").count() === 1 && (await sp.textContent("#akt-melding")).startsWith("For få oppgaver"), "aktivitet: en type som ikke passer til tarsia, er merket, og meldingen sier hva som mangler", await sp.textContent("#akt-melding"));
    // Øvingene lenker hit
    await sp.goto(BASE + "varierende/derivasjonsregler.html", { waitUntil: "networkidle" });
    sjekk(await sp.locator('a[href$="aktivitet.html?type=derivasjonsregler"]').count() === 1, "aktivitet: øvingen lenker til aktivitetssiden med oppgavetypen");
    // Fire representasjoner: verditabellen er en vanlig tabell som får plass på kortet, også på papir
    await sp.goto(BASE + "aktivitet.html?aktivitet=representasjoner", { waitUntil: "networkidle" });
    await sp.locator("#akt-innhold select").first().selectOption({ label: "Blandet" });
    await sp.emulateMedia({ media: "print" });
    await sp.setViewportSize({ width: 760, height: 1000 });
    await sp.waitForTimeout(300);
    const tab = await sp.$$eval(".ark:not(.ark-fasit) .rep-kort .rep-verdier", (l) => l.map((t) => ({ ut: t.getBoundingClientRect().width - t.closest(".rep-kort").clientWidth, rull: getComputedStyle(t.parentElement).overflowX })));
    sjekk(tab.length > 0 && tab.every((t) => t.ut <= 0 && t.rull === "visible"), `representasjoner: ${tab.length} verditabeller får plass på kortet ved utskrift, uten rullefelt`, JSON.stringify(tab.filter((t) => t.ut > 0)));
    // Utskrift: bare arket, ikke stegene og knapperaden
    sjekk(await sp.isHidden(".akt-knapper") && await sp.isHidden("#akt-s1") && await sp.isVisible("#akt-ark .ark"), "aktivitet: utskriften har bare arket, uten stegene og knapperaden");
    // Utskrift i mørk modus: lyse farger, ingen mørk bakgrunn rundt arket
    await sp.emulateMedia({ media: "print", colorScheme: "dark" });
    await sp.evaluate(() => { document.documentElement.dataset.tema = "mork"; });
    const bak = await sp.evaluate(() => [getComputedStyle(document.documentElement).backgroundColor, getComputedStyle(document.body).backgroundColor]);
    sjekk(bak.every((c) => c === "rgb(255, 255, 255)" || c === "rgba(0, 0, 0, 0)") && bak.includes("rgb(255, 255, 255)"), "utskrift i mørk modus: siden er hvit, så arket ikke får mørk kant", bak.join(" | "));
    sjekk(psp.length === 0, "aktivitet: ingen JS-feil", psp.join(" | "));
    await ksp.close();
  }
  // Veiledningen: alle skjermbildene lastes, har alt-tekst og passer på mobil
  for (const bredde of [1280, 360]) {
    const { side: v, kontekst: kv, problemer: pv } = await nySide({ viewport: { width: bredde, height: 800 } });
    await v.goto(BASE + "veiledning-oppgavegenerator.html", { waitUntil: "networkidle" });
    const bilder = await v.$$eval(".veiledning-bilde img", (l) => Promise.all(l.map(async (b) => { b.loading = "eager"; await b.decode().catch(() => {}); return { ok: b.naturalWidth === 900, alt: b.alt.length > 20 }; })));
    const rull = await v.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    sjekk(bilder.length === 15 && bilder.every((b) => b.ok && b.alt) && rull <= 0 && pv.length === 0, `veiledning (${bredde} px): 15 skjermbilder lastes og har alt-tekst, uten vannrett rulling`, `${bilder.filter((b) => b.ok).length} av ${bilder.length}, rull ${rull}, ${pv.join(" | ")}`);
    await kv.close();
  }
  const { side: l } = await nySide();
  for (const [side_, velger] of [["laerer.html", 'a[href$="veiledning-oppgavegenerator.html"]'], ["oppgavegenerator.html", ".gen-veiledning a"], ["fremgang.html", 'a[href$="om.html#personvern"]'], ["klasseoversikt.html", 'a[href$="om.html#personvern"]']]) {
    await l.goto(BASE + side_, { waitUntil: "networkidle" });
    sjekk(await l.locator(velger).count() >= 1, `lenker: ${side_} har lenken ${velger}`);
  }
  await l.goto(BASE + "om.html#personvern", { waitUntil: "networkidle" });
  sjekk((await l.textContent("#personvern ~ ul")).includes("21 dager"), "personvern: om-siden forteller hva som lagres, og hvor lenge");
  await l.context().close();
}

// ---------------------------------------------------------------- 17. sprint på skjermen
console.log("\n17. Sprint: retting, elevsvar, økt og historikk");
{
  const { side, kontekst, problemer } = await nySide();
  await side.goto(BASE + "sprint.html", { waitUntil: "networkidle" });
  // Fasiten godtas, et galt svar avvises, og formkravet gjelder
  const retting = await side.evaluate(() => {
    const { SPRINTTYPER, sjekk } = window.mattelabSprint;
    const ut = {};
    let s = 5;
    const r = { tall: () => { s = (s * 16807) % 2147483647; return s / 2147483647; } };
    r.heltall = (a, b) => a + Math.floor(r.tall() * (b - a + 1)); r.velg = (l) => l[Math.floor(r.tall() * l.length)];
    for (const { type, def, valg } of SPRINTTYPER) {
      const feil = [];
      for (let k = 0; k < 400 && feil.length < 3; k++) {
        const innst = {};
        for (const d of type.innstillinger || []) innst[d.id] = d.standard;
        if (def) innst[def.id] = [r.velg(valg).verdi];
        const o = type.lag(r, innst), f = type.fasit(o);
        if (!f) { feil.push("ingen fasit for en sprintvariant"); continue; }
        if (!sjekk(f, f.tekst).riktig) feil.push(`godtar ikke fasiten «${f.tekst}»`);
        const galt = f.type === "uttrykk" ? `${f.tekst} + 1` : f.type === "par" ? `x = ${f.verdier[0] + 1}, y = ${f.verdier[1]}`
          : f.ingen ? "0" : f.verdier.map((v, i) => (i === 0 ? v + 1 : v)).join(" og ");
        if (sjekk(f, galt).riktig) feil.push(`godtar galt svar «${galt}»`);
        if (f.form === "utvidet" && o.data.uttrykk && sjekk(f, o.data.uttrykk).riktig) feil.push(`godtar svar som ikke er ganget ut: «${o.data.uttrykk}»`);
        // Sprinten er for drill: kort tekst. Formler telles som halve TeX-lengden.
        const vis = o.kort ? `${o.instruks || ""} ${o.kort}` : o.tekst;
        const lengde = vis.replace(/\$[^$]*\$/g, (m) => "x".repeat(Math.round(m.length / 2))).length;
        if (lengde > 110) feil.push(`for lang tekst til sprint (${lengde} tegn): «${vis.slice(0, 60)}…»`);
      }
      ut[type.id] = feil;
    }
    return ut;
  });
  sjekk(Object.keys(retting).length === 31, "sprint: 31 oppgavetyper er med i sprinten", Object.keys(retting).join(", "));
  for (const [id, f] of Object.entries(retting)) sjekk(f.length === 0, `sprint: ${id}, 400 oppgaver: fasiten godtas, galt svar og feil form avvises, og teksten er kort nok til drill`, f.join(" | "));
  // Typiske elevsvar
  const elevsvar = await side.evaluate(() => {
    const { sjekk } = window.mattelabSprint;
    const U = (f, form, vars = ["x"]) => ({ type: "uttrykk", f, form, variabler: vars });
    const T = (verdier, ekstra = {}) => ({ type: "tall", verdier, ...ekstra });
    const kv = U((v) => (v.x + 2) ** 2, "utvidet"), fk = U((v) => (v.x + 2) ** 2, "faktorisert"), pot = U((v) => v.a ** -4, "forenklet", ["a", "b"]);
    const par = { type: "par", navn: ["x", "y"], verdier: [2, -1] };
    const vek = { type: "vektor", verdier: [3, -2] }, pkt = { type: "vektor", punkt: true, verdier: [3, -2] };
    const tilfeller = [
      [kv, "x^2+4x+4", true], [kv, "x²+4x+4", true], [kv, "(x+2)^2", false], [kv, "4 + 4x + x^2", true],
      [fk, "(x+2)^2", true], [fk, "(x+2)(x+2)", true], [fk, "x^2+4x+4", false], [fk, "(x+2)²", true],
      [U((v) => 2 * v.x * (v.x + 3), "faktorisert"), "2x(x+3)", true],
      [U((v) => -(v.x - 1) * (v.x + 2), "faktorisert"), "−(x−1)(x+2)", true],
      [T([2, -3]), "x=2 og x=-3", true], [T([2, -3]), "2, -3", true], [T([2, -3]), "-3;2", true],
      [T([2, -3]), "x = 2 v x = -3", true], [T([2, -3]), "2,-3", true], [T([2, -3]), "2", false],
      [T([1.5]), "1,5", true], [T([1.5]), "3/2", true], [T([1.5]), "x = 3/2", true],
      [T([Math.sqrt(3) / 2]), "√3/2", true], [T([Math.sqrt(3) / 2]), "sqrt(3)/2", true], [T([Math.sqrt(3) / 2]), "0,87", false],
      [T([43.84], { desimaler: 1 }), "43,8", true], [T([43.84], { desimaler: 1 }), "43,9", false],
      [T([], { ingen: true }), "ingen løsning", true], [T([], { ingen: true }), "0", false],
      [pot, "a^-4", true], [pot, "a⁻⁴", true], [pot, "1/a^4", true], [pot, "a^2/a^6", false],
      [U((v) => 12 * (3 * v.x + 2) ** 3), "12(3x+2)^3", true], [U((v) => 10 * Math.exp(2 * v.x)), "10e^(2x)", true],
      [U((v) => 2 * Math.log(v.x) + 2), "2 ln x + 2", true], [U((v) => -3 / (2 * Math.sqrt(-3 * v.x + 8))), "-3/(2√(-3x+8))", true],
      [par, "x=2, y=-1", true], [par, "y = -1, x = 2", true], [par, "2, -1", true], [par, "x = 2", false],
      [U((v) => 3 * v.x - 1, "utvidet"), "y = 3x - 1", true],
      [vek, "[3, -2]", true], [vek, "[3,-2]", true], [vek, "(3, -2)", true], [vek, "u + v = [3, -2]", true],
      [vek, "[-2, 3]", false], [vek, "[3,2]", false], [pkt, "D(3, -2)", true], [pkt, "D = (3; -2)", true],
      [{ type: "par", navn: ["K", "c"], verdier: [100, 4] }, "K = 100, c = 4", true], [{ type: "par", navn: ["K", "c"], verdier: [100, 4] }, "c = 4, K = 100", true],
      [T([31.27], { margin: 0.5 }), "31,3", true], [T([31.27], { margin: 0.5 }), "T = 31,6", true], [T([31.27], { margin: 0.5 }), "32,3", false],
      [par, "x = 2, y = -1", true], [{ type: "par", navn: ["a", "b"], verdier: [-80, 1480] }, "a = -80, b = 1480", true],
    ];
    return tilfeller.map(([f, svar, ventet]) => { const r = sjekk(f, svar); return r.riktig === ventet ? null : `«${svar}» ga ${r.riktig}, ventet ${ventet}`; }).filter(Boolean);
  });
  sjekk(elevsvar.length === 0, "sprint: 55 typiske elevsvar rettes riktig (x², −, komma, √, a⁻⁴, ln, lister, par, vektorer, punkter og avrundede svar)", elevsvar.join(" | "));
  // En hel økt: riktige svar, et svar som ikke kan leses, et galt svar, og lagret resultat
  await side.click('[data-tema="algebra"]');
  await side.check('[data-velg="faktorisering"]');
  sjekk(!(await side.isDisabled("#sp-start")), "sprint: Start kan trykkes når en ferdighet er valgt");
  for (const runde of [0, 1]) {
    await side.click(runde ? "#sp-igjen" : "#sp-start");
    await side.waitForSelector("#sp-skjema:not([hidden])", { timeout: 6000 });
    for (let i = 0; i < 3 + runde; i++) {
      const f = await side.evaluate(() => window.mattelabSprint.gjeldende().fasit.tekst);
      await side.fill("#sp-svar", f);
      await side.press("#sp-svar", "Enter");
    }
    if (!runde) {
      const for_ = await side.evaluate(() => window.mattelabSprint.gjeldende().o.tekst);
      await side.fill("#sp-svar", "(x+2");
      await side.press("#sp-svar", "Enter");
      const etter = await side.evaluate(() => window.mattelabSprint.gjeldende().o.tekst);
      sjekk((await side.textContent("#sp-melding")).includes("sluttparentes") && for_ === etter, "sprint: et svar som ikke kan leses, gir melding og samme oppgave");
      await side.fill("#sp-svar", "2x+1");
      sjekk((await side.innerHTML("#sp-forhand")).includes("katex"), "sprint: forhåndsvisning av svaret mens eleven skriver");
    }
    await side.fill("#sp-svar", "17");
    await side.press("#sp-svar", "Enter");
    sjekk((await side.textContent("#sp-forrige")).includes("Feil"), `sprint: galt svar gir «Feil» og viser riktig svar (runde ${runde + 1})`);
    sjekk((await side.textContent("#sp-teller")) === `${3 + runde} riktige`, `sprint: telleren viser ${3 + runde} riktige`, await side.textContent("#sp-teller"));
    await side.evaluate(() => window.mattelabSprint.avslutt());
    await side.waitForSelector("#sp-resultat:not([hidden])");
  }
  sjekk((await side.textContent("#sp-resultat-tekst")).includes("4 riktige av 5"), "sprint: resultatet viser riktige av forsøkt", await side.textContent("#sp-resultat-tekst"));
  sjekk((await side.textContent("#sp-resultat-tekst")).includes("Ny rekord"), "sprint: ny rekord når resultatet er bedre enn før");
  sjekk(await side.locator("#sp-resultat-historikk .sp-merke").count() === 2, "sprint: grafen viser begge øktene");
  sjekk(await side.locator("#sp-resultat-historikk table tbody tr").count() === 2, "sprint: tabellen viser begge øktene");
  sjekk(await side.locator("#sp-feil li").count() === 1, "sprint: lista over oppgaver du ikke fikk til");
  sjekk(problemer.length === 0, "sprint: ingen JS-feil", problemer.join(" | "));
  await kontekst.close();
  // Lenke fra oppgavegeneratoren: samme ferdigheter og tid
  const { side: g, kontekst: kg } = await nySide();
  await g.goto(BASE + "oppgavegenerator.html", { waitUntil: "networkidle" });
  await velgType(g, "kvadratsetningene");
  await velgType(g, "lineaere-likninger");
  await velgArk(g, "Sprintark");
  await g.selectOption("#gen-visning-valg select >> nth=1", { label: "3 minutter" });
  await g.waitForTimeout(150);
  const lenke = await g.getAttribute("#gen-sprint", "href");
  sjekk(/sprint\.html\?h=.+&min=3$/.test(lenke), "sprint: generatoren lager lenke til sprint med oppsettet og tiden", lenke);
  await g.goto(new URL(lenke, g.url()).href, { waitUntil: "networkidle" });
  const valgte = await g.evaluate(() => document.querySelector("#sp-valgt").textContent);
  sjekk(valgte.includes("Kvadratsetningene") && valgte.includes("Lineære likninger") && !(await g.isHidden("#sp-fra-lenke")), "sprint: lenken velger de samme ferdighetene", valgte);
  sjekk(await g.inputValue("#sp-tid") === "3", "sprint: lenken setter tiden");
  await kg.close();
}

// ---------------------------------------------------------------- 18. fullskjerm i utforskerne
console.log("\n18. Fullskjerm i utforskerne");
{
  const { side, kontekst, problemer } = await nySide({ viewport: { width: 1280, height: 720 } });
  const utforskere = SIDER.filter((n) => n.startsWith("utforskere/") && !n.endsWith("index.html"));
  let medKnapp = 0;
  for (const navn of utforskere) {
    await side.goto(BASE + navn, { waitUntil: "networkidle" });
    if (!(await side.locator("#fullskjerm").count())) continue;
    medKnapp++;
    await side.click("#fullskjerm");
    await side.waitForTimeout(150);
    const pa = await side.evaluate(() => ({ el: document.fullscreenElement?.classList.contains("sim"), tekst: document.getElementById("fullskjerm").textContent, trykket: document.getElementById("fullskjerm").getAttribute("aria-pressed") }));
    await side.click("#fullskjerm");
    await side.waitForTimeout(150);
    const av = await side.evaluate(() => ({ el: document.fullscreenElement, tekst: document.getElementById("fullskjerm").textContent }));
    sjekk(pa.el && pa.tekst === "Avslutt fullskjerm" && pa.trykket === "true" && av.el === null && av.tekst === "Fullskjerm",
      `${navn}: fullskjerm slås på og av med knappen`, JSON.stringify({ pa, av: av.tekst }));
  }
  sjekk(medKnapp === utforskere.length, `fullskjerm: alle ${utforskere.length} utforskerne har knappen`, `${medKnapp} av ${utforskere.length}`);
  // Polynomdivisjon: grafen til venstre, oppstillingen til høyre og innenfor skjermen
  await side.goto(BASE + "utforskere/polynomdivisjon.html", { waitUntil: "networkidle" });
  await side.click("#fullskjerm");
  await side.waitForTimeout(300);
  const oppsett = await side.evaluate(() => {
    const r = (s) => document.querySelector(s).getBoundingClientRect();
    return { graf: r(".sim-graf"), divisjon: r(".divisjon-blokk"), tabell: r(".divisjon"), verktoy: r("#figurverktoy"), bredde: innerWidth, hoyde: innerHeight };
  });
  sjekk(oppsett.divisjon.left >= oppsett.graf.right - 1 && Math.abs(oppsett.divisjon.top - oppsett.graf.top) < 2,
    "polynomdivisjon i fullskjerm: grafen til venstre og oppstillingen til høyre", JSON.stringify([oppsett.graf.right, oppsett.divisjon.left]));
  sjekk(oppsett.tabell.right <= oppsett.bredde && oppsett.tabell.bottom <= oppsett.hoyde,
    "polynomdivisjon i fullskjerm (1280 × 720): hele oppstillingen er synlig", JSON.stringify([oppsett.tabell.right, oppsett.tabell.bottom]));
  sjekk(oppsett.verktoy.bottom <= oppsett.hoyde + 1, "polynomdivisjon i fullskjerm: knappene står synlig nederst");
  await side.click("#fullskjerm");
  sjekk(problemer.length === 0, "fullskjerm: ingen JS-feil", problemer.join(" | "));
  await kontekst.close();
}

// ---------------------------------------------------------------- 19. klassekamp
// Serveren er supabase/klassekamp.sql i PGlite (PostgreSQL i Node), med rollene anon og authenticated som i Supabase.
// Sidene får en testadresse (window.mattelabKlassekampTest), og Playwright sender kallene dit til PGlite.
console.log("\n19. Klassekamp: database, lærer, to elever og felles toppliste");
{
  const { PGlite } = await import("@electric-sql/pglite");
  const db = new PGlite();
  await db.exec("create role anon; create role authenticated;");
  const sqlFil = fs.readFileSync(path.join(ROT, "supabase", "klassekamp.sql"), "utf8");
  await db.exec(sqlFil);
  await db.exec(sqlFil);
  sjekk(true, "klassekamp.sql: kan kjøres to ganger");
  // Slettingen hver time. pg_cron finnes ikke i PGlite, så planleggeren er en enkel tabell her.
  const slettFil = fs.readFileSync(path.join(ROT, "supabase", "klassekamp-slett.sql"), "utf8");
  await db.exec(`create schema cron; create table cron.job (jobname text primary key, schedule text, command text, active boolean default true);
    create function cron.schedule(n text, s text, c text) returns int language sql as $$ insert into cron.job values (n, s, c) on conflict (jobname) do update set schedule = s, command = c; select 1 $$;`);
  const slettSql = slettFil.replace("create extension if not exists pg_cron;", "");
  await db.exec(slettSql); await db.exec(slettSql);
  const gml = "00000000-0000-4000-8000-000000000001", nyK = "00000000-0000-4000-8000-000000000002", el = "00000000-0000-4000-8000-000000000003";
  await db.exec(`insert into ml_kk_kamper (id, kode, antall, tid, opprettet) values ('${gml}', 'GAMML', 5, 20, now() - interval '25 hours'), ('${nyK}', 'NYYYY', 5, 20, now() - interval '23 hours');
    insert into ml_kk_spillere (kamp_id, spiller, navn) values ('${gml}', '${el}', 'A'), ('${nyK}', '${el}', 'B'); insert into ml_kk_svar (kamp_id, spm, spiller, valg) values ('${gml}', 0, '${el}', 1);
    insert into ml_kk_toppliste (liste, navn, poeng, riktige, antall, kamp_id, spiller) values ('test', 'A', 1, 1, 10, '${gml}', '${el}');`);
  const jobb = (await db.query("select * from cron.job")).rows;
  await db.exec(jobb[0].command);
  const antall_ = async (t) => (await db.query(`select count(*)::int as n from ${t}`)).rows[0].n;
  sjekk(jobb.length === 1 && await antall_("ml_kk_kamper") === 1 && await antall_("ml_kk_spillere") === 1 && await antall_("ml_kk_svar") === 0 && await antall_("ml_kk_toppliste") === 1, "klassekamp-slett.sql: sletter kamper, navn og svar eldre enn et døgn, men ikke nye kamper eller topplisten");
  await db.exec("set role anon");
  let ryddFeil = ""; try { await db.query("select ml_kk_rydd()"); } catch (e) { ryddFeil = e.message; }
  await db.exec("reset role");
  sjekk(ryddFeil.includes("permission denied"), "klassekamp-slett.sql: nettsiden kan ikke kalle slettingen", ryddFeil);
  await db.exec("delete from ml_kk_kamper; delete from ml_kk_toppliste;");
  // Ett kall som anon, som i Supabase. Lister og objekter sendes som JSON (jsonb).
  const kall = async (navn, data) => {
    const k = Object.keys(data), v = k.map((x) => (data[x] !== null && typeof data[x] === "object" ? JSON.stringify(data[x]) : data[x]));
    await db.exec("set role anon");
    try { return { r: (await db.query(`select ${navn}(${k.map((x, i) => `${x} => $${i + 1}`).join(", ")}) as r`, v)).rows[0].r }; }
    catch (e) { return { feil: e.message }; }
    finally { await db.exec("reset role"); }
  };
  // Sikkerheten i databasen
  await db.exec("set role anon");
  let lukket = 0;
  for (const q of ["select * from ml_kk_kamper", "select * from ml_kk_svar", "select * from ml_kk_toppliste", "select ml_kk_finn('ABCDE')"]) {
    try { await db.query(q); } catch (e) { lukket++; }
  }
  await db.exec("reset role");
  sjekk(lukket === 4, "klassekamp: nettsiden kan ikke lese tabellene eller hjelpefunksjonene direkte", `${lukket} av 4 lukket`);
  sjekk((await kall("ml_kk_ny", { p_tittel: "x", p_antall: 5, p_tid: 20, p_liste: "1t-algebra" })).feil?.includes("standardkamper"), "klassekamp: bare standardkamper (10 spørsmål, 20 sekunder) kan ha felles toppliste");

  const ruter = async (ctx) => {
    await ctx.addInitScript(() => { window.mattelabKlassekampTest = { adresse: "https://test.supabase.co", nokkel: "test" }; });
    await ctx.route("https://test.supabase.co/rest/v1/rpc/**", async (route) => {
      const navn = route.request().url().split("/rpc/")[1], data = JSON.parse(route.request().postData() || "{}");
      const { r, feil: f } = await kall(navn, data);
      await route.fulfill(f ? { status: 400, contentType: "application/json", body: JSON.stringify({ message: f }) } : { status: 200, contentType: "application/json", body: JSON.stringify(r) });
    });
  };
  const pk = [];
  const lag = async (bredde = 1280) => {
    const ctx = await nettleser.newContext({ viewport: { width: bredde, height: 900 } });
    await ruter(ctx);
    const s = await ctx.newPage();
    s.on("pageerror", (e) => pk.push(e.message));
    return { ctx, s };
  };
  // Tiden bestemmer hvilke spørsmål som kommer
  {
    const { ctx, s } = await lag();
    await s.goto(BASE + "klassekamp.html?tema=algebra", { waitUntil: "networkidle" });
    const r = await s.evaluate(async () => {
      const { TYPER, standardInnst } = await import("./statisk/js/oppgavegenerator/hefte.js");
      const { lagTilfeldigFra } = await import("./statisk/js/tilfeldig.js");
      const { MINSTETID, TIDER } = await import("./statisk/js/klassekamp/tider.js");
      const k = await import("./statisk/js/klassekamp/sporsmal.js");
      const mangler = [], forLang = [], feilTid = [], tomme = [];
      for (const t of TYPER) {
        const d = (t.innstillinger || []).find((x) => x.type === "flervalg");
        for (const v of d ? d.valg.map((x) => x.verdi) : []) {
          const innst = { ...standardInnst(t), [d.id]: [v] };
          let gir = false;
          for (let i = 0; i < 40 && !gir; i++) gir = k.passerKamp(t.lag(lagTilfeldigFra(i), innst), t);
          if (gir && !MINSTETID[t.id]?.[v]) mangler.push(`${t.id}: ${v}`);
        }
        for (const [v, tid] of Object.entries(MINSTETID[t.id] || {})) if (!TIDER.includes(tid)) feilTid.push(`${t.id}: ${v}`);
      }
      let n = 0;
      for (const fag of ["", "1T", "R1", "GR"]) for (const tema of new Set(TYPER.flatMap((t) => t.tema))) {
        if (!k.alleITema(tema, fag).length) continue;
        if (!k.antallITema(tema, fag, k.anbefaltTid(tema, fag, 10), 10)) tomme.push(`${fag} ${tema}`);
        for (const tid of TIDER) for (const b of k.temaOppsett(tema, fag, "", tid).blokker) {
          n++;
          const d = TYPER.find((t) => t.id === b.type).innstillinger.find((x) => x.type === "flervalg");
          for (const v of b.innst[d.id]) if (MINSTETID[b.type][v] > tid) forLang.push(`${tema} ${tid} s: ${b.type} ${v}`);
        }
      }
      return { mangler, forLang, feilTid, tomme, n };
    });
    sjekk(!r.mangler.length && !r.feilTid.length, "klassekamp: alle varianter som gir spørsmål, har en minstetid", [...r.mangler, ...r.feilTid].join(" | "));
    sjekk(!r.forLang.length && r.n > 100, `klassekamp: ingen tema gir spørsmål som trenger mer tid enn valgt (${r.n} oppsett)`, r.forLang.slice(0, 5).join(" | "));
    const std = await s.evaluate(async () => {
      const k = await import("./statisk/js/klassekamp/sporsmal.js"), ut = [];
      const { TYPER } = await import("./statisk/js/oppgavegenerator/hefte.js");
      for (const fag of ["1T", "R1"]) for (const tema of new Set(TYPER.flatMap((t) => t.tema))) {
        if (!k.alleITema(tema, fag).length) continue;
        if (k.antallITema(tema, fag, 20, 10) < 10) ut.push(`${fag} ${tema}: for få`);
        const { sporsmal } = k.lagKamp(k.temaOppsett(tema, fag, "", 20), 20);
        if (new Set(sporsmal.map((x) => x.tekst)).size !== sporsmal.length) ut.push(`${fag} ${tema}: samme spørsmål to ganger`);
      }
      return ut;
    });
    sjekk(!std.length, "klassekamp: alle temaene i 1T og R1 har nok korte spørsmål til en standardkamp, uten gjentakelser", std.join(", "));
    sjekk(!r.tomme.length, "klassekamp: alle temaene gir spørsmål på den anbefalte tiden", r.tomme.join(", "));
    const u1 = await s.textContent("#kk-utvalg");
    sjekk(u1.includes("På 20 sekunder kommer:") && u1.includes("Kvadratsetningene") && /Trenger mer tid:.*Polynomdivisjon \(60 sekunder\)/.test(u1), "klassekamp: siden viser hva som kommer på 20 sekunder, og hva som trenger mer tid", u1);
    await s.selectOption("#fagvalg", "GR");
    await s.click('#kk-temaer [data-tema="geometri"]');
    sjekk(await s.isDisabled("#kk-standard") && !(await s.isChecked("#kk-standard")) && (await s.inputValue("#kk-tid")) === "30" && await s.isEnabled("#kk-tid"), "klassekamp: et tema med for få korte spørsmål har ikke standardkamp, og får mer tid", await s.inputValue("#kk-tid"));
    await s.selectOption("#fagvalg", "1T");
    await s.click('#kk-temaer [data-tema="derivasjon"]');
    sjekk(await s.isChecked("#kk-standard") && (await s.inputValue("#kk-tid")) === "20", "klassekamp: standardkampen kommer tilbake når temaet har nok korte spørsmål");
    await s.locator("#kk-standard").uncheck({ force: true });
    await s.selectOption("#kk-tid", "120");
    sjekk((await s.textContent("#kk-utvalg")).includes("Topp- og bunnpunkter") && !(await s.textContent("#kk-utvalg")).includes("Trenger mer tid"), "klassekamp: med 2 minutter er alle oppgavetypene i temaet med", await s.textContent("#kk-utvalg"));
    await s.click("#kk-lag");
    await s.waitForSelector("#kk-lobby:not([hidden])", { timeout: 5000 }).catch(() => {});
    sjekk(await s.isVisible("#kk-lobby") && (await s.evaluate(() => window.mattelabKlassekamp.kamp())).tid === 120, "klassekamp: serveren godtar 2 minutter per spørsmål");
    await s.evaluate(() => localStorage.clear());
    const h = await s.evaluate(async () => { const m = await import("./statisk/js/oppgavegenerator/hefte.js"); const o = m.tomtOppsett(); o.blokker.push(m.nyBlokk(m.TYPER.find((t) => t.id === "polynomlikninger"))); return m.tilKortLenke(o); });
    await s.goto(BASE + "klassekamp.html?h=" + encodeURIComponent(h), { waitUntil: "networkidle" });
    sjekk((await s.textContent("#kk-utvalg")).includes("bør få mer enn 20 sekunder"), "klassekamp: et sett fra generatoren filtreres ikke, men siden sier fra om tiden", await s.textContent("#kk-utvalg"));
    await s.setViewportSize({ width: 360, height: 800 });
    sjekk(await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "klassekamp: lærersiden har ingen sideveis rulling på 360 px");
    await ctx.close();
  }
  // Læreren lager en standardkamp i algebra
  const { ctx: lk, s: l } = await lag();
  await l.goto(BASE + "klassekamp.html?tema=algebra", { waitUntil: "networkidle" });
  sjekk(await l.isHidden("#kk-ikke-klar") && (await l.getAttribute('#kk-temaer [data-tema="algebra"]', "aria-pressed")) === "true" && await l.isChecked("#kk-standard") && await l.isDisabled("#kk-antall"), "klassekamp: ?tema=algebra velger temaet, og standardkamp er valgt");
  await l.click("#kk-lag");
  await l.waitForSelector("#kk-lobby:not([hidden])");
  const kode = await l.textContent("#kk-kode");
  const kamp = await l.evaluate(() => window.mattelabKlassekamp.kamp());
  sjekk(/^[A-HJ-NP-Z2-9]{5}$/.test(kode) && kamp.sporsmal.length === 10 && kamp.liste === "alle-algebra" && await l.locator("#kk-qr svg").count() === 1, `klassekamp: kampen har kode ${kode}, QR-kode og 10 spørsmål`);
  sjekk(kamp.sporsmal.every((x) => x.alt.length >= 3 && x.alt[x.riktig] && new Set(x.alt).size === x.alt.length), "klassekamp: hvert spørsmål har minst tre ulike alternativer og ett riktig");
  sjekk(await l.isDisabled("#kk-start"), "klassekamp: kampen kan ikke starte før noen er med");
  // To elever blir med
  const elev = async (navn) => {
    const { ctx, s } = await lag(360);
    await s.goto(BASE + `kamp.html?k=${kode}`, { waitUntil: "networkidle" });
    await s.fill("#kamp-navn", navn);
    await s.click("#kamp-bli-med");
    await s.waitForSelector("#kamp-spill:not([hidden])");
    return { ctx, s };
  };
  const { ctx: ek1, s: e1 } = await elev("Kari");
  const { ctx: ek2, s: e2 } = await elev("Ola");
  sjekk((await e1.inputValue("#kamp-kode").catch(() => kode)) && (await e1.textContent("#kamp-innhold")).includes("Du er med"), "klassekamp: eleven blir med med kode fra lenken og kallenavn");
  const { ctx: ek3, s: e3 } = await lag(360);
  await e3.goto(BASE + `kamp.html?k=${kode}`, { waitUntil: "networkidle" });
  await e3.fill("#kamp-navn", "kari");
  await e3.click("#kamp-bli-med");
  await e3.waitForTimeout(300);
  sjekk((await e3.textContent("#kamp-feil")).includes("allerede"), "klassekamp: to elever kan ikke ha samme kallenavn", await e3.textContent("#kamp-feil"));
  await ek3.close();
  await l.waitForFunction(() => document.getElementById("kk-antall-med").textContent.startsWith("2 elever"), null, { timeout: 5000 }).catch(() => {});
  sjekk((await l.textContent("#kk-antall-med")) === "2 elever er med" && await l.isEnabled("#kk-start"), "klassekamp: læreren ser elevene i venterommet", await l.textContent("#kk-antall-med"));
  // Spørsmål 1: Kari svarer riktig, Ola feil
  await l.click("#kk-start");
  await e1.waitForSelector("[data-valg]");
  await e2.waitForSelector("[data-valg]");
  const s0 = kamp.sporsmal[0];
  const fasitForSvar = await kall("ml_kk_status", { p_kode: kode, p_spiller: "00000000-0000-0000-0000-000000000000" });
  sjekk(fasitForSvar.r.tilstand.fase === "spm" && fasitForSvar.r.tilstand.fasit === null && !(await e1.content()).includes("riktig"), "klassekamp: mens spørsmålet vises, vet ikke elevenes mobiler fasiten");
  sjekk(await e1.locator("[data-valg]").count() === s0.alt.length && (await e1.textContent(".kamp-nr")).startsWith("Spørsmål 1 av 10"), "klassekamp: eleven ser spørsmålet og en knapp per alternativ");
  const feilValg = s0.alt.findIndex((_, i) => i !== s0.riktig);
  await e1.click(`[data-valg="${s0.riktig}"]`);
  await e2.click(`[data-valg="${feilValg}"]`);
  await l.waitForSelector("#kk-neste:not([hidden])", { timeout: 6000 }).catch(() => {});
  sjekk(await l.isVisible("#kk-neste"), "klassekamp: når alle har svart, viser tavla svaret med en gang");
  const fordeling = await l.$$eval("#kk-alt .kk-antall-svar", (x) => x.map((y) => y.textContent.replace("✓ ", "")));
  sjekk(fordeling[s0.riktig] === "1" && fordeling[feilValg] === "1" && await l.locator("#kk-alt .kk-riktig").count() === 1, "klassekamp: tavla viser hvor mange som valgte hvert alternativ, og det riktige", fordeling.join(","));
  sjekk((await l.textContent("#kk-forklaring")).includes(`Én valgte ${"ABCD"[feilValg]}`) && (!s0.hva[feilValg] || (await l.textContent("#kk-forklaring")).length > 30), "klassekamp: tavla forklarer den vanligste feilen", await l.textContent("#kk-forklaring"));
  await e1.waitForSelector(".kamp-riktig", { timeout: 4000 }).catch(() => {});
  await e2.waitForSelector(".kamp-feil.kamp-stor", { timeout: 4000 }).catch(() => {});
  const p1 = await e1.textContent("#kamp-innhold");
  sjekk(/Riktig! \+\d{3,4} poeng/.test(p1) && p1.includes("1. plass"), "klassekamp: Kari får poeng og ser plassen sin", p1);
  sjekk((await e2.textContent("#kamp-innhold")).includes("Riktig svar var"), "klassekamp: Ola ser det riktige svaret");
  // Læreren laster siden på nytt midt i kampen: kampen fortsetter
  await l.click("#kk-neste");
  await e1.waitForSelector("[data-valg]");
  await l.reload({ waitUntil: "networkidle" });
  await l.waitForSelector("#kk-spm:not([hidden])");
  sjekk((await l.textContent("#kk-spm-nr")) === "Spørsmål 2 av 10", "klassekamp: kampen fortsetter når lærerens side lastes på nytt");
  // Resten av spørsmålene uten svar
  for (let i = 1; i < 10; i++) {
    await l.waitForSelector("#kk-vis-svar:not([hidden])");
    await l.click("#kk-vis-svar");
    await l.waitForSelector("#kk-neste:not([hidden])");
    await l.click("#kk-neste");
  }
  await l.waitForSelector("#kk-slutt:not([hidden])");
  sjekk((await l.textContent(".kk-pall-1 .kk-pall-navn")) === "Kari" && (await l.textContent("#kk-til-liste")).includes("Algebra"), "klassekamp: resultatet har Kari på toppen og lenke til topplisten for algebra");
  // Kari legger seg på den felles topplisten
  await e1.waitForSelector("#kamp-liste-skjema", { timeout: 4000 });
  await e1.fill("#kamp-skole", "Testskolen");
  await e1.click("#kamp-liste-skjema button");
  await e1.waitForTimeout(400);
  sjekk((await e1.textContent("#kamp-innhold")).includes("1. plass"), "klassekamp: eleven kan legge seg på den felles topplisten etter kampen");
  sjekk(await e1.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "klassekamp: elevsiden har ingen sideveis rulling på 360 px");
  const { ctx: tk, s: t } = await lag();
  await t.goto(BASE + "toppliste.html?liste=alle-algebra", { waitUntil: "networkidle" });
  await t.waitForTimeout(300);
  sjekk((await t.textContent("#tl-rader")).includes("Kari") && (await t.textContent("#tl-rader")).includes("Testskolen") && !(await t.textContent("#tl-rader")).includes("Ola"), "toppliste: Kari står på listen, Ola ikke (han valgte det ikke)");
  // Ola legger seg også på topplisten, og læreren fjerner ham igjen
  await e2.waitForSelector("#kamp-liste-skjema", { timeout: 4000 });
  await e2.click("#kamp-liste-skjema button");
  await e2.waitForTimeout(400);
  await t.reload({ waitUntil: "networkidle" }); await t.waitForTimeout(300);
  const medOla = (await t.textContent("#tl-rader")).includes("Ola");
  await l.click("#kk-fjern-liste summary");
  await l.selectOption("#kk-fjern-navn", "Ola");
  l.once("dialog", (d) => d.accept());
  await l.click("#kk-fjern-knapp");
  await l.waitForTimeout(500);
  await t.reload({ waitUntil: "networkidle" }); await t.waitForTimeout(300);
  sjekk(medOla && !(await t.textContent("#tl-rader")).includes("Ola") && (await t.textContent("#tl-rader")).includes("Kari") && !(await l.textContent("#kk-slutt")).includes("Ola"), "toppliste: læreren kan fjerne et navn fra topplisten samme dag som kampen");
  sjekk(await t.isHidden("#tl-mine"), "toppliste: en annen nettleser ser ingen «Dine resultater»");
  // Bare den samme nettleseren kan fjerne et resultat
  const kariId = await e1.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("mattelab.klassekamp-spiller-")).map((k) => localStorage.getItem(k))[0]);
  const mine = await kall("ml_kk_mine", { p_spillere: [kariId] });
  const fremmed = await kall("ml_kk_fjern_meg", { p_spiller: "00000000-0000-0000-0000-000000000000", p_id: mine.r?.[0]?.id });
  sjekk(mine.r?.length === 1 && mine.r[0].navn === "Kari" && (fremmed.feil || "").includes("Fant ikke"), "toppliste: et resultat kan bare fjernes med spiller-id-en fra nettleseren som la det til", JSON.stringify([mine, fremmed]).slice(0, 200));
  // Kari fjerner seg selv
  await e1.goto(BASE + "toppliste.html?liste=alle-algebra", { waitUntil: "networkidle" });
  await e1.waitForSelector("#tl-mine:not([hidden])", { timeout: 4000 }).catch(() => {});
  const viste = (await e1.textContent("#tl-mine-liste")).includes("Kari");
  e1.once("dialog", (d) => d.accept());
  await e1.click("#tl-mine-liste [data-fjern]");
  await e1.waitForTimeout(500);
  sjekk(viste && (await e1.textContent("#tl-mine-melding")) === "Resultatet er fjernet." && !(await e1.textContent("#tl-rader")).includes("Kari") && await e1.isHidden("#tl-mine"), "toppliste: eleven ser sitt eget resultat og kan fjerne det");
  sjekk((await kall("ml_kk_mine", { p_spillere: [kariId] })).r.length === 0, "toppliste: resultatet er slettet helt i databasen");
  // Fra oppgavegeneratoren: eget sett, ingen felles toppliste
  await t.goto(BASE + "oppgavegenerator.html?tema=potenser", { waitUntil: "networkidle" });
  const kkLenke = await t.getAttribute("#gen-klassekamp", "href");
  await t.goto(new URL(kkLenke, BASE + "oppgavegenerator.html").href, { waitUntil: "networkidle" });
  sjekk(await t.isVisible("#kk-fra-sett") && await t.isDisabled("#kk-standard") && !(await t.isChecked("#kk-standard")), "klassekamp: fra generatoren brukes settet, uten felles toppliste");
  sjekk(pk.length === 0, "klassekamp: ingen JS-feil", pk.join(" | "));
  for (const c of [lk, ek1, ek2, tk]) await c.close();
  // Uten server (adressen er ikke fylt inn): sidene sier fra
  const { side: u, kontekst: ku } = await nySide();
  await ku.addInitScript(() => { window.mattelabKlassekampTest = { adresse: "", nokkel: "" }; });
  {
    // Serveren svarer ikke (for eksempel satt på pause): læreren ser det med en gang, og en kamp i gang blir ikke glemt
    const nc = await nettleser.newContext();
    await nc.addInitScript(() => { window.mattelabKlassekampTest = { adresse: "https://nede.supabase.co", nokkel: "test" }; });
    let status = 540;
    await nc.route("https://nede.supabase.co/**", (r) => (status ? r.fulfill({ status, contentType: "application/json", body: '{"message":"Project paused"}' }) : r.abort()));
    const n = await nc.newPage();
    await n.goto(BASE + "klassekamp.html", { waitUntil: "networkidle" });
    sjekk(await n.isVisible("#kk-nede") && (await n.textContent("#kk-nede")).includes("satt på pause"), "klassekamp: læreren får beskjed når serveren er satt på pause");
    status = 0;
    await n.evaluate(() => localStorage.setItem("mattelab.klassekamp-okt", JSON.stringify({ kode: "ABCDE", hemmelig: "x", sporsmal: [], laget: Date.now() })));
    await n.reload({ waitUntil: "networkidle" });
    sjekk(await n.isVisible("#kk-nede") && await n.isVisible("#kk-oppsett") && await n.evaluate(() => localStorage.getItem("mattelab.klassekamp-okt") !== null), "klassekamp: en kamp i gang huskes når serveren ikke svarer");
    await nc.close();
  }
  await u.goto(BASE + "klassekamp.html", { waitUntil: "networkidle" });
  sjekk(await u.isVisible("#kk-ikke-klar"), "klassekamp: uten server sier siden at den ikke er satt opp ennå");
  await u.goto(BASE + "kamp.html", { waitUntil: "networkidle" });
  sjekk(await u.isVisible("#kamp-ikke-klar") && await u.isDisabled("#kamp-bli-med"), "klassekamp: elevsiden sier det samme");
  await ku.close();
}

// ---------------------------------------------------------------- 20. Klar for 1T
console.log("\n20. Klar for 1T: kartlegging, din vei, øving, sjekkpunkt, test og lærersiden");
{
  const { side: g, kontekst: kg, problemer: pg } = await nySide();
  await g.goto(BASE + "klar-for-1t.html", { waitUntil: "networkidle" });
  sjekk(await g.locator("#gr-deler-liste li").count() === 8 && await g.isVisible("#gr-start"), "klar for 1T: åtte deler, og en knapp for å starte");
  // Logikken alene
  const logikk = await g.evaluate(async () => {
    const m = await import("./statisk/js/grunnlag/kartlegging.js");
    const fr = await import("./statisk/js/grunnlag/fremdrift.js");
    const { FORKLARINGER } = await import("./statisk/js/grunnlag/forklaringer.js");
    const { tilHtml } = await import("./statisk/js/oppgavegenerator/tekst.js");
    const { feilOrdbok } = await import("./statisk/js/grunnlag/ordbok.js");
    const spill = (svarer) => { let k = m.nyKartlegging(11); let n = 0; while (!k.ferdig && n < 100) { k = m.registrer(k, svarer(k), svarer(k) ? "" : "Delte feil vei."); n++; } return { k, n }; };
    const alle = spill(() => true), ingen = spill(() => false), steg3 = spill((k) => k.steg <= 3);
    // Fremdrift fra koden eleven sendte, og anbefalingen
    const f = fr.fraKode("MLG1:20261215:43111121:00020020");
    const a = fr.anbefalt(f);
    let g2 = f; const mestring = [];
    for (const r of [true, false, true, true, true]) { const x = fr.registrerOving(g2, 4, 2, r); g2 = x.f; mestring.push(x.mestret); }
    const ord0 = feilOrdbok();
    // Ola: steg 3 i alt, med to ekte typiske feil fra brøk
    const kode = fr.fremdriftskode({ ...fr.fraKartlegging(fr.nyFremdrift(), steg3.k), feil: Object.keys(ord0).filter((x) => x[0] === "1").slice(0, 2) }, "Ola Nordmann");
    const forkl = Object.entries(FORKLARINGER).flatMap(([id, s]) => Object.entries(s).map(([n, x]) => [`${id}.${n}`, [...x.tekst, x.tips].map(tilHtml).join("")]));
    const ord = feilOrdbok();
    return { alle: [alle.n, alle.k.mestret.join("")], ingen: [ingen.n, ingen.k.mestret.join("")], steg3: steg3.k.mestret.join(""),
      anbefalt: a, mestring, naa: g2.naa.join(""), kode, lest: fr.lesKode(kode), forklaringer: forkl.length, katex: forkl.filter(([, h]) => h.includes("katex-error")).map(([n]) => n),
      ordbok: Object.keys(ord).length, ordbokDekker: fr.lesKode(kode).feil.every((n) => n in ord) };
  });
  sjekk(logikk.alle[0] === 24 && logikk.alle[1] === "44444444", "kartlegging: alt riktig gir steg 4 i alle delene etter 24 oppgaver", JSON.stringify(logikk.alle));
  sjekk(logikk.ingen[0] === 32 && logikk.ingen[1] === "00000000", "kartlegging: ingenting riktig gir steg 0 etter fire oppgaver per del", JSON.stringify(logikk.ingen));
  sjekk(logikk.steg3 === "33333333", "kartlegging: en elev som klarer steg 3, men ikke 4, får steg 3", logikk.steg3);
  sjekk(logikk.anbefalt.i === 4 && logikk.anbefalt.steg === 2, "din vei: koden 43111121 gir algebra, steg 2 som det viktigste nå", JSON.stringify(logikk.anbefalt));
  sjekk(JSON.stringify(logikk.mestring) === "[false,false,false,false,true]" && logikk.naa[4] === "2", "øving: steget er mestret med 4 riktige av de 5 siste", JSON.stringify(logikk.mestring));
  sjekk(/^MLG2:\d{8}:33333333:33333333:-:[0-9a-z,]+:Ola_Nordmann$/.test(logikk.kode) && logikk.lest.navn === "Ola Nordmann" && logikk.lest.feil.length === 2 && logikk.ordbokDekker, "koden: MLG2 med kartlagt, nå, test, typiske feil og navn, og lærersiden finner forklaringen til feilene", logikk.kode);
  sjekk(logikk.forklaringer === 32 && logikk.katex.length === 0, "forklaringer: 32 forklaringer, alle uten formelfeil", logikk.katex.join(", "));
  // Kartlegging på siden: svar riktig på alt
  await g.click("#gr-start");
  let n = 0;
  while (await g.isVisible("#gr-kart") && n < 40) {
    const t = await g.evaluate(() => { const x = window.mattelabKlarFor1T.naa(); return x.typeDef.fasit(x.o).tekst; });
    await g.fill("#gr-svar", t); await g.press("#gr-svar", "Enter"); await g.waitForTimeout(40); n++;
  }
  sjekk(await g.isVisible("#gr-vei") && n === 24 && (await g.textContent("#gr-anbefalt")).includes("Alle delene er ferdige"), `kartlegging: med riktige svar er eleven ferdig etter ${n} oppgaver, og din vei sier at alt er ferdig`);
  // Fortsett med koden fra en annen maskin
  await g.click("#gr-igjen");
  await g.locator("summary", { hasText: "Har du en kode" }).click();
  await g.fill("#gr-hent-kode", "MLG1:20261215:43111121:00020020");
  g.once("dialog", (d) => d.accept());
  await g.click("#gr-hent-skjema button");
  await g.waitForTimeout(200);
  sjekk((await g.textContent("#gr-anbefalt")).includes("Algebra, steg 2"), "din vei: koden fra en annen maskin gir den samme fremdriften", await g.textContent("#gr-anbefalt"));
  // Øving på algebra, steg 2
  await g.click("#gr-anbefalt button");
  sjekk(await g.isVisible("#gr-ov") && (await g.textContent("#gr-ov-steg")).includes("Steg 2 av 4") && await g.getAttribute("#gr-forklaring", "open") !== null, "øving: steget har en forklaring som er åpen første gang");
  await g.click("#gr-se-eksempel");
  await g.click("#gr-eks-neste");
  sjekk(await g.locator("#gr-eksempel .gr-losning li").count() === 2, "øving: eksempelet viser løsningen ett steg om gangen");
  // Feil, så hint, så riktig: teller ikke mot mestring
  const feilSvar = await g.evaluate(() => { const x = window.mattelabKlarFor1T.ov(); return (x.typeDef.feil(x.o)[0]?.svar || "$999$").replace(/\$/g, "").replace(/[{}]/g, ""); });
  await g.fill("#gr-ov-svar", feilSvar); await g.press("#gr-ov-svar", "Enter"); await g.waitForTimeout(60);
  sjekk((await g.textContent("#gr-tilbakemelding")).startsWith("Ikke riktig ennå"), "øving: et feil svar gir en ny sjanse", await g.textContent("#gr-tilbakemelding"));
  await g.click("#gr-hint");
  sjekk(await g.isVisible("#gr-hintliste li"), "øving: hint vises ett om gangen");
  const t1 = await g.evaluate(() => { const x = window.mattelabKlarFor1T.ov(); return x.typeDef.fasit(x.o).tekst; });
  await g.fill("#gr-ov-svar", t1); await g.press("#gr-ov-svar", "Enter"); await g.waitForTimeout(60);
  sjekk((await g.textContent("#gr-tilbakemelding")).includes("Riktig") && (await g.evaluate(() => window.mattelabKlarFor1T.fremdrift().ov["4.2"])).join() === "false", "øving: bare første forsøk uten hint teller (her feil)");
  // Øv til mestring
  for (n = 0; n < 15 && !(await g.locator(".gr-mestret-boks").count()); n++) {
    await g.click("#gr-neste");
    const t = await g.evaluate(() => { const x = window.mattelabKlarFor1T.ov(); return x.typeDef.fasit(x.o).tekst; });
    await g.fill("#gr-ov-svar", t); await g.press("#gr-ov-svar", "Enter"); await g.waitForTimeout(50);
  }
  sjekk(await g.locator(".gr-mestret-boks").count() === 1 && (await g.evaluate(() => window.mattelabKlarFor1T.fremdrift().naa[4])) === 2, `øving: steg 2 er mestret etter ${n} oppgaver til, med en knapp videre til steg 3`);
  // Sjekkpunkt for tall (alle stegene er kartlagt): ett feil, fire riktige er bestått
  await g.click("#gr-ov [data-til-vei]");
  await g.evaluate(() => { const f = window.mattelabKlarFor1T.fremdrift(); f.naa[1] = 4; });
  await g.click('#gr-kartet [data-ov="1"][data-steg="4"]');
  await g.click("#gr-ov [data-til-vei]");
  await g.locator('#gr-kartet [data-sjekk="1"]').click();
  for (let i = 0; i < 5; i++) {
    const t = await g.evaluate(() => { const p = window.mattelabKlarFor1T.prov(); const x = p.liste[p.nr]; return x.typeDef.fasit(x.o).tekst; });
    if (i === 0) await g.click("#gr-prov-vet-ikke"); else { await g.fill("#gr-prov-svar", t); await g.press("#gr-prov-svar", "Enter"); }
    await g.waitForTimeout(40);
  }
  sjekk((await g.textContent("#gr-prov-innhold")).includes("Bestått") && (await g.evaluate(() => window.mattelabKlarFor1T.fremdrift().naa[1])) === 5 && await g.locator(".gr-gjennomgang li").count() === 1, "sjekkpunkt: 4 av 5 er bestått, og oppgaven eleven ikke fikk til, vises med svar");
  // Testen
  await g.click("#gr-prov [data-til-vei]");
  await g.click("#gr-test-start");
  for (let i = 0; i < 16; i++) {
    const t = await g.evaluate(() => { const p = window.mattelabKlarFor1T.prov(); const x = p.liste[p.nr]; return x.typeDef.fasit(x.o).tekst; });
    if (i < 4) await g.click("#gr-prov-vet-ikke"); else { await g.fill("#gr-prov-svar", t); await g.press("#gr-prov-svar", "Enter"); }
    await g.waitForTimeout(30);
  }
  sjekk((await g.textContent("#gr-prov-info")) === "12 av 16 riktige." && (await g.textContent("#gr-prov-innhold")).includes("god vei"), "testen: 12 av 16 er ikke bestått, og siden sier hva eleven skal øve mer på", await g.textContent("#gr-prov-info"));
  await g.click("#gr-prov [data-til-vei]");
  await g.fill("#gr-navn", "Kari");
  const kode = await g.textContent("#gr-kodetekst");
  sjekk(/^MLG2:20261215:43111121:45112121:12:-:Kari$/.test(kode), "koden: viser kartleggingen, fremdriften (algebra steg 2, brøk ferdig), testen og navnet", kode);
  // Lenken fra lærersiden åpner øvingen direkte
  await g.goto(BASE + "klar-for-1t.html?ov=gr-potenser&steg=2", { waitUntil: "networkidle" });
  sjekk(await g.isVisible("#gr-ov") && (await g.textContent("#gr-ov-tittel")) === "Potenser og kvadratrot", "øving: ?ov=gr-potenser&steg=2 åpner øvingen på steget");
  await g.setViewportSize({ width: 360, height: 800 });
  sjekk(await g.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "øving: ingen sideveis rulling på 360 px");
  // Lærersiden
  await g.setViewportSize({ width: 1280, height: 900 });
  await g.goto(BASE + "klar-for-1t-laerer.html", { waitUntil: "networkidle" });
  await g.fill("#kl-koder", `Fra Kari: MLG1:20261215:43111121:00020020:Kari takk\n${kode}\nOla: ${logikk.kode}`);
  await g.waitForTimeout(300);
  sjekk((await g.textContent("#kl-melding")).startsWith("3 koder fra 2 elever") && await g.locator(".kl-elev").count() === 2, "lærersiden: finner kodene i en chat og grupperer dem per elev", await g.textContent("#kl-melding"));
  const kari = g.locator(".kl-elev", { hasText: "Kari" });
  sjekk(JSON.stringify(await kari.locator(".kl-tid .kl-verdi").allTextContents()) === '["14 av 32","16 av 32"]' && (await kari.locator(".kl-viktigst").textContent()).includes("Algebra, steg 3"), "lærersiden: viser utviklingen og hva som er viktigst nå");
  sjekk(await kari.locator(".kl-graf li").count() === 8 && await kari.locator(".kl-graf .kl-r-start").count() === 14 && await kari.locator(".kl-graf .kl-r-ny").count() === 2 && (await kari.locator(".kl-ros").textContent()).includes("Kari har mestret 2 nye steg"), "lærersiden: figuren viser stegene fra kartleggingen og de nye stegene i hver del");
  const ola = g.locator(".kl-elev", { hasText: "Ola Nordmann" });
  sjekk(await ola.locator(".kl-feil li").count() > 0, "lærersiden: de typiske feilene står i klartekst");
  const arbeidsark = await kari.locator('a:text-is("Arbeidsark")').first().getAttribute("href");
  const e = await kg.newPage();
  e.on("pageerror", (x) => pg.push("arbeidsark: " + x.message));
  await e.goto(new URL(arbeidsark, BASE + "klar-for-1t-laerer.html").href, { waitUntil: "networkidle" });
  sjekk(await e.locator(".gen-blokk").count() === 1 && (await e.inputValue("#gen-tittel")).includes("steg"), "lærersiden: «Arbeidsark» åpner generatoren med oppgavetypen på riktig steg");
  // Navn på en kode uten navn, og koder som slås sammen
  await g.fill("#kl-koder", `MLG1:20261215:43111121:00020020\nNy: ${kode.replace(/:Kari$/, "")}\n${kode.replace(/:Kari$/, ":Per")}`);
  await g.waitForTimeout(200);
  sjekk(JSON.stringify(await g.$$eval(".kl-elev > h2", (l) => l.map((x) => x.textContent))) === '["Uten navn","Per"]', "lærersiden: koder uten navn vises sammen som «Uten navn»");
  await g.locator('.kl-elev[data-navn="Uten navn"] .kl-navn input').fill("Per");
  await g.locator('.kl-elev[data-navn="Uten navn"] .kl-navn button[type=submit]').click();
  await g.waitForTimeout(200);
  const nyeKoder = await g.inputValue("#kl-koder");
  sjekk(JSON.stringify(await g.$$eval(".kl-elev > h2", (l) => l.map((x) => x.textContent))) === '["Per"]' && nyeKoder.startsWith("MLG1:20261215:43111121:00020020:Per\nNy: MLG2:") && (await g.textContent("#kl-melding")) === "Kodene har nå navnet Per.", "lærersiden: navnet legges inn i kodene, og eleven slås sammen med koden som hadde navnet", nyeKoder);
  await g.reload({ waitUntil: "networkidle" });
  sjekk(await g.locator(".kl-elev").count() === 1 && await g.locator(".kl-tid li").count() === 2, "lærersiden: navnet huskes etter ny innlasting");
  // Utskrift av fremgangen
  await g.evaluate(() => { window.print = () => { window.utskrift = document.body.classList.contains("kl-skriver") && !!document.querySelector(".kl-elev.kl-valgt"); }; });
  await g.click(".kl-elev [data-skriv]");
  sjekk(await g.evaluate(() => window.utskrift === true), "lærersiden: «Skriv ut fremgangen» velger eleven før utskrift");
  await g.evaluate(() => { document.body.classList.add("kl-skriver"); document.querySelector(".kl-elev").classList.add("kl-valgt"); });
  await g.emulateMedia({ media: "print" });
  sjekk(await g.isVisible(".kl-rapport-hode") && await g.isVisible(".kl-graf") && await g.isHidden(".kl-tabell") && await g.isHidden("#kl-koder") && await g.isHidden(".gen-om") && (await g.textContent(".kl-rapport-hode h2")) === "Fremgang for Per", "lærersiden: utskriften viser bare fremgangen, uten kodene, tabellen og lenkene");
  await g.emulateMedia({ media: "screen" });
  sjekk(pg.length === 0, "klar for 1T: ingen JS-feil", pg.join(" | "));
  await kg.close();
}

// ---------------------------------------------------------------- 21. Kartlegging i 1T
console.log("\n21. Kartlegging i 1T: generatoren, elevene og klasseoversikten");
{
  const { side: g, kontekst: kg, problemer: pg } = await nySide();
  // Nivåene: alle gir fasit som godtar sitt eget svar
  await g.goto(BASE + "oppgavegenerator.html?fag=1T", { waitUntil: "networkidle" });
  const niva = await g.evaluate(async () => {
    const { NIVAER, emneFra } = await import("./statisk/js/lop/emner.js");
    const { TYPER } = await import("./statisk/js/oppgavegenerator/hefte.js");
    const { sjekk } = await import("./statisk/js/sprint/retting.js");
    const { lagTilfeldigFra } = await import("./statisk/js/tilfeldig.js");
    const { tilHtml } = await import("./statisk/js/oppgavegenerator/tekst.js");
    const feil = [], ut = {}; let n = 0;
    for (const fag of ["1T", "R1"]) { let forkl = 0; for (const id of Object.keys(NIVAER[fag])) {
      const e = emneFra(TYPER.find((t) => t.id === id), fag);
      for (let s = 1; s <= e.antallSteg; s++) {
        const fk = e.forklaring(s); forkl++;
        if ([...fk.tekst, fk.tips, e.steg[s]].map(tilHtml).join("").includes("katex-error")) feil.push(`${id} ${s}: formelfeil i forklaringen`);
        for (let i = 0; i < 150; i++) {
          const o = e.lagSteg(s, lagTilfeldigFra(777 * s + i)), f = e.fasit(o); n++;
          if (!f || (f.tekst != null && !sjekk(f, f.tekst).riktig)) { feil.push(`${fag} ${id} nivå ${s}: fasit`); break; }
        }
      }
    } ut[fag] = `${Object.keys(NIVAER[fag]).length}/${forkl}`; }
    return { ut, n, feil: feil.slice(0, 5) };
  });
  sjekk(niva.ut["1T"] === "31/83" && niva.ut.R1 === "16/46" && niva.feil.length === 0, `kartlegging: oppgavetyper/nivåer med forklaringer ${JSON.stringify(niva.ut)}, og fasiten stemmer i ${niva.n} oppgaver`, niva.feil.join(" | "));
  // Læreren velger algebra og likninger og «Kartlegging»
  for (const t of ["algebra", "likninger"]) await velgTema(g, t);
  await velgArk(g, "Kartlegging");
  await g.waitForTimeout(500);
  sjekk(await g.locator("#gen-ark .kp-emne").count() === 8 && (await g.textContent("#gen-ark .ark-varsel")).includes("Hvilken passer ikke inn?"), "kartlegging: planen viser emnene og nivåene, og sier hvilke typer som ikke kan kartlegges ennå");
  const elevH = await g.getAttribute("#gen-elevlenke", "href"), klasseH = await g.getAttribute("#gen-klasse", "href");
  sjekk(elevH.includes("kartlegging.html?h=") && klasseH.includes("kartlegging-oversikt.html?h=") && elevH.split("?")[1] === klasseH.split("?")[1], "kartlegging: lenken til elevene går til kartleggingen, og klasseoversikten har det samme settet");
  // Bare figuroppgaver som ikke kan kartlegges: kortet skjules
  const { side: g2, kontekst: kg2 } = await nySide();
  await g2.goto(BASE + "oppgavegenerator.html?fag=1T", { waitUntil: "networkidle" });
  if (await g2.locator(".gen-blokk").count()) { g2.once("dialog", (d) => d.accept()); await g2.click("#gen-tom"); }
  await velgType(g2, "passer-ikke-inn"); await g2.waitForTimeout(300);
  sjekk(await g2.locator('.gen-arkkort:has(input[value="kartlegging"])').isHidden() && (await g2.textContent("#gen-skjulte")).includes("Kartleggingen trenger"), "kartlegging: med bare typer som ikke kan kartlegges, er kortet skjult, og meldingen sier hvorfor");
  await kg2.close();
  // En sterk elev og en svak elev
  const elev = async (svar) => {
    const e = await kg.newPage();
    e.on("pageerror", (x) => pg.push("elev: " + x.message));
    await e.goto(new URL(elevH, BASE).href, { waitUntil: "networkidle" });
    await e.evaluate(() => localStorage.clear());
    await e.reload({ waitUntil: "networkidle" });
    await e.click("#gr-start");
    let n = 0, typisk = false;
    while (await e.isVisible("#gr-kart") && n < 60) {
      const x = await e.evaluate(() => { const y = window.mattelabKartlegging.naa(); const f = y.typeDef.feil(y.o); return { t: y.typeDef.fasit(y.o).tekst, f: f[0]?.svar, del: y.del }; });
      if (svar === "riktig") { await e.fill("#gr-svar", x.t); await e.press("#gr-svar", "Enter"); }
      else if (x.f && !typisk && x.del === 0) { await e.fill("#gr-svar", x.f.replace(/\$/g, "").replace(/\\left|\\right/g, "").replace(/\\dfrac\{([^}]*)\}\{([^}]*)\}/g, "($1)/($2)").replace(/[{}]/g, "").replace(/\\cdot/g, "*")); await e.press("#gr-svar", "Enter"); typisk = true; }
      else await e.click("#gr-vet-ikke");
      await e.waitForTimeout(30); n++;
    }
    return { e, n };
  };
  const { e: kari, n: n1 } = await elev("riktig");
  sjekk(await kari.isVisible("#gr-vei") && n1 === 13 && (await kari.textContent("#gr-oppsummering")).includes("ferdig med alle emnene"), `kartlegging: med riktige svar er eleven ferdig etter ${n1} oppgaver`);
  await kari.fill("#gr-navn", "Kari");
  const kodeK = await kari.textContent("#gr-kodetekst");
  const { e: ola } = await elev("vet ikke");
  sjekk((await ola.textContent("#gr-anbefalt")).includes("nivå 1") && await ola.locator('#gr-anbefalt a[href*="klar-for-1t.html?ov=gr-algebra"]').count() === 1, "kartlegging: en elev som ikke klarer nivå 1, får en lenke til grunnlaget i Klar for 1T");
  await ola.fill("#gr-navn", "Ola");
  const kodeO = await ola.textContent("#gr-kodetekst");
  sjekk(/^MLT1:[0-9a-z-]+:\d{8}:33233223:33233223:-:-:Kari$/.test(kodeK) && /^MLT1:[0-9a-z-]+:\d{8}:0{8}:0{8}:-:[0-9a-z,]+:Ola$/.test(kodeO), "kartlegging: kodene har settet, nivåene, typiske feil og navnet", `${kodeK} | ${kodeO}`);
  await ola.click("#gr-anbefalt button");
  sjekk((await ola.textContent("#gr-ov-steg")).startsWith("Nivå 1 av 3") && await ola.locator("#gr-forklaring .gr-laer-mer a").count() > 0, "kartlegging: øvingen sier «nivå» og har lenker til mer om emnet");
  // Fortsett på en annen maskin med koden
  const ny = await kg.newPage();
  await ny.goto(new URL(elevH, BASE).href, { waitUntil: "networkidle" });
  await ny.evaluate(() => localStorage.clear()); await ny.reload({ waitUntil: "networkidle" });
  await ny.locator("summary", { hasText: "Har du en kode" }).click();
  await ny.fill("#gr-hent-kode", kodeK);
  await ny.click("#gr-hent-skjema button");
  await ny.waitForTimeout(200);
  sjekk((await ny.textContent("#gr-oppsummering")).includes("ferdig med alle emnene"), "kartlegging: koden tar med fremdriften til en annen maskin");
  await ny.close();
  // Klasseoversikten
  const k = await kg.newPage();
  k.on("pageerror", (x) => pg.push("oversikt: " + x.message));
  await k.goto(new URL(klasseH, BASE).href, { waitUntil: "networkidle" });
  await k.fill("#ko-koder", `${kodeK}\nFra Ola: ${kodeO}\nMLT1:annet:20261216:22:22:-:-:Per`);
  await k.waitForTimeout(300);
  sjekk((await k.textContent("#ko-melding")).startsWith("2 elever. 1 kode er fra en annen kartlegging") && await k.locator(".kp-tabell tbody tr").count() === 2, "klasseoversikt: viser elevene i denne kartleggingen, og holder andre koder utenfor");
  sjekk(await k.locator(".kl-feil li").count() >= 1 && await k.locator(".kp-gruppe").count() === 8, "klasseoversikt: typiske feil som går igjen, og grupper per emne");
  // Hver elev: fremgangen som figur, navn og utskrift
  sjekk(await k.locator(".ko-elev").count() === 2 && await k.locator('.ko-elev[data-navn="Kari"] .kl-graf li').count() === 8 && await k.locator('.ko-elev[data-navn="Kari"] .kl-ferdig').count() === 8, "klasseoversikt: «Hver elev» har fremgangen som figur med en rad per emne");
  await k.fill("#ko-koder", `${kodeK}\nFra Ola: ${kodeO}\n${kodeO.replace(/:Ola$/, "")}`);
  await k.waitForTimeout(300);
  sjekk(JSON.stringify(await k.$$eval(".ko-elev", (l) => l.map((x) => x.dataset.navn))) === '["Kari","Ola","Uten navn"]', "klasseoversikt: en kode uten navn står for seg som «Uten navn»");
  await k.click('.ko-elev[data-navn="Uten navn"] > summary');
  await k.locator('.ko-elev[data-navn="Uten navn"] .kl-navn input').fill("Ola");
  await k.locator('.ko-elev[data-navn="Uten navn"] .kl-navn button[type=submit]').click();
  await k.waitForTimeout(300);
  sjekk(JSON.stringify(await k.$$eval(".ko-elev", (l) => l.map((x) => x.dataset.navn))) === '["Kari","Ola"]' && (await k.inputValue("#ko-koder")).split("\n")[2] === kodeO, "klasseoversikt: navnet legges inn i koden, og eleven slås sammen", await k.inputValue("#ko-koder"));
  await k.evaluate(() => { window.print = () => {}; });
  await k.emulateMedia({ media: "print" });
  await k.click('.ko-elev[data-navn="Kari"] > summary');
  await k.click('.ko-elev[data-navn="Kari"] [data-skriv]');
  sjekk(await k.isHidden(".kp-tabell") && await k.isHidden('.ko-elev[data-navn="Ola"]') && await k.isVisible('.ko-elev[data-navn="Kari"] .kl-graf') && (await k.textContent('.ko-elev[data-navn="Kari"] .kl-rapport-hode h2')) === "Fremgang for Kari", "klasseoversikt: utskriften viser bare fremgangen til eleven");
  await k.emulateMedia({ media: "screen" });
  const ark = await k.locator('.kp-gruppe a:text-is("Arbeidsark")').first().getAttribute("href");
  await k.goto(new URL(ark, BASE + "kartlegging-oversikt.html").href, { waitUntil: "networkidle" });
  sjekk(await k.locator(".gen-blokk").count() === 1 && (await k.inputValue("#gen-tittel")).includes("nivå 1"), "klasseoversikt: «Arbeidsark» åpner generatoren med emnet på riktig nivå");
  // Uten lenke
  await k.goto(BASE + "kartlegging.html", { waitUntil: "networkidle" });
  sjekk(await k.isVisible("#gr-ingen") && await k.isHidden("#gr"), "kartlegging: uten lenke sier siden at læreren må lage en kartlegging");
  sjekk(pg.length === 0, "kartlegging: ingen JS-feil", pg.join(" | "));
  await kg.close();
}

// ---------------------------------------------------------------- 22. Lang kartlegging og R1
console.log("\n22. Kartlegging: lang kartlegging, R1 og svar med flere deler");
{
  const { side: g, kontekst: kg, problemer: pg } = await nySide();
  await g.goto(BASE + "oppgavegenerator.html?fag=1T", { waitUntil: "networkidle" });
  // Svar med flere deler, parameterframstillinger og feilnøkler for mange emner
  const enhet = await g.evaluate(async () => {
    const { sjekk } = await import("./statisk/js/sprint/retting.js");
    const { punktFasit, monotoniFasit } = await import("./statisk/js/oppgavetyper/ekstremalpunkter.js");
    const { linjeFasit } = await import("./statisk/js/oppgavetyper/parameterframstilling.js");
    const { lagKode, lesKode } = await import("./statisk/js/lop/kode1t.js");
    const P = punktFasit([-1, 5], [3, -27]), M = monotoniFasit(1, -1, 3), L = linjeFasit([1, 3], [4, -2]);
    const saker = [[P, "Toppunktet er (-1, 5) og bunnpunktet er (3, -27).", true], [P, "(-1, 5) og (3, -27)", true], [P, "toppunkt (3, -27), bunnpunkt (-1, 5)", false],
      [M, "Vokser for x < -1 og x > 3. Avtar for -1 < x < 3.", true], [M, "avtar: -1<x<3, vokser: x<-1 eller x>3", true], [M, "vokser for -1 < x < 3, avtar for x < -1 eller x > 3", false],
      [L, "x = 5 - 2s, y = 1 + s", true], [L, "[x, y] = [1, 3] + t[2, -1]", true], [L, "x = 2 + 4t, y = 3 - 2t", false], [L, "x = 1 + t^2, y = 3 - 2t", false]];
    const galt = saker.filter(([f, t, v]) => sjekk(f, t).riktig !== v).map(([, t]) => t);
    const f = { dato: new Date(2026, 11, 21).getTime(), kartlagt: Array(17).fill(2), naa: Array(17).fill(3), test: null, feil: ["a1b2c", "g2xyz"] };
    const k = lesKode(lagKode("abc", f, "Ali"));
    return { galt, kode: k && k.naa.length === 17 && k.feil.join(",") === "a1b2c,g2xyz" && k.navn === "Ali" };
  });
  sjekk(enhet.galt.length === 0, "retting: svar med flere deler (topp- og bunnpunkt, vokser og avtar) og parameterframstillinger rettes riktig", enhet.galt.join(" | "));
  sjekk(enhet.kode, "kartlegging: koden har plass til 17 emner, og typiske feil i emne 11–20 (base 36) leses riktig");
  // Lang kartlegging i 1T
  for (const t of ["algebra", "likninger", "funksjoner"]) await velgTema(g, t);
  await velgArk(g, "Kartlegging");
  await g.waitForTimeout(400);
  const kortH = await g.getAttribute("#gen-elevlenke", "href");
  sjekk(await g.locator("#gen-ark .kp-emne").count() === 8 && (await g.textContent("#gen-ark .ark-varsel")).includes("«Lang»"), "kartlegging: en kort kartlegging har høyst 8 emner, og planen foreslår «Lang»");
  await g.locator("#gen-visning-valg select").first().selectOption("1");
  await g.waitForTimeout(500);
  const langH = await g.getAttribute("#gen-elevlenke", "href"), emner = await g.locator("#gen-ark .kp-emne").count();
  sjekk(emner > 8 && emner <= 20 && (await g.textContent("#gen-ark .ark-ingress")).includes(`omtrent ${emner * 2} minutter`) && langH !== kortH, `kartlegging: «Lang» gir ${emner} emner, med tiden i planen og en egen lenke`);
  const e = await kg.newPage();
  e.on("pageerror", (x) => pg.push("elev: " + x.message));
  await e.goto(new URL(langH, BASE).href, { waitUntil: "networkidle" });
  sjekk((await e.textContent("#gr-tid")).startsWith(`Kartleggingen har ${emner} emner`) && (await e.textContent("#gr-tid")).includes("pause"), "kartlegging: elevene får den lange kartleggingen, og kan ta pause");
  // R1: nivåene for R1 og grunnlaget fra 1T
  await g.selectOption("#fagvalg", "R1"); await g.waitForTimeout(200);
  if (await g.locator(".gen-blokk").count()) { g.once("dialog", (d) => d.accept()); await g.click("#gen-tom"); await g.waitForTimeout(200); }
  for (const t of ["grenseverdier", "logaritmer", "vektorer"]) await velgTema(g, t);
  await velgArk(g, "Kartlegging");
  await g.waitForTimeout(400);
  const titler = await g.$$eval("#gen-ark .kp-emne h3", (l) => l.map((x) => x.textContent));
  sjekk((await g.textContent("#gen-ark .ark-ingress")).includes("nivåer for R1") && titler.some((t) => t.includes("Parameterframstilling")) && titler.some((t) => t.includes("Logaritmer")), `kartlegging: R1-typer gir nivåer for R1 (${titler.length} emner)`);
  const r1H = await g.getAttribute("#gen-elevlenke", "href");
  await e.goto(new URL(r1H, BASE).href, { waitUntil: "networkidle" });
  await e.evaluate(() => localStorage.clear()); await e.reload({ waitUntil: "networkidle" });
  await e.click("#gr-start");
  let n = 0;
  while (await e.isVisible("#gr-kart") && n < 60) { await e.click("#gr-vet-ikke"); await e.waitForTimeout(20); n++; }
  sjekk((await e.getAttribute("#gr-anbefalt .gr-forkunnskap a", "href") || "").startsWith("tema/") && (await e.textContent("#gr-anbefalt")).includes("fra 1T"), "kartlegging: i R1 lenker nivå 0 til temaet fra 1T");
  // «Klar for R1»: den ferdige, lange kartleggingen fra «Til læreren»
  await g.goto(BASE + "laerer.html", { waitUntil: "networkidle" });
  await g.click('#kartlegg a[href*="oppsett=klar-for-r1"]');
  await g.waitForLoadState("networkidle"); await g.waitForTimeout(500);
  const r1Emner = await g.locator("#gen-ark .kp-emne").count();
  sjekk(r1Emner === 20 && (await g.textContent("#gen-ark .ark-ingress")).includes("nivåer for 1T, omtrent 40 minutter") && (await g.inputValue("#gen-tittel")) === "Klar for R1", `Klar for R1: «Til læreren» åpner en lang kartlegging med ${r1Emner} emner fra 1T`);
  await e.goto(new URL(await g.getAttribute("#gen-elevlenke", "href"), BASE).href, { waitUntil: "networkidle" });
  sjekk(await g.isVisible("#gen-del") && !g.url().includes("oppsett="), "Klar for R1: delingen er åpen med en gang, og adressen har settet, ikke oppstillingen");
  sjekk((await e.textContent("#gr-tid")).startsWith("Kartleggingen har 20 emner") && (await e.textContent("#gr-tittel")).includes("Klar for R1"), "Klar for R1: elevene får alle 20 emnene");
  sjekk(pg.length === 0, "kartlegging: ingen JS-feil i lang kartlegging og R1", pg.join(" | "));
  await kg.close();
}

// ---------------------------------------------------------------- 23. elevsvar
console.log("\n23. Elevsvar: rettingen godtar det elever faktisk skriver");
{
  const { side: g, kontekst: kg } = await nySide();
  await g.goto(BASE + "oppgavegenerator.html", { waitUntil: "networkidle" });
  // Uendelig finnes ikke i JSON, men Playwright sender det riktig
  const r = await g.evaluate(async (liste) => {
    const { sjekk, svarTex } = await import("./statisk/js/sprint/retting.js");
    return liste.map((l) => ({ navn: l.navn, n: l.riktig.length + l.galt.length + (l.uleselig || []).length, feil: [
      ...l.riktig.filter((s) => !sjekk(l.fasit, s).riktig).map((s) => `«${s}» skulle vært riktig`),
      ...l.galt.filter((s) => { const x = sjekk(l.fasit, s); return x.riktig || x.uleselig; }).map((s) => `«${s}» skulle vært galt`),
      ...(l.uleselig || []).filter((s) => !sjekk(l.fasit, s).uleselig).map((s) => `«${s}» skulle vært uleselig`),
      ...l.riktig.filter((s) => { try { svarTex(l.fasit, s); return false; } catch (e) { return true; } }).map((s) => `«${s}»: forhåndsvisningen krasjer`)] }));
  }, ELEVSVAR);
  for (const x of r) sjekk(!x.feil.length, `elevsvar: ${x.navn} (${x.n} svar)`, x.feil.join(" | "));
  // Svaret som står på arket til læreren, skal passe til spørsmålet: «Finn de andre løsningene» gir ikke den som er oppgitt
  const p = await g.evaluate(async () => {
    const { TYPER, standardInnst } = await import("./statisk/js/oppgavegenerator/hefte.js");
    const { sjekk } = await import("./statisk/js/sprint/retting.js");
    const { typiskFeil } = await import("./statisk/js/sprint/typiskfeil.js");
    const { lagTilfeldigFra } = await import("./statisk/js/tilfeldig.js");
    const t = TYPER.find((x) => x.id === "polynomlikninger"), feil = [];
    for (let i = 0; i < 300; i++) {
      const o = t.lag(lagTilfeldigFra(i), { ...standardInnst(t), varianter: ["likningGitt"] }), f = t.fasit(o), rest = o.data.rotter.filter((x) => x !== o.data.gitt).join(" og ");
      for (const s of [rest, o.data.rotter.join(", ")]) if (!sjekk(f, s).riktig || typiskFeil(t, o, f, s)) feil.push(s);
      if (o.svar.includes(`x = ${o.data.gitt}$`)) feil.push("svaret på arket: " + o.svar);
    }
    return feil.slice(0, 3);
  });
  sjekk(!p.length, "polynomlikninger: «de andre løsningene» er riktig med og uten den som er gitt", p.join(" | "));
  await kg.close();
}

await nettleser.close();
tjener.close();
console.log(`\n${ok} bestått, ${feil} feilet.`);
if (feil) { console.log("\nFeilet:\n  - " + feilmeldinger.join("\n  - ")); process.exit(1); }
