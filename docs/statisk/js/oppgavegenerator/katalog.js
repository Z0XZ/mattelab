// mattelab.no – koblingen fra oppgavetyper til ressurser og kompetansemål, fra katalogen som bygg.py
// legger i siden (<script id="katalog">). Brukes av oppgavegeneratoren og aktivitetssiden.

/** Ressursene (øving og andre sider) som en oppgavetype hører til. */
export function ressurserForType(katalog, type) {
  return [type.ovelse, ...(type.ressurser || [])].filter((id) => id && katalog.ressurser?.[id]);
}

/** Kompetansemålene en oppgavetype er koblet til, gjennom ressursene: [{ fag, nr, tekst }]. */
export function maalForType(katalog, type) {
  const ids = ressurserForType(katalog, type), ut = [];
  for (const [f, k] of Object.entries(katalog.koblinger || {})) {
    for (const [nr, liste] of Object.entries(k)) {
      if (ids.some((id) => liste.includes(id)) && katalog.maal?.[f]) ut.push({ fag: f, nr: Number(nr), tekst: katalog.maal[f].maal[nr - 1] });
    }
  }
  return ut.sort((a, b) => a.fag.localeCompare(b.fag) || a.nr - b.nr);
}
