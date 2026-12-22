// Oppgavetype: formler fra en situasjon (1T, kompetansemål 3, 7 og 8).
// Sett opp en lineær eller eksponentiell formel fra en tekst, bruk en lineær modell, og tolk vekstfaktoren i en eksponentiell modell.

import { tex, texDes, nokkelTall, nokkelUttrykk } from "./hjelp.js";

const VARIANTER = [
  { verdi: "lineaer", tekst: "Sett opp en lineær formel" },
  { verdi: "bruk", tekst: "Bruk en lineær modell" },
  { verdi: "eksponentiell", tekst: "Sett opp en eksponentiell formel" },
  { verdi: "tolk", tekst: "Tolk vekstfaktoren" },
];

const LINEAER = [
  { tekst: (F, p) => `En taxi koster ${F} kr i startpris og ${p} kr per kilometer.`, navn: "P", var: "x", enhet: "kilometer", en: "kilometer", hva: "prisen", F: [49, 59, 69, 99], p: [12, 15, 18, 20], x: [3, 5, 8, 12, 15, 20, 25] },
  { tekst: (F, p) => `Et mobilabonnement koster ${F} kr i måneden og ${p} kr per GB data.`, navn: "P", var: "x", enhet: "GB", en: "GB", hva: "prisen per måned", F: [99, 149, 199, 249], p: [5, 8, 10, 15, 20], x: [3, 5, 8, 10, 12, 20] },
  { tekst: (F, p) => `Strøm koster et fastledd på ${F} kr i måneden og ${p} kr per kilowattime.`, navn: "K", var: "x", enhet: "kilowattimer", en: "kilowattime", hva: "kostnaden per måned", F: [39, 49, 59, 99], p: [2, 3], x: [150, 200, 300, 450, 500, 600] },
];
const EKSP = [
  { tekst: (N, p) => `En by har ${N} innbyggere. Innbyggertallet øker med ${p} % per år.`, navn: "N", hva: "innbyggertallet", opp: true, N: [5000, 10000, 20000, 50000, 200000], p: [2, 3, 4, 5] },
  { tekst: (N, p) => `Et sparebeløp på ${N} kr får ${p} % rente per år.`, navn: "B", hva: "beløpet", opp: true, N: [1000, 2000, 5000, 10000, 20000, 50000], p: [2, 3, 4, 5] },
  { tekst: (N, p) => `En bil koster ${N} kr. Verdien synker med ${p} % per år.`, navn: "V", hva: "verdien", opp: false, N: [200000, 250000, 300000, 400000], p: [8, 10, 12, 15, 20] },
];

export function lagOppgave(variant, r) {
  const o = { variant };
  if (variant === "lineaer" || variant === "bruk") {
    o.k = r.heltall(0, LINEAER.length - 1);
    // Hver situasjon har sine egne tall, så prisene er realistiske
    const s = LINEAER[o.k];
    o.F = r.velg(s.F); o.p = r.velg(s.p); o.x = r.velg(s.x);
    o.verdi = o.F + o.p * o.x;
    return o;
  }
  o.k = r.heltall(0, EKSP.length - 1);
  o.N = r.velg(EKSP[o.k].N); o.p = r.velg(EKSP[o.k].p);
  o.vf = EKSP[o.k].opp ? 1 + o.p / 100 : 1 - o.p / 100;
  return o;
}

export function tekster(o) {
  if (o.variant === "lineaer" || o.variant === "bruk") {
    const s = LINEAER[o.k];
    if (o.variant === "lineaer") return {
      tekst: `${s.tekst(o.F, o.p)} Sett opp en formel for ${s.hva} $${s.navn}(x)$ når $x$ er antall ${s.enhet}.`,
      svar: tex(`${s.navn}(x) = ${o.p}x + ${o.F}`),
      losning: [`Det faste beløpet $${o.F}$ kr betales uansett. For hver ${s.en} kommer $${o.p}$ kr i tillegg.`, tex(`${s.navn}(x) = ${o.p}x + ${o.F}`)], plass: 2,
    };
    return {
      tekst: `${s.tekst(o.F, o.p)} ${s.hva[0].toUpperCase() + s.hva.slice(1)} ble ${o.verdi} kr. Hvor mange ${s.enhet} ble det?`,
      svar: `$${o.x}$ ${s.enhet}`,
      losning: [tex(`${o.p}x + ${o.F} = ${o.verdi}`), tex(`${o.p}x = ${o.verdi - o.F}`), tex(`x = ${o.x}`)], plass: 2,
    };
  }
  const s = EKSP[o.k], vf = texDes(o.vf, 2);
  if (o.variant === "eksponentiell") return {
    tekst: `${s.tekst(o.N, o.p)} Sett opp en formel for ${s.hva} $${s.navn}(t)$ etter $t$ år.`,
    svar: tex(`${s.navn}(t) = ${o.N} \\cdot ${vf}^t`),
    losning: [`${s.opp ? "Økning" : "Nedgang"} med $${o.p}\\,\\%$ gir vekstfaktoren $1 ${s.opp ? "+" : "-"} \\frac{${o.p}}{100} = ${vf}$.`, tex(`${s.navn}(t) = ${o.N} \\cdot ${vf}^t`)], plass: 2,
  };
  return {
    tekst: `${s.hva[0].toUpperCase() + s.hva.slice(1)} etter $t$ år er $${s.navn}(t) = ${o.N} \\cdot ${vf}^t$. Hvor mange prosent ${s.opp ? "øker" : "synker"} ${s.hva} med per år?`,
    svar: `$${o.p}\\,\\%$`,
    losning: [`Vekstfaktoren er $${vf}$.`, `$${vf} = 1 ${s.opp ? "+" : "-"} ${texDes(o.p / 100, 2)}$, så ${s.hva} ${s.opp ? "øker" : "synker"} med $${o.p}\\,\\%$ per år.`], plass: 2,
  };
}

export default {
  id: "formler-fra-tekst",
  tittel: "Formler fra en situasjon",
  beskrivelse: "Sett opp lineære og eksponentielle formler fra en tekst, bruk dem, og tolk tallene i formelen.",
  fag: ["1T"],
  tema: ["funksjoner", "vekst"],
  ressurser: ["lineaer-funksjon", "vekst"],
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["lineaer", "bruk", "eksponentiell", "tolk"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    return { ...tekster(o), data: o };
  },
  fasit({ data: o }) {
    if (o.variant === "lineaer") return { type: "uttrykk", f: (v) => o.p * v.x + o.F, tekst: `${o.p}x + ${o.F}` };
    if (o.variant === "bruk") return { type: "tall", verdier: [o.x], tekst: String(o.x) };
    if (o.variant === "eksponentiell") return { type: "uttrykk", f: (v) => o.N * o.vf ** v.t, variabler: ["t"], tekst: `${o.N} * ${o.vf}^t` };
    return { type: "tall", verdier: [o.p], tekst: String(o.p) };
  },
  /** Typiske feil, til flervalg og «finn feilen»: { svar, hva, steg, nokkel }. */
  feil({ data: o }) {
    const ut = [];
    if (o.variant === "lineaer") {
      const s = LINEAER[o.k], u = (f, t, hva) => ut.push({ svar: tex(`${s.navn}(x) = ${t}`), hva, steg: [tex(`${s.navn}(x) = ${t}`)], nokkel: nokkelUttrykk(f) });
      u((x) => o.F * x + o.p, `${o.F}x + ${o.p}`, `Byttet tallene. Det som betales per ${s.enhet === "GB" ? "GB" : "enhet"}, skal ganges med $x$.`);
      u((x) => o.p * x, `${o.p}x`, "Glemte det faste beløpet. Det betales selv om $x = 0$.");
      u((x) => (o.p + o.F) * x, `${o.p + o.F}x`, "La sammen tallene. Bare det som betales per enhet, skal ganges med $x$.");
    } else if (o.variant === "bruk") {
      const t = (v, s, hva, steg) => { if (Number.isFinite(v) && v !== o.x) ut.push({ svar: `$${s}$ ${LINEAER[o.k].enhet}`, hva, steg: steg.map(tex), nokkel: nokkelTall([Math.round(v * 1e6) / 1e6]) }); };
      t(o.verdi / o.p, texDes(o.verdi / o.p, 2), "Glemte å trekke fra det faste beløpet først.", [`${o.p}x = ${o.verdi}`]);
      t((o.verdi + o.F) / o.p, texDes((o.verdi + o.F) / o.p, 2), "Fortegnsfeil. Det faste beløpet trekkes fra.", [`${o.p}x = ${o.verdi} + ${o.F}`]);
      t(o.F + o.p * o.verdi, String(o.F + o.p * o.verdi), "Satte prisen inn som $x$. Her er prisen kjent, og $x$ skal finnes.", [`${o.p} \\cdot ${o.verdi} + ${o.F}`]);
    } else if (o.variant === "eksponentiell") {
      const s = EKSP[o.k], u = (f, t, hva) => ut.push({ svar: tex(`${s.navn}(t) = ${t}`), hva, steg: [tex(`${s.navn}(t) = ${t}`)], nokkel: nokkelUttrykk(f) });
      u((t) => o.N * o.p ** t, `${o.N} \\cdot ${o.p}^t`, `Brukte prosenten som vekstfaktor. $${o.p}\\,\\%$ er $${texDes(o.p / 100, 2)}$, så vekstfaktoren er $${texDes(o.vf, 2)}$.`);
      u((t) => o.N * (o.p / 100) ** t, `${o.N} \\cdot ${texDes(o.p / 100, 2)}^t`, `Glemte å legge til ${s.opp ? "eller trekke fra " : ""}1. Vekstfaktoren er $1 ${s.opp ? "+" : "-"} ${texDes(o.p / 100, 2)}$.`);
      u((t) => o.N + (s.opp ? 1 : -1) * o.N * o.p / 100 * t, `${o.N} ${s.opp ? "+" : "-"} ${o.N * o.p / 100}t`, "Laget en lineær modell. Prosentvis vekst gir en eksponentiell modell, med vekstfaktoren opphøyd i $t$.");
    } else {
      const t = (v, hva, steg) => { if (v !== o.p) ut.push({ svar: `$${texDes(v, 2)}\\,\\%$`, hva, steg: steg.map(tex), nokkel: nokkelTall([Math.round(v * 1e6) / 1e6]) }); };
      t(o.vf * 100, "Tolket vekstfaktoren som prosenten. Endringen er forskjellen fra 1.", [`${texDes(o.vf, 2)} = ${texDes(o.vf * 100, 0)}\\,\\%`]);
      t(o.p / 100, "Svarte med desimaltallet. Gang med 100 for å få prosent.", [`1 - ${texDes(o.vf, 2)} = ${texDes(o.p / 100, 2)}`]);
    }
    return ut;
  },
  kontroller({ data: o }) {
    const feil = [];
    if ((o.variant === "lineaer" || o.variant === "bruk") && o.p * o.x + o.F !== o.verdi) feil.push("verdien stemmer ikke");
    if ((o.variant === "eksponentiell" || o.variant === "tolk") && Math.abs(Math.abs(o.vf - 1) * 100 - o.p) > 1e-9) feil.push("vekstfaktoren stemmer ikke");
    return feil;
  },
};
