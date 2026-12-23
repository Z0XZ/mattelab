// Oppgavetype: korte spørsmål om trigonometri, til hoderegning.
// Hva sinus, cosinus og tangens er, hvilken av dem som passer, og hvilken setning som passer i en vilkårlig trekant.

import { tex, texBrok, nesten, nokkelTall } from "./hjelp.js";
import { hode, ordvalg } from "./hjelp-hode.js";

const VARIANTER = [
  { verdi: "definisjon", tekst: "Hva er sinus, cosinus og tangens?" },
  { verdi: "hvilken", tekst: "Hvilken av dem bruker du?" },
  { verdi: "forhold", tekst: "Finn sin v, cos v eller tan v fra sidene" },
  { verdi: "setning", tekst: "Hvilken setning bruker du?" },
];
const FN = [{ verdi: "sinus", ord: ["sin"] }, { verdi: "cosinus", ord: ["cos"] }, { verdi: "tangens", ord: ["tan"] }];
const SETNING = [{ verdi: "sinussetningen", ord: ["sin"] }, { verdi: "cosinussetningen", ord: ["cos"] }, { verdi: "arealsetningen", ord: ["areal"] }];
const DEF = { sinus: ["motstående katet", "hypotenusen"], cosinus: ["hosliggende katet", "hypotenusen"], tangens: ["motstående katet", "hosliggende katet"] };
const HVA = Object.fromEntries(Object.entries(DEF).map(([f, [t, n]]) => [f, `${f[0].toUpperCase() + f.slice(1)} er ${t} delt på ${n}.`]));
const KORT = { sinus: "sin", cosinus: "cos", tangens: "tan" };
const SETNINGER = {
  sinussetningen: ["to vinkler og siden mot den ene. Du vil finne siden mot den andre vinkelen", "to sider og vinkelen mot den ene. Du vil finne vinkelen mot den andre siden"],
  cosinussetningen: ["to sider og vinkelen mellom dem. Du vil finne den tredje siden", "alle de tre sidene. Du vil finne en vinkel"],
  arealsetningen: ["to sider og vinkelen mellom dem. Du vil finne hvor stor flate trekanten dekker"],
};
const S_HVA = {
  sinussetningen: "Sinussetningen trenger en vinkel og siden rett imot den.",
  cosinussetningen: "Cosinussetningen gir en side fra to sider og vinkelen mellom dem, eller en vinkel fra tre sider.",
  arealsetningen: "Arealsetningen gir arealet, ikke en side eller en vinkel.",
};

const LAG = {
  definisjon(r) {
    const f = r.velg(["sinus", "cosinus", "tangens"]), [t, n] = DEF[f], navn = r.velg(["u", "v", "A", "B"]);
    return {
      tekst: `En rettvinklet trekant har den spisse vinkelen $${navn}$. Er ${t} til $${navn}$ delt på ${n} sinus, cosinus eller tangens til $${navn}$?`,
      ...ordvalg(FN, f, HVA), losning: [HVA[f]],
      stemmer: nesten(Math[KORT[f]](Math.atan2(3, 4)), { "motstående katet": 3, "hosliggende katet": 4, "hypotenusen": 5 }[t] / { "hosliggende katet": 4, "hypotenusen": 5 }[n]),
    };
  },
  hvilken(r) {
    const f = r.velg(["sinus", "cosinus", "tangens"]), par = r.tall() < 0.5 ? DEF[f] : [...DEF[f]].reverse(), v = 5 * r.heltall(4, 14);
    return {
      tekst: `I en rettvinklet trekant er en vinkel $${v}^\\circ$. Du kjenner ${par[0]} og vil finne ${par[1]}. Bruker du sinus, cosinus eller tangens?`,
      ...ordvalg(FN, f, HVA), losning: [`${HVA[f]} Det er de to sidene det gjelder her.`],
      stemmer: Object.keys(DEF).filter((g) => par.every((s) => DEF[g].includes(s))).join() === f,
    };
  },
  forhold(r) {
    let [a, b, c] = r.velg([[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10]]);
    if (r.tall() < 0.5) [a, b] = [b, a];
    const f = r.velg(["sinus", "cosinus", "tangens"]), k = KORT[f], brok = { sin: [a, c], cos: [b, c], tan: [a, b] };
    const galt = (g, hva) => ({ svar: tex(texBrok(...brok[g])), hva, steg: [tex(texBrok(...brok[g]))], nokkel: nokkelTall([brok[g][0] / brok[g][1]]) });
    return {
      tekst: `En rettvinklet trekant har katetene $${a}$ og $${b}$ og hypotenusen $${c}$. Vinkelen $v$ ligger mot siden på $${a}$. Hva er $\\${k} v$?`,
      svar: tex(`\\${k} v = ${texBrok(...brok[k])}`), losning: [HVA[f]],
      fasit: { type: "tall", verdier: [brok[k][0] / brok[k][1]], tekst: `${brok[k][0]}/${brok[k][1]}` },
      feil: [
        ...["sinus", "cosinus", "tangens"].filter((g) => g !== f).map((g) => galt(KORT[g], `Dette er $\\${KORT[g]} v$. ${HVA[f]}`)),
        { svar: tex(texBrok(brok[k][1], brok[k][0])), hva: `Snudde brøken. ${HVA[f]}`, steg: [tex(texBrok(brok[k][1], brok[k][0]))], nokkel: nokkelTall([brok[k][1] / brok[k][0]]) },
      ],
      stemmer: a * a + b * b === c * c && nesten(Math[k](Math.atan2(a, b)), brok[k][0] / brok[k][1]),
    };
  },
  setning(r) {
    const s = r.velg(["sinussetningen", "cosinussetningen", "arealsetningen"]), kjent = r.velg(SETNINGER[s]), hvor = r.velg(["En trekant er ikke rettvinklet.", "En trekant $ABC$ har ingen rett vinkel.", "Et jorde er en trekant uten rett vinkel."]);
    return {
      tekst: `${hvor} Du kjenner ${kjent}. Bruker du sinussetningen, cosinussetningen eller arealsetningen?`,
      ...ordvalg(SETNING, s, S_HVA), losning: [S_HVA[s]],
      stemmer: s === (/hvor stor/.test(kjent) ? "arealsetningen" : /mellom dem|alle de tre/.test(kjent) ? "cosinussetningen" : "sinussetningen"),
    };
  },
};

export default {
  id: "trig-i-hodet",
  tittel: "Trigonometri i hodet",
  beskrivelse: "Korte spørsmål: hva sinus, cosinus og tangens er, og hvilken av dem eller hvilken setning du bruker.",
  fag: ["1T"],
  tema: ["trigonometri"],
  ressurser: ["trekant", "sinussetningen"],
  innstillinger: [
    { id: "varianter", type: "flervalg", tittel: "Oppgaver", valg: VARIANTER, standard: ["definisjon", "hvilken", "forhold", "setning"] },
  ],
  ...hode(LAG, false),
};
