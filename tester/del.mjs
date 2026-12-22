// Kjør bare noen av delene i tester/test.mjs: node tester/del.mjs 16 21
// Uten nummer: lista over delene. Kjør hele testen (npm test) før du publiserer.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const her = path.dirname(fileURLToPath(import.meta.url));
const linjer = fs.readFileSync(path.join(her, "test.mjs"), "utf8").split("\n");
const start = linjer.map((l, i) => ({ i, m: l.match(/^\/\/ -{20,} (\d+b?)\. (.*)/) })).filter((x) => x.m).map((x) => ({ i: x.i, nr: x.m[1], navn: x.m[2] }));
const slutt = linjer.findIndex((l) => l.startsWith("await nettleser.close();"));
const valgt = process.argv.slice(2);
if (!valgt.length) { console.log(start.map((s) => `${s.nr.padStart(3)}  ${s.navn}`).join("\n")); process.exit(0); }
const ukjent = valgt.filter((v) => !start.some((s) => s.nr === v));
if (ukjent.length) { console.error("Finner ikke del " + ukjent.join(", ")); process.exit(1); }
const ut = linjer.slice(0, start[0].i);
start.forEach((s, k) => { if (valgt.includes(s.nr)) ut.push(...linjer.slice(s.i, k + 1 < start.length ? start[k + 1].i : slutt)); });
const fil = path.join(her, `_del-${process.pid}.mjs`);
fs.writeFileSync(fil, [...ut, ...linjer.slice(slutt)].join("\n"));
process.on("exit", () => fs.rmSync(fil, { force: true }));
await import(pathToFileURL(fil).href);
process.exit(process.exitCode ?? 0); // ellers holder åpne forbindelser prosessen i live
