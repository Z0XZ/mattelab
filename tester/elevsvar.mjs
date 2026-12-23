// Svar slik elever faktisk skriver dem, per svartype. Brukes av tester/test.mjs (del 23).
// Legg til en linje når en elev får galt på et riktig svar, eller riktig på et galt svar.
//   { navn, fasit, riktig: [svar som skal godtas], galt: [svar som skal gi feil], uleselig?: [svar som skal be eleven skrive om] }

const tall = (verdier, mer = {}) => ({ type: "tall", verdier, ...mer });

export const ELEVSVAR = [
  { navn: "svaret finnes ikke", fasit: tall([], { ingen: true, kanIngen: true }), riktig: ["ingen", "Ingen løsning", "finnes ikke", "Grenseverdien eksisterer ikke.", "ikke definert", "f(-2) er ikke definert", "udefinert"], galt: ["3", "0"] },
  { navn: "svaret finnes, men eleven sier nei", fasit: tall([3], { kanIngen: true }), riktig: ["3"], galt: ["finnes ikke", "ingen"] },
  { navn: "tall med enhet", fasit: tall([4]), riktig: ["4", "4 timer", "4 år", "4 km", "4 kr", "4 GB", "4 %", "4 prosent", "4 m/s", "4 °C per time", "4 mg/L", "t = 4", "x=4.", "4,0"], galt: ["5 timer", "-4"] },
  { navn: "pluss og minus", fasit: tall([-2, 2], { flere: true }), riktig: ["-2 og 2", "x = ±2", "x=+-2", "+/-2", "x = 2 eller x = -2", "2, -2"], galt: ["2", "±3"] },
  { navn: "rot med pluss og minus", fasit: tall([-1 - Math.sqrt(6), -1 + Math.sqrt(6)], { flere: true }), riktig: ["x = -1 ± sqrt(6)", "-1 + sqrt(6) og -1 - sqrt(6)"], galt: ["1 ± sqrt(6)"] },
  { navn: "regnestykke med +-", fasit: tall([2]), riktig: ["5+-3", "5 - 3"], galt: ["8"] },
  { navn: "de andre løsningene", fasit: tall([1, 2], { valgfri: [-3], flere: true }), riktig: ["x = 1 og x = 2", "1, 2", "x = -3, x = 1 og x = 2"], galt: ["1", "-3", "-3 og 1", "1, 2 og 3"] },
  { navn: "to tall med navn", fasit: { type: "par", navn: ["x", "y"], verdier: [1, 4] }, riktig: ["x = 1, y = 4", "x=1 y=4", "y = 4 og x = 1", "Loddrett: x = 1. Vannrett: y = 4.", "1, 4"], galt: ["x = 4, y = 1", "x = 1, y = 5"], uleselig: ["x = 1"] },
  { navn: "tall med navn og en konklusjon", fasit: { type: "par", navn: ["a", "b"], verdier: [-2, 16.5] }, riktig: ["a = -2 og b = 16,5, så tangenten er y = -2t + 16,5", "a = -2, b = 33/2"], galt: ["a = 2, b = 16,5"] },
  { navn: "punkt", fasit: { type: "vektor", punkt: true, verdier: [0, 9] }, riktig: ["(0, 9)", "(0,9)", "Toppunkt (0, 9)", "Toppunktet er (0, 9).", "x = 0, y = 9", "x = 0 og y = 9", "T(0, 9)"], galt: ["(9, 0)", "Toppunkt (0, -9)"] },
  { navn: "punkt med rot", fasit: { type: "vektor", punkt: true, verdier: [2, 3] }, riktig: ["(sqrt(4), 3)", "sqrt(4), 3"], galt: ["(sqrt(2), 3)"] },
  { navn: "valg der ett svar er «ingen av delene»", fasit: { type: "valg", riktig: "ingen av delene", valg: [{ verdi: "toppunkt", ord: ["topp"] }, { verdi: "bunnpunkt", ord: ["bunn"] }, { verdi: "ingen av delene", ord: ["ingen", "verken", "hverken"] }] }, riktig: ["ingen av delene", "Ingen", "verken toppunkt eller bunnpunkt", "hverken topp eller bunn"], galt: ["toppunkt", "bunnpunkt"] },
  { navn: "sinus, cosinus eller tangens", fasit: { type: "valg", riktig: "cosinus", valg: [{ verdi: "sinus", ord: ["sin"] }, { verdi: "cosinus", ord: ["cos"] }, { verdi: "tangens", ord: ["tan"] }] }, riktig: ["cosinus", "cos", "Cos."], galt: ["sinus", "sin", "tan"] },
  { navn: "valg med begrunnelse", fasit: { type: "valg", riktig: "identitet", valg: [{ verdi: "uttrykk" }, { verdi: "likning", ord: ["likning", "ligning"] }, { verdi: "identitet" }, { verdi: "funksjon" }] },
    riktig: ["identitet", "Det er en identitet.", "Identitet, fordi uttrykkene er like for alle x", "Det er ikke en likning, men en identitet", "identitet fordi begge uttrykk er like"], galt: ["likning", "Ligning fordi det er et likhetstegn", "ikke en identitet, men en likning"], uleselig: ["likning eller identitet", "vet ikke"] },
  { navn: "ulikhet", fasit: { type: "ulikhet", intervaller: [{ lo: -Infinity, loMed: false, hi: 1, hiMed: false }, { lo: 5, loMed: false, hi: Infinity, hiMed: false }] }, riktig: ["x < 1 eller x > 5", "x<1 og x>5", "x > 5 v x < 1"], galt: ["1 < x < 5", "x <= 1 eller x >= 5"] },
];
