// Oppgavetype: korte spørsmål om vektorer, til hoderegning (R1).

import { tex, ikkeNull } from "./hjelp.js";
import { hode, ordvalg, tallFeil, vektorFeil } from "./hjelp-hode.js";

const VARIANTER = [
  { verdi: "sum", tekst: "Legg sammen eller trekk fra" },
  { verdi: "skalering", tekst: "Et tall ganger en vektor" },
  { verdi: "lengde", tekst: "Lengden av en vektor" },
  { verdi: "forhold", tekst: "Parallelle, vinkelrette eller ingen av delene?" },
];
const FORHOLD = [{ verdi: "parallelle", ord: ["parallell"] }, { verdi: "vinkelrette", ord: ["vinkelrett", "ortogonal", "normal"] }, { verdi: "ingen av delene", ord: ["ingen", "verken", "hverken"] }];
const v = (x, y) => `[${x}, ${y}]`;
const vek = (x, y) => ({ svar: tex(v(x, y)), fasit: { type: "vektor", verdier: [x, y], tekst: v(x, y) } });

const LAG = {
  sum(r) {
    const [a, b, c, d] = [ikkeNull(r, -6, 6), ikkeNull(r, -6, 6), ikkeNull(r, -6, 6), ikkeNull(r, -6, 6)], s = r.tall() < 0.5 ? 1 : -1, T = s > 0 ? "+" : "-";
    return {
      tekst: `Regn ut $${v(a, b)} ${T} ${v(c, d)}$.`, ...vek(a + s * c, b + s * d),
      losning: [s > 0 ? "Legg sammen koordinatene hver for seg." : "Trekk fra koordinatene hver for seg."],
      feil: [
        vektorFeil(a - s * c, b - s * d, s > 0 ? "Trakk fra i stedet for å legge sammen." : "La sammen i stedet for å trekke fra."),
        vektorFeil(a + s * c, b - s * d, "Fortegnsfeil i $y$-koordinaten."),
        vektorFeil(a - s * c, b + s * d, "Fortegnsfeil i $x$-koordinaten."),
      ],
      stemmer: a + s * c - s * c === a && b + s * d - s * d === b,
    };
  },
  skalering(r) {
    const k = r.velg([2, 3, 4, -1, -2, -3]), x = ikkeNull(r, -6, 6), y = ikkeNull(r, -6, 6);
    return {
      tekst: `Regn ut $${k} \\cdot ${v(x, y)}$.`, ...vek(k * x, k * y), losning: ["Gang begge koordinatene med tallet."],
      feil: [
        vektorFeil(k * x, y, "Ganget bare $x$-koordinaten med tallet."),
        vektorFeil(k + x, k + y, "La til tallet i stedet for å gange."),
        vektorFeil(k * x, -k * y, "Fortegnsfeil i $y$-koordinaten."),
      ],
      stemmer: (() => { let [p, q] = [0, 0]; for (let i = 0; i < Math.abs(k); i++) { p += Math.sign(k) * x; q += Math.sign(k) * y; } return p === k * x && q === k * y; })(),
    };
  },
  lengde(r) {
    let [a, b, c] = r.velg([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15]]);
    if (r.tall() < 0.5) [a, b] = [b, a];
    const x = a * r.velg([1, -1]), y = b * r.velg([1, -1]);
    return {
      tekst: `Hva er lengden av vektoren $${v(x, y)}$?`, svar: tex(String(c)), losning: [`$\\sqrt{${a}^2 + ${b}^2} = \\sqrt{${c * c}} = ${c}$`],
      fasit: { type: "tall", verdier: [c], tekst: String(c) },
      feil: [
        tallFeil(a + b, "La sammen koordinatene. Lengden er $\\sqrt{x^2 + y^2}$."),
        tallFeil(c * c, "Glemte kvadratroten."),
        tallFeil(Math.abs(a - b), "Brukte forskjellen mellom koordinatene. Lengden er $\\sqrt{x^2 + y^2}$."),
      ],
      stemmer: x * x + y * y === c * c,
    };
  },
  forhold(r) {
    const riktig = r.velg(["parallelle", "vinkelrette", "ingen av delene"]), a = ikkeNull(r, -5, 5); let b, c, d;
    do b = ikkeNull(r, -5, 5); while (Math.abs(a) === Math.abs(b));
    const k = r.velg([2, 3, -1, -2]);
    if (riktig === "parallelle") [c, d] = [k * a, k * b];
    else if (riktig === "vinkelrette") [c, d] = r.tall() < 0.5 ? [-b, a] : [2 * b, -2 * a];
    else do [c, d] = [ikkeNull(r, -6, 6), ikkeNull(r, -6, 6)]; while (a * d === b * c || a * c + b * d === 0);
    return {
      tekst: `Er $${v(a, b)}$ og $${v(c, d)}$ parallelle, vinkelrette eller ingen av delene?`,
      ...ordvalg(FORHOLD, riktig, {
        parallelle: "Parallelle vektorer er et tall ganger hverandre. Det er de ikke her.",
        vinkelrette: "Vinkelrette vektorer har skalarprodukt $0$. Det har de ikke her.",
        "ingen av delene": riktig === "parallelle" ? `Den andre vektoren er $${k}$ ganger den første.` : "Regn ut skalarproduktet. Det blir $0$.",
      }),
      losning: [riktig === "parallelle" ? `$${v(c, d)} = ${k} \\cdot ${v(a, b)}$` : `Skalarproduktet er $${a * c + b * d}$${riktig === "vinkelrette" ? "." : ", og vektorene er ikke et tall ganger hverandre."}`],
      stemmer: (() => { const vinkel = Math.abs(Math.atan2(a * d - b * c, a * c + b * d)) * 180 / Math.PI, er = Math.min(vinkel, 180 - vinkel) < 1e-6 ? "parallelle" : Math.abs(vinkel - 90) < 1e-6 ? "vinkelrette" : "ingen av delene"; return er === riktig; })(),
    };
  },
};

export default {
  id: "vektorer-i-hodet",
  tittel: "Vektorer i hodet",
  beskrivelse: "Korte spørsmål: summer, et tall ganger en vektor, lengder, og parallelle og vinkelrette vektorer.",
  fag: ["R1"],
  tema: ["vektorer"],
  ressurser: ["vektorer"],
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["sum", "skalering", "lengde", "forhold"] },
  ],
  ...hode(LAG, ["sum", "skalering", "lengde"]),
};
