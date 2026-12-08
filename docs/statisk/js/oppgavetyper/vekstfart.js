// Oppgavetype: gjennomsnittlig og momentan vekstfart.
// Gjennomsnittlig vekstfart for et polynom på et intervall, momentan vekstfart med den deriverte,
// og en ball som kastes opp, med enheter.

import { tex, texPoly, texBrok, deriver, verdi, ikkeNull, P, nokkelTall } from "./hjelp.js";

const VARIANTER = [
  { verdi: "gjennomsnitt", tekst: "Gjennomsnittlig vekstfart" },
  { verdi: "momentan", tekst: "Momentan vekstfart (deriver)" },
  { verdi: "ball", tekst: "Ball som kastes opp, med enheter" },
];

export function lagOppgave(variant, r) {
  const o = { variant };
  if (variant === "ball") {
    o.v = r.heltall(12, 25); o.h0 = r.heltall(0, 2);
    o.p = [o.h0, o.v, -5];
    o.momentan = r.tall() < 0.5;
    if (o.momentan) { o.t = r.heltall(1, 3); o.fasit = verdi(deriver(o.p), o.t); }
    else { o.t1 = r.heltall(0, 2); o.t2 = o.t1 + r.heltall(1, 2); o.fasit = (verdi(o.p, o.t2) - verdi(o.p, o.t1)) / (o.t2 - o.t1); }
    return o;
  }
  o.p = r.tall() < 0.5 ? [r.heltall(-6, 6), r.heltall(-5, 5), ikkeNull(r, -3, 3)] : [r.heltall(-5, 5), r.heltall(-4, 4), r.heltall(-2, 2), r.velg([-1, 1])];
  if (variant === "gjennomsnitt") {
    o.x1 = r.heltall(-3, 2); o.x2 = o.x1 + r.heltall(1, 3);
    o.teller = verdi(o.p, o.x2) - verdi(o.p, o.x1); o.nevner = o.x2 - o.x1;
    o.fasit = o.teller / o.nevner;
  } else {
    o.x0 = r.heltall(-3, 3);
    o.fasit = verdi(deriver(o.p), o.x0);
  }
  return o;
}

export function tekster(o) {
  const f = `f(x) = ${texPoly(o.p)}`;
  if (o.variant === "gjennomsnitt") {
    const svar = texBrok(o.teller, o.nevner);
    return {
      tekst: `Finn den gjennomsnittlige vekstfarten til $${f}$ fra $x = ${o.x1}$ til $x = ${o.x2}$.`,
      svar: tex(svar),
      losning: [`$\\dfrac{f(${o.x2}) - f(${o.x1})}{${o.x2} - ${P(o.x1)}} = \\dfrac{${verdi(o.p, o.x2)} - ${P(verdi(o.p, o.x1))}}{${o.nevner}} = ${svar}$`],
    };
  }
  if (o.variant === "momentan") {
    return {
      tekst: `Finn den momentane vekstfarten til $${f}$ når $x = ${o.x0}$.`,
      svar: tex(`f'(${o.x0}) = ${o.fasit}`),
      losning: [`$f'(x) = ${texPoly(deriver(o.p))}$`, `$f'(${o.x0}) = ${o.fasit}$`],
    };
  }
  const h = `h(t) = ${texPoly(o.p, "t")}`;
  const intro = `En ball kastes rett opp. Høyden etter $t$ sekunder er $${h}$ meter.`;
  if (o.momentan) {
    return {
      tekst: `${intro} Finn den momentane vekstfarten når $t = ${o.t}$. Hva forteller svaret?`,
      svar: `$h'(${o.t}) = ${o.fasit}$ m/s. ${o.fasit > 0 ? "Ballen er på vei opp." : o.fasit < 0 ? "Ballen er på vei ned." : "Ballen er på toppen."}`,
      losning: [`$h'(t) = ${texPoly(deriver(o.p), "t")}$`, `$h'(${o.t}) = ${o.fasit}$ m/s`],
    };
  }
  return {
    tekst: `${intro} Finn den gjennomsnittlige vekstfarten fra $t = ${o.t1}$ til $t = ${o.t2}$. Hva forteller svaret?`,
    svar: `$${o.fasit}$ m/s. Ballen ${o.fasit >= 0 ? "stiger" : "synker"} i gjennomsnitt ${Math.abs(o.fasit)} meter per sekund.`,
    losning: [`$\\dfrac{h(${o.t2}) - h(${o.t1})}{${o.t2} - ${o.t1}} = \\dfrac{${verdi(o.p, o.t2)} - ${verdi(o.p, o.t1)}}{${o.t2 - o.t1}} = ${o.fasit}$ m/s`],
  };
}

export default {
  id: "vekstfart",
  tittel: "Vekstfart",
  beskrivelse: "Gjennomsnittlig vekstfart på et intervall og momentan vekstfart med den deriverte.",
  fag: ["1T"],
  tema: ["derivasjon"],
  ressurser: ["sekant-tangent", "vekstfart-og-den-deriverte"],
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["gjennomsnitt", "momentan"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    return { ...tekster(o), plass: o.variant === "ball" ? 3 : 2, data: o };
  },
  sprint: ["gjennomsnitt", "momentan"],
  fasit: ({ data: o }) => ({ type: "tall", verdier: [o.fasit], tekst: o.variant === "gjennomsnitt" ? texBrok(o.teller, o.nevner) : String(o.fasit) }),
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [], f = `f(x) = ${texPoly(o.p)}`;
    const tall = (t, n, hva, steg) => { if (n && Number.isFinite(t / n)) ut.push({ svar: tex(texBrok(t, n)), hva, steg: steg.map(tex), nokkel: nokkelTall([t / n]) }); };
    if (o.variant === "gjennomsnitt") {
      const { teller: T, nevner: N, x1, x2 } = o;
      tall(N, T, "Byttet teller og nevner. Vekstfarten er endringen i $y$ delt på endringen i $x$.", [`\\dfrac{${x2} - ${P(x1)}}{f(${x2}) - f(${x1})} = \\dfrac{${N}}{${T}}`]);
      if (N !== 1) tall(T, 1, "Delte ikke på lengden av intervallet.", [`f(${x2}) - f(${x1}) = ${verdi(o.p, x2)} - ${P(verdi(o.p, x1))} = ${T}`]);
      tall(verdi(deriver(o.p), x2), 1, `Regnet ut den momentane vekstfarten i $x = ${x2}$, ikke den gjennomsnittlige.`, [`f'(x) = ${texPoly(deriver(o.p))}`, `f'(${x2}) = ${verdi(deriver(o.p), x2)}`]);
    } else if (o.variant === "momentan") {
      const x0 = o.x0, glemt = o.p.slice(1);
      tall(verdi(o.p, x0), 1, "Satte inn i $f(x)$, ikke i $f'(x)$. Den momentane vekstfarten er den deriverte.", [f, `f(${x0}) = ${verdi(o.p, x0)}`]);
      tall(verdi(glemt, x0), 1, "Glemte å gange med eksponenten da du deriverte.", [`f'(x) = ${texPoly(glemt)}`, `f'(${x0}) = ${verdi(glemt, x0)}`]);
      tall(-o.fasit, 1, "Fortegnsfeil da du satte inn i den deriverte.", [`f'(x) = ${texPoly(deriver(o.p))}`, `f'(${x0}) = ${-o.fasit}`]);
    } else if (o.variant === "ball") {
      const ball = (v, hva, steg) => { if (Number.isFinite(v) && v !== o.fasit) { const svar = tekster({ ...o, fasit: v }).svar; ut.push({ svar, hva, steg: [...steg.map(tex), svar], nokkel: nokkelTall([v]) }); } };
      if (o.momentan) {
        ball(verdi(o.p, o.t), "Regnet ut høyden $h(t)$, ikke farten $h'(t)$.", [`h(${o.t}) = ${verdi(o.p, o.t)}`]);
        ball(verdi(o.p.slice(1), o.t), "Glemte å gange med eksponenten da du deriverte.", [`h'(t) = ${texPoly(o.p.slice(1), "t")}`]);
        ball(-o.fasit, "Fortegnsfeil da du satte inn i den deriverte.", [`h'(t) = ${texPoly(deriver(o.p), "t")}`]);
      } else {
        const dh = verdi(o.p, o.t2) - verdi(o.p, o.t1);
        if (o.t2 - o.t1 !== 1) ball(dh, "Delte ikke på tiden.", [`h(${o.t2}) - h(${o.t1}) = ${dh}`]);
        ball(verdi(deriver(o.p), o.t2), `Regnet ut farten akkurat i $t = ${o.t2}$, ikke i gjennomsnitt.`, [`h'(${o.t2}) = ${verdi(deriver(o.p), o.t2)}`]);
        ball(-o.fasit, "Trakk fra i feil rekkefølge.", [`\\dfrac{h(${o.t1}) - h(${o.t2})}{${o.t2} - ${o.t1}}`]);
      }
    }
    return ut;
  },
  kontroller({ data: o }) {
    const h = 1e-6, f = (x) => verdi(o.p, x);
    if (o.variant === "gjennomsnitt") return Math.abs((f(o.x2) - f(o.x1)) / (o.x2 - o.x1) - o.fasit) < 1e-12 ? [] : ["gjennomsnittet stemmer ikke"];
    const x = o.variant === "momentan" ? o.x0 : o.momentan ? o.t : null;
    if (x !== null) return Math.abs((f(x + h) - f(x - h)) / (2 * h) - o.fasit) < 1e-5 ? [] : ["den momentane vekstfarten stemmer ikke"];
    return Number.isInteger(o.fasit) ? [] : ["vekstfarten er ikke et helt tall"];
  },
};
