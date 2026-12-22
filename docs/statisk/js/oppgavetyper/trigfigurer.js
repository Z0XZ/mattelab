// Oppgavetype: trigonometri i sammensatte figurer (1T).
// Høyden i en trekant, arealet av en firkant delt av en diagonal, en vinkel i en firkant med rett vinkel,
// og høyden av et tårn målt fra to punkter. Figurene tegnes i riktig målestokk fra koordinatene.

import { tex, texDes, nesten } from "./hjelp.js";

const avr6 = (x) => String(Math.round(x * 1e6) / 1e6);

const VARIANTER = [
  { verdi: "hoyde", tekst: "Høyden og arealet av en trekant" },
  { verdi: "firkant", tekst: "Arealet av en firkant med diagonal" },
  { verdi: "diagonal", tekst: "En vinkel i en firkant med rett vinkel" },
  { verdi: "taarn", tekst: "Høyden av et tårn fra to punkter" },
];

const RAD = Math.PI / 180;
const sin = (v) => Math.sin(v * RAD), cos = (v) => Math.cos(v * RAD), tan = (v) => Math.tan(v * RAD);
const grader = (x) => Math.acos(Math.max(-1, Math.min(1, x))) / RAD;
/** Vinkelen ved q mellom punktene a og b, i grader. */
function vinkel(q, a, b) {
  const u = [a[0] - q[0], a[1] - q[1]], v = [b[0] - q[0], b[1] - q[1]];
  return grader((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v)));
}
const kryss = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
/** Er firkanten ABCD konveks, med vinkler mellom 25° og 160°? */
function konveks(P) {
  const s = P.map((p, i) => Math.sign(kryss(p, P[(i + 1) % 4], P[(i + 2) % 4])));
  return s.every((x) => x === s[0] && x !== 0) && P.every((p, i) => { const v = vinkel(p, P[(i + 3) % 4], P[(i + 1) % 4]); return v > 25 && v < 160; });
}
const d1 = (x) => texDes(x, 1), d2 = (x) => texDes(x, 2);

/** Fasit for høyden og arealet: «h = 6,55, T = 29,5», eller to tall i den rekkefølgen. */
export const hoydeFasit = (h, T) => ({ type: "deler", hjelp: "Skriv for eksempel: h = 6,55 cm, T = 29,5 cm².",
  deler: [{ navn: "Høyden", ord: ["høyde", "h =", "h=", "h ≈", "h≈"], fasit: { type: "tall", verdier: [h], margin: 0.05 } },
    { navn: "Arealet", ord: ["areal", "t =", "t=", "t ≈", "t≈"], fasit: { type: "tall", verdier: [T], margin: 0.5 } }],
  tekst: `h = ${Math.round(h * 100) / 100}, T = ${Math.round(T * 10) / 10}` });

export function lagOppgave(variant, r) {
  const o = { variant };
  if (variant === "hoyde") {
    do { o.c = r.heltall(6, 12); o.b = r.heltall(4, 10); o.A = 5 * r.heltall(6, 14); }
    while (o.b * cos(o.A) > o.c - 1.5 || o.b * cos(o.A) < 1);
    o.h = o.b * sin(o.A);
    o.svar = (o.c * o.h) / 2;
    o.P = { A: [0, 0], B: [o.c, 0], C: [o.b * cos(o.A), o.h], D: [o.b * cos(o.A), 0] };
    return o;
  }
  if (variant === "firkant") {
    do {
      o.p = r.heltall(5, 10); o.q = r.heltall(4, 9); o.A = 5 * r.heltall(10, 22);
      o.m = r.heltall(4, 10); o.beta = 5 * r.heltall(8, 20);
      const A = [0, 0], B = [o.p, 0], D = [o.q * cos(o.A), o.q * sin(o.A)];
      o.bd = Math.hypot(D[0] - B[0], D[1] - B[1]);
      const u = [(D[0] - B[0]) / o.bd, (D[1] - B[1]) / o.bd];
      // Drei BD med vinkelen β til den siden som er bort fra A
      const rot = (t) => [B[0] + o.m * (u[0] * cos(t) - u[1] * sin(t)), B[1] + o.m * (u[0] * sin(t) + u[1] * cos(t))];
      const C = [rot(o.beta), rot(-o.beta)].find((c) => Math.sign(kryss(B, D, c)) !== Math.sign(kryss(B, D, A)));
      o.P = { A, B, C, D };
    } while (!konveks([o.P.A, o.P.B, o.P.C, o.P.D]));
    o.T1 = 0.5 * o.p * o.q * sin(o.A);
    o.T2 = 0.5 * o.bd * o.m * sin(o.beta);
    o.svar = o.T1 + o.T2;
    return o;
  }
  if (variant === "diagonal") {
    // Rett vinkel i A, så BD² = AB² + AD² er et helt tall. Vinkelen C fra cosinussetningen i BCD.
    do {
      o.P = null;
      o.p = r.heltall(3, 8); o.q = r.heltall(3, 8); o.m = r.heltall(3, 10); o.n = r.heltall(3, 10);
      o.bd2 = o.p ** 2 + o.q ** 2; o.bd = Math.sqrt(o.bd2);
      o.cosC = (o.m ** 2 + o.n ** 2 - o.bd2) / (2 * o.m * o.n);
      o.svar = grader(o.cosC);
      if (o.m + o.n <= o.bd + 1 || Math.abs(o.m - o.n) >= o.bd - 1) continue;
      // C: i avstand m fra B og n fra D, på den andre siden av BD enn A
      const A = [0, 0], B = [o.p, 0], D = [0, o.q];
      const a = (o.m ** 2 - o.n ** 2 + o.bd2) / (2 * o.bd), hh = Math.sqrt(o.m ** 2 - a ** 2);
      const u = [(D[0] - B[0]) / o.bd, (D[1] - B[1]) / o.bd];
      const C = [B[0] + a * u[0] + hh * u[1], B[1] + a * u[1] - hh * u[0]];
      const C2 = [B[0] + a * u[0] - hh * u[1], B[1] + a * u[1] + hh * u[0]];
      o.P = { A, B, C: Math.sign(kryss(B, D, C)) !== Math.sign(kryss(B, D, A)) ? C : C2, D };
    } while (!o.P || !konveks([o.P.A, o.P.B, o.P.C, o.P.D]) || o.svar < 30 || o.svar > 150);
    return o;
  }
  // Tårnet: A og B på bakken, F er foten og T toppen av tårnet
  o.alfa = r.velg([20, 25, 30, 35]);
  o.beta = o.alfa + r.velg([10, 15, 20, 25]);
  o.d = r.velg([20, 30, 40, 50]);
  o.bt = (o.d * sin(o.alfa)) / sin(o.beta - o.alfa);
  o.svar = o.bt * sin(o.beta);
  const xf = o.svar / tan(o.alfa);
  o.P = { A: [0, 0], B: [o.d, 0], F: [xf, 0], T: [xf, o.svar] };
  return o;
}

export function figur(o) {
  if (o.variant === "hoyde") {
    return {
      type: "skisse", punkter: o.P,
      linjer: [["A", "B"], ["B", "C"], ["C", "A"]], stiplede: [["C", "D"]],
      sider: { AB: `${o.c} cm`, AC: `${o.b} cm`, CD: { tekst: "h", bort: "A" } },
      vinkler: [{ topp: "A", ben: ["B", "C"], tekst: `${o.A}°` }, { topp: "D", ben: ["B", "C"], tekst: "rett" }],
      beskrivelse: `Trekant ABC med grunnlinje AB = ${o.c} cm og AC = ${o.b} cm. Vinkel A er ${o.A} grader. Høyden h går stiplet fra C ned til punktet D på AB, og står vinkelrett på AB.`,
    };
  }
  if (o.variant === "firkant") {
    return {
      type: "skisse", punkter: o.P,
      linjer: [["A", "B"], ["B", "C"], ["C", "D"], ["D", "A"]], stiplede: [["B", "D"]],
      sider: { AB: `${o.p} cm`, AD: `${o.q} cm`, BC: `${o.m} cm` },
      vinkler: [{ topp: "A", ben: ["B", "D"], tekst: `${o.A}°` }, { topp: "B", ben: ["D", "C"], tekst: `${o.beta}°` }],
      beskrivelse: `Firkant ABCD med diagonalen BD tegnet stiplet. AB = ${o.p} cm, AD = ${o.q} cm og BC = ${o.m} cm. Vinkel A er ${o.A} grader, og vinkelen mellom diagonalen BD og siden BC er ${o.beta} grader.`,
    };
  }
  if (o.variant === "diagonal") {
    return {
      type: "skisse", punkter: o.P,
      linjer: [["A", "B"], ["B", "C"], ["C", "D"], ["D", "A"]], stiplede: [["B", "D"]],
      sider: { AB: `${o.p} cm`, AD: `${o.q} cm`, BC: `${o.m} cm`, CD: `${o.n} cm` },
      vinkler: [{ topp: "A", ben: ["B", "D"], tekst: "rett" }, { topp: "C", ben: ["B", "D"], tekst: "v" }],
      beskrivelse: `Firkant ABCD med rett vinkel i A og diagonalen BD tegnet stiplet. AB = ${o.p} cm, AD = ${o.q} cm, BC = ${o.m} cm og CD = ${o.n} cm. Vinkelen v er vinkel C.`,
    };
  }
  return {
    type: "skisse", punkter: o.P,
    linjer: [["A", "F"], ["F", "T"], ["A", "T"], ["B", "T"]],
    sider: { AB: `${o.d} m`, FT: "h" },
    vinkler: [{ topp: "A", ben: ["F", "T"], tekst: `${o.alfa}°` }, { topp: "B", ben: ["F", "T"], tekst: `${o.beta}°` }, { topp: "F", ben: ["B", "T"], tekst: "rett" }],
    beskrivelse: `Et tårn FT med høyde h står loddrett på bakken. Punktene A og B ligger på bakken på linje med foten F, med AB = ${o.d} m. Fra A er vinkelen opp til toppen T ${o.alfa} grader, og fra B er den ${o.beta} grader.`,
  };
}

export function tekster(o) {
  if (o.variant === "hoyde") {
    return {
      tekst: `I trekanten $ABC$ er $AB = ${o.c}$ cm, $AC = ${o.b}$ cm og $\\angle A = ${o.A}^\\circ$. Finn høyden $h$ fra $C$, og bruk den til å finne arealet av trekanten.`,
      svar: `$h \\approx ${d2(o.h)}$ cm og arealet er $${d1(o.svar)}$ cm²`,
      losning: [
        tex(`\\sin ${o.A}^\\circ = \\dfrac{h}{${o.b}}`),
        tex(`h = ${o.b} \\cdot \\sin ${o.A}^\\circ \\approx ${d2(o.h)}`),
        tex(`T = \\dfrac{g \\cdot h}{2} = \\dfrac{${o.c} \\cdot ${d2(o.h)}}{2} \\approx ${d1(o.svar)}`),
        `Arealet er omtrent $${d1(o.svar)}$ cm².`,
      ],
    };
  }
  if (o.variant === "firkant") {
    return {
      tekst: `Firkanten $ABCD$ har $AB = ${o.p}$ cm, $AD = ${o.q}$ cm, $BC = ${o.m}$ cm, $\\angle A = ${o.A}^\\circ$ og $\\angle DBC = ${o.beta}^\\circ$. Finn arealet av firkanten.`,
      svar: `Arealet er $${d1(o.svar)}$ cm².`,
      losning: [
        `Cosinussetningen i trekant $ABD$: $BD^2 = ${o.p}^2 + ${o.q}^2 - 2 \\cdot ${o.p} \\cdot ${o.q} \\cdot \\cos ${o.A}^\\circ$, så $BD \\approx ${d2(o.bd)}$ cm.`,
        `Arealsetningen i $ABD$: $T_1 = \\tfrac{1}{2} \\cdot ${o.p} \\cdot ${o.q} \\cdot \\sin ${o.A}^\\circ \\approx ${d2(o.T1)}$`,
        `Arealsetningen i $BCD$: $T_2 = \\tfrac{1}{2} \\cdot ${d2(o.bd)} \\cdot ${o.m} \\cdot \\sin ${o.beta}^\\circ \\approx ${d2(o.T2)}$`,
        `Arealet er $T_1 + T_2 \\approx ${d1(o.svar)}$ cm².`,
      ],
      plass: 4,
    };
  }
  if (o.variant === "diagonal") {
    return {
      tekst: `I firkanten $ABCD$ er $\\angle A = 90^\\circ$, $AB = ${o.p}$ cm, $AD = ${o.q}$ cm, $BC = ${o.m}$ cm og $CD = ${o.n}$ cm. Finn vinkelen $v = \\angle C$.`,
      svar: tex(`v \\approx ${d1(o.svar)}^\\circ`),
      losning: [
        `Pytagoras i trekant $ABD$: $BD^2 = ${o.p}^2 + ${o.q}^2 = ${o.bd2}$.`,
        `Cosinussetningen i trekant $BCD$: $\\cos v = \\dfrac{${o.m}^2 + ${o.n}^2 - ${o.bd2}}{2 \\cdot ${o.m} \\cdot ${o.n}} = \\dfrac{${o.m ** 2 + o.n ** 2 - o.bd2}}{${2 * o.m * o.n}}$`,
        tex(`v \\approx ${d1(o.svar)}^\\circ`),
      ],
      plass: 4,
    };
  }
  return {
    tekst: `Fra punktet $A$ på bakken ser du toppen $T$ av et tårn. Vinkelen opp til toppen er $${o.alfa}^\\circ$. Du går $${o.d}$ m rett mot tårnet til punktet $B$. Derfra er vinkelen $${o.beta}^\\circ$. Hvor høyt er tårnet?`,
    svar: `Tårnet er omtrent $${d1(o.svar)}$ m høyt.`,
    losning: [
      `I trekant $ABT$ er $\\angle ABT = 180^\\circ - ${o.beta}^\\circ = ${180 - o.beta}^\\circ$ og $\\angle ATB = ${o.beta}^\\circ - ${o.alfa}^\\circ = ${o.beta - o.alfa}^\\circ$.`,
      `Sinussetningen: $\\dfrac{BT}{\\sin ${o.alfa}^\\circ} = \\dfrac{${o.d}}{\\sin ${o.beta - o.alfa}^\\circ}$, så $BT \\approx ${d2(o.bt)}$ m.`,
      `I den rettvinklede trekanten $BFT$: $h = BT \\cdot \\sin ${o.beta}^\\circ \\approx ${d1(o.svar)}$ m.`,
    ],
    plass: 4,
  };
}

export default {
  id: "trigfigurer",
  figurer: true, // alle oppgavene har figur
  tittel: "Trigonometri i sammensatte figurer",
  beskrivelse: "Bruk sinus, cosinus, sinus-, cosinus- og arealsetningen i flere steg: høyden i en trekant, firkanter delt av en diagonal og høyden av et tårn.",
  fag: ["1T"],
  tema: ["trigonometri"],
  ressurser: ["trekant"],
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["hoyde", "firkant", "diagonal", "taarn"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    return { plass: 3, ...tekster(o), figur: figur(o), data: o };
  },
  sprint: false,
  fasit({ data: o }) {
    // Mellomsvar rundes av underveis, så svaret godtas innenfor ±0,5
    if (o.variant === "hoyde") return hoydeFasit(o.h, o.svar);
    return { type: "tall", verdier: [o.svar], margin: 0.5, tekst: String(Math.round(o.svar * 10) / 10) };
  },
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [];
    // Svarene rettes med ±0,5, så et feilsvar må ligge minst 1 unna det riktige
    const legg = (verdi, svar, hva, steg) => { if (verdi > 0 && Number.isFinite(verdi) && Math.abs(verdi - o.svar) >= 1) ut.push({ svar, hva, steg: [...steg, svar], nokkel: `t:${avr6(verdi)}` }); };
    if (o.variant === "hoyde") {
      const svar = (h, T) => `$h \\approx ${d2(h)}$ cm og arealet er $${d1(T)}$ cm²`;
      const h1 = o.b * cos(o.A);
      const med = (h, T) => { const n = ut.length; return () => { if (ut.length > n) ut[ut.length - 1].som = hoydeFasit(h, T); }; };
      let s = med(h1, (o.c * h1) / 2);
      legg((o.c * h1) / 2, svar(h1, (o.c * h1) / 2), "Brukte cosinus. Høyden står overfor vinkel $A$, så det er sinus.", [tex(`h = ${o.b} \\cdot \\cos ${o.A}^\\circ`)]); s();
      s = med(o.h, o.c * o.h);
      legg(o.c * o.h, svar(o.h, o.c * o.h), "Glemte å dele på 2. Arealet av en trekant er $\\dfrac{g \\cdot h}{2}$.", [tex(`T = ${o.c} \\cdot ${d2(o.h)}`)]); s();
      const h3 = o.c * sin(o.A);
      legg((o.c * h3) / 2, svar(h3, (o.c * h3) / 2), "Brukte feil side. Høyden fra $C$ finnes i trekanten med hypotenusen $AC$.", [tex(`h = ${o.c} \\cdot \\sin ${o.A}^\\circ`)]);
    } else if (o.variant === "firkant") {
      const svar = (T) => `Arealet er $${d1(T)}$ cm².`;
      legg(o.T1, svar(o.T1), "Regnet bare ut arealet av den ene trekanten.", [`$T_1 \\approx ${d2(o.T1)}$`]);
      const T2b = 0.5 * o.p * o.m * sin(o.beta);
      legg(o.T1 + T2b, svar(o.T1 + T2b), "Brukte $AB$ i stedet for diagonalen $BD$ i den andre trekanten.", [`$T_2 = \\tfrac{1}{2} \\cdot ${o.p} \\cdot ${o.m} \\cdot \\sin ${o.beta}^\\circ$`]);
      legg(2 * o.svar, svar(2 * o.svar), "Glemte $\\tfrac{1}{2}$ i arealsetningen.", [`$T_1 = ${o.p} \\cdot ${o.q} \\cdot \\sin ${o.A}^\\circ$`]);
    } else if (o.variant === "diagonal") {
      const svar = (v) => tex(`v \\approx ${d1(v)}^\\circ`);
      legg(180 - o.svar, svar(180 - o.svar), "Fortegnsfeil i cosinussetningen. Telleren er $m^2 + n^2 - BD^2$.", [`$\\cos v = \\dfrac{${o.bd2} - ${o.m}^2 - ${o.n}^2}{2 \\cdot ${o.m} \\cdot ${o.n}}$`]);
      const c2 = (o.m ** 2 + o.n ** 2 - o.bd) / (2 * o.m * o.n);
      if (Math.abs(c2) <= 1) legg(grader(c2), svar(grader(c2)), "Brukte $BD$ i stedet for $BD^2$ i cosinussetningen.", [`$\\cos v = \\dfrac{${o.m}^2 + ${o.n}^2 - ${d2(o.bd)}}{2 \\cdot ${o.m} \\cdot ${o.n}}$`]);
      if (Math.abs(2 * o.cosC) <= 1) legg(grader(2 * o.cosC), svar(grader(2 * o.cosC)), "Glemte 2-tallet i nevneren.", [`$\\cos v = \\dfrac{${o.m ** 2 + o.n ** 2 - o.bd2}}{${o.m * o.n}}$`]);
    } else {
      const svar = (h) => `Tårnet er omtrent $${d1(h)}$ m høyt.`;
      legg(o.bt * sin(o.alfa), svar(o.bt * sin(o.alfa)), `Brukte vinkelen ved $A$ i trekanten $BFT$. Der er vinkelen ved $B$ lik $${o.beta}^\\circ$.`, [`$h = BT \\cdot \\sin ${o.alfa}^\\circ$`]);
      legg(o.d * tan(o.alfa), svar(o.d * tan(o.alfa)), "Regnet som om $AB$ var avstanden til foten av tårnet.", [`$h = ${o.d} \\cdot \\tan ${o.alfa}^\\circ$`]);
      const btR = (o.d * Math.sin(o.alfa)) / Math.sin(o.beta - o.alfa), hR = btR * Math.sin(o.beta);
      legg(hR, svar(hR), "Kalkulatoren stod i radianer. Den må stå i grader.", [`$BT \\approx ${d2(btR)}$ m`]);
    }
    return ut;
  },
  kontroller(oppgave) {
    const o = oppgave.data, feil = [];
    const P = o.P;
    const avst = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]);
    const areal = (a, b, c) => Math.abs(kryss(P[a], P[b], P[c])) / 2;
    if (o.variant === "hoyde") {
      if (!nesten(avst("A", "C"), o.b) || !nesten(vinkel(P.A, P.B, P.C), o.A, 1e-6)) feil.push("trekanten stemmer ikke");
      if (!nesten(areal("A", "B", "C"), o.svar)) feil.push("arealet stemmer ikke");
      if (!(P.D[0] > 0 && P.D[0] < o.c)) feil.push("høyden treffer ikke AB");
    }
    if (o.variant === "firkant") {
      if (!nesten(avst("B", "C"), o.m) || !nesten(vinkel(P.B, P.D, P.C), o.beta, 1e-6) || !nesten(vinkel(P.A, P.B, P.D), o.A, 1e-6)) feil.push("firkanten stemmer ikke");
      if (!nesten(areal("A", "B", "D") + areal("B", "C", "D"), o.svar)) feil.push("arealet stemmer ikke");
    }
    if (o.variant === "diagonal") {
      if (!nesten(avst("B", "C"), o.m, 1e-6) || !nesten(avst("C", "D"), o.n, 1e-6)) feil.push("firkanten stemmer ikke");
      if (!nesten(vinkel(P.C, P.B, P.D), o.svar, 1e-6)) feil.push("vinkelen stemmer ikke");
    }
    if ((o.variant === "firkant" || o.variant === "diagonal") && !konveks([P.A, P.B, P.C, P.D])) feil.push("firkanten er ikke konveks");
    if (o.variant === "taarn") {
      if (!nesten(vinkel(P.A, P.F, P.T), o.alfa, 1e-6) || !nesten(vinkel(P.B, P.F, P.T), o.beta, 1e-6)) feil.push("vinklene stemmer ikke");
      if (!(P.F[0] > o.d)) feil.push("tårnet står ikke bak B");
    }
    return feil;
  },
};
