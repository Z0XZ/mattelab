// Oppgavetype: rasjonale uttrykk.
// Forkort brøker med polynomer, og trekk sammen to brøker med x i nevneren.
// Oppgavene lages baklengs fra faktorene.

import { tex, koef, pm, lin, texPoly, faktor, fraRotter, verdi, ggd, ikkeNull, ulike, likeFunksjoner, nokkelUttrykk } from "./hjelp.js";

const VARIANTER = [
  { verdi: "forkort", tekst: "Forkort" },
  { verdi: "sammen", tekst: "Trekk sammen til én brøk" },
];

export function lagOppgave(variant, r) {
  const o = { variant };
  if (variant === "forkort") {
    const [r1, r2] = ulike(r, -6, 6, 2);
    const k = r.velg([1, 1, 2, 3]), m = r.velg([1, 1, 2, 3]);
    o.teller = fraRotter(k, [r1, r2]);
    o.nevner = fraRotter(m, [r1]);
    const g = ggd(k, m), kk = k / g, mm = m / g;
    const del = r2 === 0 ? "x" : `x${pm(-r2)}`;
    o.svarTex = mm === 1 ? (kk === 1 ? del : `${kk}${faktor(r2)}`) : `\\dfrac{${kk === 1 ? del : `${kk}${faktor(r2)}`}}{${mm}}`;
    o.uttrykk = `\\dfrac{${texPoly(o.teller)}}{${texPoly(o.nevner)}}`;
    o.f = (x) => verdi(o.teller, x) / verdi(o.nevner, x);
    o.g = (x) => (k * (x - r2)) / m;
    o.losning = [`$\\dfrac{${koef(k)}${faktor(r1)}${faktor(r2)}}{${koef(m)}${faktor(r1)}} = ${o.svarTex}$, når $x \\neq ${r1}$.`];
    o.fork = { r1, r2, k, m, kk, mm };
    return o;
  }
  const [p, q] = ulike(r, -5, 5, 2);
  const a = ikkeNull(r, -5, 5), b = ikkeNull(r, -5, 5);
  // a/(x − p) + b/(x − q) = ((a + b)x − (aq + bp)) / ((x − p)(x − q))
  const brok = (t, s, forst) => `${t < 0 ? "-" : forst ? "" : "+"} \\dfrac{${Math.abs(t)}}{${lin(1, -s)}}`;
  o.uttrykk = `${brok(a, p, true)} ${brok(b, q, false)}`;
  o.tellerP = [-(a * q + b * p), a + b];
  o.svarTex = `\\dfrac{${texPoly(o.tellerP)}}{${faktor(p)}${faktor(q)}}`;
  o.f = (x) => a / (x - p) + b / (x - q);
  o.g = (x) => verdi(o.tellerP, x) / ((x - p) * (x - q));
  o.sam = { a, b, p, q };
  o.losning = [
    `Fellesnevner $${faktor(p)}${faktor(q)}$.`,
    `$\\dfrac{${a}${faktor(q)} ${b < 0 ? "-" : "+"} ${Math.abs(b)}${faktor(p)}}{${faktor(p)}${faktor(q)}} = ${o.svarTex}$`,
  ];
  return o;
}

export default {
  id: "rasjonale-uttrykk",
  tittel: "Rasjonale uttrykk",
  beskrivelse: "Forkort brøker med polynomer, og trekk sammen brøker med x i nevneren.",
  fag: ["1T"],
  tema: ["algebra"],
  ressurser: ["rasjonale-funksjoner-og-polynomdivisjon", "faktorisering"],
  samles: true,
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["forkort"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    const instruks = o.variant === "forkort" ? "Forkort." : "Trekk sammen til én brøk.";
    return {
      instruks, tekst: `${instruks.replace(".", "")}: $${o.uttrykk}$.`, kort: tex(o.uttrykk), svar: tex(o.svarTex),
      losning: o.losning, plass: 2, data: o,
    };
  },
  /**
   * Fasit: det forkortede uttrykket (x bare én gang, ellers kan det forkortes mer), eller én brøk.
   */
  fasit({ data: o }) {
    const ledd = (r) => (r === 0 ? "x" : `x ${r < 0 ? "+" : "-"} ${Math.abs(r)}`);
    if (o.variant === "forkort") {
      const { r2, kk, mm } = o.fork;
      const teller = kk === 1 ? `(${ledd(r2)})` : `${kk}(${ledd(r2)})`;
      return { type: "uttrykk", f: (v) => o.g(v.x), form: "forenklet", formMelding: "Uttrykket er likt, men kan forkortes mer.", tekst: mm === 1 ? teller : `${teller}/${mm}` };
    }
    const { p, q } = o.sam;
    return { type: "uttrykk", f: (v) => o.g(v.x), form: "enBrok", tekst: `(${texPoly(o.tellerP).replace(/[{}]/g, "")})/((${ledd(p)})(${ledd(q)}))` };
  },
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [];
    const legg = (t, f, hva) => ut.push({ svar: tex(t), hva, steg: [tex(`${o.uttrykk} = ${t}`)], nokkel: nokkelUttrykk(f) });
    if (o.variant === "forkort") {
      const { r1, r2, kk, mm } = o.fork;
      const form = (r) => { const del = r === 0 ? "x" : `x${pm(-r)}`, t = kk === 1 ? del : `${kk}${faktor(r)}`; return mm === 1 ? t : `\\dfrac{${t}}{${mm}}`; };
      legg(form(-r2), (x) => (kk * (x + r2)) / mm, "Fortegnsfeil i faktoren som står igjen.");
      legg(form(r1), (x) => (kk * (x - r1)) / mm, "Forkortet bort feil faktor. Faktoren som står i både teller og nevner, skal bort.");
      // Forkortet ledd for ledd: x² / x og tallene hver for seg
      const [ct, , lt] = o.teller, [cn, ln] = o.nevner;
      if (cn !== 0 && ct % cn === 0 && lt % ln === 0) { const A = lt / ln, B = ct / cn; legg(texPoly([B, A]), (x) => A * x + B, "Forkortet ledd for ledd. Bare faktorer kan forkortes, ikke ledd."); }
    } else {
      const { a, b, p, q } = o.sam, n = `${faktor(p)}${faktor(q)}`;
      if (a + b !== 0) legg(`\\dfrac{${a + b}}{${texPoly([-(p + q), 2])}}`, (x) => (a + b) / (2 * x - p - q), "La sammen tellerne og nevnerne hver for seg. Finn fellesnevner først.");
      if (a + b !== 0) legg(`\\dfrac{${a + b}}{${n}}`, (x) => (a + b) / ((x - p) * (x - q)), "Glemte å utvide tellerne da du fant fellesnevneren.");
      legg(`\\dfrac{${texPoly([a * q + b * p, a + b])}}{${n}}`, (x) => ((a + b) * x + a * q + b * p) / ((x - p) * (x - q)), "Fortegnsfeil da du ganget inn i parentesene.");
    }
    // Feilsvar som har samme verdi som det riktige, siles bort her
    const rett = nokkelUttrykk(o.g);
    return ut.filter((f) => f.nokkel !== rett);
  },
  kontroller: ({ data: o }) => (likeFunksjoner(o.f, o.g) ? [] : ["omformingen stemmer ikke"]),
};
