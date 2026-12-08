// Oppgavetype: alltid, noen ganger eller aldri sant?
// Elevene avgjør om en påstand er sann for alle verdier, for noen eller for ingen, og begrunner svaret.
// Et moteksempel er nok til å vise at en påstand ikke alltid er sann. «Noen ganger» er ikke ferdig
// før eleven har ett eksempel der påstanden er sann, og ett der den er usann.
//
// Hver påstand er en funksjon (r) → { tekst, svar, grunn, sant?, usant?, pred?, dom?, sjekk? }:
//   svar: "Alltid" | "Noen ganger" | "Aldri"
//   grunn: hvorfor (for alltid og aldri), sant/usant: eksempler (for noen ganger)
//   pred(x): påstanden for et tall x, og dom: verdiene x kan ha. kontroller() prøver mange x
//   og sjekker at svaret stemmer. sjekk: { sant: () => bool, usant: () => bool } for påstander uten x.
// Påstander med tall i får nye tall hver gang. Svaret regnes ut av koden, ikke skrevet inn for hånd.

import { pm, koef, texBrok } from "./hjelp.js";

const ALLTID = "Alltid", NOEN = "Noen ganger", ALDRI = "Aldri";
const ikkeNull = (r, a, b) => { let t; do t = r.heltall(a, b); while (t === 0); return t; };
/** Reelle tall å prøve: fra −20 til 20 med steg 0,25, og noen brøker. */
const REELLE = [...Array.from({ length: 161 }, (_, i) => -20 + i / 4), 1 / 3, -1 / 3, 0.1, -0.1, 0.01];
const POSITIVE = REELLE.filter((x) => x > 0);

const PASTANDER = {
  algebra: [
    (r) => { const k = r.heltall(1, 6); return { tekst: `(x + ${k})^2 = x^2 + ${k * k}`, svar: NOEN, sant: `$x = 0$: begge sidene er $${k * k}$.`, usant: `$x = 1$: venstre side er $${(1 + k) ** 2}$, høyre side er $${1 + k * k}$.`, pred: (x) => Math.abs((x + k) ** 2 - (x * x + k * k)) < 1e-9 }; },
    (r) => { const k = ikkeNull(r, -6, 6); return k > 0
      ? { tekst: `x + ${k} > x`, svar: ALLTID, grunn: `Når vi legger til et positivt tall, blir tallet større.`, pred: (x) => x + k > x }
      : { tekst: `x - ${-k} > x`, svar: ALDRI, grunn: `Når vi trekker fra et positivt tall, blir tallet mindre.`, pred: (x) => x + k > x }; },
    (r) => { const k = r.velg([2, 3, 4, 5]); return { tekst: `${k}x > x`, svar: NOEN, sant: `$x = 1$: $${k} > 1$.`, usant: `$x = -1$: $${-k} < -1$. For negative tall blir ${k} ganger tallet mindre.`, pred: (x) => k * x > x }; },
    () => ({ tekst: "\\sqrt{x^2} = x", svar: NOEN, sant: "$x = 3$: $\\sqrt{9} = 3$.", usant: "$x = -3$: $\\sqrt{9} = 3$, ikke $-3$.", pred: (x) => Math.abs(Math.sqrt(x * x) - x) < 1e-9 }),
    () => ({ tekst: "x^2 \\geq x", svar: NOEN, sant: "$x = 2$: $4 \\geq 2$.", usant: "$x = \\tfrac{1}{2}$: $\\tfrac{1}{4} < \\tfrac{1}{2}$.", pred: (x) => x * x >= x }),
    (r) => { const p = r.heltall(1, 6); return r.tall() < 0.5
      ? { tekst: `x^2 + ${p * p} \\geq ${2 * p}x`, svar: ALLTID, grunn: `$x^2 - ${2 * p}x + ${p * p} = (x - ${p})^2$, og et kvadrat er aldri negativt.`, pred: (x) => x * x + p * p >= 2 * p * x - 1e-9 }
      : { tekst: `x^2 + ${p * p} > ${2 * p}x`, svar: NOEN, sant: "$x = 0$: $" + (p * p) + " > 0$.", usant: `$x = ${p}$: begge sidene er $${2 * p * p}$.`, pred: (x) => x * x + p * p > 2 * p * x + 1e-9 }; },
    (r) => { const k = r.heltall(2, 5); return { tekst: `\\dfrac{x + ${k}}{${k}} = x + 1`, svar: NOEN, sant: `$x = 0$: begge sidene er $1$.`, usant: `$x = ${k}$: venstre side er $2$, høyre side er $${k + 1}$.`, pred: (x) => Math.abs((x + k) / k - (x + 1)) < 1e-9 }; },
    (r) => { const k = r.heltall(1, 5); return { tekst: `-x^2 - ${k} < 0`, svar: ALLTID, grunn: `$x^2 \\geq 0$, så $-x^2 \\leq 0$, og $-x^2 - ${k} \\leq ${-k} < 0$.`, pred: (x) => -x * x - k < 0 }; },
    (r) => { const k = r.heltall(2, 6); return { tekst: `${k}(x + 1) = ${k}x + 1`, svar: ALDRI, grunn: `$${k}(x + 1) = ${k}x + ${k}$, og $${k}x + ${k} \\neq ${k}x + 1$ for alle $x$.`, pred: (x) => Math.abs(k * (x + 1) - (k * x + 1)) < 1e-9 }; },
    () => ({ tekst: "a^m \\cdot a^n = a^{m \\cdot n} \\text{ for } a > 1 \\text{ og hele tall } m \\text{ og } n", svar: NOEN, sant: "$m = n = 2$: begge sidene er $a^4$.", usant: "$m = 1$ og $n = 3$: $a^4 \\neq a^3$.", sjekk: { sant: () => 2 + 2 === 2 * 2, usant: () => 1 + 3 === 1 * 3 } }),
  ],
  funksjoner: [
    (r) => { const k = ikkeNull(r, -6, 6); return k > 0
      ? { tekst: `x^2 + ${k} > 0`, svar: ALLTID, grunn: `$x^2 \\geq 0$, så $x^2 + ${k} \\geq ${k} > 0$.`, pred: (x) => x * x + k > 0 }
      : { tekst: `x^2 - ${-k} > 0`, svar: NOEN, sant: `$x = ${-k}$: $${k * k + k} > 0$.`, usant: `$x = 0$: $${k} < 0$.`, pred: (x) => x * x + k > 0 }; },
    (r) => { const p = r.heltall(-4, 4), q = ikkeNull(r, -5, 5), fx = `(x${pm(-p)})^2`; return q < 0
      ? { tekst: `-${fx} - ${-q} > 0`, svar: ALDRI, grunn: `$-${fx} \\leq 0$, så uttrykket er alltid mindre enn eller lik $${q}$.`, pred: (x) => -((x - p) ** 2) + q > 0 }
      : { tekst: `-${fx} + ${q} > 0`, svar: NOEN, sant: `$x = ${p}$: uttrykket er $${q} > 0$.`, usant: `$x = ${p + q + 1}$: uttrykket er $${-((q + 1) ** 2) + q} < 0$.`, pred: (x) => -((x - p) ** 2) + q > 0 }; },
    () => ({ tekst: "\\text{En andregradsfunksjon } f(x) = ax^2 + bx + c \\text{ der } a \\text{ og } c \\text{ har ulikt fortegn, har to nullpunkter.}", svar: ALLTID, grunn: "Når $a$ og $c$ har ulikt fortegn, er $ac < 0$, så $D = b^2 - 4ac > 0$.", sjekk: { sant: () => [[1, 0, -1], [-2, 5, 3], [3, -1, -7]].every(([a, b, c]) => b * b - 4 * a * c > 0) } }),
    () => ({ tekst: "\\text{En andregradsfunksjon } f(x) = ax^2 + bx + c \\text{ der } a \\text{ og } c \\text{ har likt fortegn, har to nullpunkter.}", svar: NOEN, sant: "$f(x) = x^2 + 5x + 4$ har nullpunktene $-4$ og $-1$.", usant: "$f(x) = x^2 + 1$ har ingen nullpunkter.", sjekk: { sant: () => 25 - 16 > 0, usant: () => 0 - 4 > 0 } }),
    () => ({ tekst: "\\text{En lineær funksjon } f(x) = ax + b \\text{ med } a \\neq 0 \\text{ har nøyaktig ett nullpunkt.}", svar: ALLTID, grunn: "$ax + b = 0$ gir $x = -\\dfrac{b}{a}$, som er ett tall." }),
    () => ({ tekst: "\\text{Grafen til en andregradsfunksjon skjærer } x\\text{-aksen.}", svar: NOEN, sant: "$f(x) = x^2 - 1$ skjærer $x$-aksen i $-1$ og $1$.", usant: "$f(x) = x^2 + 1$ ligger over $x$-aksen.", sjekk: { sant: () => 1 - 1 === 0, usant: () => [...REELLE].some((x) => x * x + 1 === 0) } }),
    () => ({ tekst: "\\text{Grafen til en andregradsfunksjon skjærer } y\\text{-aksen.}", svar: ALLTID, grunn: "Funksjonen er definert for $x = 0$, og grafen skjærer $y$-aksen i $(0, c)$." }),
    (r) => { const a = r.velg([2, 3, 5, 10, 100]), b = r.velg([2, 3, "0{,}5", "1{,}5"]); return { tekst: `f(x) = ${a} \\cdot ${b}^x \\text{ har et nullpunkt.}`, svar: ALDRI, grunn: `$${b}^x > 0$ for alle $x$, så $${a} \\cdot ${b}^x > 0$.`, pred: (x) => a * Number(String(b).replace("{,}", ".")) ** x === 0 }; },
    () => ({ tekst: "\\text{Grafene til to ulike lineære funksjoner skjærer hverandre.}", svar: NOEN, sant: "$y = x$ og $y = 2x$ skjærer hverandre i origo.", usant: "$y = x$ og $y = x + 1$ er parallelle.", sjekk: { sant: () => 0 === 2 * 0, usant: () => REELLE.some((x) => x === x + 1) } }),
  ],
  derivasjon: [
    () => ({ tekst: "\\text{Hvis } f'(a) = 0, \\text{ har } f \\text{ et topp- eller bunnpunkt i } x = a.", svar: NOEN, sant: "$f(x) = x^2$ har $f'(0) = 0$ og bunnpunkt i $x = 0$.", usant: "$f(x) = x^3$ har $f'(0) = 0$, men vokser på begge sider av $x = 0$.", sjekk: { sant: () => 0.01 ** 2 > 0 && (-0.01) ** 2 > 0, usant: () => (-0.01) ** 3 > 0 } }),
    () => ({ tekst: "\\text{En tredjegradsfunksjon har et toppunkt.}", svar: NOEN, sant: "$f(x) = x^3 - 3x$ har toppunkt i $x = -1$.", usant: "$f(x) = x^3$ vokser overalt.", sjekk: { sant: () => (-1) ** 3 - 3 * -1 > (-1.1) ** 3 - 3 * -1.1 && (-1) ** 3 - 3 * -1 > (-0.9) ** 3 - 3 * -0.9, usant: () => REELLE.some((x) => 3 * x * x < 0) } }),
    () => ({ tekst: "\\text{En andregradsfunksjon har enten et toppunkt eller et bunnpunkt.}", svar: ALLTID, grunn: "$f'(x) = 2ax + b$ skifter fortegn i $x = -\\dfrac{b}{2a}$. Er $a > 0$, er det et bunnpunkt, og er $a < 0$, er det et toppunkt." }),
    () => ({ tekst: "\\text{Den deriverte av en andregradsfunksjon er en lineær funksjon.}", svar: ALLTID, grunn: "$(ax^2 + bx + c)' = 2ax + b$, og $2a \\neq 0$." }),
    () => ({ tekst: "\\text{Hvis } f(x) > 0 \\text{ for alle } x, \\text{ er } f'(x) > 0 \\text{ for alle } x.", svar: NOEN, sant: "$f(x) = e^x$: både $f$ og $f'$ er positive.", usant: "$f(x) = x^2 + 1$ er positiv, men $f'(-1) = -2$.", sjekk: { sant: () => Math.exp(-5) > 0, usant: () => 2 * -1 > 0 } }),
    (r) => { const a = r.velg([1, 2, 3, -1, -2]); return { tekst: `\\text{Tangenten til } f(x) = ${koef(a)}x^2 \\text{ i } x = t \\text{ går gjennom origo.}`, svar: NOEN, sant: "$t = 0$: tangenten er $y = 0$.", usant: `$t = 1$: tangenten er $y = ${koef(2 * a)}x${pm(-a)}$, som ikke går gjennom origo.`, pred: (t) => Math.abs(-a * t * t) < 1e-9 }; },
    (r) => { const k = ikkeNull(r, -9, 9); return { tekst: `\\text{Den deriverte av } f(x) = x^2${pm(k)} \\text{ er } f'(x) = 2x.`, svar: ALLTID, grunn: "Konstantleddet forsvinner når vi deriverer." }; },
    () => ({ tekst: "\\text{En funksjon og den deriverte har de samme nullpunktene.}", svar: NOEN, sant: "$f(x) = x^2$: både $f$ og $f'$ er null bare i $x = 0$.", usant: "$f(x) = x^2 - 1$ har nullpunktene $\\pm 1$, men $f'(x) = 2x$ har nullpunktet $0$.", sjekk: { sant: () => 0 ** 2 === 0 && 2 * 0 === 0, usant: () => 2 * 1 === 0 } }),
  ],
  trigonometri: [
    () => ({ tekst: "\\sin v = \\cos v \\text{ for } 0^\\circ < v < 90^\\circ", svar: NOEN, sant: "$v = 45^\\circ$: begge er $\\tfrac{\\sqrt{2}}{2}$.", usant: "$v = 30^\\circ$: $\\sin 30^\\circ = \\tfrac{1}{2}$ og $\\cos 30^\\circ = \\tfrac{\\sqrt{3}}{2}$.", pred: (v) => Math.abs(Math.sin(v * Math.PI / 180) - Math.cos(v * Math.PI / 180)) < 1e-9, dom: [5, 10, 20, 30, 45, 60, 75, 89] }),
    () => ({ tekst: "\\sin^2 v + \\cos^2 v = 1", svar: ALLTID, grunn: "Det er Pytagoras: i en rettvinklet trekant med hypotenus 1 er katetene $\\sin v$ og $\\cos v$.", pred: (v) => Math.abs(Math.sin(v) ** 2 + Math.cos(v) ** 2 - 1) < 1e-9 }),
    () => ({ tekst: "\\sin v + \\cos v = 1 \\text{ for } 0^\\circ < v < 90^\\circ", svar: ALDRI, grunn: "$(\\sin v + \\cos v)^2 = 1 + 2 \\sin v \\cos v > 1$ når begge er positive, så summen er større enn 1.", pred: (v) => Math.abs(Math.sin(v * Math.PI / 180) + Math.cos(v * Math.PI / 180) - 1) < 1e-9, dom: [1, 10, 30, 45, 60, 80, 89] }),
    () => ({ tekst: "\\sin v > 1", svar: ALDRI, grunn: "Sinus er motstående katet delt på hypotenusen, og hypotenusen er den lengste siden. Sinus er aldri større enn 1.", pred: (v) => Math.sin(v) > 1 }),
    () => ({ tekst: "\\text{I en rettvinklet trekant er hypotenusen den lengste siden.}", svar: ALLTID, grunn: "$c^2 = a^2 + b^2$, så $c^2 > a^2$ og $c^2 > b^2$." }),
    () => ({ tekst: "\\sin 2v = 2 \\sin v", svar: NOEN, sant: "$v = 0^\\circ$: begge sidene er $0$.", usant: "$v = 30^\\circ$: $\\sin 60^\\circ \\approx 0{,}87$, men $2 \\sin 30^\\circ = 1$.", pred: (v) => Math.abs(Math.sin(2 * v * Math.PI / 180) - 2 * Math.sin(v * Math.PI / 180)) < 1e-9, dom: [0, 30, 45, 60, 90, 120, 180] }),
    () => ({ tekst: "\\text{En trekant kan ha to stumpe vinkler.}", svar: ALDRI, grunn: "To stumpe vinkler er til sammen mer enn $180^\\circ$, men alle tre vinklene i en trekant er til sammen $180^\\circ$." }),
  ],
  logaritmer: [
    () => ({ tekst: "\\lg(a + b) = \\lg a + \\lg b \\text{ for } a, b > 0", svar: NOEN, sant: "$a = b = 2$: $\\lg 4 = \\lg 2 + \\lg 2$.", usant: "$a = b = 1$: $\\lg 2 \\neq 0$.", sjekk: { sant: () => Math.abs(Math.log10(4) - 2 * Math.log10(2)) < 1e-12, usant: () => Math.abs(Math.log10(2) - 0) < 1e-12 } }),
    () => ({ tekst: "\\lg(a \\cdot b) = \\lg a + \\lg b \\text{ for } a, b > 0", svar: ALLTID, grunn: "Det er en regneregel: $10^{\\lg a} \\cdot 10^{\\lg b} = 10^{\\lg a + \\lg b}$.", pred: (x) => Math.abs(Math.log10(x * 7) - Math.log10(x) - Math.log10(7)) < 1e-9, dom: POSITIVE }),
    () => ({ tekst: "\\ln x < x \\text{ for } x > 0", svar: ALLTID, grunn: "Grafen til $\\ln x$ ligger under linja $y = x - 1$, som ligger under $y = x$.", pred: (x) => Math.log(x) < x, dom: POSITIVE }),
    () => ({ tekst: "\\lg x < 0 \\text{ for } x > 0", svar: NOEN, sant: "$x = 0{,}1$: $\\lg 0{,}1 = -1$.", usant: "$x = 10$: $\\lg 10 = 1$.", pred: (x) => Math.log10(x) < 0, dom: POSITIVE }),
    () => ({ tekst: "e^x > 0", svar: ALLTID, grunn: "En potens med positivt grunntall er alltid positiv.", pred: (x) => Math.exp(x) > 0 }),
    (r) => { const k = r.heltall(2, 5); return { tekst: `\\lg(x^{${k}}) = ${k} \\lg x \\text{ for } x > 0`, svar: ALLTID, grunn: "Det er regneregelen $\\lg a^n = n \\lg a$.", pred: (x) => Math.abs(Math.log10(x ** k) - k * Math.log10(x)) < 1e-9, dom: POSITIVE }; },
    () => ({ tekst: "\\ln x = \\lg x \\text{ for } x > 0", svar: NOEN, sant: "$x = 1$: begge er $0$.", usant: "$x = 10$: $\\lg 10 = 1$, men $\\ln 10 \\approx 2{,}3$.", pred: (x) => Math.abs(Math.log(x) - Math.log10(x)) < 1e-9, dom: POSITIVE }),
  ],
  vektorer: [
    () => ({ tekst: "|\\overrightarrow{u} + \\overrightarrow{v}| = |\\overrightarrow{u}| + |\\overrightarrow{v}|", svar: NOEN, sant: "$\\overrightarrow{u} = \\overrightarrow{v} = [1, 0]$: begge sidene er $2$.", usant: "$\\overrightarrow{u} = [1, 0]$ og $\\overrightarrow{v} = [0, 1]$: $\\sqrt{2} \\neq 2$.", sjekk: { sant: () => Math.hypot(2, 0) === 2, usant: () => Math.abs(Math.hypot(1, 1) - 2) < 1e-12 } }),
    () => ({ tekst: "|\\overrightarrow{u} + \\overrightarrow{v}| \\leq |\\overrightarrow{u}| + |\\overrightarrow{v}|", svar: ALLTID, grunn: "Veien rett fram er aldri lengre enn en omvei. Det er trekantulikheten." }),
    () => ({ tekst: "\\overrightarrow{u} \\cdot \\overrightarrow{u} \\geq 0", svar: ALLTID, grunn: "$\\overrightarrow{u} \\cdot \\overrightarrow{u} = x^2 + y^2 = |\\overrightarrow{u}|^2$, som aldri er negativt." }),
    () => ({ tekst: "\\text{Hvis } \\overrightarrow{u} \\cdot \\overrightarrow{v} = 0, \\text{ er en av vektorene nullvektoren.}", svar: NOEN, sant: "$\\overrightarrow{u} = [0, 0]$ gir skalarprodukt $0$.", usant: "$[1, 0] \\cdot [0, 1] = 0$, og ingen av dem er nullvektoren. De står vinkelrett på hverandre.", sjekk: { sant: () => 0 * 3 + 0 * 4 === 0, usant: () => 1 * 0 + 0 * 1 !== 0 } }),
    () => ({ tekst: "\\overrightarrow{u} \\cdot \\overrightarrow{v} > |\\overrightarrow{u}| \\cdot |\\overrightarrow{v}|", svar: ALDRI, grunn: "$\\overrightarrow{u} \\cdot \\overrightarrow{v} = |\\overrightarrow{u}||\\overrightarrow{v}| \\cos \\alpha$, og $\\cos \\alpha \\leq 1$." }),
    (r) => { const a = ikkeNull(r, -5, 5), c = ikkeNull(r, -5, 5), d = ikkeNull(r, -5, 5); const t = (-a * c) / d; return { tekst: `[${a}, t] \\text{ og } [${c}, ${d}] \\text{ står vinkelrett på hverandre.}`, svar: NOEN, sant: `$t = ${texBrok(-a * c, d)}$: skalarproduktet er $0$.`, usant: `$t = 0$: skalarproduktet er $${a * c}$.`, pred: (x) => Math.abs(a * c + x * d) < 1e-9, dom: [...REELLE, t] }; },
  ],
};

const VARIANTER = [
  { verdi: "algebra", tekst: "Algebra" },
  { verdi: "funksjoner", tekst: "Funksjoner" },
  { verdi: "derivasjon", tekst: "Derivasjon" },
  { verdi: "trigonometri", tekst: "Trigonometri", fag: ["1T"] },
  { verdi: "logaritmer", tekst: "Logaritmer", fag: ["R1"] },
  { verdi: "vektorer", tekst: "Vektorer", fag: ["R1"] },
];

export function lagOppgave(variant, r) {
  const liste = PASTANDER[variant];
  const i = r.heltall(0, liste.length - 1);
  return { variant, nr: i, ...liste[i](r) };
}

/**
 * Påstander i ord står i \\text{…} i datene. Formler bryter ikke linjen, så de gjøres om til vanlig tekst
 * med formlene i $…$. Gir null for påstander som bare er en formel.
 */
export function somTekst(t) {
  if (!t.includes("\\text{")) return null;
  let ut = "", i = 0;
  while (i < t.length) {
    const j = t.indexOf("\\text{", i);
    const formel = (j < 0 ? t.slice(i) : t.slice(i, j)).trim();
    // Komma og punktum etter en formel står utenfor den
    const m = formel.match(/^(.*?)([.,]?)$/);
    if (m[1]) ut += ` $${m[1]}$${m[2]} `;
    if (j < 0) break;
    let d = 1, k = j + 6;
    while (d) { if (t[k] === "{") d++; else if (t[k] === "}") d--; k++; }
    ut += t.slice(j + 6, k - 1);
    i = k;
  }
  return ut.replace(/\s+/g, " ").replace(/\$ ([-.,])/g, "$$$1").trim();
}

/** Begrunnelsen: eksempler for «noen ganger», ellers grunnen. */
const begrunnelse = (o) => (o.svar === NOEN ? [`Sant for ${o.sant}`, `Ikke sant for ${o.usant}`] : [o.grunn]);

export default {
  id: "alltid-noen-ganger-aldri",
  tittel: "Alltid, noen ganger eller aldri?",
  beskrivelse: "Påstander som elevene avgjør om er alltid, noen ganger eller aldri sanne, og begrunner med eksempler og moteksempler.",
  fag: ["1T", "R1"],
  tema: ["algebra", "funksjoner", "derivasjon"],
  ressurser: ["alltid-noen-ganger-aldri", "alltid-noen-ganger-aldri-derivasjon"],
  // Svaret er ett av tre ord, så typen passer ikke i spill som trenger ulike svar (tarsia, loop og lignende)
  apen: true,
  samles: true,
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Tema", valg: VARIANTER, standard: ["algebra", "funksjoner"] },
  ],
  lag(r, innst) {
    const o = lagOppgave(r.velg(innst.varianter), r);
    const instruks = "Er påstanden alltid, noen ganger eller aldri sann? Begrunn svaret.";
    const ord = somTekst(o.tekst);
    // Kort eksempel i svaret når eksemplene begynner med en verdi («$x = 0$: …»)
    const verdi = (t) => (/^\$[^$]+\$:/.test(t) ? t.split(":")[0] : null);
    const eks = o.svar === NOEN && verdi(o.sant) && verdi(o.usant) ? ` Sant for ${verdi(o.sant)}, men ikke for ${verdi(o.usant)}.` : "";
    return {
      instruks, kort: ord || `$${o.tekst}$`,
      tekst: `${instruks}\n${ord || `$$${o.tekst}$$`}`,
      svar: `${o.svar}.${o.svar === NOEN ? eks : ` ${o.grunn}`}`,
      kortSvar: o.svar,
      losning: [`${o.svar}.`, ...begrunnelse(o)],
      plass: 2,
      data: o,
    };
  },
  /** Typiske feil: de to andre svarene, med forklaringen eleven trenger. */
  feil({ data: o }) {
    const legg = (svar, hva, steg) => ({ svar, hva, steg: [...steg, `${svar}.`], nokkel: "s:" + svar });
    if (o.svar === NOEN) return [
      legg(ALLTID, `Prøvde bare tilfeller der påstanden stemmer. Ett moteksempel er nok til at den ikke alltid er sann: ${o.usant}`, [`Prøver ${o.sant}`, "Det stemmer, så påstanden er alltid sann."]),
      legg(ALDRI, `Fant et moteksempel, men påstanden stemmer i noen tilfeller: ${o.sant}`, [`Prøver ${o.usant}`, "Det stemmer ikke, så påstanden er aldri sann."]),
    ];
    if (o.svar === ALLTID) return [
      legg(NOEN, `Det finnes ikke noe moteksempel. ${o.grunn}`, ["Det er sikkert et tilfelle der det ikke stemmer."]),
      legg(ALDRI, `Påstanden stemmer for alle verdier. ${o.grunn}`, ["Det ser feil ut."]),
    ];
    return [
      legg(NOEN, `Det finnes ingen tilfeller der påstanden stemmer. ${o.grunn}`, ["Det stemmer sikkert for noen verdier."]),
      legg(ALLTID, `Påstanden stemmer aldri. ${o.grunn}`, ["Det ser riktig ut."]),
    ];
  },
  kontroller({ data: o }) {
    const feil = [];
    if (![ALLTID, NOEN, ALDRI].includes(o.svar)) return ["ukjent svar"];
    if (o.svar === NOEN && (!o.sant || !o.usant)) feil.push(`mangler eksempler: ${o.tekst}`);
    if (o.svar !== NOEN && !o.grunn) feil.push(`mangler begrunnelse: ${o.tekst}`);
    // Prøv mange verdier, og sjekk at svaret stemmer
    if (o.pred) {
      const dom = o.dom || REELLE;
      const sanne = dom.filter((x) => o.pred(x)).length;
      const ventet = sanne === dom.length ? ALLTID : sanne === 0 ? ALDRI : NOEN;
      if (ventet !== o.svar) feil.push(`«${o.tekst}» er ${ventet.toLowerCase()} sann, ikke ${o.svar.toLowerCase()} (${sanne} av ${dom.length})`);
    }
    if (o.sjekk) {
      if (o.sjekk.sant && !o.sjekk.sant()) feil.push(`eksempelet der påstanden er sann, stemmer ikke: ${o.tekst}`);
      if (o.sjekk.usant && o.sjekk.usant()) feil.push(`moteksempelet stemmer ikke: ${o.tekst}`);
    }
    return feil;
  },
};

/** Alle påstandene, for testene. */
export { PASTANDER };
