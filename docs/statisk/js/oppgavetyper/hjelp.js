// mattelab.no – felles hjelp for oppgavetypene: TeX for tall, brøker og polynomer.
// Fila har ingen avhengigheter og bruker ikke siden (DOM).
//
// Polynomer er lister med koeffisienter i stigende rekkefølge: [c0, c1, c2] = c0 + c1·x + c2·x².

/** Formel i teksten. Visningen tegner den. */
export const tex = (s) => `$${s}$`;

/** Største felles divisor (alltid positiv). */
export function ggd(a, b) {
  a = Math.abs(a); b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

/** Et heltall i [a, b] som ikke er 0. */
export function ikkeNull(r, a, b) {
  let t;
  do t = r.heltall(a, b); while (t === 0);
  return t;
}

/** Brøken t/n forkortet, i TeX: 6/4 → \frac{3}{2}, −4/2 → −2. */
export function texBrok(t, n = 1, stor = false) {
  if (n < 0) { t = -t; n = -n; }
  const g = ggd(t, n) || 1;
  t /= g; n /= g;
  if (n === 1) return String(t);
  return `${t < 0 ? "-" : ""}\\${stor ? "dfrac" : "frac"}{${Math.abs(t)}}{${n}}`;
}

/** Desimaltall i TeX med komma, avrundet: texDes(4.567, 1) → 4{,}6. */
export function texDes(x, d = 1) {
  const s = (Math.round(x * 10 ** d) / 10 ** d).toFixed(d);
  return (s === (0).toFixed(d).replace(/^/, "-") ? (0).toFixed(d) : s).replace(".", "{,}");
}

/** Tallet foran et ledd: 1 → «», −1 → «−». */
export const koef = (c) => (c === 1 ? "" : c === -1 ? "-" : String(c));
/** Ledd «+ q» eller «− q», tomt for q = 0. */
export const pm = (q) => (q === 0 ? "" : ` ${q < 0 ? "-" : "+"} ${Math.abs(q)}`);
/** px + q i TeX. */
export const lin = (p, q, x = "x") => (p === 0 ? String(q) : `${koef(p)}${x}${pm(q)}`);
/** Negative tall i parentes: (−3). */
export const P = (x) => (x < 0 ? `(${x})` : String(x));
/** Faktoren (x − r) i TeX. For r = 0 blir det bare x. */
export const faktor = (r, x = "x") => (r === 0 ? x : `(${x}${pm(-r)})`);

/** Polynomet i TeX, med høyeste potens først. */
export function texPoly(p, x = "x") {
  let s = "";
  for (let i = p.length - 1; i >= 0; i--) {
    const k = p[i];
    if (!k) continue;
    const v = i === 0 ? "" : i === 1 ? x : `${x}^{${i}}`;
    const t = Math.abs(k) === 1 && v ? "" : String(Math.abs(k));
    s += (s ? (k < 0 ? " - " : " + ") : k < 0 ? "-" : "") + t + v;
  }
  return s || "0";
}

/** Produktet av to polynomer. */
export function gang(p, q) {
  const ut = new Array(p.length + q.length - 1).fill(0);
  p.forEach((a, i) => q.forEach((b, j) => { ut[i + j] += a * b; }));
  return ut;
}

/** Verdien til polynomet i x. */
export const verdi = (p, x) => p.reduce((s, c, i) => s + c * x ** i, 0);

/** Den deriverte av et polynom. */
export const deriver = (p) => (p.length > 1 ? p.slice(1).map((c, i) => c * (i + 1)) : [0]);

/** a(x − r1)(x − r2)… ganget ut. */
export const fraRotter = (a, rotter) => rotter.reduce((p, r) => gang(p, [-r, 1]), [a]);

/** n tilfeldige, ulike heltall i [a, b] uten tallene i «unntatt». */
export function ulike(r, a, b, n, unntatt = []) {
  const ut = [];
  while (ut.length < n) {
    const t = r.heltall(a, b);
    if (!ut.includes(t) && !unntatt.includes(t)) ut.push(t);
  }
  return ut;
}

/**
 * Fingeravtrykk av et svar, så to like svar kan oppdages selv om de er skrevet ulikt.
 * Samme format som svarNokler() i oppgavegenerator/spill.js: tall som «t:2;5», uttrykk som verdiene i fem punkter.
 * Typiske feil (feltet feil() i en oppgavetype) bruker dette, så flervalg aldri får et feilsvar som er likt det riktige.
 */
const avtrykk = (x) => (Number.isFinite(x) ? String(Math.round(x * 1e6) / 1e6) : "?");
export const nokkelTall = (verdier) => "t:" + [...new Set(verdier.map(avtrykk))].sort().join(";");
/** Fingeravtrykk av et uttrykk i a og b (potensregler), i de samme punktene som retting.js bruker for to variabler. */
export const nokkelUttrykkAB = (f) => "u:" + [0, 1, 2, 3, 4].map((k) => { try { return avtrykk(f(0.4 + 0.37 * (k + 1), 0.4 + 0.37 * (k + 1) * 2)); } catch (e) { return "?"; } }).join(";");
export const nokkelUttrykk = (f) => "u:" + [-2.3, -0.7, 0.4, 1.3, 2.9].map((x) => { try { return avtrykk(f(x)); } catch (e) { return "?"; } }).join(";");

/** Er to tall nesten like? */
export const nesten = (u, v, tol = 1e-9) => Math.abs(u - v) <= tol * (1 + Math.abs(v));

/** Sjekk at to funksjoner er like i noen punkter. Gir true når de er like. */
export function likeFunksjoner(f, g, punkter = [-2.7, -1.3, 0.4, 1.9, 3.6]) {
  return punkter.every((x) => { const a = f(x), b = g(x); return !Number.isFinite(a) || !Number.isFinite(b) ? true : nesten(a, b, 1e-7); });
}
