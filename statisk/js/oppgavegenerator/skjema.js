// mattelab.no – skjemafelt for innstillingene i oppgavegeneratoren og på aktivitetssiden.
// Hver innstilling har en type: «flervalg» (små avkrysningsknapper), «valg» (nedtrekksliste) eller «avpaa».
import { annonser } from "../felles.js";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
let teller = 0; // unike id-er til skjemafeltene

/**
 * Lag et skjemafelt for en innstilling. vedEndring(nyVerdi) kalles ved endring.
 * Flervalg og av/på blir små knapper (avkrysningsbokser under), valg blir en nedtrekksliste.
 */
export function kontroll(def, verdi, vedEndring, navn = "") {
  const id = `skjema-f${++teller}`;
  const el = document.createElement("div");
  el.className = `gen-felt gen-${def.type}`;
  if (def.type === "flervalg") {
    el.innerHTML = `<fieldset><legend>${esc(def.tittel)}</legend><div class="gen-chips">` + def.valg.map((v, i) =>
      `<label class="gen-chip"><input type="checkbox" data-i="${i}"${verdi.includes(v.verdi) ? " checked" : ""}><span>${esc(v.tekst)}`
      + (v.fag && v.fag.length === 1 ? ` <span class="gen-fag">${esc(v.fag[0])}</span>` : "") + `</span></label>`).join("") + `</div></fieldset>`;
    el.addEventListener("change", (e) => {
      const valgt = def.valg.filter((_, i) => el.querySelector(`[data-i="${i}"]`).checked).map((v) => v.verdi);
      if (!valgt.length) {
        // Minst ett valg må være med
        e.target.checked = true;
        annonser("Minst ett valg må være med.", 50);
        return;
      }
      vedEndring(valgt);
    });
  } else if (def.type === "valg") {
    el.innerHTML = `<label for="${id}">${esc(def.tittel)}</label><select id="${id}"${navn ? ` aria-label="${esc(`${def.tittel} (${navn})`)}"` : ""}>`
      + def.valg.map((v, i) => `<option value="${i}"${v.verdi === verdi ? " selected" : ""}>${esc(v.tekst)}</option>`).join("") + `</select>`;
    el.querySelector("select").addEventListener("change", (e) => vedEndring(def.valg[Number(e.target.value)].verdi));
  } else if (def.type === "avpaa") {
    el.innerHTML = `<label class="gen-chip"><input type="checkbox"${verdi ? " checked" : ""}><span>${esc(def.tittel)}</span></label>`;
    el.querySelector("input").addEventListener("change", (e) => vedEndring(e.target.checked));
  }
  return el;
}

