// Oppgavetype: potensregler.
// Regn ut med tall (også negative eksponenter og null), forenkle uttrykk med bokstaver,
// og regn ut potenser med brøkeksponent. Svarene er eksakte.

import { tex, texBrok, nesten } from "./hjelp.js";

const VARIANTER = [
  { verdi: "tall", tekst: "Regn ut med tall" },
  { verdi: "bokstaver", tekst: "Forenkle med bokstaver" },
  { verdi: "brokeksponent", tekst: "Brøk som eksponent" },
];

/** g^e i TeX, med parentes rundt negative eksponenter i hodet. */
const pot = (g, e) => `${g}^{${e}}`;
/** Bokstav med eksponent: a^1 = a, a^0 = 1 (utelates). */
const bokstav = (v, e) => (e === 0 ? "" : e === 1 ? v : `${v}^{${e}}`);
/** Eksakt verdi av g^e som TeX-brøk. */
const verdiTex = (g, e) => (e >= 0 ? String(g ** e) : texBrok(1, g ** -e));

export function lagOppgave(variant, r) {
  const o = { variant };
  if (variant === "tall") {
    const g = r.velg([2, 3, 5, 10]);
    const [min, maks] = { 2: [-3, 6], 3: [-2, 4], 5: [-2, 3], 10: [-3, 4] }[g];
    const mal = r.velg(["produkt", "kvotient", "potens", "negativ"]);
    let m, n, e;
    do {
      m = r.heltall(-3, 5); n = r.heltall(-3, 5);
      e = mal === "produkt" ? m + n : mal === "kvotient" ? m - n : mal === "potens" ? m * n : -Math.abs(m) || -1;
    } while (e < min || e > maks || (mal === "potens" && (n < 2 || m === 0)) || (mal !== "negativ" && (m === 0 || n === 0)));
    o.uttrykk = mal === "produkt" ? `${pot(g, m)} \\cdot ${pot(g, n)}`
      : mal === "kvotient" ? `\\dfrac{${pot(g, m)}}{${pot(g, n)}}`
        : mal === "potens" ? `\\left(${pot(g, m)}\\right)^{${n}}` : pot(g, e);
    o.e = e; o.g = g;
    o.svarTex = verdiTex(g, e);
    o.losning = `$${o.uttrykk} = ${pot(g, e)} = ${o.svarTex}$`;
    o.fasit = g ** e;
    o.direkte = mal === "produkt" ? g ** m * g ** n : mal === "kvotient" ? g ** m / g ** n : mal === "potens" ? (g ** m) ** n : g ** e;
    return o;
  }
  if (variant === "bokstaver") {
    const mal = r.velg(["en", "to"]);
    const e = () => r.heltall(-3, 5);
    if (mal === "en") {
      const [m, n, k] = [e(), e(), r.heltall(1, 4)];
      o.uttrykk = `\\dfrac{${bokstav("a", m) || "1"} \\cdot ${bokstav("a", n) || "1"}}{${bokstav("a", k)}}`;
      o.ea = m + n - k; o.eb = 0;
      o.f = (a) => (a ** m * a ** n) / a ** k;
    } else {
      const [m, n, k, p, q] = [r.heltall(1, 3), r.heltall(-2, 3), r.heltall(2, 3), r.heltall(1, 4), r.heltall(-2, 3)];
      o.uttrykk = `\\dfrac{\\left(${bokstav("a", m)}${bokstav("b", n) ? " " + bokstav("b", n) : ""}\\right)^{${k}}}{${bokstav("a", p)}${bokstav("b", q) ? " " + bokstav("b", q) : ""}}`;
      o.ea = m * k - p; o.eb = n * k - q;
      o.f = (a, b) => (a ** m * b ** n) ** k / (a ** p * b ** q);
    }
    o.svarTex = [bokstav("a", o.ea), bokstav("b", o.eb)].filter(Boolean).join(" ") || "1";
    o.losning = `Legg sammen eksponentene i telleren og trekk fra eksponentene i nevneren: $${o.svarTex}$.`;
    return o;
  }
  // Brøk som eksponent: g^(m/n) der g er en n-te potens
  const [g, n] = r.velg([[4, 2], [9, 2], [16, 2], [25, 2], [36, 2], [49, 2], [64, 2], [81, 2], [100, 2], [8, 3], [27, 3], [64, 3], [125, 3], [1000, 3], [16, 4], [81, 4], [32, 5]]);
  const rot = Math.round(g ** (1 / n));
  let m;
  do m = r.velg([1, 2, 3, -1, -2]); while (rot ** Math.abs(m) > 1000);
  o.uttrykk = `${g}^{${m < 0 ? "-" : ""}\\frac{${Math.abs(m)}}{${n}}}`;
  o.svarTex = verdiTex(rot, m);
  o.fasit = rot ** m;
  o.direkte = g ** (m / n);
  o.losning = `$${o.uttrykk} = \\left(\\sqrt${n === 2 ? "" : `[${n}]`}{${g}}\\right)^{${m}} = ${rot}^{${m}} = ${o.svarTex}$`;
  return o;
}

export default {
  id: "potensregler",
  tittel: "Potensregler",
  beskrivelse: "Regn ut potenser med tall, forenkle uttrykk med bokstaver, og bruk brøk som eksponent.",
  fag: ["1T"],
  tema: ["potenser"],
  ressurser: ["potenser", "finn-feilen-potenser"],
  samles: true,
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["tall", "bokstaver"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    const instruks = o.variant === "bokstaver" ? "Forenkle." : "Regn ut uten kalkulator.";
    return {
      instruks, tekst: `${instruks.replace(".", "")} $${o.uttrykk}$.`, kort: tex(o.uttrykk), svar: tex(o.svarTex),
      losning: [o.losning], plass: 1, data: o,
    };
  },
  sprint: true,
  fasit({ data: o }) {
    if (o.variant === "bokstaver") return { type: "uttrykk", variabler: ["a", "b"], f: (v) => o.f(v.a, v.b), form: "forenklet", tekst: o.svarTex };
    return { type: "tall", verdier: [o.fasit], tekst: o.svarTex };
  },
  kontroller({ data: o }) {
    if (o.variant === "bokstaver") {
      const [a, b] = [1.7, 0.6];
      return nesten(o.f(a, b), a ** o.ea * b ** o.eb, 1e-9) ? [] : ["forenklingen stemmer ikke"];
    }
    return nesten(o.fasit, o.direkte, 1e-9) ? [] : [`verdien stemmer ikke: ${o.uttrykk}`];
  },
};
