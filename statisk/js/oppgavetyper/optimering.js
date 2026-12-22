// Oppgavetype: optimering i praktiske situasjoner (R1, kompetansemål 2 og 6).
// Størst areal innenfor et gjerde langs en vegg, når konsentrasjonen C(t) = a·t·e^(−kt) er størst, og esken med størst volum.
// Tallene velges så svarene blir hele tall.

import { tex, texDes, nokkelTall } from "./hjelp.js";

const VARIANTER = [
  { verdi: "gjerde", tekst: "Størst areal med et gjerde" },
  { verdi: "konsentrasjon", tekst: "Når er konsentrasjonen størst?" },
  { verdi: "eske", tekst: "Esken med størst volum" },
];

export function lagOppgave(variant, r) {
  const o = { variant };
  if (variant === "gjerde") {
    o.L = r.velg([24, 40, 48, 56, 64, 80, 96, 120]);
    o.x = o.L / 4; o.fasit = (o.L * o.L) / 8;
    return o;
  }
  if (variant === "konsentrasjon") {
    o.k = r.velg([0.5, 0.25, 0.2, 1, 0.1]);
    o.a = r.velg([4, 5, 8, 10, 20]);
    o.fasit = 1 / o.k;
    return o;
  }
  o.s = r.velg([12, 18, 24, 30, 36, 60]);
  o.x = o.s / 6; o.V = o.x * (o.s - 2 * o.x) ** 2;
  return o;
}

export function tekster(o) {
  if (o.variant === "gjerde") return {
    tekst: `Du har ${o.L} meter gjerde og skal lage en rektangulær inngjerding langs en lang vegg. Veggen er den ene langsiden, så gjerdet går bare langs de tre andre sidene. Hvor stort kan arealet bli?`,
    svar: `$${o.fasit}$ m², med sidene $${o.x}$ m og $${o.L / 2}$ m.`,
    losning: [`La $x$ være sidene som går ut fra veggen. Da er den tredje siden $${o.L} - 2x$, og arealet er $A(x) = x(${o.L} - 2x) = ${o.L}x - 2x^2$.`,
      `$A'(x) = ${o.L} - 4x = 0$ gir $x = ${o.x}$. $A'$ skifter fra + til −, så det er et toppunkt.`, `$A(${o.x}) = ${o.x} \\cdot ${o.L / 2} = ${o.fasit}$ m².`], plass: 4,
  };
  if (o.variant === "konsentrasjon") {
    const k = String(o.k).replace(".", "{,}"), kt = o.k === 1 ? "t" : `${k}t`, ak = String(o.a * o.k).replace(".", "{,}");
    return {
      tekst: `Konsentrasjonen av et legemiddel i blodet er $C(t) = ${o.a}t \\cdot e^{-${kt}}$ mg/L, der $t$ er timer etter at det ble tatt. Når er konsentrasjonen størst?`,
      svar: `Etter $${String(o.fasit).replace(".", "{,}")}$ timer.`,
      losning: [`Produktregelen: $C'(t) = ${o.a}e^{-${kt}} - ${ak}t \\cdot e^{-${kt}} = ${o.a}e^{-${kt}}(1 - ${kt})$.`,
        `$e^{-${kt}} > 0$, så $C'(t) = 0$ når $1 - ${kt} = 0$, altså $t = \\dfrac{1}{${k}} = ${String(o.fasit).replace(".", "{,}")}$.`, "$C'$ skifter fra + til −, så konsentrasjonen er størst da."], plass: 4,
    };
  }
  return {
    tekst: `Av en kvadratisk plate med side ${o.s} cm klipper du bort et kvadrat med side $x$ cm i hvert hjørne, og bretter opp kantene til en eske uten lokk. Hvor stor skal $x$ være for at volumet blir størst, og hva er volumet da?`,
    svar: `$x = ${o.x}$ cm, og volumet er $${o.V}$ cm³.`,
    losning: [`$V(x) = x(${o.s} - 2x)^2$ for $0 < x < ${o.s / 2}$.`, `$V'(x) = (${o.s} - 2x)^2 - 4x(${o.s} - 2x) = (${o.s} - 2x)(${o.s} - 6x)$.`,
      `$V'(x) = 0$ gir $x = ${o.s / 2}$ (ingen eske) eller $x = ${o.x}$. Det er et toppunkt.`, `$V(${o.x}) = ${o.x} \\cdot ${o.s - 2 * o.x}^2 = ${o.V}$ cm³.`], plass: 5,
  };
}

/** Fasit for esken: «x = 2, V = 128», eller to tall i den rekkefølgen. */
export const eskeFasit = (x, V) => ({ type: "deler", hjelp: "Skriv for eksempel: x = 2, V = 128.",
  deler: [{ navn: "x", ord: ["x =", "x=", "x ="], fasit: { type: "tall", verdier: [x] } }, { navn: "Volumet", ord: ["v =", "v=", "volum"], fasit: { type: "tall", verdier: [V] } }],
  tekst: `x = ${x}, V = ${V}` });

export default {
  id: "optimering",
  tittel: "Optimering",
  beskrivelse: "Finn størst areal, volum eller konsentrasjon i praktiske situasjoner med den deriverte.",
  fag: ["R1"],
  tema: ["derivasjon"],
  ressurser: ["funksjon-og-derivert"],
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["gjerde", "konsentrasjon", "eske"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    return { ...tekster(o), data: o };
  },
  fasit({ data: o }) {
    if (o.variant === "eske") return eskeFasit(o.x, o.V);
    return { type: "tall", verdier: [o.fasit], tekst: String(o.fasit) };
  },
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [];
    const t = (v, svar, hva, steg) => { if (Number.isFinite(v) && v > 0 && v !== o.fasit) ut.push({ svar, hva, steg: steg.map(tex), nokkel: nokkelTall([Math.round(v * 1e6) / 1e6]) }); };
    if (o.variant === "gjerde") {
      t((o.L / 4) ** 2, `$${(o.L / 4) ** 2}$ m²`, "Lagde et kvadrat. Veggen er den ene siden, så gjerdet går bare langs tre sider.", [`x = \\dfrac{${o.L}}{4}`, `A = ${o.L / 4}^2`]);
      t((o.L / 3) ** 2, `$${texDes((o.L / 3) ** 2, 1)}$ m²`, "Delte gjerdet likt på tre sider. Det gir ikke størst areal: deriver $A(x) = x(L - 2x)$.", [`x = \\dfrac{${o.L}}{3}`]);
      t(o.L / 4, `$${o.L / 4}$ m²`, "Svarte med lengden av siden. Spørsmålet er arealet.", [`x = ${o.L / 4}`]);
    } else if (o.variant === "konsentrasjon") {
      t(o.k, `Etter $${String(o.k).replace(".", "{,}")}$ timer.`, `Løste $1 - ${String(o.k).replace(".", "{,}")}t = 0$ feil. Det gir $t = \\dfrac{1}{${String(o.k).replace(".", "{,}")}}$.`, [`t = ${String(o.k).replace(".", "{,}")}`]);
      t(o.a / o.k, `Etter $${texDes(o.a / o.k, 1)}$ timer.`, `Tok med faktoren $${o.a}$. Den påvirker ikke når $C'(t) = 0$.`, [`t = \\dfrac{${o.a}}{${String(o.k).replace(".", "{,}")}}`]);
      t(2 / o.k, `Etter $${texDes(2 / o.k, 1)}$ timer.`, "Glemte produktregelen. Den deriverte av $t \\cdot e^{-kt}$ har to ledd.", [`C'(t) = ${o.a} \\cdot (-${String(o.k).replace(".", "{,}")})e^{-${String(o.k).replace(".", "{,}")}t}`]);
    } else {
      const e = (x, V, hva, steg) => { if (x !== o.x || V !== o.V) ut.push({ svar: `$x = ${x}$ cm, og volumet er $${V}$ cm³.`, hva, steg: steg.map(tex), nokkel: `s:${x};${V}`, som: eskeFasit(x, V) }); };
      e(o.s / 4, (o.s / 4) * (o.s / 2) ** 2, "Gjettet at kvadratene skal være en fjerdedel av siden. Deriver $V(x)$ for å finne $x$.", [`x = \\dfrac{${o.s}}{4}`]);
      e(o.x, o.x * (o.s - o.x) ** 2, "Trakk fra $x$ bare én gang. Det klippes bort et kvadrat i begge ender av hver side.", [`V = ${o.x}(${o.s} - ${o.x})^2`]);
      e(o.x, o.x * o.x * (o.s - 2 * o.x), "Byttet om grunnflaten og høyden.", [`V = ${o.x}^2 \\cdot ${o.s - 2 * o.x}`]);
    }
    return ut;
  },
  kontroller({ data: o }) {
    const feil = [], h = 1e-4;
    const f = o.variant === "gjerde" ? (x) => x * (o.L - 2 * x) : o.variant === "konsentrasjon" ? (t) => o.a * t * Math.exp(-o.k * t) : (x) => x * (o.s - 2 * x) ** 2;
    const x = o.variant === "konsentrasjon" ? o.fasit : o.x;
    if (!(f(x) > f(x - h) && f(x) > f(x + h))) feil.push("ikke et toppunkt");
    if (o.variant === "gjerde" && f(o.x) !== o.fasit) feil.push("arealet stemmer ikke");
    if (o.variant === "eske" && f(o.x) !== o.V) feil.push("volumet stemmer ikke");
    return feil;
  },
};
