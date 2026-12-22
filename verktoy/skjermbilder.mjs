// Skjermbilder til «Slik bruker du oppgavegeneratoren» (kilde/sider/veiledning-generator.html).
//
// Bildene tas av siden selv, i Chrome uten vindu, og lagres som små WebP-filer i
// statisk/bilder/veiledning/. Kjør etter at docs/ er bygget:
//
//   python3 bygg.py && node verktoy/skjermbilder.mjs && python3 bygg.py
//
// Krever Chrome og cwebp (brew install webp). Tallene i oppgavene er tilfeldige, så bildene
// blir litt ulike hver gang.
import { chromium } from "playwright-core";
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DOCS = path.join(ROT, "docs");
const UT = path.join(ROT, "statisk", "bilder", "veiledning");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "mattelab-bilder-"));
fs.mkdirSync(UT, { recursive: true });

const TYPER = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".json": "application/json" };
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

const nettleser = await chromium.launch({ channel: "chrome", headless: true });
const kontekst = await nettleser.newContext({ viewport: { width: 1000, height: 900 }, deviceScaleFactor: 2, colorScheme: "light", reducedMotion: "reduce" });
const feil = [];
kontekst.on("page", (s) => s.on("pageerror", (e) => feil.push(e.message)));

/** Ta bilde av et element (høyst `maks` px høyt), og lagre det som WebP, 900 px bredt. */
async function bilde(side, velger, navn, { maks = 620, marg = 12 } = {}) {
  const el = side.locator(velger).first();
  // Toppen av elementet øverst i vinduet, så høye elementer ikke blir kuttet i toppen
  await el.evaluate((x) => { x.scrollIntoView({ block: "start" }); window.scrollBy(0, -40); });
  await side.waitForTimeout(100);
  const b = await el.boundingBox();
  const clip = { x: Math.max(0, b.x - marg), y: Math.max(0, b.y - marg), width: Math.min(1000, b.width + 2 * marg), height: Math.min(maks, b.height + 2 * marg) };
  const png = path.join(TMP, navn + ".png");
  await side.screenshot({ path: png, clip });
  const webp = path.join(UT, navn + ".webp");
  execFileSync("cwebp", ["-quiet", "-q", "78", "-resize", "900", "0", png, "-o", webp]);
  console.log(`${navn}.webp  ${(fs.statSync(webp).size / 1024).toFixed(0)} kB`);
}

// ---------------------------------------------------------------- generatoren
const g = await kontekst.newPage();
await g.goto(BASE + "oppgavegenerator.html", { waitUntil: "networkidle" });
await g.evaluate(() => { try { localStorage.clear(); } catch (e) { /* */ } });
await g.goto(BASE + "oppgavegenerator.html", { waitUntil: "networkidle" });
await g.selectOption("#fagvalg", "1T");
for (const [tema, typer] of [["likninger", ["lineaere-likninger"]], ["potenser", ["potensregler"]], ["algebra", ["kvadratsetningene", "faktorisering"]]]) {
  await g.click(`#gen-temaer [data-tema="${tema}"]`);
  for (const t of typer) { await g.check(`[data-type="${t}"]`); await g.waitForTimeout(150); }
}
await g.fill("#gen-tittel", "Algebra – repetisjon");
await g.waitForTimeout(400);
await g.screenshot({ path: path.join(TMP, "hele.png"), clip: await g.locator("#gen").evaluate((x) => { const b = x.getBoundingClientRect(); return { x: 0, y: b.top - 8, width: 1000, height: 640 }; }) });
execFileSync("cwebp", ["-quiet", "-q", "78", "-resize", "900", "0", path.join(TMP, "hele.png"), "-o", path.join(UT, "steg3-kort.webp")]);
console.log("steg3-kort.webp");
// Panelet og verktøyraden står fast på siden. Til nærbildene skal de ligge i flyten.
await g.addStyleTag({ content: ".gen-panel, .gen-verktoy { position: static !important; max-height: none !important; }" });
await bilde(g, "#gen-panel > section:nth-of-type(1)", "steg1-velg", { maks: 520, marg: 6 });
await g.locator("#gen-maalvelger > summary").click();
await g.waitForTimeout(200);
await bilde(g, "#gen-maalvelger", "steg1-maal", { maks: 460 });
await g.locator("#gen-maalvelger > summary").click();
await bilde(g, "#gen-steg2", "steg2-blokk", { maks: 400, marg: 6 });
await bilde(g, "#gen-ark", "forhandsvisning-arbeidsark", { maks: 620 });

// ---------------------------------------------------------------- aktivitetssiden
const ak = await kontekst.newPage();
await ak.goto(BASE + "aktivitet.html", { waitUntil: "networkidle" });
await ak.addStyleTag({ content: ".akt-knapper { position: static !important; }" }); // ellers ligger knapperaden over bildene
await bilde(ak, ".akt > section:nth-of-type(1)", "aktivitet-velg", { maks: 520, marg: 6 });
await ak.locator('.akt-temaknapp[data-tema="algebra"]').click();
await ak.waitForTimeout(500);
await bilde(ak, ".akt > section:nth-of-type(2)", "aktivitet-tema", { maks: 520, marg: 6 });
await bilde(ak, "#akt-ark", "forhandsvisning-tarsia", { maks: 620 });
await bilde(ak, ".akt-knapper", "aktivitet-knapper", { maks: 200, marg: 4 });
await ak.close();
// QR-koden peker til testtjeneren her, så den skjules på bildet
await g.addStyleTag({ content: ".gen-qr { display: none !important; }" });
await g.click("#gen-delknapp");
await bilde(g, ".gen-del-lenke", "del-med-elevene", { maks: 300 });
const elevHref = await g.getAttribute("#gen-elevlenke", "href");
const klasseHref = new URL(await g.getAttribute("#gen-klasse", "href"), g.url()).href;

// ---------------------------------------------------------------- tavla
const tv = await kontekst.newPage();
await tv.setViewportSize({ width: 1000, height: 640 });
await tv.goto(new URL(await g.getAttribute("#gen-tavle", "href"), g.url()).href, { waitUntil: "networkidle" });
await tv.waitForTimeout(400);
await tv.screenshot({ path: path.join(TMP, "tavle.png") });
execFileSync("cwebp", ["-quiet", "-q", "78", "-resize", "900", "0", path.join(TMP, "tavle.png"), "-o", path.join(UT, "tavla.webp")]);
console.log("tavla.webp");

// ---------------------------------------------------------------- elevsiden
const e = await kontekst.newPage();
await e.goto(elevHref, { waitUntil: "networkidle" });
const info = await e.evaluate(() => window.mattelabOppgavesett.oppgaver().filter((x) => x.fasit && x.typeDef.feil).map((x) => ({ id: x.id, rett: x.fasit.tekst, feil: x.typeDef.feil(x.o).map((f) => f.svar) })));
const tilElev = (t) => t.replace(/\$/g, "").replace(/[{}]/g, "").replace(/\\cdot/g, "*");
const svar = async (id, t) => { await e.fill(`#os-${id}`, t); await e.press(`#os-${id}`, "Enter"); await e.waitForTimeout(150); };
await svar(info[0].id, tilElev(info[0].feil[0]));
await svar(info[1].id, info[1].rett);
await svar(info[2].id, "1234");
await bilde(e, `[data-id="${info[0].id}"]`, "elev-typisk-feil", { maks: 420, marg: 4 });
await e.fill("#os-navn", "Kari");
await bilde(e, "#os-resultat", "elev-resultatkode", { maks: 360 });
const kode = await e.textContent("#os-kode");

// ---------------------------------------------------------------- klasseoversikten, med oppdiktede elever
const k = await kontekst.newPage();
await k.goto(klasseHref, { waitUntil: "networkidle" });
const deler = kode.split(":");
const lag = (status, navn) => [...deler.slice(0, 3), status, navn].join(":");
const n = deler[3].length;
const fyll = (s) => (s + "1".repeat(n)).slice(0, n);
await k.fill("#ko-koder", [kode, lag(fyll("a01"), "Ola"), lag(fyll("110"), "Nora"), lag(fyll("a1"), "Emil"), lag(fyll("01-"), "Sara")].join("\n"));
await k.waitForTimeout(400);
await bilde(k, "#ko-tabell", "klasse-tabell", { maks: 520, marg: 6 });
await bilde(k, "#ko-oppfolging", "klasse-oppfolging", { maks: 420 });

await nettleser.close();
tjener.close();
fs.rmSync(TMP, { recursive: true, force: true });
if (feil.length) { console.error("Feil på sidene:", feil); process.exit(1); }
