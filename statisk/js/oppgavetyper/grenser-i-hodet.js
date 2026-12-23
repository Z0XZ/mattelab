// Oppgavetype: korte spørsmål om grenseverdier, til hoderegning (R1).
// Sett rett inn, la x gå mot uendelig, og grensen fra én side for en delt funksjon.

import { tex, texPoly, texBrok, lin, verdi, ikkeNull, nesten, nokkelTall } from "./hjelp.js";
import { hode, tallFeil } from "./hjelp-hode.js";

const VARIANTER = [
  { verdi: "innsetting", tekst: "Sett rett inn" },
  { verdi: "uendelig", tekst: "x går mot uendelig" },
  { verdi: "ensidig", tekst: "Fra én side, delt funksjon" },
];
const INGEN = "Grenseverdien eksisterer ikke";
const ingen = (hva) => ({ svar: INGEN, hva, steg: [INGEN + "."], nokkel: "ingen" });

const LAG = {
  innsetting(r) {
    const a = r.velg([-3, -2, -1, 2, 3, 4]), p = [ikkeNull(r, -6, 6), r.velg([0, 0, 1, 2, -1]), 1], svar = verdi(p, a), lim = `\\lim_{x \\to ${a}} (${texPoly(p)})`;
    return {
      tekst: `Finn grenseverdien $${lim}$.`, svar: tex(`${lim} = ${svar}`),
      losning: [`Et polynom er kontinuerlig, så du kan sette rett inn $x = ${a}$.`],
      fasit: { type: "tall", verdier: [svar], kanIngen: true, tekst: String(svar) },
      feil: [
        tallFeil(verdi([p[0], p[1], -1], a), a < 0 ? `$(${a})^2$ er positivt.` : "Fortegnsfeil foran kvadratet."),
        tallFeil(verdi([0, ...p.slice(1)], a), "Glemte konstantleddet."),
        ingen("Et polynom er kontinuerlig overalt, så grenseverdien finnes. Sett rett inn."),
      ],
      stemmer: nesten(verdi(p, a + 1e-7), svar, 1e-4) && nesten(verdi(p, a - 1e-7), svar, 1e-4),
    };
  },
  uendelig(r) {
    const k = r.heltall(1, 9), c = ikkeNull(r, -9, 9), form = r.velg(["konstant", "brok"]), a = r.velg([2, 3, 4, 5, 6]), b = r.velg([1, 2, 3, 5]);
    if (form === "konstant") {
      const n = r.velg(["x", "x^2"]), lim = `\\lim_{x \\to \\infty} \\left(${c} + \\dfrac{${k}}{${n}}\\right)`;
      return {
        tekst: `Finn grenseverdien $${lim}$.`, svar: tex(`${lim} = ${c}`), losning: [`$\\dfrac{${k}}{${n}}$ går mot $0$ når $x$ går mot uendelig.`],
        fasit: { type: "tall", verdier: [c], kanIngen: true, tekst: String(c) },
        feil: [
          tallFeil(c + k, `Satte inn $x = 1$. Når $x$ blir veldig stor, går $\\dfrac{${k}}{${n}}$ mot $0$.`),
          tallFeil(0, `Det er bare brøken som går mot $0$. Tallet $${c}$ er med hele tiden.`),
          ingen(`Når nevneren vokser, blir brøken mindre og mindre. Den går mot $0$.`),
        ],
        stemmer: nesten(c + k / 1e9, c, 1e-6),
      };
    }
    const lim = `\\lim_{x \\to \\infty} \\dfrac{${lin(a, c)}}{${lin(b, k)}}`;
    return {
      tekst: `Finn grenseverdien $${lim}$.`, svar: tex(`${lim} = ${texBrok(a, b)}`), losning: [`Del på $x$ over og under. Da blir det $\\dfrac{${a}}{${b}}$ igjen.`],
      fasit: { type: "tall", verdier: [a / b], kanIngen: true, tekst: `${a}/${b}` },
      feil: [
        { ...tallFeil(c / k, "Satte inn $x = 0$. Når $x$ er stor, er det leddene med $x$ som teller."), svar: tex(texBrok(c, k)), steg: [tex(texBrok(c, k))] },
        { ...tallFeil(b / a, "Snudde brøken."), svar: tex(texBrok(b, a)), steg: [tex(texBrok(b, a))], nokkel: nokkelTall([b / a]) },
        ingen("Teller og nevner vokser like fort, så brøken nærmer seg et tall."),
        tallFeil(0, "Både telleren og nevneren vokser, så brøken går ikke mot $0$."),
      ],
      stemmer: nesten((a * 1e9 + c) / (b * 1e9 + k), a / b, 1e-6),
    };
  },
  ensidig(r) {
    const a = r.heltall(1, 4), m1 = r.velg([1, 2, 3]), m2 = r.velg([-1, 1, 2]), q1 = r.heltall(-4, 5); let q2;
    do q2 = r.heltall(-4, 6); while (m1 * a + q1 === m2 * a + q2 || (m1 === m2 && q1 === q2));
    const venstre = r.tall() < 0.5, V = m1 * a + q1, H = m2 * a + q2, svar = venstre ? V : H;
    return {
      tekst: `Finn $\\lim\\limits_{x \\to ${a}^${venstre ? "-" : "+"}} f(x)$ når $f(x) = \\begin{cases} ${lin(m1, q1)} & \\text{for } x < ${a} \\\\ ${lin(m2, q2)} & \\text{for } x \\geq ${a} \\end{cases}$`,
      svar: tex(String(svar)), losning: [`${venstre ? "Minustegnet betyr fra venstre, der $x <" : "Plusstegnet betyr fra høyre, der $x >"} ${a}$. Bruk $${venstre ? lin(m1, q1) : lin(m2, q2)}$.`],
      fasit: { type: "tall", verdier: [svar], kanIngen: true, tekst: String(svar) },
      feil: [
        tallFeil(venstre ? H : V, `Brukte feil del. $${a}^${venstre ? "-" : "+"}$ betyr at $x$ er litt ${venstre ? "mindre" : "større"} enn $${a}$.`),
        ingen("Den vanlige grenseverdien finnes ikke, fordi sidene er ulike. Men grensen fra én side finnes."),
        ...(venstre ? [tallFeil(-svar, `Minustegnet i $${a}^-$ er ikke et fortegn. Det betyr fra venstre.`)] : [tallFeil((V + H) / 2, "Tok gjennomsnittet av grensene fra hver side.")]),
      ],
      stemmer: (() => { const x = a + (venstre ? -1e-8 : 1e-8), f = x < a ? m1 * x + q1 : m2 * x + q2; return Math.abs(f - svar) < 1e-6; })(),
    };
  },
};

export default {
  id: "grenser-i-hodet",
  tittel: "Grenseverdier i hodet",
  beskrivelse: "Korte spørsmål: sett rett inn, la x gå mot uendelig, og finn grensen fra én side.",
  fag: ["R1"],
  tema: ["grenseverdier"],
  ressurser: ["delte-funksjoner", "rasjonale-funksjoner"],
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["innsetting", "uendelig", "ensidig"] },
  ],
  ...hode(LAG, ["innsetting", "uendelig"]),
};
