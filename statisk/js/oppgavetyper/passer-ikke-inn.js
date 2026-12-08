// Oppgavetype: hvilken passer ikke inn?
// Fire uttrykk, likninger eller funksjoner der tre har noe felles og én skiller seg ut.
// Elevene begrunner valget. Ofte finnes flere gode svar, og det er poenget: samtalen om hvorfor.
// Fasiten sier hvilken som er laget for å skille seg ut, og hvorfor. Ingen automatisk retting.

import { koef, pm, lin, faktor, texPoly, fraRotter, verdi, deriver, ikkeNull, ulike, likeFunksjoner } from "./hjelp.js";

const VARIANTER = [
  { verdi: "uttrykk", tekst: "Like uttrykk skrevet på ulike måter" },
  { verdi: "likninger", tekst: "Likninger med samme løsning" },
  { verdi: "nullpunkter", tekst: "Funksjoner med samme nullpunkter" },
  { verdi: "derivert", tekst: "Funksjoner med samme derivert", fag: ["1T", "R1"] },
  { verdi: "potenser", tekst: "Potenser med samme verdi" },
];

const BOKSTAV = "ABCD";

/** Stokk fire alternativer. Det som skiller seg ut, er det siste før stokkingen. */
function stokk(r, liste) {
  const a = liste.map((x, i) => ({ ...x, ut: i === liste.length - 1 }));
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r.tall() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function lagOppgave(variant, r) {
  const o = { variant };
  if (variant === "uttrykk") {
    // (x − r1)(x − r2) med r1 + r2 partall, så toppunktformen har hele tall
    let r1, r2;
    // r1 = −r2 er ikke med, for da gir fortegnsfeilen det samme uttrykket
    do [r1, r2] = ulike(r, -6, 6, 2); while ((r1 + r2) % 2 !== 0 || r1 === 0 || r2 === 0 || r1 === -r2);
    const p = (r1 + r2) / 2, q = -((r1 - r2) ** 2) / 4, poly = fraRotter(1, [r1, r2]);
    const f = (x) => (x - r1) * (x - r2);
    o.alternativer = stokk(r, [
      { tex: `${faktor(r1)}${faktor(r2)}`, f },
      { tex: texPoly(poly), f },
      { tex: `${faktor(p)}^2${pm(q)}`, f },
      { tex: `${faktor(-r1)}${faktor(-r2)}`, f: (x) => (x + r1) * (x + r2) },
    ]);
    o.grunn = `De tre andre er det samme uttrykket, $${texPoly(poly)}$, skrevet på tre måter: faktorisert, ganget ut og på toppunktform. Den som skiller seg ut, har feil fortegn i faktorene.`;
  } else if (variant === "likninger") {
    const s = ikkeNull(r, -6, 6);
    const lag = (x) => {
      const a = ikkeNull(r, -5, 5), b = r.heltall(-9, 9), c = ikkeNull(r, -4, 4);
      const former = [
        () => `${lin(a, b)} = ${a * x + b}`,
        () => `${koef(c)}(x${pm(b)}) = ${c * (x + b)}`,
        () => `${lin(a + c, b)} = ${lin(c, (a + c) * x + b - c * x)}`,
      ];
      return r.velg(former)();
    };
    let t;
    do t = s + r.velg([-2, -1, 1, 2]); while (t === 0);
    const lik = ulikeLikninger(r, () => lag(s), 3);
    o.alternativer = stokk(r, [...lik.map((l) => ({ tex: l, s })), { tex: lag(t), s: t }]);
    o.grunn = `De tre andre har løsningen $x = ${s}$. Den som skiller seg ut, har løsningen $x = ${t}$.`;
  } else if (variant === "nullpunkter") {
    const [r1, r2] = ulike(r, -5, 5, 2).sort((u, v) => u - v);
    let r3;
    do r3 = r.heltall(-5, 5); while (r3 === r1 || r3 === r2);
    const as = ulike(r, -3, 3, 3, [0]);
    const fun = (a, s, t) => ({ tex: `f(x) = ${texPoly(fraRotter(a, [s, t]))}`, rotter: [s, t] });
    o.alternativer = stokk(r, [fun(as[0], r1, r2), fun(as[1], r1, r2), fun(as[2], r1, r2), fun(r.velg(as), r1, r3)]);
    o.grunn = `De tre andre har nullpunktene $x = ${r1}$ og $x = ${r2}$. Den som skiller seg ut, har nullpunktene $x = ${Math.min(r1, r3)}$ og $x = ${Math.max(r1, r3)}$.`;
  } else if (variant === "derivert") {
    const a = ikkeNull(r, -3, 3), b = r.heltall(-5, 5);
    const cs = ulike(r, -9, 9, 4);
    const fun = (bb, c) => ({ tex: `f(x) = ${texPoly([c, bb, a])}`, p: [c, bb, a] });
    const b2 = b + r.velg([-2, -1, 1, 2]);
    o.alternativer = stokk(r, [fun(b, cs[0]), fun(b, cs[1]), fun(b, cs[2]), fun(b2, cs[3])]);
    o.grunn = `De tre andre har den deriverte $f'(x) = ${texPoly([b, 2 * a])}$. De er bare flyttet opp eller ned, så de har samme stigning i hvert punkt. Den som skiller seg ut, har $f'(x) = ${texPoly([b2, 2 * a])}$.`;
  } else {
    const [g, e] = r.velg([[2, 6], [2, 4], [2, 5], [3, 4], [3, 2], [5, 2], [10, 3]]);
    // Tre skrivemåter for g^e og én for g^(e ± 1)
    const m = r.heltall(1, e - 1), n = r.heltall(1, 3);
    const former = (k) => [
      `${g}^{${m}} \\cdot ${g}^{${k - m}}`,
      `\\dfrac{${g}^{${k + n}}}{${g}^{${n}}}`,
      `\\left(\\dfrac{1}{${g}}\\right)^{${-k}}`,
      ...(k % 2 === 0 ? [`\\left(${g}^{2}\\right)^{${k / 2}}`, `${g * g}^{${k / 2}}`] : []),
    ];
    const like = former(e).slice(0, 3);
    if (r.tall() < 0.5 && e % 2 === 0) like[r.heltall(0, 2)] = r.velg(former(e).slice(3));
    const k = e + r.velg([-1, 1]);
    // Samme form som et av de like, med én mer eller mindre i eksponenten
    const feilform = r.velg([`${g}^{${m}} \\cdot ${g}^{${k - m}}`, `\\dfrac{${g}^{${k + n}}}{${g}^{${n}}}`]);
    o.alternativer = stokk(r, [...like.map((t) => ({ tex: t, v: g ** e })), { tex: feilform, v: g ** k }]);
    o.grunn = `De tre andre er lik $${g}^{${e}} = ${g ** e}$. Den som skiller seg ut, er lik $${g}^{${k}} = ${g ** k}$.`;
  }
  o.svar = BOKSTAV[o.alternativer.findIndex((a) => a.ut)];
  return o;
}

/** n ulike likninger fra lag(). */
function ulikeLikninger(r, lag, n) {
  const ut = new Set();
  for (let i = 0; ut.size < n && i < 100; i++) ut.add(lag());
  return [...ut];
}

export default {
  id: "passer-ikke-inn",
  tittel: "Hvilken passer ikke inn?",
  beskrivelse: "Fire uttrykk, likninger eller funksjoner der tre har noe felles. Elevene finner den som skiller seg ut, og begrunner valget.",
  fag: ["1T", "R1"],
  tema: ["algebra", "likninger", "funksjoner"],
  apen: true,
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["uttrykk", "likninger", "nullpunkter", "potenser"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    const linjer = o.alternativer.map((a, i) => `${BOKSTAV[i]}: $${a.tex}$`).join("\n");
    return {
      instruks: "Hvilken passer ikke inn? Begrunn svaret.",
      tekst: `Hvilken passer ikke inn? Begrunn svaret.\n${linjer}`,
      svar: `${o.svar} passer ikke inn. ${o.grunn}`,
      losning: [`${o.svar} passer ikke inn.`, o.grunn, "Andre svar kan også være gode, hvis begrunnelsen holder."],
      plass: 3,
      data: o,
    };
  },
  kontroller({ data: o }) {
    const feil = [];
    const a = o.alternativer, like = a.filter((x) => !x.ut), ut = a.find((x) => x.ut);
    if (a.length !== 4 || like.length !== 3 || !ut) return ["ikke fire alternativer med én som skiller seg ut"];
    if (new Set(a.map((x) => x.tex)).size !== 4) feil.push(`to like alternativer (${o.variant}): ${a.map((x) => x.tex).join(" | ")}`);
    if (o.variant === "uttrykk") {
      if (!like.every((x) => likeFunksjoner(x.f, like[0].f)) || likeFunksjoner(ut.f, like[0].f)) feil.push("uttrykkene stemmer ikke");
    } else if (o.variant === "likninger") {
      if (like.some((x) => x.s !== like[0].s) || ut.s === like[0].s) feil.push("løsningene stemmer ikke");
    } else if (o.variant === "nullpunkter") {
      if (like.some((x) => x.rotter.join() !== like[0].rotter.join()) || ut.rotter.join() === like[0].rotter.join()) feil.push("nullpunktene stemmer ikke");
    } else if (o.variant === "derivert") {
      const d = (x) => deriver(x.p).join();
      if (like.some((x) => d(x) !== d(like[0])) || d(ut) === d(like[0])) feil.push("de deriverte stemmer ikke");
      if (like.some((x) => verdi(x.p, 0) === verdi(like[0].p, 0) && x !== like[0])) feil.push("to like funksjoner");
    } else if (like.some((x) => x.v !== like[0].v) || ut.v === like[0].v) feil.push("potensene stemmer ikke");
    return feil;
  },
};
