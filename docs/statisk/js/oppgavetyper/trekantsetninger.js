// Oppgavetype: arealsetningen, sinussetningen og cosinussetningen.
// Sidene a, b og c står overfor vinklene A, B og C. Svarene rundes av til én desimal.
// Hver oppgave lager hele trekanten, og kontroller() sjekker den med koordinater.

import { tex, texDes, nokkelTall } from "./hjelp.js";

const VARIANTER = [
  { verdi: "areal", tekst: "Arealsetningen" },
  { verdi: "sinusSide", tekst: "Sinussetningen: finn en side" },
  { verdi: "sinusVinkel", tekst: "Sinussetningen: finn en vinkel" },
  { verdi: "toLosninger", tekst: "Sinussetningen: to mulige vinkler" },
  { verdi: "cosinusSide", tekst: "Cosinussetningen: finn en side" },
  { verdi: "cosinusVinkel", tekst: "Cosinussetningen: finn en vinkel" },
];

const RAD = Math.PI / 180;
const grad = (v) => `${v}^\\circ`;

/** Hele trekanten fra to sider og vinkelen mellom (a, b, C). */
function fraSAS(a, b, C) {
  const c = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(C * RAD));
  const A = Math.acos((b * b + c * c - a * a) / (2 * b * c)) / RAD;
  return { a, b, c, A, B: 180 - A - C, C };
}

export function lagOppgave(variant, r) {
  const o = { variant };
  if (variant === "areal" || variant === "cosinusSide") {
    o.t = fraSAS(r.heltall(3, 12), r.heltall(3, 12), r.heltall(20, 140));
    o.fasit = variant === "areal" ? 0.5 * o.t.a * o.t.b * Math.sin(o.t.C * RAD) : o.t.c;
  } else if (variant === "cosinusVinkel") {
    let a, b, c;
    do { a = r.heltall(3, 12); b = r.heltall(3, 12); c = r.heltall(3, 12); } while (a + b <= c + 1 || a + c <= b + 1 || b + c <= a + 1);
    const C = Math.acos((a * a + b * b - c * c) / (2 * a * b)) / RAD;
    o.t = fraSAS(a, b, C);
    o.fasit = C;
  } else if (variant === "sinusSide") {
    let A, B;
    do { A = r.heltall(25, 110); B = r.heltall(25, 110); } while (A + B > 160);
    const a = r.heltall(4, 15);
    const b = (a * Math.sin(B * RAD)) / Math.sin(A * RAD);
    o.t = fraSAS(a, b, 180 - A - B);
    o.A = A; o.B = B;
    o.fasit = b;
  } else if (variant === "toLosninger") {
    // b > a og b sin A < a: både B og 180° − B gir en trekant
    let A, a, b, y;
    do { A = r.heltall(25, 60); a = r.heltall(4, 12); b = r.heltall(5, 15); y = (b * Math.sin(A * RAD)) / a; } while (b <= a || y >= 0.95);
    const B = Math.asin(y) / RAD;
    o.t = fraSAS(a, b, 180 - A - B);
    o.A = A;
    o.fasit = B; o.fasit2 = 180 - B;
  } else {
    // a > b gir én løsning (B < A)
    const A = r.heltall(30, 80);
    let a, b;
    do { a = r.heltall(5, 15); b = r.heltall(3, 14); } while (b >= a);
    const B = Math.asin((b * Math.sin(A * RAD)) / a) / RAD;
    o.t = fraSAS(a, b, 180 - A - B);
    o.A = A;
    o.fasit = B;
  }
  return o;
}

export function tekster(o) {
  const t = o.t, d = (x) => texDes(x, 1);
  const intro = "I trekanten $ABC$ er";
  switch (o.variant) {
    case "areal": return {
      tekst: `${intro} $a = ${t.a}$, $b = ${t.b}$ og $C = ${grad(t.C)}$. Finn arealet.`,
      svar: tex(`T \\approx ${d(o.fasit)}`),
      losning: [tex(`T = \\tfrac{1}{2} a b \\sin C = \\tfrac{1}{2} \\cdot ${t.a} \\cdot ${t.b} \\cdot \\sin ${grad(t.C)} \\approx ${d(o.fasit)}`)],
    };
    case "cosinusSide": return {
      tekst: `${intro} $a = ${t.a}$, $b = ${t.b}$ og $C = ${grad(t.C)}$. Finn $c$.`,
      svar: tex(`c \\approx ${d(o.fasit)}`),
      losning: [tex(`c^2 = a^2 + b^2 - 2ab \\cos C = ${t.a * t.a} + ${t.b * t.b} - ${2 * t.a * t.b} \\cos ${grad(t.C)}`), tex(`c \\approx ${d(o.fasit)}`)],
    };
    case "cosinusVinkel": return {
      tekst: `${intro} $a = ${t.a}$, $b = ${t.b}$ og $c = ${Math.round(t.c)}$. Finn vinkel $C$.`,
      svar: tex(`C \\approx ${grad(d(o.fasit))}`),
      losning: [tex(`\\cos C = \\dfrac{a^2 + b^2 - c^2}{2ab} = \\dfrac{${t.a * t.a} + ${t.b * t.b} - ${Math.round(t.c) ** 2}}{${2 * t.a * t.b}}`), tex(`C \\approx ${grad(d(o.fasit))}`)],
    };
    case "sinusSide": return {
      tekst: `${intro} $a = ${t.a}$, $A = ${grad(o.A)}$ og $B = ${grad(o.B)}$. Finn $b$.`,
      svar: tex(`b \\approx ${d(o.fasit)}`),
      losning: [tex(`\\dfrac{b}{\\sin B} = \\dfrac{a}{\\sin A}`), tex(`b = \\dfrac{${t.a} \\cdot \\sin ${grad(o.B)}}{\\sin ${grad(o.A)}} \\approx ${d(o.fasit)}`)],
    };
    case "toLosninger": return {
      tekst: `${intro} $a = ${t.a}$, $b = ${t.b}$ og $A = ${grad(o.A)}$. Finn de mulige verdiene for vinkel $B$.`,
      svar: tex(`B \\approx ${grad(d(o.fasit))} \\text{ eller } B \\approx ${grad(d(o.fasit2))}`),
      losning: [tex(`\\sin B = \\dfrac{b \\sin A}{a} = \\dfrac{${t.b} \\cdot \\sin ${grad(o.A)}}{${t.a}} \\approx ${texDes((t.b * Math.sin(o.A * RAD)) / t.a, 3)}`),
        `Kalkulatoren gir $B \\approx ${grad(d(o.fasit))}$. Men $\\sin(180^\\circ - B) = \\sin B$, så $B \\approx 180^\\circ - ${grad(d(o.fasit))} = ${grad(d(o.fasit2))}$ er også en løsning.`,
        `Begge gir en trekant, fordi $A + B < 180^\\circ$ i begge tilfellene. Siden $b > a$, kan $B$ være både spiss og stump.`],
    };
    default: return {
      tekst: `${intro} $a = ${t.a}$, $b = ${t.b}$ og $A = ${grad(o.A)}$. Finn vinkel $B$.`,
      svar: tex(`B \\approx ${grad(d(o.fasit))}`),
      losning: [tex(`\\sin B = \\dfrac{b \\sin A}{a} = \\dfrac{${t.b} \\cdot \\sin ${grad(o.A)}}{${t.a}}`), tex(`B \\approx ${grad(d(o.fasit))}`), "Siden $b < a$, er $B < A$, så det finnes bare én løsning."],
    };
  }
}

/** Tall til figuren: 4,5. */
const des = (x) => (Number.isInteger(x) ? String(x) : x.toFixed(1).replace(".", ","));

/**
 * Figur av trekanten i riktig målestokk: C i origo, A på x-aksen og B i vinkel C fra x-aksen.
 * Det som er gitt i teksten, står på figuren. Det som skal finnes, er merket med «?».
 */
export function figur(o) {
  const t = o.t, sider = {}, vinkler = {};
  const sett = { a: () => (sider.BC = des(t.a)), b: () => (sider.AC = des(t.b)), c: () => (sider.AB = des(Math.round(t.c))) };
  const gitt = { areal: ["a", "b", "C"], cosinusSide: ["a", "b", "C"], cosinusVinkel: ["a", "b", "c"], sinusSide: ["a", "A", "B"], sinusVinkel: ["a", "b", "A"], toLosninger: ["a", "b", "A"] }[o.variant];
  for (const g of gitt) {
    if (sett[g]) sett[g]();
    else vinkler[g] = `${g === "A" && o.A ? o.A : g === "B" && o.B ? o.B : t[g]}°`;
  }
  if (o.variant === "cosinusSide") sider.AB = "?";
  if (o.variant === "sinusSide") sider.AC = "?";
  if (o.variant === "cosinusVinkel") vinkler.C = "?";
  if (o.variant === "sinusVinkel" || o.variant === "toLosninger") vinkler.B = "?";
  const tekst = [...Object.entries(sider).map(([n, v]) => `${n} = ${v}`), ...Object.entries(vinkler).map(([n, v]) => `vinkel ${n} = ${v}`)].join(", ");
  return {
    type: "trekant", punkter: [[t.b, 0], [t.a * Math.cos(t.C * RAD), t.a * Math.sin(t.C * RAD)], [0, 0]], navn: ["A", "B", "C"], sider, vinkler,
    beskrivelse: `Trekant ABC tegnet i målestokk: ${tekst.replace(/\?/g, "ukjent")}.${o.variant === "areal" ? " Arealet skal finnes." : ""}`,
  };
}

export default {
  id: "trekantsetninger",
  figurer: true, // noen av oppgavene har figur
  tittel: "Areal-, sinus- og cosinussetningen",
  beskrivelse: "Finn areal, sider og vinkler i vilkårlige trekanter med arealsetningen, sinussetningen og cosinussetningen.",
  fag: ["1T"],
  tema: ["trigonometri"],
  ressurser: ["trekant"],
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["areal", "sinusSide", "cosinusSide"] },
    { id: "figur", type: "avpaa", tittel: "Med figur", standard: true },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    return { ...tekster(o), ...(innst.figur === false ? {} : { figur: figur(o) }), plass: 3, data: o };
  },
  sprint: true,
  fasit: ({ data: o }) => (o.variant === "toLosninger"
    ? { type: "tall", verdier: [o.fasit, o.fasit2], flere: true, desimaler: 1, tekst: `${texDes(o.fasit, 1)} og ${texDes(o.fasit2, 1)}` }
    : { type: "tall", verdier: [o.fasit], desimaler: 1, tekst: texDes(o.fasit, 1) }),
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [], t = o.t, d = (x) => texDes(x, 1);
    const legg = (navn, v, hva, steg, vinkel = false) => { if (v > 0 && Number.isFinite(v)) ut.push({ svar: tex(`${navn} \\approx ${vinkel ? grad(d(v)) : d(v)}`), hva, steg: steg.map(tex), nokkel: nokkelTall([v]) }); };
    const sin = (v) => Math.sin(v * RAD), cos = (v) => Math.cos(v * RAD);
    if (o.variant === "areal") {
      legg("T", t.a * t.b * sin(t.C), "Glemte å dele på 2. Arealet er $\\tfrac{1}{2}ab \\sin C$.", [`T = ${t.a} \\cdot ${t.b} \\cdot \\sin ${grad(t.C)}`]);
      legg("T", 0.5 * t.a * t.b, "Glemte $\\sin C$. Høyden er ikke den andre siden.", [`T = \\tfrac{1}{2} \\cdot ${t.a} \\cdot ${t.b}`]);
      legg("T", 0.5 * t.a * t.b * Math.sin(t.C), "Kalkulatoren stod i radianer. Den må stå i grader.", [`T = \\tfrac{1}{2} \\cdot ${t.a} \\cdot ${t.b} \\cdot \\sin ${grad(t.C)}`]);
    } else if (o.variant === "cosinusSide") {
      const k = t.a * t.a + t.b * t.b, m = 2 * t.a * t.b;
      legg("c", Math.sqrt(k + m * cos(t.C)), "Fortegnsfeil. Cosinussetningen har $-2ab \\cos C$.", [`c^2 = ${k} + ${m} \\cos ${grad(t.C)}`]);
      legg("c", k - m * cos(t.C), "Glemte å ta kvadratroten. Formelen gir $c^2$.", [`c^2 = ${k} - ${m} \\cos ${grad(t.C)}`]);
      legg("c", Math.sqrt((k - m) * cos(t.C)), "Regnet $(a^2 + b^2 - 2ab) \\cdot \\cos C$. Bare $2ab$ skal ganges med $\\cos C$.", [`c^2 = (${k} - ${m}) \\cos ${grad(t.C)}`]);
    } else if (o.variant === "cosinusVinkel") {
      const c = Math.round(t.c), x = (t.a * t.a + t.b * t.b - c * c) / (2 * t.a * t.b);
      legg("C", 180 - o.fasit, "Fortegnsfeil i telleren. Det er $a^2 + b^2 - c^2$.", [`\\cos C = \\dfrac{${c * c} - ${t.a * t.a} - ${t.b * t.b}}{${2 * t.a * t.b}}`], true);
      legg("C", o.fasit * RAD, "Kalkulatoren stod i radianer. Den må stå i grader.", [`\\cos C = ${d(x)}`], true);
      if (Math.abs(2 * x) <= 1) legg("C", Math.acos(2 * x) / RAD, "Glemte 2-tallet i nevneren. Det er $2ab$.", [`\\cos C = \\dfrac{${t.a * t.a} + ${t.b * t.b} - ${c * c}}{${t.a * t.b}}`], true);
    } else if (o.variant === "sinusSide") {
      const C = 180 - o.A - o.B;
      legg("b", (t.a * sin(o.A)) / sin(o.B), "Byttet vinklene. Siden $b$ står overfor vinkel $B$.", [`b = \\dfrac{${t.a} \\cdot \\sin ${grad(o.A)}}{\\sin ${grad(o.B)}}`]);
      legg("b", (t.a * sin(C)) / sin(o.A), `Brukte vinkel $C = ${grad(C)}$. Siden $b$ står overfor vinkel $B$.`, [`b = \\dfrac{${t.a} \\cdot \\sin ${grad(C)}}{\\sin ${grad(o.A)}}`]);
      legg("b", (t.a * Math.sin(o.B)) / Math.sin(o.A), "Kalkulatoren stod i radianer. Den må stå i grader.", [`b = \\dfrac{${t.a} \\cdot \\sin ${grad(o.B)}}{\\sin ${grad(o.A)}}`]);
    } else if (o.variant === "toLosninger") {
      ut.push({ svar: tex(`B \\approx ${grad(d(o.fasit))}`), hva: "Glemte den stumpe løsningen. $\\sin(180^\\circ - B) = \\sin B$, og siden $b > a$, gir begge vinklene en trekant.", steg: [tex(`\\sin B = \\dfrac{${t.b} \\cdot \\sin ${grad(o.A)}}{${t.a}}`), tex(`B \\approx ${grad(d(o.fasit))}`)], nokkel: nokkelTall([o.fasit]) });
      const y = (t.a * sin(o.A)) / t.b;
      if (y <= 1) { const B = Math.asin(y) / RAD; ut.push({ svar: tex(`B \\approx ${grad(d(B))} \\text{ eller } B \\approx ${grad(d(180 - B))}`), hva: "Byttet sidene. $\\dfrac{\\sin B}{b} = \\dfrac{\\sin A}{a}$.", steg: [tex(`\\sin B = \\dfrac{${t.a} \\cdot \\sin ${grad(o.A)}}{${t.b}}`)], nokkel: nokkelTall([B, 180 - B]) }); }
      ut.push({ svar: tex(`B \\approx ${grad(d(180 - o.A))}`), hva: "Trakk vinkel $A$ fra $180^\\circ$. Bruk sinussetningen for å finne $B$.", steg: [tex(`B = 180^\\circ - ${grad(o.A)}`)], nokkel: nokkelTall([180 - o.A]) });
    } else if (o.variant === "sinusVinkel") {
      const y = (t.a * sin(o.A)) / t.b;
      legg("B", 180 - o.fasit, `Valgte den stumpe vinkelen. Siden $b < a$, er $B < A = ${grad(o.A)}$, så $B$ er spiss.`, [`\\sin B = ${d(Math.sin(o.fasit * RAD))}`], true);
      if (y <= 1) legg("B", Math.asin(y) / RAD, "Byttet sidene. $\\dfrac{\\sin B}{b} = \\dfrac{\\sin A}{a}$.", [`\\sin B = \\dfrac{${t.a} \\cdot \\sin ${grad(o.A)}}{${t.b}}`], true);
      legg("B", o.fasit * RAD, "Kalkulatoren stod i radianer. Den må stå i grader.", [`\\sin B = ${d(Math.sin(o.fasit * RAD))}`], true);
    }
    return ut;
  },
  kontroller({ data: o }) {
    // Plasser trekanten: C i origo, A på x-aksen (CA = b), B i vinkel C fra x-aksen (CB = a)
    const t = o.t, feil = [];
    const A = [t.b, 0], B = [t.a * Math.cos(t.C * RAD), t.a * Math.sin(t.C * RAD)];
    const c = Math.hypot(A[0] - B[0], A[1] - B[1]);
    const vinkel = (P, Q, R) => { const u = [Q[0] - P[0], Q[1] - P[1]], v = [R[0] - P[0], R[1] - P[1]]; return Math.acos((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v))) / RAD; };
    const mA = vinkel(A, B, [0, 0]), mB = vinkel(B, A, [0, 0]);
    if (Math.abs(c - t.c) > 1e-6) feil.push("siden c stemmer ikke");
    if (Math.abs(mA - t.A) > 1e-6 || Math.abs(mB - t.B) > 1e-6) feil.push("vinklene stemmer ikke");
    const areal = Math.abs(A[0] * B[1] - A[1] * B[0]) / 2;
    const ekte = { areal, cosinusSide: c, cosinusVinkel: t.C, sinusSide: t.b, sinusVinkel: mB, toLosninger: mB }[o.variant];
    if (o.variant === "toLosninger" && !(o.A + o.fasit2 < 180 && t.b > t.a)) feil.push("den stumpe vinkelen gir ingen trekant");
    if (Math.abs(ekte - o.fasit) > 1e-6) feil.push("svaret stemmer ikke med trekanten");
    if (o.variant === "sinusSide" && (Math.abs(mA - o.A) > 1e-6 || Math.abs(mB - o.B) > 1e-6)) feil.push("de gitte vinklene stemmer ikke");
    if (o.variant === "cosinusVinkel" && Math.abs(t.c - Math.round(t.c)) > 1e-9) feil.push("siden c er ikke et helt tall");
    return feil;
  },
};
