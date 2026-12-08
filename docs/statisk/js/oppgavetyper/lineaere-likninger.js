// Oppgavetype: lineære likninger.
// Fra ax + b = c til likninger med parenteser og brøker. Løsningen velges først,
// så den er alltid et heltall.

import { tex, koef, pm, lin, ikkeNull, texBrok, nokkelTall } from "./hjelp.js";

const VARIANTER = [
  { verdi: "enkel", tekst: "ax + b = c" },
  { verdi: "beggeSider", tekst: "x på begge sider" },
  { verdi: "parentes", tekst: "Med parenteser" },
  { verdi: "brok", tekst: "Med brøker" },
];

const lcm = (a, b) => { let m = a; while (m % b) m += a; return m; };

export function lagOppgave(variant, r) {
  const o = { variant };
  let s;
  if (variant === "enkel") {
    s = r.heltall(-9, 9);
    // Tallet foran x er aldri ±1, så det blir alltid to steg
    const a = ikkeNull(r, -9, 9), b = ikkeNull(r, -12, 12);
    const aa = Math.abs(a) === 1 ? a * r.heltall(2, 9) : a;
    o.uttrykk = `${lin(aa, b)} = ${aa * s + b}`;
    o.v = (x) => aa * x + b; o.h = () => aa * s + b;
    o.k = { a: aa, b, c: aa * s + b };
  } else if (variant === "beggeSider") {
    s = r.heltall(-9, 9);
    let a, c;
    do { a = ikkeNull(r, -6, 9); c = ikkeNull(r, -6, 9); } while (a === c);
    const b = r.heltall(-12, 12), d = (a - c) * s + b;
    o.uttrykk = `${lin(a, b)} = ${lin(c, d)}`;
    o.v = (x) => a * x + b; o.h = (x) => c * x + d;
    o.k = { a, b, c, d };
  } else if (variant === "parentes") {
    s = r.heltall(-8, 8);
    let a, d;
    do { a = ikkeNull(r, -5, 6); d = ikkeNull(r, -5, 6); } while (a === d);
    const b = ikkeNull(r, -6, 6), e = ikkeNull(r, -6, 6);
    const c = d * (s + e) - a * (s + b);
    o.uttrykk = `${koef(a)}(x${pm(b)})${pm(c)} = ${koef(d)}(x${pm(e)})`;
    o.v = (x) => a * (x + b) + c; o.h = (x) => d * (x + e);
    o.k = { a, b, c, d, e };
  } else {
    let p, t;
    do { p = r.heltall(2, 6); t = r.heltall(2, 6); } while (p === t);
    s = lcm(p, t) * ikkeNull(r, -3, 3);
    const q = r.heltall(-9, 9), u = s / p + q - s / t;
    o.uttrykk = `\\dfrac{x}{${p}}${pm(q)} = \\dfrac{x}{${t}}${pm(u)}`;
    o.v = (x) => x / p + q; o.h = (x) => x / t + u;
    o.fellesnevner = lcm(p, t);
    o.k = { p, q, t, u };
  }
  o.s = s;
  return o;
}

export default {
  id: "lineaere-likninger",
  tittel: "Lineære likninger",
  beskrivelse: "Løs likninger av første grad, med x på begge sider, parenteser og brøker.",
  fag: ["1T"],
  tema: ["likninger"],
  ressurser: ["likningssett"],
  samles: true,
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["beggeSider", "parentes", "brok"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    const losning = [];
    if (o.fellesnevner) losning.push(`Gang begge sider med fellesnevneren $${o.fellesnevner}$.`);
    else if (o.variant === "parentes") losning.push("Løs opp parentesene først.");
    losning.push("Samle $x$-leddene på én side og tallene på den andre.", tex(`x = ${o.s}`));
    return { instruks: "Løs likningene.", tekst: `Løs likningen $${o.uttrykk}$.`, kort: tex(o.uttrykk), svar: tex(`x = ${o.s}`), losning, plass: 2, data: o };
  },
  sprint: true,
  fasit: ({ data: o }) => ({ type: "tall", verdier: [o.s], tekst: `x = ${o.s}` }),
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [], k = o.k;
    const ledd = (koeff, h) => tex(`${lin(koeff, 0)} = ${h}`);
    const svar = (t, n, hva, steg) => {
      if (!n || !Number.isFinite(t / n) || t / n === o.s) return;
      ut.push({ svar: tex(`x = ${texBrok(t, n)}`), hva, steg: [tex(o.uttrykk), ...steg, tex(`x = ${texBrok(t, n)}`)], nokkel: nokkelTall([t / n]) });
    };
    if (o.variant === "enkel") {
      const { a, b, c } = k;
      svar(c + b, a, "Flyttet tallet over uten å skifte fortegn.", [ledd(a, c + b)]);
      svar(c - a * b, a, "Delte bare $x$-leddet på tallet foran $x$, ikke hele venstresiden.", [tex(`x${pm(b)} = ${texBrok(c, a)}`)]);
      svar(a, c - b, "Delte feil vei. Tallet foran $x$ skal stå i nevneren.", [ledd(a, c - b)]);
    } else if (o.variant === "beggeSider") {
      const { a, b, c, d } = k;
      svar(d - b, a + c, "Flyttet $x$-leddet over uten å skifte fortegn.", [ledd(a + c, d - b)]);
      svar(d + b, a - c, "Flyttet tallet over uten å skifte fortegn.", [ledd(a - c, d + b)]);
      svar(a - c, d - b, "Delte feil vei. Tallet foran $x$ skal stå i nevneren.", [ledd(a - c, d - b)]);
    } else if (o.variant === "parentes") {
      const { a, b, c, d, e } = k;
      const utganget = tex(`${lin(a, a * b + c)} = ${lin(d, d * e)}`);
      svar(e - b - c, a - d, "Ganget bare tallet foran parentesen med det første leddet i parentesen.", [tex(`${lin(a, b)}${pm(c)} = ${lin(d, e)}`), ledd(a - d, e - b - c)]);
      svar(d * e + a * b + c, a - d, "Flyttet tallene over uten å skifte fortegn.", [utganget, ledd(a - d, d * e + a * b + c)]);
      svar(d * e - a * b - c, a + d, "Flyttet $x$-leddet over uten å skifte fortegn.", [utganget, ledd(a + d, d * e - a * b - c)]);
    } else {
      const { p, q, t, u } = k, L = o.fellesnevner, A = L / p - L / t;
      const ganget = tex(`${lin(L / p, L * q)} = ${lin(L / t, L * u)}`);
      svar(u - q, A, "Ganget bare $x$-leddene med fellesnevneren, ikke tallene.", [tex(`${lin(L / p, q)} = ${lin(L / t, u)}`), ledd(A, u - q)]);
      svar(L * (u + q), A, "Flyttet tallet over uten å skifte fortegn.", [ganget, ledd(A, L * (u + q))]);
      svar(L * (u - q), L / p + L / t, "Flyttet $x$-leddet over uten å skifte fortegn.", [ganget, ledd(L / p + L / t, L * (u - q))]);
    }
    return ut;
  },
  kontroller({ data: o }) {
    const feil = [];
    if (Math.abs(o.v(o.s) - o.h(o.s)) > 1e-9) feil.push("løsningen stemmer ikke");
    if (Math.abs(o.v(o.s + 1) - o.h(o.s + 1)) < 1e-9) feil.push("likningen har ikke én løsning");
    return feil;
  },
};
