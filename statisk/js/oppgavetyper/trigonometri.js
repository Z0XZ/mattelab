// Oppgavetype: trigonometri i rettvinklede trekanter.
// Finn en side eller en vinkel med sinus, cosinus og tangens, og eksakte verdier for 30°, 45° og 60°.
//
// Trekanten heter ABC med den rette vinkelen i C. Siden a = BC står overfor A, b = AC er hosliggende
// katet til A, og c = AB er hypotenusen. Svarene rundes av til én desimal.

import { tex, texDes, nokkelTall } from "./hjelp.js";

const VARIANTER = [
  { verdi: "side", tekst: "Finn en side" },
  { verdi: "vinkel", tekst: "Finn en vinkel" },
  { verdi: "eksakt", tekst: "Eksakte verdier (30°, 45°, 60°)" },
];

const RAD = Math.PI / 180;
const NAVN = { a: "BC", b: "AC", c: "AB" };

const EKSAKT = {
  sin: { 30: "\\frac{1}{2}", 45: "\\frac{\\sqrt{2}}{2}", 60: "\\frac{\\sqrt{3}}{2}" },
  cos: { 30: "\\frac{\\sqrt{3}}{2}", 45: "\\frac{\\sqrt{2}}{2}", 60: "\\frac{1}{2}" },
  tan: { 30: "\\frac{\\sqrt{3}}{3}", 45: "1", 60: "\\sqrt{3}" },
};
const EKSAKT_TALL = { sin: { 30: 1 / 2, 45: Math.SQRT2 / 2, 60: Math.sqrt(3) / 2 }, cos: { 30: Math.sqrt(3) / 2, 45: Math.SQRT2 / 2, 60: 1 / 2 }, tan: { 30: Math.sqrt(3) / 3, 45: 1, 60: Math.sqrt(3) } };

export function lagOppgave(variant, r) {
  const o = { variant };
  if (variant === "eksakt") {
    o.fn = r.velg(["sin", "cos", "tan"]); o.v = r.velg([30, 45, 60]);
    return o;
  }
  if (variant === "side") {
    o.A = r.heltall(15, 75);
    // Gitt side og ukjent side
    [o.gitt, o.ukjent] = r.velg([["c", "a"], ["c", "b"], ["b", "a"], ["a", "c"], ["b", "c"], ["a", "b"]]);
    o.verdi = r.heltall(3, 20);
    const s = { [o.gitt]: o.verdi };
    // Regn ut hele trekanten fra A og den gitte siden
    if (o.gitt === "c") { s.a = s.c * Math.sin(o.A * RAD); s.b = s.c * Math.cos(o.A * RAD); }
    if (o.gitt === "a") { s.c = s.a / Math.sin(o.A * RAD); s.b = s.a / Math.tan(o.A * RAD); }
    if (o.gitt === "b") { s.a = s.b * Math.tan(o.A * RAD); s.c = s.b / Math.cos(o.A * RAD); }
    o.sider = s;
    o.fasit = s[o.ukjent];
    o.fn = { "c,a": "sin", "c,b": "cos", "b,a": "tan", "a,c": "sin", "b,c": "cos", "a,b": "tan" }[`${o.gitt},${o.ukjent}`];
    return o;
  }
  // Vinkel fra to sider
  o.par = r.velg([["a", "c"], ["b", "c"], ["a", "b"]]);
  let a, b, c;
  do {
    const x = r.heltall(3, 15), y = r.heltall(3, 15);
    if (o.par[1] === "c") { c = Math.max(x, y) + r.heltall(1, 4); if (o.par[0] === "a") { a = Math.min(x, y); b = Math.sqrt(c * c - a * a); } else { b = Math.min(x, y); a = Math.sqrt(c * c - b * b); } }
    else { a = x; b = y; c = Math.hypot(a, b); }
  } while (Math.atan2(a, b) / RAD < 10 || Math.atan2(a, b) / RAD > 80);
  o.sider = { a, b, c };
  o.fasit = Math.atan2(a, b) / RAD;
  o.fn = o.par[0] === "a" && o.par[1] === "c" ? "sin" : o.par[1] === "c" ? "cos" : "tan";
  return o;
}

const tall = (x) => (Number.isInteger(x) ? String(x) : texDes(x, 1));

export function tekster(o) {
  if (o.variant === "eksakt") {
    const u = `\\${o.fn} ${o.v}^\\circ`;
    return { instruks: "Finn den eksakte verdien.", tekst: `Finn den eksakte verdien av $${u}$.`, kort: tex(u), svar: tex(`${u} = ${EKSAKT[o.fn][o.v]}`), losning: [tex(`${u} = ${EKSAKT[o.fn][o.v]}`)], plass: 1 };
  }
  const intro = "I trekanten $ABC$ er $\\angle C = 90^\\circ$";
  if (o.variant === "side") {
    const g = NAVN[o.gitt], u = NAVN[o.ukjent];
    const formel = {
      "c,a": `${u} = ${g} \\cdot \\sin ${o.A}^\\circ`, "c,b": `${u} = ${g} \\cdot \\cos ${o.A}^\\circ`, "b,a": `${u} = ${g} \\cdot \\tan ${o.A}^\\circ`,
      "a,c": `${u} = \\dfrac{${g}}{\\sin ${o.A}^\\circ}`, "b,c": `${u} = \\dfrac{${g}}{\\cos ${o.A}^\\circ}`, "a,b": `${u} = \\dfrac{${g}}{\\tan ${o.A}^\\circ}`,
    }[`${o.gitt},${o.ukjent}`];
    return {
      tekst: `${intro}, $\\angle A = ${o.A}^\\circ$ og $${g} = ${o.verdi}$. Finn $${u}$.`,
      svar: tex(`${u} \\approx ${texDes(o.fasit, 1)}`),
      losning: [tex(`${formel} \\approx ${texDes(o.fasit, 1)}`)], plass: 2,
    };
  }
  const [p, q] = o.par;
  const formel = `\\${o.fn} A = \\dfrac{${NAVN[p]}}{${NAVN[q]}} = \\dfrac{${tall(o.sider[p])}}{${tall(o.sider[q])}}`;
  return {
    tekst: `${intro}, $${NAVN[p]} = ${tall(o.sider[p])}$ og $${NAVN[q]} = ${tall(o.sider[q])}$. Finn $\\angle A$.`,
    svar: tex(`\\angle A \\approx ${texDes(o.fasit, 1)}^\\circ`),
    losning: [tex(formel), tex(`\\angle A \\approx ${texDes(o.fasit, 1)}^\\circ`)], plass: 2,
  };
}

/** Tall til figuren: 4,5. */
const des = (x) => (Number.isInteger(x) ? String(x) : x.toFixed(1).replace(".", ","));

/** Figur av trekanten med C i origo, A på x-aksen og B på y-aksen. Det som skal finnes, er merket med «?». */
export function figur(o) {
  if (o.variant === "eksakt") return null;
  const { a, b } = o.sider;
  const sider = {}, vinkler = { C: "rett" };
  const navnPaa = { a: "BC", b: "AC", c: "AB" };
  if (o.variant === "side") {
    sider[navnPaa[o.gitt]] = des(o.verdi);
    sider[navnPaa[o.ukjent]] = "?";
    vinkler.A = `${o.A}°`;
  } else {
    for (const s of o.par) sider[navnPaa[s]] = des(o.sider[s]);
    vinkler.A = "?";
  }
  const kjent = Object.entries(sider).filter(([, t]) => t !== "?").map(([n, t]) => `${n} = ${t}`);
  return {
    type: "trekant", punkter: [[b, 0], [0, a], [0, 0]], navn: ["A", "B", "C"], sider, vinkler,
    beskrivelse: `Rettvinklet trekant ABC med den rette vinkelen i C. ${kjent.join(", ")}${vinkler.A !== "?" ? `, vinkel A = ${o.A} grader` : ""}. ${o.variant === "side" ? `Siden ${navnPaa[o.ukjent]}` : "Vinkel A"} er merket med spørsmålstegn.`,
  };
}

export default {
  id: "trigonometri",
  figurer: true, // noen av oppgavene har figur
  tittel: "Rettvinklede trekanter",
  beskrivelse: "Finn sider og vinkler med sinus, cosinus og tangens, og eksakte verdier for 30°, 45° og 60°.",
  fag: ["1T"],
  tema: ["trigonometri"],
  ressurser: ["trekant"],
  samles: true,
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["side", "vinkel"] },
    { id: "figur", type: "avpaa", tittel: "Med figur", standard: true },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    const fig = innst.figur === false ? null : figur(o);
    return { ...tekster(o), ...(fig ? { figur: fig } : {}), data: o };
  },
  sprint: true,
  fasit({ data: o }) {
    if (o.variant === "eksakt") return { type: "tall", verdier: [EKSAKT_TALL[o.fn][o.v]], tekst: EKSAKT[o.fn][o.v] };
    return { type: "tall", verdier: [o.fasit], desimaler: 1, tekst: texDes(o.fasit, 1) };
  },
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [];
    if (o.variant === "eksakt") {
      const annen = { sin: "cos", cos: "sin", tan: null }[o.fn];
      const legg = (t, v, hva) => ut.push({ svar: tex(t), hva, steg: [tex(`\\${o.fn} ${o.v}^\\circ = ${t}`)], nokkel: nokkelTall([v]) });
      if (annen) legg(EKSAKT[annen][o.v], EKSAKT_TALL[annen][o.v], `Byttet sinus og cosinus. $\\${o.fn} ${o.v}^\\circ$ er ${o.fn === "sin" ? "motstående katet" : "hosliggende katet"} delt på hypotenusen.`);
      else if (o.v !== 45) legg(EKSAKT.tan[90 - o.v], EKSAKT_TALL.tan[90 - o.v], "Delte i feil rekkefølge. $\\tan v = \\dfrac{\\sin v}{\\cos v}$.");
      for (const v of [30, 45, 60]) if (v !== o.v) legg(EKSAKT[o.fn][v], EKSAKT_TALL[o.fn][v], `Brukte verdien for $${v}^\\circ$ i stedet for $${o.v}^\\circ$.`);
      return ut;
    }
    const tall = (x) => texDes(x, 1);
    if (o.variant === "side") {
      const u = NAVN[o.ukjent], s = o.verdi;
      const gang = o.gitt === "c" || (o.gitt === "b" && o.ukjent === "a");
      const regn = (fn, gange, grader = true) => { const v = Math[fn]((grader ? o.A * RAD : o.A)); return gange ? s * v : s / v; };
      const legg = (v, hva, formel) => { if (v > 0 && Number.isFinite(v)) ut.push({ svar: tex(`${u} \\approx ${tall(v)}`), hva, steg: [tex(`${u} = ${formel} \\approx ${tall(v)}`)], nokkel: nokkelTall([v]) }); };
      const uttr = (fn, gange) => (gange ? `${s} \\cdot \\${fn} ${o.A}^\\circ` : `\\dfrac{${s}}{\\${fn} ${o.A}^\\circ}`);
      const annen = { sin: "cos", cos: "sin", tan: "sin" }[o.fn];
      legg(regn(annen, gang), `Brukte $\\${annen}$ i stedet for $\\${o.fn}$. Sjekk hvilken side som er motstående, hosliggende og hypotenus.`, uttr(annen, gang));
      legg(regn(o.fn, !gang), gang ? "Delte i stedet for å gange." : "Ganget i stedet for å dele.", uttr(o.fn, !gang));
      legg(regn(o.fn, gang, false), "Kalkulatoren stod i radianer. Den må stå i grader.", uttr(o.fn, gang));
      return ut;
    }
    const [p, q] = o.par, A = o.fasit;
    const legg = (v, hva, steg) => { if (v > 0 && Number.isFinite(v)) ut.push({ svar: tex(`\\angle A \\approx ${tall(v)}^\\circ`), hva, steg: [...steg, tex(`\\angle A \\approx ${tall(v)}^\\circ`)], nokkel: nokkelTall([v]) }); };
    const brok = `\\dfrac{${NAVN[p]}}{${NAVN[q]}}`;
    legg(90 - A, `Brukte feil funksjon, eller byttet sidene. ${NAVN[p]} er ${p === "a" ? "motstående" : "hosliggende"} katet til $A$.`, [tex(`\\${{ sin: "cos", cos: "sin", tan: "tan" }[o.fn]} A = ${o.fn === "tan" ? `\\dfrac{${NAVN.b}}{${NAVN.a}}` : brok}`)]);
    legg(A * RAD, "Kalkulatoren stod i radianer. Den må stå i grader.", [tex(`\\${o.fn} A = ${brok}`)]);
    if (o.fn !== "tan") legg(Math.atan(o.sider[p] / o.sider[q]) / RAD, "Brukte tangens. Når hypotenusen er med, er det sinus eller cosinus.", [tex(`\\tan A = ${brok}`)]);
    return ut;
  },
  kontroller({ data: o }) {
    if (o.variant === "eksakt") {
      const ekte = Math[o.fn](o.v * RAD);
      return Math.abs(ekte - EKSAKT_TALL[o.fn][o.v]) < 1e-12 ? [] : ["den eksakte verdien stemmer ikke"];
    }
    // Bygg trekanten med C i origo, B på y-aksen og A på x-aksen, og mål
    const { a, b, c } = o.sider;
    const A = [b, 0], B = [0, a];
    const feil = [];
    if (Math.abs(Math.hypot(A[0] - B[0], A[1] - B[1]) - c) > 1e-9) feil.push("Pytagoras stemmer ikke");
    const vinkelA = Math.atan2(a, b) / RAD;
    if (o.variant === "side" && Math.abs(vinkelA - o.A) > 1e-9) feil.push("vinkel A stemmer ikke");
    if (o.variant === "vinkel" && Math.abs(vinkelA - o.fasit) > 1e-9) feil.push("vinkelen stemmer ikke");
    // Sidene som står i oppgaven, er hele tall eller vises med én desimal
    if (o.variant === "vinkel" && o.par.some((s) => !Number.isInteger(o.sider[s]))) feil.push("en gitt side er ikke et helt tall");
    return feil;
  },
};
