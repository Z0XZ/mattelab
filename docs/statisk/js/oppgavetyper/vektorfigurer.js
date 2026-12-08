// Oppgavetype: vektorer i en figur (R1).
// Vektorene er tegnet i et rutenett med start og slutt i hele tall. Eleven leser av koordinatene og
// regner sum, differanse, lineærkombinasjon, lengde, vinkel, fjerde hjørne i et parallellogram,
// eller skriver en vektor som en kombinasjon av to andre.

import { tex, texDes, ikkeNull, nesten } from "./hjelp.js";

const avr6 = (x) => String(Math.round(x * 1e6) / 1e6);

const VARIANTER = [
  { verdi: "sum", tekst: "Sum og differanse" },
  { verdi: "kombinasjon", tekst: "Lineærkombinasjon, for eksempel 2u − v" },
  { verdi: "lengde", tekst: "Lengden av en sum" },
  { verdi: "vinkel", tekst: "Vinkelen mellom to vektorer" },
  { verdi: "parallellogram", tekst: "Fjerde hjørne i et parallellogram" },
  { verdi: "dekomponer", tekst: "Skriv w som su + tv" },
];

const RAD = Math.PI / 180;
const v = (a, b) => `[${a}, ${b}]`;
const P = (x) => (x < 0 ? `(${x})` : String(x));
const pil = (n) => `\\overrightarrow{${n}}`;
const leddTex = (k, n) => (k === 1 ? pil(n) : k === -1 ? `-${pil(n)}` : `${k}${pil(n)}`);
/** k1·u + k2·v i TeX: 2u − v. */
const kombTex = (k1, n1, k2, n2) => `${leddTex(k1, n1)} ${k2 < 0 ? "-" : "+"} ${leddTex(Math.abs(k2), n2)}`;

/** Ny vektor med koordinater fra −g til g, ikke nullvektoren. */
function vektor(r, g = 4) {
  let u;
  do u = [r.heltall(-g, g), r.heltall(-g, g)]; while (u[0] === 0 && u[1] === 0);
  return u;
}
const ikkeParallelle = (u, w) => u[0] * w[1] - u[1] * w[0] !== 0;

export function lagOppgave(variant, r) {
  const o = { variant };
  if (variant === "parallellogram") {
    // A, B og C er gitt. D = A + C − B gir ABCD.
    o.A = [r.heltall(-4, 0), r.heltall(-4, 0)];
    let ab, bc;
    do { ab = [r.heltall(2, 5), r.heltall(-2, 2)]; bc = [r.heltall(-2, 2), r.heltall(2, 5)]; } while (!ikkeParallelle(ab, bc));
    o.B = [o.A[0] + ab[0], o.A[1] + ab[1]];
    o.C = [o.B[0] + bc[0], o.B[1] + bc[1]];
    o.D = [o.A[0] + o.C[0] - o.B[0], o.A[1] + o.C[1] - o.B[1]];
    return o;
  }
  if (variant === "dekomponer") {
    do { o.u = vektor(r, 3); o.w2 = vektor(r, 3); } while (!ikkeParallelle(o.u, o.w2));
    o.s = ikkeNull(r, -2, 2); o.t = ikkeNull(r, -2, 2);
    o.w = [o.s * o.u[0] + o.t * o.w2[0], o.s * o.u[1] + o.t * o.w2[1]];
    // w må få plass i figuren
    if (Math.abs(o.w[0]) > 7 || Math.abs(o.w[1]) > 7) return lagOppgave(variant, r);
    return o;
  }
  do { o.u = vektor(r); o.w2 = vektor(r); } while (!ikkeParallelle(o.u, o.w2));
  if (variant === "sum") {
    o.k1 = 1; o.k2 = r.velg([1, -1]);
  } else if (variant === "kombinasjon") {
    o.k1 = r.velg([2, 3, -1, -2]); o.k2 = r.velg([1, -1, 2, -2]);
  } else if (variant === "lengde") {
    o.k1 = 1; o.k2 = r.velg([1, -1]);
  }
  if (o.k1 !== undefined) o.svar = [o.k1 * o.u[0] + o.k2 * o.w2[0], o.k1 * o.u[1] + o.k2 * o.w2[1]];
  if (variant === "lengde") o.fasit = Math.hypot(...o.svar);
  if (variant === "vinkel") {
    const sk = o.u[0] * o.w2[0] + o.u[1] * o.w2[1];
    o.sk = sk;
    o.fasit = Math.acos(sk / (Math.hypot(...o.u) * Math.hypot(...o.w2))) / RAD;
  }
  return o;
}

/** Plasser to eller tre vektorer i rutenettet uten at de krysser hverandre for mye. */
function plasser(vektorer) {
  // Start i hvert sitt område: venstre, høyre, midten
  const starter = [[-5, -1], [1, -2], [-2, 2]];
  return vektorer.map((u, i) => {
    let [x, y] = starter[i];
    // Flytt starten så hele vektoren havner mellom −7 og 7
    x = Math.min(Math.max(x, -7 - Math.min(0, u[0])), 7 - Math.max(0, u[0]));
    y = Math.min(Math.max(y, -7 - Math.min(0, u[1])), 7 - Math.max(0, u[1]));
    return { fra: [x, y], til: [x + u[0], y + u[1]] };
  });
}

function vinduRundt(xs, ys) {
  const x0 = Math.min(-2, ...xs) - 1, x1 = Math.max(2, ...xs) + 1, y0 = Math.min(-2, ...ys) - 1, y1 = Math.max(2, ...ys) + 1;
  return [x0, x1, y0, y1];
}

export function figur(o) {
  if (o.variant === "parallellogram") {
    const p = [o.A, o.B, o.C];
    return {
      type: "graf", vindu: vinduRundt([...p, o.D].map((q) => q[0]), [...p, o.D].map((q) => q[1])), steg: [2, 2], rute: [1, 1],
      streker: [{ fra: o.A, til: o.B }, { fra: o.B, til: o.C }],
      punkter: p.map((q, i) => ({ x: q[0], y: q[1], tekst: "ABC"[i] })),
      beskrivelse: `Tre hjørner i et parallellogram ABCD: A i (${o.A[0]}, ${o.A[1]}), B i (${o.B[0]}, ${o.B[1]}) og C i (${o.C[0]}, ${o.C[1]}). Sidene AB og BC er tegnet.`,
    };
  }
  const liste = o.variant === "dekomponer" ? [o.u, o.w2, o.w] : [o.u, o.w2];
  const navn = ["u", "v", "w"];
  const piler = plasser(liste).map((p, i) => ({ ...p, navn: navn[i], stil: i === 2 ? 2 : 1 }));
  const xs = piler.flatMap((p) => [p.fra[0], p.til[0]]), ys = piler.flatMap((p) => [p.fra[1], p.til[1]]);
  return {
    type: "graf", vindu: vinduRundt(xs, ys), steg: [2, 2], rute: [1, 1], piler,
    beskrivelse: `Vektorer i et rutenett. ${piler.map((p) => `Vektoren ${p.navn} går fra (${p.fra[0]}, ${p.fra[1]}) til (${p.til[0]}, ${p.til[1]}).`).join(" ")}`,
  };
}

export function tekster(o) {
  const les = o.u ? `Les av: $${pil("u")} = ${v(...o.u)}$ og $${pil("v")} = ${v(...o.w2)}$.` : "";
  switch (o.variant) {
    case "sum":
    case "kombinasjon": {
      const k = kombTex(o.k1, "u", o.k2, "v");
      return {
        tekst: `Figuren viser vektorene $${pil("u")}$ og $${pil("v")}$. Finn $${k}$.`,
        svar: tex(`${k} = ${v(...o.svar)}`),
        losning: [les, tex(`${k} = ${o.k1 === 1 ? "" : o.k1 === -1 ? "-" : o.k1}${v(...o.u)} ${o.k2 < 0 ? "-" : "+"} ${Math.abs(o.k2) === 1 ? "" : Math.abs(o.k2)}${v(...o.w2)} = ${v(...o.svar)}`)],
      };
    }
    case "lengde": {
      const k = kombTex(1, "u", o.k2, "v");
      const kv = o.svar[0] ** 2 + o.svar[1] ** 2;
      const eksakt = Number.isInteger(o.fasit) ? String(o.fasit) : `\\sqrt{${kv}} \\approx ${texDes(o.fasit, 1)}`;
      return {
        tekst: `Figuren viser vektorene $${pil("u")}$ og $${pil("v")}$. Finn lengden $|${k}|$.`,
        svar: tex(`|${k}| = ${eksakt}`),
        losning: [les, tex(`${k} = ${v(...o.svar)}`), tex(`|${k}| = \\sqrt{${P(o.svar[0])}^2 + ${P(o.svar[1])}^2} = ${eksakt}`)],
      };
    }
    case "vinkel": {
      const lu = o.u[0] ** 2 + o.u[1] ** 2, lv = o.w2[0] ** 2 + o.w2[1] ** 2;
      return {
        tekst: `Figuren viser vektorene $${pil("u")}$ og $${pil("v")}$. Finn vinkelen mellom dem.`,
        svar: tex(`\\angle(${pil("u")}, ${pil("v")}) \\approx ${texDes(o.fasit, 1)}^\\circ`),
        losning: [les, tex(`${pil("u")} \\cdot ${pil("v")} = ${P(o.u[0])} \\cdot ${P(o.w2[0])} + ${P(o.u[1])} \\cdot ${P(o.w2[1])} = ${o.sk}`),
          tex(`\\cos \\alpha = \\dfrac{${o.sk}}{\\sqrt{${lu}} \\cdot \\sqrt{${lv}}}`), tex(`\\alpha \\approx ${texDes(o.fasit, 1)}^\\circ`)],
      };
    }
    case "parallellogram": return {
      tekst: "Figuren viser tre hjørner $A$, $B$ og $C$ i parallellogrammet $ABCD$. Finn koordinatene til $D$.",
      svar: tex(`D(${o.D[0]}, ${o.D[1]})`),
      losning: [`I et parallellogram er $${pil("AD")} = ${pil("BC")} = ${v(o.C[0] - o.B[0], o.C[1] - o.B[1])}$.`,
        tex(`D = (${o.A[0]} + ${P(o.C[0] - o.B[0])}, ${o.A[1]} + ${P(o.C[1] - o.B[1])}) = (${o.D[0]}, ${o.D[1]})`)],
    };
    default: return {
      tekst: `Figuren viser vektorene $${pil("u")}$, $${pil("v")}$ og $${pil("w")}$. Finn tallene $s$ og $t$ slik at $${pil("w")} = s${pil("u")} + t${pil("v")}$.`,
      svar: tex(`s = ${o.s}, \\; t = ${o.t}`),
      losning: [`Les av: $${pil("u")} = ${v(...o.u)}$, $${pil("v")} = ${v(...o.w2)}$ og $${pil("w")} = ${v(...o.w)}$.`,
        tex(`${v(...o.w)} = s${v(...o.u)} + t${v(...o.w2)}`),
        `Likningssettet $${o.u[0]}s + ${P(o.w2[0])}t = ${o.w[0]}$ og $${o.u[1]}s + ${P(o.w2[1])}t = ${o.w[1]}$ gir $s = ${o.s}$ og $t = ${o.t}$.`],
    };
  }
}

export default {
  id: "vektorfigurer",
  figurer: true, // alle oppgavene har figur
  tittel: "Vektorer i figur",
  beskrivelse: "Les av vektorer i et rutenett: sum, differanse, lineærkombinasjon, lengde, vinkel, parallellogram og w = su + tv.",
  fag: ["R1"],
  tema: ["vektorer"],
  ressurser: ["vektorer"],
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["sum", "kombinasjon", "lengde", "parallellogram"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    return { ...tekster(o), figur: figur(o), plass: o.variant === "dekomponer" || o.variant === "vinkel" ? 4 : 2, data: o };
  },
  sprint: ["sum", "kombinasjon", "lengde", "parallellogram"],
  fasit({ data: o }) {
    if (o.variant === "sum" || o.variant === "kombinasjon") return { type: "vektor", verdier: o.svar, tekst: v(...o.svar) };
    if (o.variant === "lengde") return Number.isInteger(o.fasit) ? { type: "tall", verdier: [o.fasit], tekst: String(o.fasit) } : { type: "tall", verdier: [o.fasit], desimaler: 1, tekst: `sqrt(${o.svar[0] ** 2 + o.svar[1] ** 2})` };
    if (o.variant === "vinkel") return { type: "tall", verdier: [o.fasit], desimaler: 1, tekst: texDes(o.fasit, 1) };
    if (o.variant === "parallellogram") return { type: "vektor", punkt: true, verdier: o.D, tekst: `(${o.D[0]}, ${o.D[1]})` };
    return { type: "par", navn: ["s", "t"], verdier: [o.s, o.t], tekst: `s = ${o.s}, t = ${o.t}` };
  },
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [];
    const legg = (svar, hva, steg, nokkel) => ut.push({ svar, hva, steg: [...steg, svar], nokkel });
    const les = `Les av: $${pil("u")} = ${v(...(o.u || [0, 0]))}$ og $${pil("v")} = ${v(...(o.w2 || [0, 0]))}$.`;
    if (o.variant === "sum" || o.variant === "kombinasjon") {
      const k = kombTex(o.k1, "u", o.k2, "v");
      const vek = (x, y, hva) => legg(tex(`${k} = ${v(x, y)}`), hva, [les], `vektor:${avr6(x)};${avr6(y)}`);
      const [u, w] = [o.u, o.w2];
      vek(o.k1 * u[0] - o.k2 * w[0], o.k1 * u[1] - o.k2 * w[1], "Fortegnsfeil foran $" + pil("v") + "$.");
      if (o.k1 !== 1) vek(u[0] + o.k2 * w[0], u[1] + o.k2 * w[1], "Glemte å gange $" + pil("u") + "$ med tallet foran.");
      if (w[0] !== w[1]) vek(o.k1 * u[0] + o.k2 * w[1], o.k1 * u[1] + o.k2 * w[0], "Leste av $" + pil("v") + "$ med koordinatene i feil rekkefølge. Første koordinat er bortover.");
    } else if (o.variant === "lengde") {
      const k = kombTex(1, "u", o.k2, "v"), [x, y] = o.svar, n = x * x + y * y;
      const lengde = (verdi, t, hva, steg) => legg(tex(`|${k}| = ${t}`), hva, [les, ...steg], `t:${avr6(verdi)}`);
      lengde(n, String(n), "Glemte kvadratroten. Lengden er $\\sqrt{x^2 + y^2}$.", [tex(`${k} = ${v(x, y)}`)]);
      lengde(Math.abs(x) + Math.abs(y), String(Math.abs(x) + Math.abs(y)), "La sammen koordinatene. Lengden er $\\sqrt{x^2 + y^2}$.", [tex(`${k} = ${v(x, y)}`)]);
      const lu = Math.hypot(...o.u), lv = Math.hypot(...o.w2);
      legg(tex(`|${k}| \\approx ${texDes(lu + lv, 1)}`), "La sammen lengdene. Lengden av en sum er ikke summen av lengdene.", [les], `t:${avr6(lu + lv)}`);
    } else if (o.variant === "vinkel") {
      const vinkel = (a, hva) => legg(tex(`\\angle(${pil("u")}, ${pil("v")}) \\approx ${texDes(a, 1)}^\\circ`), hva, [les], `t:${avr6(a)}`);
      if (o.sk !== 0) vinkel(180 - o.fasit, "Fortegnsfeil i skalarproduktet.");
      vinkel(o.fasit * RAD, "Kalkulatoren stod i radianer. Den må stå i grader.");
      const lu = Math.hypot(...o.u), lv = Math.hypot(...o.w2);
      if (Math.abs(o.sk / (lu + lv)) <= 1) vinkel(Math.acos(o.sk / (lu + lv)) / RAD, "La sammen lengdene i nevneren. Det skal være produktet $|\\vec{u}| \\cdot |\\vec{v}|$.");
    } else if (o.variant === "parallellogram") {
      const pkt = (x, y, hva, steg) => legg(tex(`D(${x}, ${y})`), hva, steg, `vektor:${avr6(x)};${avr6(y)}`);
      pkt(o.A[0] + o.B[0] - o.C[0], o.A[1] + o.B[1] - o.C[1], `Gikk feil vei. $${pil("AD")}$ skal være lik $${pil("BC")}$, ikke $${pil("CB")}$.`, [`$${pil("AD")} = ${v(o.B[0] - o.C[0], o.B[1] - o.C[1])}$`]);
      pkt(o.B[0] + o.C[0] - o.A[0], o.B[1] + o.C[1] - o.A[1], "Laget parallellogrammet $ABDC$. Hjørnene skal komme i rekkefølgen $A$, $B$, $C$, $D$ rundt figuren.", [`$${pil("CD")} = ${pil("AB")} = ${v(o.B[0] - o.A[0], o.B[1] - o.A[1])}$`]);
    } else {
      const par = (s, t, hva) => legg(tex(`s = ${s}, \\; t = ${t}`), hva, [`Les av: $${pil("u")} = ${v(...o.u)}$, $${pil("v")} = ${v(...o.w2)}$ og $${pil("w")} = ${v(...o.w)}$.`], `par:${avr6(s)};${avr6(t)}`);
      if (o.s !== o.t) par(o.t, o.s, "Byttet $s$ og $t$. $s$ hører til $" + pil("u") + "$.");
      par(-o.s, o.t, "Fortegnsfeil i $s$. Sjekk ved å regne ut $s" + pil("u") + " + t" + pil("v") + "$.");
    }
    return ut;
  },
  kontroller(oppgave) {
    const o = oppgave.data, fig = oppgave.figur, feil = [];
    const [x0, x1, y0, y1] = fig.vindu;
    const inne = (q) => q[0] > x0 && q[0] < x1 && q[1] > y0 && q[1] < y1;
    for (const p of fig.piler || []) if (!inne(p.fra) || !inne(p.til)) feil.push("en vektor går utenfor figuren");
    if (o.svar && (o.svar[0] !== o.k1 * o.u[0] + o.k2 * o.w2[0] || o.svar[1] !== o.k1 * o.u[1] + o.k2 * o.w2[1])) feil.push("summen stemmer ikke");
    if (fig.piler) {
      const vek = o.variant === "dekomponer" ? [o.u, o.w2, o.w] : [o.u, o.w2];
      if (!fig.piler.every((p, i) => p.til[0] - p.fra[0] === vek[i][0] && p.til[1] - p.fra[1] === vek[i][1])) feil.push("pilene stemmer ikke med vektorene");
    }
    if (o.variant === "vinkel") {
      const c = (o.u[0] * o.w2[0] + o.u[1] * o.w2[1]) / (Math.hypot(...o.u) * Math.hypot(...o.w2));
      if (!nesten(Math.cos(o.fasit * RAD), c, 1e-9)) feil.push("vinkelen stemmer ikke");
    }
    if (o.variant === "parallellogram") {
      // Diagonalene halverer hverandre
      if (o.A[0] + o.C[0] !== o.B[0] + o.D[0] || o.A[1] + o.C[1] !== o.B[1] + o.D[1]) feil.push("ABCD er ikke et parallellogram");
      if (!inne(o.D)) feil.push("D er utenfor figuren");
    }
    if (o.variant === "dekomponer" && (o.s * o.u[0] + o.t * o.w2[0] !== o.w[0] || o.s * o.u[1] + o.t * o.w2[1] !== o.w[1])) feil.push("w er ikke su + tv");
    return feil;
  },
};
