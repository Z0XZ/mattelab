// mattelab.no – all kontakt med serveren for klassekampen går gjennom denne fila.
// Serveren er Supabase-prosjektet for mattelab (funksjonene ml_kk_* i supabase/klassekamp.sql).
// Adressen og nøkkelen under er laget for å ligge åpent på en nettside. Bruk aldri service_role-nøkkelen her.

const ADRESSE = "https://njhvoxbqmsxkpoxagqza.supabase.co";   // Project URL, for eksempel https://abcdefgh.supabase.co
const NOKKEL = "sb_publishable_R7o0QZN5zn0bH-ZonsGUCQ_8LG--OYu";    // anon key eller publishable key (sb_publishable_…)

// Testene setter en egen adresse før siden lastes (window.mattelabKlassekampTest)
const test = globalThis.mattelabKlassekampTest;
// En tom testadresse betyr «ikke satt opp», så testene kan sjekke den meldingen også
const adresse = test ? test.adresse : ADRESSE, nokkel = test ? test.nokkel : NOKKEL;

/** Er klassekampen satt opp (adresse og nøkkel fylt inn)? */
export const klar = Boolean(adresse && nokkel);

/** Feilen når serveren ikke svarer. kontakt = true skiller den fra feil i det brukeren gjorde. */
function kontaktfeil() {
  const f = new Error(navigator.onLine === false
    ? "Du er ikke på nett. Sjekk nettforbindelsen og prøv igjen."
    : "Får ikke kontakt med Klassekamp-serveren. Sjekk nettforbindelsen. Virker andre nettsider, kan serveren være satt på pause etter en tid uten bruk.");
  f.kontakt = true;
  return f;
}

/** Kall en funksjon i databasen. Gir svaret, eller kaster en feil med en melding som kan vises. */
export async function rpc(navn, data) {
  if (!klar) throw new Error("Klassekampen er ikke satt opp ennå.");
  const hoder = { "Content-Type": "application/json", apikey: nokkel };
  if (!nokkel.startsWith("sb_")) hoder.Authorization = "Bearer " + nokkel;   // eldre anon-nøkler er JWT
  let svar;
  try {
    svar = await fetch(`${adresse}/rest/v1/rpc/${navn}`, { method: "POST", headers: hoder, body: JSON.stringify(data) });
  } catch (e) {
    throw kontaktfeil();
  }
  if (svar.status >= 500) throw kontaktfeil();   // også når prosjektet er satt på pause
  const d = await svar.json().catch(() => null);
  if (!svar.ok) throw new Error((d && d.message) || `Noe gikk galt (feil ${svar.status}).`);
  return d;
}

/** Hent noe med jevne mellomrom, men ikke når fanen er skjult. Gir en funksjon som stopper. */
export function hentHele(gjor, ms) {
  let stoppet = false, t = 0;
  const kjor = async () => {
    if (stoppet) return;
    if (!document.hidden) await gjor().catch(() => {});
    if (!stoppet) t = setTimeout(kjor, ms);
  };
  kjor();
  return () => { stoppet = true; clearTimeout(t); };
}
