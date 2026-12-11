// mattelab.no – det klassekampsidene deler: QR-kode, navn på topplistene og fargene på alternativene.

export const BOKSTAV = "ABCD";

/** «1t-algebra» → «Algebra · 1T», «alle-funksjoner» → «Funksjoner». temaer er fra katalogen. */
export function listeTittel(liste, temaer = []) {
  const [fag, ...rest] = String(liste).split("-");
  const tema = temaer.find((t) => t.id === rest.join("-"));
  const navn = tema ? tema.navn : rest.join("-");
  return fag === "alle" ? navn : `${navn} · ${fag.toUpperCase()}`;
}

let qrLastet = null;
/** Last QR-biblioteket (qrcode-generator, MIT-lisens) første gang det trengs. */
function lastQR() {
  if (window.qrcode) return Promise.resolve();
  return (qrLastet ||= new Promise((ok, feil) => {
    const s = document.createElement("script");
    s.src = new URL("../../lib/qrcode/qrcode.js", import.meta.url).href;
    s.onload = ok; s.onerror = () => feil(new Error("Fikk ikke lastet QR-koden."));
    document.head.append(s);
  }));
}

/** QR-kode som SVG for en tekst (en adresse). */
export async function qrSvg(tekst) {
  await lastQR();
  const qr = window.qrcode;
  qr.stringToBytes = qr.stringToBytesFuncs["UTF-8"];
  const q = qr(0, "M");
  q.addData(tekst); q.make();
  const n = q.getModuleCount(), m = 4;
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n + 2 * m} ${n + 2 * m}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}

/** Adressen elevene bruker. Lokalt (under utvikling) peker den likevel til mattelab.no. */
export function elevAdresse(kode) {
  const her = location.hostname === "mattelab.no" || location.hostname.endsWith(".mattelab.no");
  return her ? new URL(`kamp.html?k=${kode}`, location.href).href : `https://mattelab.no/kamp.html?k=${kode}`;
}
