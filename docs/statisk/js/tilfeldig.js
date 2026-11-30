// mattelab.no – tilfeldige tall som kan gjentas.
// Samme frø gir alltid de samme tallene. Øvingene og oppgavegeneratoren bruker dette,
// så en lenke med frø gir nøyaktig de samme oppgavene igjen. Fila har ingen avhengigheter.

/** Tilfeldighetsgenerator (mulberry32) fra et heltall. */
export function lagTilfeldigFra(fro) {
  let s = Number(fro) | 0;
  const neste = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    tall: neste,
    heltall: (a, b) => a + Math.floor(neste() * (b - a + 1)),
    velg: (liste) => liste[Math.floor(neste() * liste.length)],
  };
}
