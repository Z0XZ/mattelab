// Oppgavetype: likningssett.
// To lineære likninger med to ukjente, og en andregradsfunksjon mot en rett linje.
// Løsningene velges først, så de er hele tall.

import { tex, koef, texPoly, ikkeNull, ulike, texBrok } from "./hjelp.js";

const VARIANTER = [
  { verdi: "lineaert", tekst: "To lineære likninger" },
  { verdi: "andregrad", tekst: "Parabel og rett linje" },
];

/** ax + by i TeX. */
const xy = (a, b) => `${koef(a)}x ${b < 0 ? "-" : "+"} ${koef(Math.abs(b))}y`;

export function lagOppgave(variant, r) {
  const o = { variant };
  if (variant === "lineaert") {
    let a, b, c, d;
    do { a = ikkeNull(r, -5, 5); b = ikkeNull(r, -5, 5); c = ikkeNull(r, -5, 5); d = ikkeNull(r, -5, 5); } while (a * d - b * c === 0);
    o.x = r.heltall(-6, 6); o.y = r.heltall(-6, 6);
    o.l = [[a, b, a * o.x + b * o.y], [c, d, c * o.x + d * o.y]];
    o.sett = `\\begin{cases} ${xy(a, b)} = ${o.l[0][2]} \\\\ ${xy(c, d)} = ${o.l[1][2]} \\end{cases}`;
    o.svarTex = `x = ${o.x},\\ y = ${o.y}`;
    o.losning = ["Bruk innsettingsmetoden eller addisjonsmetoden.", tex(o.svarTex)];
    return o;
  }
  // y = x² + Bx + C og y = mx + n skjærer i x = r1 og x = r2
  const [r1, r2] = ulike(r, -5, 5, 2).sort((u, v) => u - v);
  const m = r.heltall(-4, 4), n = r.heltall(-6, 6);
  o.parabel = [n + r1 * r2, m - (r1 + r2), 1];
  o.linje = [n, m];
  o.punkter = [r1, r2].map((x) => [x, m * x + n]);
  o.sett = `\\begin{cases} y = ${texPoly(o.parabel)} \\\\ y = ${texPoly(o.linje)} \\end{cases}`;
  o.svarTex = o.punkter.map(([x, y]) => `(${x}, ${y})`).join(" \\text{ og } ");
  o.losning = [`Sett uttrykkene like: $${texPoly(o.parabel)} = ${texPoly(o.linje)}$, altså $${texPoly([o.parabel[0] - n, o.parabel[1] - m, 1])} = 0$.`, `$x = ${r1}$ eller $x = ${r2}$. Sett inn i linja for å finne $y$.`];
  return o;
}

export default {
  id: "likningssett",
  tittel: "Likningssett",
  beskrivelse: "Løs to lineære likninger med to ukjente, og finn skjæringspunktene mellom en parabel og en linje.",
  fag: ["1T"],
  tema: ["likninger"],
  ressurser: ["likningssett", "likningssystemer-og-ulikheter"],
  samles: true,
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["lineaert"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    return {
      instruks: "Løs likningssettene.", tekst: `Løs likningssettet $${o.sett}$`, kort: tex(o.sett), svar: tex(o.svarTex),
      losning: [...o.losning, tex(o.svarTex)], plass: 3, data: o,
    };
  },
  sprint: ["lineaert"],
  fasit: ({ data: o }) => (o.variant === "lineaert" ? { type: "par", navn: ["x", "y"], verdier: [o.x, o.y], tekst: `x = ${o.x}, y = ${o.y}` } : null),
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    if (o.variant !== "lineaert") {
      const ut = [], [n, m] = o.linje, P = (pkt) => tex(pkt.map(([x, y]) => `(${x}, ${y})`).join(" \\text{ og } "));
      const legg = (pkt, hva, steg) => ut.push({ svar: P(pkt), hva, steg: [tex(o.sett), ...steg, P(pkt)], nokkel: "s:" + P(pkt).replace(/\s/g, "") });
      legg(o.punkter.map(([x, y]) => [y, x]), "Byttet $x$ og $y$ i punktene.", []);
      legg(o.punkter.map(([x]) => [-x, m * -x + n]), "Fortegnsfeil i løsningene av andregradslikningen.", [tex(`x = ${-o.punkter[0][0]} \\lor x = ${-o.punkter[1][0]}`)]);
      legg(o.punkter.map(([x]) => [x, 0]), "Glemte å regne ut $y$. Sett $x$-verdiene inn i linja.", [tex(`x = ${o.punkter[0][0]} \\lor x = ${o.punkter[1][0]}`)]);
      return ut;
    }
    const ut = [], [[a, b, e]] = o.l;
    const legg = (x, y, hva, steg) => { if (Number.isFinite(x) && Number.isFinite(y)) ut.push({ svar: tex(`x = ${texBrok(Math.round(x * 6), 6)},\\ y = ${texBrok(Math.round(y * 6), 6)}`), hva, steg: [tex(o.sett), ...steg.map(tex)], nokkel: `par:${[x, y].map((v) => String(Math.round(v * 1e6) / 1e6)).join(";")}` }); };
    if (o.x !== o.y) legg(o.y, o.x, "Byttet $x$ og $y$ til slutt.", [`x = ${o.y},\\ y = ${o.x}`]);
    if (b) legg(o.x, (e + a * o.x) / b, "Flyttet $x$-leddet over uten å skifte fortegn da du fant $y$.", [`x = ${o.x}`, `${b === 1 ? "" : b === -1 ? "-" : b}y = ${e} + ${a * o.x < 0 ? `(${a * o.x})` : a * o.x}`]);
    if (o.y) legg(o.x, -o.y, "Fortegnsfeil da du fant $y$.", [`x = ${o.x}`]);
    return ut;
  },
  kontroller({ data: o }) {
    if (o.variant === "lineaert") {
      return o.l.every(([a, b, e]) => a * o.x + b * o.y === e) ? [] : ["løsningen stemmer ikke"];
    }
    const p = (x) => o.parabel[0] + o.parabel[1] * x + x * x, l = (x) => o.linje[0] + o.linje[1] * x;
    return o.punkter.every(([x, y]) => p(x) === y && l(x) === y) ? [] : ["skjæringspunktene stemmer ikke"];
  },
};
