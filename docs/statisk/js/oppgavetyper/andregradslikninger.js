// Oppgavetype: andregradslikninger.
// Ufullstendige likninger (uten konstantledd eller uten førstegradsledd), produktet lik null,
// abc-formelen med heltallige løsninger, med kvadratrot i svaret, og uten løsning.

import { tex, koef, texPoly, texBrok, texDes, faktor, fraRotter, verdi, ggd, ikkeNull, ulike, nesten, lin, nokkelTall } from "./hjelp.js";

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
    o.fak = { p, q, s };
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
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [];
    const [c, b, a] = o.p;
    // Løsninger som [verdi, TeX], sortert og uten like
    const los = (liste, hva, steg) => {
      const l = [...new Map(liste.map(([v, t]) => [Math.round(v * 1e9), [v, t]])).values()].sort((u, w) => u[0] - w[0]);
      const t = l.map(([, x]) => `x = ${x}`).join(" \\lor ");
      ut.push({ svar: tex(t), hva, steg: [tex(o.likning), ...steg, tex(t)], nokkel: nokkelTall(l.map(([v]) => v)) });
    };
    const rot = (n) => { const k = Math.round(Math.sqrt(n)); return k * k === n ? [k, String(k)] : [Math.sqrt(n), `\\sqrt{${n}}`]; };
    if (o.variant === "utenKonstant") {
      los([[-b / a, texBrok(-b, a)]], "Delte på $x$ og mistet løsningen $x = 0$. Sett heller $x$ utenfor.", [tex(`${lin(a, b)} = 0`)]);
      los([[0, "0"], [b / a, texBrok(b, a)]], "Fortegnsfeil i den andre løsningen.", [tex(`x(${lin(a, b)}) = 0`)]);
      if (a !== 1) los([[0, "0"], [-b, String(-b)]], "Glemte å dele på tallet foran $x$ i parentesen.", [tex(`x(${lin(a, b)}) = 0`)]);
    } else if (o.variant === "utenForstegrad") {
      const n = -c / a, [v, t] = rot(n);
      los([[v, t]], "Glemte den negative løsningen. $x^2 = " + n + "$ har to løsninger.", [tex(`x^2 = ${n}`)]);
      if (n !== 1) los([[-n, String(-n)], [n, String(n)]], "Glemte å ta kvadratroten.", [tex(`x^2 = ${n}`)]);
      if (a !== 1) { const [w, s] = rot(-c); los([[-w, `-${s}`], [w, s]], "Glemte å dele på tallet foran $x^2$.", [tex(`x^2 = ${-c}`)]); }
    } else if (o.variant === "produkt") {
      const { p, q, s } = o.fak;
      los([[-q / p, texBrok(-q, p)], [-s, String(-s)]], "Fortegnsfeil. $x - a = 0$ gir $x = a$, ikke $x = -a$.", []);
      if (p !== 1) los([[q, String(q)], [s, String(s)]], "Glemte å dele på tallet foran $x$ i den første faktoren.", []);
      los([[s, String(s)]], "Tok bare med én av faktorene. Et produkt er null når én av faktorene er null, så det blir to løsninger.", []);
    } else if (o.variant === "ingen") {
      const D = b * b - 4 * a * c, v = [(-b - Math.sqrt(-D)) / (2 * a), (-b + Math.sqrt(-D)) / (2 * a)].sort((u, w) => u - w);
      const svar = `$x = \\dfrac{${-b} \\pm \\sqrt{${-D}}}{${2 * a}}$ ($x \\approx ${texDes(v[0], 2)} \\lor x \\approx ${texDes(v[1], 2)}$)`;
      ut.push({ svar, hva: "Tok kvadratroten av et negativt tall som om det var positivt. Når $D < 0$, har likningen ingen løsning.", steg: [tex(o.likning), tex(`D = ${D}`), svar], nokkel: nokkelTall(v) });
      const x0 = -b / (2 * a);
      ut.push({ svar: tex(`x = ${texBrok(-b, 2 * a)}`), hva: "Trodde at likningen har én løsning når kvadratroten ikke går. Når $D < 0$, finnes ingen løsning.", steg: [tex(o.likning), tex(`D = ${D}`), tex(`x = \\dfrac{${-b}}{${2 * a}}`)], nokkel: nokkelTall([x0]) });
    } else if (o.variant === "abcRot") {
      // Samme form som det riktige svaret: forenklet rot og avrundede verdier
      const D = b * b - 4 * a * c;
      const rotsvar = (t, n, hva, steg) => {
        let [m, k] = forenkleRot(D), te = t, ne = n;
        const g = ggd(ggd(te, m), ne);
        te /= g; m /= g; ne /= g;
        if (ne < 0) { te = -te; ne = -ne; }
        const rd = `${m === 1 ? "" : m}\\sqrt{${k}}`, tt = te === 0 ? `\\pm ${rd}` : `${te} \\pm ${rd}`;
        const v = [(t - Math.sqrt(D)) / n, (t + Math.sqrt(D)) / n].sort((u, w) => u - w);
        const svar = `$x = ${ne === 1 ? tt : `\\dfrac{${tt}}{${ne}}`}$ ($x \\approx ${texDes(v[0], 2)} \\lor x \\approx ${texDes(v[1], 2)}$)`;
        ut.push({ svar, hva, steg: [tex(o.likning), tex(steg), svar], nokkel: nokkelTall(v) });
      };
      rotsvar(b, 2 * a, "Fortegnsfeil. I abc-formelen står $-b$ øverst.", `x = \\dfrac{${b} \\pm \\sqrt{${D}}}{${2 * a}}`);
      rotsvar(-b, a, "Delte på $a$ i stedet for $2a$.", `x = \\dfrac{${-b} \\pm \\sqrt{${D}}}{${a}}`);
      if (c !== 0) { const D2 = b * b + 4 * a * c; if (D2 > 0) { const v = [(-b - Math.sqrt(D2)) / (2 * a), (-b + Math.sqrt(D2)) / (2 * a)].sort((u, w) => u - w); ut.push({ svar: `$x = \\dfrac{${-b} \\pm \\sqrt{${D2}}}{${2 * a}}$ ($x \\approx ${texDes(v[0], 2)} \\lor x \\approx ${texDes(v[1], 2)}$)`, hva: "Fortegnsfeil i diskriminanten. Den er $b^2 - 4ac$.", steg: [tex(o.likning), tex(`D = ${b * b} + ${4 * a * c < 0 ? `(${4 * a * c})` : 4 * a * c} = ${D2}`)], nokkel: nokkelTall(v) }); } }
    } else if (o.variant === "abcHel") {
      const D = b * b - 4 * a * c, r = Math.round(Math.sqrt(D));
      los([[(b - r) / (2 * a), texBrok(b - r, 2 * a)], [(b + r) / (2 * a), texBrok(b + r, 2 * a)]], "Fortegnsfeil. I abc-formelen står $-b$ øverst.", [tex(`x = \\dfrac{${b} \\pm \\sqrt{${D}}}{${2 * a}}`)]);
      los([[(-2 * a * b - r) / (2 * a), texBrok(-2 * a * b - r, 2 * a)], [(-2 * a * b + r) / (2 * a), texBrok(-2 * a * b + r, 2 * a)]], "Delte bare rotleddet på $2a$. Hele telleren skal deles på $2a$.", [tex(`x = ${-b} \\pm \\dfrac{\\sqrt{${D}}}{${2 * a}}`)]);
      los([[(-b - r) / a, texBrok(-b - r, a)], [(-b + r) / a, texBrok(-b + r, a)]], "Delte på $a$ i stedet for $2a$.", [tex(`x = \\dfrac{${-b} \\pm \\sqrt{${D}}}{${a}}`)]);
    }
    return ut;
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
