// Oppgavetype: graf og derivert (1T og R1). Grafen til f′ er bare med i R1.
// Eleven leser av grafen til f eller f′: stigningstallet til en tangent, hvor f′(x) = 0, hvor f vokser,
// og topp- eller bunnpunktet til f fra grafen til f′. Alle punktene som skal leses av, ligger på hele tall.

import { tex, fraRotter, verdi, deriver, nesten, texBrok, nokkelTall } from "./hjelp.js";
import { monotoniFasit } from "./ekstremalpunkter.js";

const VARIANTER = [
  { verdi: "tangent", tekst: "Finn f′(a) fra tangenten" },
  { verdi: "nullpunkter", tekst: "Finn hvor f′(x) = 0" },
  { verdi: "fortegn", tekst: "Finn hvor f vokser og avtar" },
  { verdi: "fraDerivert", tekst: "Topp- eller bunnpunkt fra grafen til f′", fag: ["R1"] },
];

const P = (x) => (x < 0 ? `(${x})` : String(x));

/** Tredjegradsfunksjon med f′(x) = 3a(x − r)(x − r − 2). Da er f(r) og f(r + 2) hele tall som skiller seg med 4. */
function tredjegrad(r) {
  const o = {};
  o.a = r.velg([1, -1]);
  o.r1 = r.heltall(-3, 1); o.r2 = o.r1 + 2;
  const uten = [0, 3 * o.a * o.r1 * o.r2, (-3 * o.a * (o.r1 + o.r2)) / 2, o.a];
  // Velg konstantleddet så topp- og bunnpunktet havner nær x-aksen
  const y1 = o.a > 0 ? r.heltall(0, 4) : r.heltall(-4, 0);
  o.p = [y1 - verdi(uten, o.r1), uten[1], uten[2], uten[3]];
  o.y1 = verdi(o.p, o.r1); o.y2 = verdi(o.p, o.r2);
  o.d = deriver(o.p);
  return o;
}

export function lagOppgave(variant, r) {
  if (variant === "tangent") {
    // f(x) = a(x − h)² + k og tangenten i x0 = h + d. Stigningstallet 2ad er et helt tall.
    const o = { variant };
    o.a = r.velg([1, -1, 0.5, -0.5]);
    o.d = Math.abs(o.a) === 1 ? r.velg([-2, -1, 1, 2]) : r.velg([-2, 2]);
    o.h = r.heltall(-2, 2);
    o.k = r.heltall(-3, 3);
    o.x0 = o.h + o.d;
    o.f = (x) => o.a * (x - o.h) ** 2 + o.k;
    o.y0 = o.f(o.x0);
    o.s = 2 * o.a * o.d;
    o.t = (x) => o.y0 + o.s * (x - o.x0);
    // Det andre punktet på tangenten: ett steg til den siden som holder seg nærmest x-aksen
    o.x2 = Math.abs(o.y0 + o.s) <= Math.abs(o.y0 - o.s) ? o.x0 + 1 : o.x0 - 1;
    o.y2 = o.t(o.x2);
    return o;
  }
  if (variant === "fraDerivert") {
    // f′(x) = a(x − p)(x − q). Med a > 0 skifter f′ fortegn fra + til − i p (toppunkt) og fra − til + i q (bunnpunkt).
    const o = { variant };
    o.a = r.velg([1, -1]);
    o.p0 = r.heltall(-4, 1); o.q0 = o.p0 + r.heltall(2, 4);
    o.spor = r.velg(["topp", "bunn"]);
    o.dp = fraRotter(o.a, [o.p0, o.q0]);
    o.topp = o.a > 0 ? o.p0 : o.q0;
    o.bunn = o.a > 0 ? o.q0 : o.p0;
    o.fasit = o.spor === "topp" ? o.topp : o.bunn;
    return o;
  }
  return { variant, ...tredjegrad(r) };
}

const ramme = (xs, ys, minY = 4) => {
  const y0 = Math.min(-minY, ...ys.map((y) => Math.floor(y) - 1)), y1 = Math.max(minY, ...ys.map((y) => Math.ceil(y) + 1));
  return [Math.min(-4, ...xs.map((x) => x - 1)), Math.max(4, ...xs.map((x) => x + 1)), y0, y1];
};

export function figur(o) {
  if (o.variant === "tangent") {
    const v = ramme([o.h - 3, o.h + 3, o.x2], [o.k, o.y0, o.y2]);
    return {
      type: "graf", vindu: [v[0], v[1], Math.max(v[2], -8), Math.min(v[3], 8)], steg: [1, 1],
      kurver: [{ f: o.f, navn: "f" }, { f: o.t, navn: "t", stil: 2 }],
      punkter: [{ x: o.x0, y: o.y0 }, { x: o.x2, y: o.y2 }],
      beskrivelse: `Grafen til andregradsfunksjonen f og tangenten t i punktet (${o.x0}, ${o.y0}). Tangenten går også gjennom (${o.x2}, ${o.y2}). Begge punktene er markert.`,
    };
  }
  if (o.variant === "fraDerivert") {
    const g = (x) => verdi(o.dp, x);
    const ys = [g((o.p0 + o.q0) / 2), g(o.p0 - 1.5), g(o.q0 + 1.5)];
    const v = ramme([o.p0 - 1, o.q0 + 1], ys);
    return {
      type: "graf", vindu: [v[0], v[1], Math.max(v[2], -8), Math.min(v[3], 8)], steg: [1, v[3] - v[2] > 12 ? 2 : 1], rute: [1, 1],
      kurver: [{ f: g, navn: "f′" }],
      punkter: [{ x: o.p0, y: 0 }, { x: o.q0, y: 0 }],
      beskrivelse: `Grafen til den deriverte f′. Den er en parabel som skjærer x-aksen i x = ${o.p0} og x = ${o.q0}, og som åpner ${o.a > 0 ? "oppover" : "nedover"}.`,
    };
  }
  const f = (x) => verdi(o.p, x);
  const v = ramme([o.r1 - 1, o.r2 + 1], [o.y1, o.y2]);
  return {
    type: "graf", vindu: [v[0], v[1], v[2], v[3]], steg: [1, 1],
    kurver: [{ f, navn: "f" }],
    punkter: [{ x: o.r1, y: o.y1 }, { x: o.r2, y: o.y2 }],
    beskrivelse: `Grafen til en tredjegradsfunksjon f med ${o.a > 0 ? "toppunkt" : "bunnpunkt"} i (${o.r1}, ${o.y1}) og ${o.a > 0 ? "bunnpunkt" : "toppunkt"} i (${o.r2}, ${o.y2}). Punktene er markert.`,
  };
}

export function tekster(o) {
  switch (o.variant) {
    case "tangent": return {
      tekst: `Figuren viser grafen til $f$ og tangenten $t$ i punktet $(${o.x0}, ${o.y0})$. Finn $f'(${o.x0})$.`,
      svar: tex(`f'(${o.x0}) = ${o.s}`),
      losning: [`$f'(${o.x0})$ er stigningstallet til tangenten.`, `Tangenten går gjennom $(${o.x0}, ${o.y0})$ og $(${o.x2}, ${o.y2})$: $\\dfrac{${o.y2} - ${P(o.y0)}}{${o.x2} - ${P(o.x0)}} = ${o.s}$`],
    };
    case "nullpunkter": return {
      tekst: "Figuren viser grafen til $f$. For hvilke $x$ er $f'(x) = 0$?",
      svar: `$x = ${o.r1}$ og $x = ${o.r2}$`,
      losning: [`$f'(x) = 0$ der tangenten er vannrett, altså i topp- og bunnpunktene.`, `Grafen har topp- eller bunnpunkt i $x = ${o.r1}$ og $x = ${o.r2}$.`],
    };
    case "fortegn": {
      const vokser = o.a > 0 ? `$x < ${o.r1}$ og $x > ${o.r2}$` : `$${o.r1} < x < ${o.r2}$`;
      const avtar = o.a > 0 ? `$${o.r1} < x < ${o.r2}$` : `$x < ${o.r1}$ og $x > ${o.r2}$`;
      return {
        tekst: "Figuren viser grafen til $f$. Lag en fortegnslinje for $f'(x)$, og finn ut hvor $f$ vokser og hvor den avtar.",
        svar: `$f'(x) > 0$ og $f$ vokser for ${vokser}. $f'(x) < 0$ og $f$ avtar for ${avtar}.`,
        losning: [`Topp- og bunnpunktene er i $x = ${o.r1}$ og $x = ${o.r2}$. Der er $f'(x) = 0$.`, `Grafen stiger for ${vokser}, så $f'(x) > 0$ der. Den synker for ${avtar}, så $f'(x) < 0$ der.`],
      };
    }
    default: {
      const ord = o.spor === "topp" ? "toppunkt" : "bunnpunkt";
      return {
        tekst: `Figuren viser grafen til den deriverte $f'$. For hvilken $x$ har $f$ et ${ord}?`,
        svar: tex(`x = ${o.fasit}`),
        losning: [`$f'(x) = 0$ i $x = ${o.p0}$ og $x = ${o.q0}$.`,
          `I $x = ${o.topp}$ går $f'$ fra positiv til negativ, så $f$ har toppunkt der. I $x = ${o.bunn}$ går $f'$ fra negativ til positiv, så $f$ har bunnpunkt der.`,
          `$f$ har ${ord} for $x = ${o.fasit}$.`],
      };
    }
  }
}

export default {
  id: "derivertgraf",
  figurer: true, // alle oppgavene har figur
  tittel: "Graf og derivert",
  beskrivelse: "Les av grafen: f′(a) fra en tangent, hvor f′(x) = 0, fortegnslinje for f′, og topp- eller bunnpunkt fra grafen til f′.",
  fag: ["1T", "R1"],
  tema: ["derivasjon"],
  ressurser: ["funksjon-og-derivert", "sekant-tangent"],
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["tangent", "nullpunkter", "fraDerivert"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    return { ...tekster(o), figur: figur(o), plass: o.variant === "fortegn" ? 4 : 2, data: o };
  },
  sprint: ["tangent", "nullpunkter", "fraDerivert"],
  fasit({ data: o }) {
    if (o.variant === "tangent") return { type: "tall", verdier: [o.s], tekst: String(o.s) };
    if (o.variant === "nullpunkter") return { type: "tall", verdier: [o.r1, o.r2], flere: true, tekst: `x = ${o.r1} og x = ${o.r2}` };
    if (o.variant === "fraDerivert") return { type: "tall", verdier: [o.fasit], tekst: String(o.fasit) };
    if (o.variant === "fortegn") return monotoniFasit(o.a, o.r1, o.r2);
    return null;
  },
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [];
    const legg = (svar, hva, steg, nokkel) => ut.push({ svar, hva, steg: [...steg, svar], nokkel: nokkel || "s:" + svar.replace(/\s/g, "") });
    if (o.variant === "tangent") {
      const tall = (t, n, hva, steg) => { if (n) legg(tex(`f'(${o.x0}) = ${texBrok(t, n)}`), hva, steg, nokkelTall([t / n])); };
      tall(o.y0, 1, `Brukte $y$-verdien i punktet. $f'(${o.x0})$ er stigningstallet til tangenten.`, [`$f(${o.x0}) = ${o.y0}$`]);
      if (o.s) tall(o.x2 - o.x0, o.y2 - o.y0, "Delte endringen i $x$ på endringen i $y$.", [`$\\dfrac{${o.x2} - ${P(o.x0)}}{${o.y2} - ${P(o.y0)}}$`]);
      if (o.s) tall(-o.s, 1, `Fortegnsfeil. Tangenten ${o.s > 0 ? "stiger" : "synker"} mot høyre.`, [`$\\dfrac{${o.y0} - ${P(o.y2)}}{${o.x2} - ${P(o.x0)}}$`]);
    } else if (o.variant === "nullpunkter") {
      if (o.y1 !== o.y2) legg(`$x = ${Math.min(o.y1, o.y2)}$ og $x = ${Math.max(o.y1, o.y2)}$`, "Leste av $y$-verdiene. Svaret er $x$-verdiene til topp- og bunnpunktet.", [`Topp- og bunnpunktet er $(${o.r1}, ${o.y1})$ og $(${o.r2}, ${o.y2})$.`], nokkelTall([o.y1, o.y2]));
      legg(`$x = ${-o.r2}$ og $x = ${-o.r1}$`, "Fortegnsfeil da du leste av.", [`Topp- og bunnpunktet er i $x = ${-o.r2}$ og $x = ${-o.r1}$.`], nokkelTall([-o.r1, -o.r2]));
    } else if (o.variant === "fortegn") {
      const ytre = `$x < ${o.r1}$ og $x > ${o.r2}$`, indre = `$${o.r1} < x < ${o.r2}$`;
      const [vokser, avtar] = o.a > 0 ? [ytre, indre] : [indre, ytre];
      legg(`$f'(x) > 0$ og $f$ vokser for ${avtar}. $f'(x) < 0$ og $f$ avtar for ${vokser}.`, "Byttet vokser og avtar. $f$ vokser der grafen stiger mot høyre.", [`Topp- og bunnpunktene er i $x = ${o.r1}$ og $x = ${o.r2}$.`]);
      ut[ut.length - 1].som = monotoniFasit(-o.a, o.r1, o.r2);
      const ytre2 = `$x < ${o.y1 < o.y2 ? o.y1 : o.y2}$ og $x > ${Math.max(o.y1, o.y2)}$`, indre2 = `$${Math.min(o.y1, o.y2)} < x < ${Math.max(o.y1, o.y2)}$`;
      if (o.y1 !== o.y2) { legg(`$f'(x) > 0$ og $f$ vokser for ${o.a > 0 ? ytre2 : indre2}. $f'(x) < 0$ og $f$ avtar for ${o.a > 0 ? indre2 : ytre2}.`, "Brukte $y$-verdiene til topp- og bunnpunktet som grenser. Grensene er $x$-verdiene.", [`Topp- og bunnpunktene er $(${o.r1}, ${o.y1})$ og $(${o.r2}, ${o.y2})$.`]);
        ut[ut.length - 1].som = monotoniFasit(o.a, Math.min(o.y1, o.y2), Math.max(o.y1, o.y2)); }
    } else {
      const annen = o.fasit === o.topp ? o.bunn : o.topp, midt = (o.p0 + o.q0) / 2;
      legg(tex(`x = ${annen}`), `Byttet toppunkt og bunnpunkt. $f$ har ${o.spor === "topp" ? "toppunkt" : "bunnpunkt"} der $f'$ går fra ${o.spor === "topp" ? "positiv til negativ" : "negativ til positiv"}.`, [`$f'(x) = 0$ i $x = ${o.p0}$ og $x = ${o.q0}$.`], nokkelTall([annen]));
      legg(tex(`x = ${texBrok(o.p0 + o.q0, 2)}`), `Leste av ${o.a > 0 ? "bunnpunktet" : "toppunktet"} til grafen til $f'$. $f$ har topp- og bunnpunkt der $f'(x) = 0$.`, [`Grafen til $f'$ har ${o.a > 0 ? "bunnpunkt" : "toppunkt"} i $x = ${texBrok(o.p0 + o.q0, 2)}$.`], nokkelTall([midt]));
    }
    return ut;
  },
  kontroller(oppgave) {
    const o = oppgave.data, fig = oppgave.figur, feil = [];
    const [x0, x1, y0, y1] = fig.vindu;
    for (const p of fig.punkter) {
      if (!Number.isInteger(p.x) || !Number.isInteger(p.y)) feil.push("et markert punkt ligger ikke på hele tall");
      if (!(p.x > x0 && p.x < x1 && p.y > y0 && p.y < y1)) feil.push("et markert punkt er utenfor figuren");
    }
    if (o.variant === "tangent") {
      const h = 1e-6;
      if (!nesten((o.f(o.x0 + h) - o.f(o.x0 - h)) / (2 * h), o.s, 1e-6)) feil.push("tangenten har feil stigningstall");
      if (!nesten(o.t(o.x2), o.y2) || Math.abs(o.x2 - o.x0) !== 1) feil.push("det andre punktet ligger ikke på tangenten");
      if (!Number.isInteger(o.s)) feil.push("stigningstallet er ikke et helt tall");
    } else if (o.variant === "fraDerivert") {
      const g = (x) => verdi(o.dp, x);
      // Toppunkt: f′ går fra + til −
      if (!(g(o.topp - 0.5) > 0 && g(o.topp + 0.5) < 0)) feil.push("toppunktet stemmer ikke med fortegnet til f′");
      if (!(g(o.bunn - 0.5) < 0 && g(o.bunn + 0.5) > 0)) feil.push("bunnpunktet stemmer ikke med fortegnet til f′");
    } else {
      if (!o.p.every(Number.isInteger)) feil.push("koeffisientene er ikke hele tall");
      if (verdi(o.d, o.r1) !== 0 || verdi(o.d, o.r2) !== 0) feil.push("f′ er ikke null i punktene");
      if (Math.abs(o.y1 - o.y2) !== 4) feil.push("topp og bunn skiller seg ikke med 4");
    }
    return feil;
  },
};
