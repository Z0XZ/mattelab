// Oppgavetype: vektorer i planet (R1).
// Vektor mellom to punkter, lengde, skalarprodukt, parallelle og ortogonale vektorer,
// og vektorer som skal leses av i en figur.

import { tex, texDes, ikkeNull, nesten, texBrok } from "./hjelp.js";

const VARIANTER = [
  { verdi: "mellom", tekst: "Vektoren mellom to punkter" },
  { verdi: "lengde", tekst: "Lengden av en vektor" },
  { verdi: "skalar", tekst: "Skalarprodukt" },
  { verdi: "ortogonal", tekst: "Finn t så vektorene står vinkelrett" },
  { verdi: "parallell", tekst: "Finn t så vektorene er parallelle" },
  { verdi: "figur", tekst: "Les av vektorer i en figur" },
];

/** [a, b] i TeX, med negative tall som de er. */
const v = (a, b) => `[${a}, ${b}]`;
const P = (x) => (x < 0 ? `(${x})` : String(x));

export function lagOppgave(variant, r) {
  const o = { variant };
  if (variant === "mellom" || variant === "lengde") {
    o.A = [r.heltall(-5, 5), r.heltall(-5, 5)];
    do o.B = [r.heltall(-5, 5), r.heltall(-5, 5)]; while (o.B[0] === o.A[0] && o.B[1] === o.A[1]);
    if (variant === "lengde") {
      // Halvparten av gangene en pytagoreisk vektor, så svaret blir et helt tall
      if (r.heltall(0, 1)) { const [a, b] = r.velg([[3, 4], [4, 3], [6, 8], [5, 12], [8, 6]]); o.B = [o.A[0] + a * r.velg([1, -1]), o.A[1] + b * r.velg([1, -1])]; }
    }
    o.u = [o.B[0] - o.A[0], o.B[1] - o.A[1]];
    o.fasit = variant === "lengde" ? Math.hypot(...o.u) : null;
    return o;
  }
  if (variant === "skalar" || variant === "figur") {
    const g = variant === "figur" ? 4 : 6;
    do { o.u = [ikkeNull(r, -g, g), r.heltall(-g, g)]; o.w = [r.heltall(-g, g), ikkeNull(r, -g, g)]; } while (o.u[0] * o.w[1] - o.u[1] * o.w[0] === 0);
    o.fasit = o.u[0] * o.w[0] + o.u[1] * o.w[1];
    if (variant === "figur") { o.start = [[r.heltall(-5, -1), r.heltall(-4, 0)], [r.heltall(0, 2), r.heltall(-4, 0)]]; }
    return o;
  }
  if (variant === "ortogonal") {
    // [a, t] · [c, d] = 0 gir t = −ac/d. Velg d som deler ac.
    do { o.a = ikkeNull(r, -6, 6); o.c = ikkeNull(r, -6, 6); o.d = ikkeNull(r, -6, 6); } while ((o.a * o.c) % o.d !== 0);
    o.fasit = -(o.a * o.c) / o.d;
    return o;
  }
  // [t, b] ∥ [c, d] gir t = bc/d
  do { o.b = ikkeNull(r, -6, 6); o.c = ikkeNull(r, -6, 6); o.d = ikkeNull(r, -6, 6); } while ((o.b * o.c) % o.d !== 0 || Math.abs(o.b) === Math.abs(o.d));
  o.fasit = (o.b * o.c) / o.d;
  return o;
}

export function tekster(o) {
  switch (o.variant) {
    case "mellom": return {
      instruks: "Finn vektoren $\\overrightarrow{AB}$.", kort: `$A(${o.A[0]}, ${o.A[1]})$ og $B(${o.B[0]}, ${o.B[1]})$`,
      tekst: `Punktene $A(${o.A[0]}, ${o.A[1]})$ og $B(${o.B[0]}, ${o.B[1]})$ er gitt. Finn $\\overrightarrow{AB}$.`,
      svar: tex(`\\overrightarrow{AB} = ${v(...o.u)}`),
      losning: [tex(`\\overrightarrow{AB} = [${o.B[0]} - ${P(o.A[0])}, ${o.B[1]} - ${P(o.A[1])}] = ${v(...o.u)}`)], plass: 1,
    };
    case "lengde": {
      const eksakt = Number.isInteger(o.fasit) ? String(o.fasit) : `\\sqrt{${o.u[0] ** 2 + o.u[1] ** 2}} \\approx ${texDes(o.fasit, 2)}`;
      return {
        instruks: "Finn lengden $|\\overrightarrow{AB}|$.", kort: `$A(${o.A[0]}, ${o.A[1]})$ og $B(${o.B[0]}, ${o.B[1]})$`,
        tekst: `Punktene $A(${o.A[0]}, ${o.A[1]})$ og $B(${o.B[0]}, ${o.B[1]})$ er gitt. Finn lengden $|\\overrightarrow{AB}|$.`,
        svar: tex(`|\\overrightarrow{AB}| = ${eksakt}`),
        losning: [tex(`\\overrightarrow{AB} = ${v(...o.u)}`), tex(`|\\overrightarrow{AB}| = \\sqrt{${P(o.u[0])}^2 + ${P(o.u[1])}^2} = ${eksakt}`)], plass: 2,
      };
    }
    case "skalar": return {
      instruks: "Regn ut skalarproduktet.", kort: tex(`${v(...o.u)} \\cdot ${v(...o.w)}`),
      tekst: `Regn ut skalarproduktet $${v(...o.u)} \\cdot ${v(...o.w)}$.`,
      svar: tex(String(o.fasit)),
      losning: [tex(`${P(o.u[0])} \\cdot ${P(o.w[0])} + ${P(o.u[1])} \\cdot ${P(o.w[1])} = ${o.fasit}`)], plass: 1,
    };
    case "figur": return {
      tekst: "Figuren viser vektorene $\\overrightarrow{u}$ og $\\overrightarrow{v}$. Les av koordinatene, og regn ut $\\overrightarrow{u} \\cdot \\overrightarrow{v}$.",
      svar: `$\\overrightarrow{u} = ${v(...o.u)}$, $\\overrightarrow{v} = ${v(...o.w)}$ og $\\overrightarrow{u} \\cdot \\overrightarrow{v} = ${o.fasit}$`,
      losning: [`$\\overrightarrow{u} = ${v(...o.u)}$ og $\\overrightarrow{v} = ${v(...o.w)}$`, tex(`\\overrightarrow{u} \\cdot \\overrightarrow{v} = ${P(o.u[0])} \\cdot ${P(o.w[0])} + ${P(o.u[1])} \\cdot ${P(o.w[1])} = ${o.fasit}`)], plass: 2,
    };
    case "ortogonal": return {
      instruks: "Finn $t$ slik at vektorene står vinkelrett på hverandre.", kort: `$${v(o.a, "t")}$ og $${v(o.c, o.d)}$`,
      tekst: `Finn $t$ slik at $${v(o.a, "t")}$ og $${v(o.c, o.d)}$ står vinkelrett på hverandre.`,
      svar: tex(`t = ${o.fasit}`),
      losning: [`Skalarproduktet er $0$: $${o.a} \\cdot ${P(o.c)} + t \\cdot ${P(o.d)} = 0$`, tex(`t = ${o.fasit}`)], plass: 2,
    };
    default: return {
      instruks: "Finn $t$ slik at vektorene er parallelle.", kort: `$${v("t", o.b)}$ og $${v(o.c, o.d)}$`,
      tekst: `Finn $t$ slik at $${v("t", o.b)}$ og $${v(o.c, o.d)}$ er parallelle.`,
      svar: tex(`t = ${o.fasit}`),
      losning: [`$${v("t", o.b)} = k \\cdot ${v(o.c, o.d)}$ gir $k = \\dfrac{${o.b}}{${o.d}}$.`, tex(`t = k \\cdot ${P(o.c)} = ${o.fasit}`)], plass: 2,
    };
  }
}

export function figur(o) {
  if (o.variant !== "figur") return null;
  const [su, sw] = o.start;
  const eu = [su[0] + o.u[0], su[1] + o.u[1]], ew = [sw[0] + o.w[0], sw[1] + o.w[1]];
  const xs = [su[0], eu[0], sw[0], ew[0]], ys = [su[1], eu[1], sw[1], ew[1]];
  return {
    type: "graf", vindu: [Math.min(-2, ...xs) - 1, Math.max(2, ...xs) + 1, Math.min(-2, ...ys) - 1, Math.max(2, ...ys) + 1], steg: [2, 2], rute: [1, 1],
    piler: [{ fra: su, til: eu, navn: "u" }, { fra: sw, til: ew, navn: "v" }],
    beskrivelse: `To vektorer i et rutenett. Vektoren u går fra (${su[0]}, ${su[1]}) til (${eu[0]}, ${eu[1]}). Vektoren v går fra (${sw[0]}, ${sw[1]}) til (${ew[0]}, ${ew[1]}).`,
  };
}

export default {
  id: "vektorer",
  figurer: true, // noen av oppgavene har figur
  tittel: "Vektorer i planet",
  beskrivelse: "Vektor mellom to punkter, lengde, skalarprodukt, parallelle og ortogonale vektorer, og vektorer i en figur.",
  fag: ["R1"],
  tema: ["vektorer"],
  ressurser: ["vektorer"],
  samles: true,
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["mellom", "lengde", "skalar", "ortogonal"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    const fig = figur(o);
    return { ...tekster(o), ...(fig ? { figur: fig } : {}), data: o };
  },
  sprint: ["lengde", "skalar", "ortogonal", "parallell", "figur"],
  fasit({ data: o }) {
    if (o.variant === "mellom") return { type: "vektor", verdier: o.u, tekst: `[${o.u[0]}, ${o.u[1]}]` };
    if (o.variant === "lengde") return { type: "tall", verdier: [o.fasit], desimaler: Number.isInteger(o.fasit) ? null : 1, tekst: Number.isInteger(o.fasit) ? String(o.fasit) : `sqrt(${o.u[0] ** 2 + o.u[1] ** 2})` };
    return { type: "tall", verdier: [o.fasit], tekst: String(o.fasit) };
  },
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [];
    const tall = (v, t, hva, steg) => { if (Number.isFinite(v)) ut.push({ svar: `$${t}$`, hva, steg: steg.map((s) => `$${s}$`), nokkel: "t:" + String(Math.round(v * 1e6) / 1e6) }); };
    const rotTex = (n) => { const k = Math.round(Math.sqrt(n)); return k * k === n ? String(k) : `\\sqrt{${n}} \\approx ${String(Math.round(Math.sqrt(n) * 100) / 100).replace(".", "{,}")}`; };
    if (o.variant === "lengde") {
      const [x, y] = o.u, n = x * x + y * y;
      tall(n, String(n), "Glemte kvadratroten. Lengden er $\\sqrt{x^2 + y^2}$.", [`\\overrightarrow{AB} = [${x}, ${y}]`, `|\\overrightarrow{AB}| = ${P(x)}^2 + ${P(y)}^2 = ${n}`]);
      tall(Math.abs(x) + Math.abs(y), String(Math.abs(x) + Math.abs(y)), "La sammen koordinatene. Lengden er $\\sqrt{x^2 + y^2}$.", [`\\overrightarrow{AB} = [${x}, ${y}]`, `|\\overrightarrow{AB}| = ${Math.abs(x)} + ${Math.abs(y)}`]);
      const m = Math.abs(x * x - y * y);
      if (m) tall(Math.sqrt(m), rotTex(m), "Trakk fra i stedet for å legge sammen kvadratene.", [`\\overrightarrow{AB} = [${x}, ${y}]`, `|\\overrightarrow{AB}| = \\sqrt{${Math.max(x * x, y * y)} - ${Math.min(x * x, y * y)}}`]);
    } else if (o.variant === "mellom") {
      const [A, B] = [o.A, o.B];
      const vek = (x, y, hva, steg) => ut.push({ svar: `$[${x}, ${y}]$`, hva, steg: steg.map((s) => `$${s}$`), nokkel: `vektor:${x};${y}` });
      vek(A[0] - B[0], A[1] - B[1], "Trakk fra i feil rekkefølge. $\\overrightarrow{AB}$ er sluttpunkt minus startpunkt: $B - A$.", [`\\overrightarrow{AB} = [${A[0]} - ${P(B[0])}, ${A[1]} - ${P(B[1])}]`]);
      vek(A[0] + B[0], A[1] + B[1], "La sammen koordinatene. $\\overrightarrow{AB} = [x_B - x_A, y_B - y_A]$.", [`\\overrightarrow{AB} = [${A[0]} + ${P(B[0])}, ${A[1]} + ${P(B[1])}]`]);
      if (B[0] - A[0] !== B[1] - A[1]) vek(B[1] - A[1], B[0] - A[0], "Byttet koordinatene.", [`\\overrightarrow{AB} = [${B[1] - A[1]}, ${B[0] - A[0]}]`]);
    } else if (o.variant === "ortogonal" || o.variant === "parallell") {
      const t = (v, hva, steg) => { if (Number.isFinite(v)) ut.push({ svar: `$t = ${texBrok(Math.round(v * 12), 12)}$`, hva, steg: steg.map((s) => `$${s}$`), nokkel: "t:" + String(Math.round(v * 1e6) / 1e6) }); };
      if (o.variant === "ortogonal") {
        const { a, c, d } = o;
        t((a * c) / d, "Fortegnsfeil da du løste likningen.", [`${P(a)} \\cdot ${P(c)} + t \\cdot ${P(d)} = 0`, `t = \\dfrac{${a * c}}{${d}}`]);
        t(-(a * d) / c, "Ganget feil koordinater sammen. Skalarproduktet er $x_1x_2 + y_1y_2$.", [`${P(a)} \\cdot ${P(d)} + t \\cdot ${P(c)} = 0`]);
        t((a * d) / c, "Brukte kravet for parallelle vektorer. Vinkelrette vektorer har skalarprodukt null.", [`${P(a)} \\cdot ${P(d)} - t \\cdot ${P(c)} = 0`]);
      } else {
        const { b, c, d } = o;
        t((b * d) / c, "Satte opp forholdet feil. $[t, b] = k[c, d]$ gir $\\dfrac{t}{c} = \\dfrac{b}{d}$.", [`\\dfrac{t}{${d}} = \\dfrac{${b}}{${c}}`]);
        t(-(b * c) / d, "Fortegnsfeil.", [`t = -\\dfrac{${b} \\cdot ${P(c)}}{${d}}`]);
        t(-(b * d) / c, "Brukte kravet for vinkelrette vektorer. Parallelle vektorer er et tall ganger hverandre.", [`t \\cdot ${P(c)} + ${P(b)} \\cdot ${P(d)} = 0`]);
      }
    } else if (o.variant === "skalar") {
      const [a, b] = o.u, [c, d] = o.w;
      tall(a * d + b * c, String(a * d + b * c), "Ganget koordinatene på kryss. Skalarproduktet er $x_1x_2 + y_1y_2$.", [`${P(a)} \\cdot ${P(d)} + ${P(b)} \\cdot ${P(c)} = ${a * d + b * c}`]);
      tall(a * c - b * d, String(a * c - b * d), "Trakk fra i stedet for å legge sammen.", [`${P(a)} \\cdot ${P(c)} - ${P(b)} \\cdot ${P(d)} = ${a * c - b * d}`]);
      tall(a + c + b + d, String(a + c + b + d), "La sammen koordinatene i stedet for å gange dem.", [`${P(a)} + ${P(c)} + ${P(b)} + ${P(d)} = ${a + b + c + d}`]);
    }
    return ut;
  },
  kontroller(oppgave) {
    const o = oppgave.data, feil = [];
    if (o.variant === "lengde" && !nesten(Math.sqrt(o.u[0] ** 2 + o.u[1] ** 2), o.fasit)) feil.push("lengden stemmer ikke");
    if ((o.variant === "skalar" || o.variant === "figur") && o.u[0] * o.w[0] + o.u[1] * o.w[1] !== o.fasit) feil.push("skalarproduktet stemmer ikke");
    if (o.variant === "ortogonal" && (o.a * o.c + o.fasit * o.d !== 0 || !Number.isInteger(o.fasit))) feil.push("vektorene står ikke vinkelrett");
    if (o.variant === "parallell" && (o.fasit * o.d - o.b * o.c !== 0 || !Number.isInteger(o.fasit))) feil.push("vektorene er ikke parallelle");
    if (o.variant === "figur") {
      const [x0, x1, y0, y1] = oppgave.figur.vindu;
      for (const p of oppgave.figur.piler) for (const q of [p.fra, p.til]) if (q[0] <= x0 || q[0] >= x1 || q[1] <= y0 || q[1] >= y1) feil.push("en vektor går utenfor figuren");
      if (!oppgave.figur.piler.every((p, i) => p.til[0] - p.fra[0] === [o.u, o.w][i][0] && p.til[1] - p.fra[1] === [o.u, o.w][i][1])) feil.push("pilene i figuren stemmer ikke med vektorene");
    }
    return feil;
  },
};
