// mattelab.no – oppgavetekst til HTML. Brukes av visningene, elevsiden og sprinten.

import { tex } from "../utforsker.js";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Tekst med $…$, $$…$$ og \n til HTML. Teksten utenfor formlene escapes. */
export function tilHtml(tekst) {
  return String(tekst).split(/(\$\$[^$]+\$\$|\$[^$]+\$)/).map((del) => {
    if (del.startsWith("$$")) return `<span class="ark-formel">${tex(del.slice(2, -2), true)}</span>`;
    if (del.startsWith("$") && del.length > 1) return tex(del.slice(1, -1));
    return esc(del).replace(/\n/g, "<br>");
  }).join("");
}
