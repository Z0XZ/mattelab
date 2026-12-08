// Oppgavetype: andregradslikninger.
// Ufullstendige likninger (uten konstantledd eller uten førstegradsledd), produktet lik null,
// abc-formelen med heltallige løsninger, med kvadratrot i svaret, og uten løsning.

import { tex, koef, texPoly, texBrok, texDes, faktor, fraRotter, verdi, ggd, ikkeNull, ulike, nesten } from "./hjelp.js";

const VARIANTER = [
  { verdi: "utenKonstant", tekst: "ax² + bx = 0" },
  { verdi: "utenForstegrad", tekst: "ax² + c = 0" },
  { verdi: "produkt", tekst: "Produktet er null" },
  { verdi: "abcHel", tekst: "abc-formelen, hele tall" },
  { verdi: "abcRot", tekst: "abc-formelen, svar med rot" },
  { verdi: "ingen", tekst: "Ingen løsning" },
];

/** √d = m√n med n kvadratfri. */
function forenkleRot(d) {
  let m = 1, n = d;
  for (let k = 2; k * k <= n; k++) while (n % (k * k) === 0) { n /= k * k; m *= k; }
  return [m, n];
}

const ellerListe = (l) => [...new Set(l)].sort((u, v) => u - v);

export function lagOppgave(variant, r) {
  const o = { variant };
  if (variant === "utenKonstant") {
    const a = ikkeNull(r, -5, 5), rot = ikkeNull(r, -9, 9);
    o.p = [0, -a * rot, a];
    o.rotter = ellerListe([0, rot]);
    o.losning = [`Sett $x$ utenfor: $${koef(a)}x${faktor(rot)} = 0$.`];
  } else if (variant === "utenForstegrad") {
    const a = r.heltall(1, 5);
    if (r.tall() < 0.7) {
      const k = r.heltall(1, 9);
      o.p = [-a * k * k, 0, a];
      o.rotter = [-k, k];
      o.losning = [`$x^2 = ${k * k}$, så $x = \\pm ${k}$.`];
    } else {
      const c = r.velg([2, 3, 5, 6, 7, 10, 11, 13]);
      o.p = [-a * c, 0, a];
      o.rotter = [-Math.sqrt(c), Math.sqrt(c)];
      o.eksakt = `x = \\pm\\sqrt{${c}}`;
      o.losning = [`$x^2 = ${c}$, så $x = \\pm\\sqrt{${c}} \\approx \\pm ${texDes(Math.sqrt(c), 2)}$.`];
    }
  } else if (variant === "produkt") {
    const p = r.velg([1, 2, 3]), q = ikkeNull(r, -9, 9), s = ikkeNull(r, -9, 9);
    o.likning = `(${koef(p)}x${q < 0 ? " + " : " - "}${Math.abs(q)})${faktor(s)} = 0`;
    o.p = gangLin(p, -q, s);
    o.rotter = ellerListe([q / p, s]);
    o.eksaktListe = [...new Set([texBrok(q, p), String(s)])];
    o.losning = ["Et produkt er null når en av faktorene er null."];
  } else if (variant === "abcHel") {
    const a = r.velg([1, 1, 2, -1, 3]);
    const [r1, r2] = ulike(r, -7, 7, 2).sort((u, v) => u - v);
    o.p = fraRotter(a, [r1, r2]);
    o.rotter = [r1, r2];
    o.losning = [`$D = b^2 - 4ac = ${o.p[1] ** 2 - 4 * o.p[2] * o.p[0]}$`, `$x = \\dfrac{${-o.p[1]} \\pm \\sqrt{${o.p[1] ** 2 - 4 * o.p[2] * o.p[0]}}}{${2 * a}}$`];
  } else {
    // abc med rot eller uten løsning: velg til diskriminanten passer
    let a, b, c, D;
    do {
      a = r.velg([1, 1, 2, -1]); b = r.heltall(-8, 8); c = r.heltall(-9, 9);
      D = b * b - 4 * a * c;
    } while (variant === "ingen" ? D >= 0 : D <= 0 || Number.isInteger(Math.sqrt(D)));
    o.p = [c, b, a];
    o.D = D;
    if (variant === "ingen") {
      o.rotter = [];
      o.losning = [`$D = b^2 - 4ac = ${D} < 0$, så likningen har ingen løsning.`];
    } else {
      let [m, n] = forenkleRot(D);
      let teller = -b, nevner = 2 * a;
      const g = ggd(ggd(teller, m), nevner);
      teller /= g; m /= g; nevner /= g;
      if (nevner < 0) { teller = -teller; nevner = -nevner; }
      const rotdel = `${m === 1 ? "" : m}\\sqrt{${n}}`;
      const t = teller === 0 ? `\\pm ${rotdel}` : `${teller} \\pm ${rotdel}`;
      o.eksakt = `x = ${nevner === 1 ? t : `\\dfrac{${t}}{${nevner}}`}`;
      o.deler = { teller, m, n, nevner };
      o.rotter = [(-b - Math.sqrt(D)) / (2 * a), (-b + Math.sqrt(D)) / (2 * a)].sort((u, v) => u - v);
      o.losning = [`$D = b^2 - 4ac = ${D}$`, `$x = \\dfrac{${-b} \\pm \\sqrt{${D}}}{${2 * a}}$, altså $${o.eksakt}$`];
    }
  }
  o.likning ||= `${texPoly(o.p)} = 0`;
  return o;
}

/** (px − q)(x − s) ganget ut. */
function gangLin(p, mq, s) {
  return [mq * -s, p * -s + mq, p];
}

/** Svaret i TeX. */
export function svarTex(o) {
  if (o.variant === "ingen") return "Ingen løsning";
  if (o.eksakt && o.variant === "abcRot") return `$${o.eksakt}$ ($x \\approx ${texDes(o.rotter[0], 2)} \\lor x \\approx ${texDes(o.rotter[1], 2)}$)`;
  if (o.eksakt) return `$${o.eksakt}$`;
  const l = o.eksaktListe || o.rotter.map(String);
  return tex(l.length === 1 ? `x = ${l[0]}` : l.map((x) => `x = ${x}`).join(" \\lor "));
}

export default {
  id: "andregradslikninger",
  tittel: "Andregradslikninger",
  beskrivelse: "Løs ufullstendige andregradslikninger, bruk produktregelen for null og abc-formelen.",
  fag: ["1T"],
  tema: ["likninger"],
  ressurser: ["abc-formelen", "fullstendig-kvadrat"],
  samles: true,
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["utenKonstant", "utenForstegrad", "abcHel"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    return {
      instruks: "Løs likningene.", tekst: `Løs likningen $${o.likning}$.`, kort: tex(o.likning), svar: svarTex(o),
      losning: [...o.losning, svarTex(o)], plass: o.variant.startsWith("abc") || o.variant === "ingen" ? 3 : 2, data: o,
    };
  },
  sprint: ["utenKonstant", "utenForstegrad", "produkt", "abcHel", "ingen"],
  fasit({ data: o }) {
    if (o.variant === "ingen") return { type: "tall", verdier: [], ingen: true, flere: true, tekst: "ingen" };
    if (o.rotter.some((x) => !Number.isInteger(x * 6))) {
      return { type: "tall", verdier: o.rotter, desimaler: 2, flere: true, tekst: o.rotter.map((x) => texDes(x, 2)).join(" og ") };
    }
    return { type: "tall", verdier: o.rotter, flere: true, tekst: (o.eksaktListe || o.rotter.map(String)).map((s) => `x = ${s}`).join(" \\lor ") };
  },
  kontroller({ data: o }) {
    const feil = [];
    for (const x of o.rotter) if (!nesten(verdi(o.p, x), 0, 1e-9) && Math.abs(verdi(o.p, x)) > 1e-9) feil.push(`x = ${x} er ikke en løsning`);
    const D = o.p[1] ** 2 - 4 * o.p[2] * o.p[0];
    const antall = D > 0 ? 2 : D === 0 ? 1 : 0;
    if (new Set(o.rotter.map((x) => x.toFixed(9))).size !== antall) feil.push(`feil antall løsninger: ${o.likning}`);
    if (o.deler) {
      const { teller, m, n, nevner } = o.deler;
      const fra = [(teller - m * Math.sqrt(n)) / nevner, (teller + m * Math.sqrt(n)) / nevner].sort((u, v) => u - v);
      if (!fra.every((x, i) => nesten(x, o.rotter[i], 1e-9))) feil.push("den eksakte formen stemmer ikke");
    }
    return feil;
  },
};
