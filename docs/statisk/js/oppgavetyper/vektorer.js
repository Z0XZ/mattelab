// Oppgavetype: vektorer i planet (R1).
// Vektor mellom to punkter, lengde, skalarprodukt, parallelle og ortogonale vektorer,
// og vektorer som skal leses av i en figur.

import { tex, texDes, ikkeNull, nesten } from "./hjelp.js";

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
    if (o.variant === "mellom") return null;
    if (o.variant === "lengde") return { type: "tall", verdier: [o.fasit], desimaler: Number.isInteger(o.fasit) ? null : 1, tekst: Number.isInteger(o.fasit) ? String(o.fasit) : `sqrt(${o.u[0] ** 2 + o.u[1] ** 2})` };
    return { type: "tall", verdier: [o.fasit], tekst: String(o.fasit) };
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
