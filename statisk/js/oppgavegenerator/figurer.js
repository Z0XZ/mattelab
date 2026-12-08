// mattelab.no – figurer til oppgavene i oppgavegeneratoren.
//
// En oppgavetype beskriver figuren som data (feltet figur i oppgaven), og denne fila tegner den som SVG.
// Da kan samme oppgave bli arbeidsark, elevside og løsningsforslag, og figuren følger fargene på siden
// (lys og mørk modus) og blir svart-hvitt på papir. Fila bruker ikke siden (DOM), så den kan testes alene.
//
// Figurtyper:
//   { type: "graf", vindu: [xmin, xmax, ymin, ymax], steg?: [sx, sy], rute?: [rx, ry],
//     akser?: ["t", "T"],                                                   // navn på aksene (standard x og y)
//     kurver?: [{ f: (x) => y, navn?: "f", stil?: 1 | 2 | 3, fra?, til? }],  // stil 2 stiplet, stil 3 prikket
//     punkter?: [{ x, y, tekst?, apen? }],                                  // apen: åpen ring (punktet er ikke med)
//     loddrette?: [x], vannrette?: [y],                                     // stiplede linjer (asymptoter)
//     streker?: [{ fra: [x, y], til: [x, y] }],                             // tynne hjelpelinjer, for eksempel sider i en figur
//     piler?: [{ fra: [x, y], til: [x, y], navn?, stil?: 1 | 2 }],          // vektorer
//     beskrivelse }                                                         // tekst til skjermlesere
//   { type: "trekant", punkter: [[x, y], [x, y], [x, y]], navn?: ["A", "B", "C"],
//     sider?: { "AB": "5", "BC": "x" }, vinkler?: { A: "30°", C: "rett" }, beskrivelse }
//   { type: "skisse", punkter: { A: [x, y], B: [x, y], … },                 // sammensatte figurer i riktig målestokk
//     linjer: [["A", "B"], …], stiplede?: [["C", "D"]],                      // heltrukne og stiplede streker
//     sider?: { "AB": "5" | { tekst: "x", bort: "C" } },                    // mål ved en strek, på siden bort fra midten (eller fra punktet bort)
//     vinkler?: [{ topp: "A", ben: ["B", "D"], tekst: "40°" | "rett" }], beskrivelse }
//
// beskrivelse er påkrevd: figuren er et bilde, og må ha en tekst som sier det samme.

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const r1 = (x) => Math.round(x * 10) / 10;
/** Tall med desimalkomma og ekte minustegn. */
const tallTekst = (x) => String(Math.round(x * 1000) / 1000).replace("-", "−").replace(".", ",");

let teller = 0;

/** Tegn figuren som SVG. Gir tom tekst når figuren mangler eller er ukjent. */
export function tegnFigur(figur) {
  if (!figur) return "";
  if (figur.type === "graf") return graf(figur);
  if (figur.type === "trekant") return trekant(figur);
  if (figur.type === "skisse") return skisse(figur);
  return "";
}

const svgStart = (b, h, beskrivelse, klasse) => `<svg class="fig ${klasse}" viewBox="0 0 ${r1(b)} ${r1(h)}" width="${r1(b)}" height="${r1(h)}" role="img" aria-label="${esc(beskrivelse || "Figur")}" xmlns="http://www.w3.org/2000/svg">`;

/** Et pent steg for aksetallene: 1, 2, 5, 10 … */
function pentSteg(spenn, maks = 10) {
  const raa = spenn / maks;
  const p = 10 ** Math.floor(Math.log10(raa));
  for (const m of [1, 2, 5, 10]) if (m * p >= raa) return m * p;
  return 10 * p;
}

// ---------------------------------------------------------------- graf

function graf(g) {
  const [xmin, xmax, ymin, ymax] = g.vindu;
  const sx = g.steg?.[0] || pentSteg(xmax - xmin), sy = g.steg?.[1] || pentSteg(ymax - ymin);
  // Omtrent 300 punkter bred. Like enheter på aksene når det går, ellers hver for seg.
  const maksB = 300, maksH = 260, marg = 18;
  let ex = maksB / (xmax - xmin), ey = maksH / (ymax - ymin);
  const forhold = ex / ey;
  if (forhold > 0.6 && forhold < 1.7) ex = ey = Math.min(ex, ey);
  const B = (xmax - xmin) * ex + 2 * marg, H = (ymax - ymin) * ey + 2 * marg;
  const X = (x) => r1(marg + (x - xmin) * ex), Y = (y) => r1(marg + (ymax - y) * ey);
  const id = `fig${++teller}`;
  const ut = [svgStart(B, H, g.beskrivelse, "fig-graf")];
  ut.push(`<defs><clipPath id="${id}"><rect x="${marg}" y="${marg}" width="${r1(B - 2 * marg)}" height="${r1(H - 2 * marg)}"/></clipPath>`
    + `<marker id="${id}-pil" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="fig-pilspiss"/></marker>`
    // Pilspisser i samme farge som vektorene
    + [1, 2].map((n) => `<marker id="${id}-vpil${n}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" class="fig-pilspiss-${n}"/></marker>`).join("") + `</defs>`);

  // Rutenett (rute: tettere ruter enn tallene på aksene, for eksempel tall for hver 2 og ruter for hver 1) og akser
  const [rx, ry] = g.rute || [sx, sy];
  const ruter = [];
  for (let x = Math.ceil(xmin / rx) * rx; x <= xmax + 1e-9; x += rx) ruter.push(`M${X(x)} ${marg}V${r1(H - marg)}`);
  for (let y = Math.ceil(ymin / ry) * ry; y <= ymax + 1e-9; y += ry) ruter.push(`M${marg} ${Y(y)}H${r1(B - marg)}`);
  ut.push(`<path class="fig-rute" d="${ruter.join("")}"/>`);
  const ax = Math.min(Math.max(0, xmin), xmax), ay = Math.min(Math.max(0, ymin), ymax);
  ut.push(`<path class="fig-akse" d="M${marg - 4} ${Y(ay)}H${r1(B - marg + 8)}" marker-end="url(#${id}-pil)"/>`);
  ut.push(`<path class="fig-akse" d="M${X(ax)} ${r1(H - marg + 4)}V${marg - 8}" marker-end="url(#${id}-pil)"/>`);
  const [xn, yn] = g.akser || ["x", "y"];
  ut.push(`<text class="fig-navn" x="${r1(B - marg + 8)}" y="${r1(Y(ay) + 14)}" text-anchor="end">${esc(xn)}</text><text class="fig-navn" x="${r1(X(ax) + 6)}" y="${marg - 4}">${esc(yn)}</text>`);

  // Tall på aksene, ikke i origo
  const tall = [];
  for (let x = Math.ceil(xmin / sx) * sx; x <= xmax + 1e-9; x += sx) {
    if (Math.abs(x) < 1e-9 || Math.abs(x - xmax) < 1e-9) continue;
    tall.push(`<text x="${X(x)}" y="${r1(Y(ay) + 13)}" text-anchor="middle">${tallTekst(x)}</text>`);
  }
  for (let y = Math.ceil(ymin / sy) * sy; y <= ymax + 1e-9; y += sy) {
    if (Math.abs(y) < 1e-9 || Math.abs(y - ymax) < 1e-9) continue;
    tall.push(`<text x="${r1(X(ax) - 4)}" y="${r1(Y(y) + 3.5)}" text-anchor="end">${tallTekst(y)}</text>`);
  }

  // Asymptoter og hjelpelinjer
  const stiplet = [...(g.loddrette || []).map((x) => `M${X(x)} ${marg}V${r1(H - marg)}`), ...(g.vannrette || []).map((y) => `M${marg} ${Y(y)}H${r1(B - marg)}`)];
  if (stiplet.length) ut.push(`<path class="fig-stiplet" d="${stiplet.join("")}"/>`);

  // Kurvene. Brudd der funksjonen ikke er definert eller hopper (ved en asymptote).
  const etiketter = [];
  for (const [k, kurve] of (g.kurver || []).entries()) {
    const fra = kurve.fra ?? xmin, til = kurve.til ?? xmax, n = 400;
    const deler = [];
    let del = [], forrige = null;
    for (let i = 0; i <= n; i++) {
      const x = fra + ((til - fra) * i) / n, y = kurve.f(x);
      const ok = Number.isFinite(y) && Math.abs(y - (ymin + ymax) / 2) < (ymax - ymin) * 4;
      const hopp = ok && forrige !== null && Math.abs(y - forrige) > (ymax - ymin) * 1.5;
      if (!ok || hopp) { if (del.length > 1) deler.push(del); del = []; }
      if (ok) del.push(`${X(x)} ${Y(y)}`);
      forrige = ok ? y : null;
    }
    if (del.length > 1) deler.push(del);
    ut.push(`<path class="fig-kurve fig-kurve-${kurve.stil || k + 1}" clip-path="url(#${id})" d="${deler.map((d) => "M" + d.join("L")).join("")}"/>`);
    if (kurve.navn) {
      // Navnet ved høyre ende av kurven, der den er inne i vinduet
      for (let i = n; i >= 0; i--) {
        const x = fra + ((til - fra) * i) / n, y = kurve.f(x);
        if (Number.isFinite(y) && y > ymin + (ymax - ymin) * 0.06 && y < ymax - (ymax - ymin) * 0.06 && x < xmax - (xmax - xmin) * 0.04) {
          etiketter.push(`<text class="fig-navn fig-kurvenavn-${kurve.stil || k + 1}" x="${r1(X(x) + 4)}" y="${r1(Y(y) - 6)}">${esc(kurve.navn)}</text>`);
          break;
        }
      }
    }
  }

  // Tallene på aksene over kurvene og hjelpelinjene, med en kant i bakgrunnsfargen
  ut.push(`<g class="fig-tall">${tall.join("")}</g>`);

  // Hjelpelinjer
  if (g.streker?.length) ut.push(`<path class="fig-strek" d="${g.streker.map((l) => `M${X(l.fra[0])} ${Y(l.fra[1])}L${X(l.til[0])} ${Y(l.til[1])}`).join("")}"/>`);

  // Vektorer
  for (const p of g.piler || []) {
    ut.push(`<path class="fig-vektor${p.stil === 2 ? " fig-vektor-2" : ""}" d="M${X(p.fra[0])} ${Y(p.fra[1])}L${X(p.til[0])} ${Y(p.til[1])}" marker-end="url(#${id}-vpil${p.stil === 2 ? 2 : 1})"/>`);
    if (p.navn) {
      // Navnet ved midten, litt til siden for pila, med en liten pil over
      const mx = (X(p.fra[0]) + X(p.til[0])) / 2, my = (Y(p.fra[1]) + Y(p.til[1])) / 2;
      const dx = X(p.til[0]) - X(p.fra[0]), dy = Y(p.til[1]) - Y(p.fra[1]), l = Math.hypot(dx, dy) || 1;
      const tx = r1(mx - (dy / l) * 11), ty = r1(my + (dx / l) * 11 + 4);
      etiketter.push(`<text class="fig-navn fig-vektornavn" x="${tx}" y="${ty}" text-anchor="middle">${esc(p.navn)}</text>`
        + `<path class="fig-vektorstrek" d="M${r1(tx - 4)} ${r1(ty - 11)}H${r1(tx + 4)}M${r1(tx + 2)} ${r1(ty - 13)}L${r1(tx + 4)} ${r1(ty - 11)}L${r1(tx + 2)} ${r1(ty - 9)}"/>`);
    }
  }

  // Punkter
  for (const p of g.punkter || []) {
    ut.push(`<circle class="fig-punkt${p.apen ? " fig-punkt-apen" : ""}" cx="${X(p.x)}" cy="${Y(p.y)}" r="${p.apen ? 3.6 : 3.2}"/>`);
    if (p.tekst) {
      const venstre = X(p.x) > B - 70;
      etiketter.push(`<text class="fig-navn" x="${r1(X(p.x) + (venstre ? -6 : 6))}" y="${r1(Y(p.y) - 7)}" text-anchor="${venstre ? "end" : "start"}">${esc(p.tekst)}</text>`);
    }
  }
  ut.push(...etiketter, "</svg>");
  return ut.join("");
}

// ---------------------------------------------------------------- trekant

function trekant(t) {
  const navn = t.navn || ["A", "B", "C"];
  const p = t.punkter;
  // Skaler til omtrent 260 × 190 med plass til navn og mål rundt
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
  const bredde = Math.max(...xs) - Math.min(...xs), hoyde = Math.max(...ys) - Math.min(...ys);
  const e = Math.min(240 / (bredde || 1), 170 / (hoyde || 1));
  const marg = 34;
  const B = bredde * e + 2 * marg, H = hoyde * e + 2 * marg;
  const P = p.map(([x, y]) => [marg + (x - Math.min(...xs)) * e, marg + (Math.max(...ys) - y) * e]);
  const sx = (P[0][0] + P[1][0] + P[2][0]) / 3, sy = (P[0][1] + P[1][1] + P[2][1]) / 3;
  const ut = [svgStart(B, H, t.beskrivelse, "fig-trekant")];
  ut.push(`<path class="fig-kant" d="M${P.map((q) => `${r1(q[0])} ${r1(q[1])}`).join("L")}Z"/>`);
  const enhet = (u, v) => { const l = Math.hypot(u, v) || 1; return [u / l, v / l]; };

  // Vinkelbuer og rette vinkler
  for (const [i, n] of navn.entries()) {
    const v = t.vinkler?.[n];
    if (!v) continue;
    const q = P[i], a = P[(i + 1) % 3], b = P[(i + 2) % 3];
    const ua = enhet(a[0] - q[0], a[1] - q[1]), ub = enhet(b[0] - q[0], b[1] - q[1]);
    if (v === "rett") {
      const s = 11;
      ut.push(`<path class="fig-vinkel" d="M${r1(q[0] + ua[0] * s)} ${r1(q[1] + ua[1] * s)}L${r1(q[0] + (ua[0] + ub[0]) * s)} ${r1(q[1] + (ua[1] + ub[1]) * s)}L${r1(q[0] + ub[0] * s)} ${r1(q[1] + ub[1] * s)}"/>`);
      continue;
    }
    const rad = 20;
    const kryss = ua[0] * ub[1] - ua[1] * ub[0];
    ut.push(`<path class="fig-vinkel" d="M${r1(q[0] + ua[0] * rad)} ${r1(q[1] + ua[1] * rad)}A${rad} ${rad} 0 0 ${kryss > 0 ? 1 : 0} ${r1(q[0] + ub[0] * rad)} ${r1(q[1] + ub[1] * rad)}"/>`);
    const m = enhet(ua[0] + ub[0], ua[1] + ub[1]);
    ut.push(`<text class="fig-maal" x="${r1(q[0] + m[0] * 36)}" y="${r1(q[1] + m[1] * 36 + 4)}" text-anchor="middle">${esc(v)}</text>`);
  }

  // Navn på hjørnene, utenfor trekanten
  for (const [i, n] of navn.entries()) {
    const q = P[i], u = enhet(q[0] - sx, q[1] - sy);
    ut.push(`<text class="fig-navn" x="${r1(q[0] + u[0] * 14)}" y="${r1(q[1] + u[1] * 14 + 5)}" text-anchor="middle">${esc(n)}</text>`);
  }

  // Mål på sidene, utenfor trekanten
  for (const [side, tekst] of Object.entries(t.sider || {})) {
    const i = navn.indexOf(side[0]), j = navn.indexOf(side[1]);
    if (i < 0 || j < 0 || !tekst) continue;
    const mx = (P[i][0] + P[j][0]) / 2, my = (P[i][1] + P[j][1]) / 2;
    let nv = enhet(-(P[j][1] - P[i][1]), P[j][0] - P[i][0]);
    if ((mx - sx) * nv[0] + (my - sy) * nv[1] < 0) nv = [-nv[0], -nv[1]];
    const anker = Math.abs(nv[0]) < 0.35 ? "middle" : nv[0] > 0 ? "start" : "end";
    ut.push(`<text class="fig-maal" x="${r1(mx + nv[0] * 8)}" y="${r1(my + nv[1] * 12 + 4)}" text-anchor="${anker}">${esc(tekst)}</text>`);
  }
  ut.push("</svg>");
  return ut.join("");
}

// ---------------------------------------------------------------- skisse

/** Sammensatte figurer: navngitte punkter, streker, mål og vinkler. Tegnes i riktig målestokk. */
function skisse(t) {
  const navn = Object.keys(t.punkter);
  const xs = navn.map((n) => t.punkter[n][0]), ys = navn.map((n) => t.punkter[n][1]);
  const bredde = Math.max(...xs) - Math.min(...xs), hoyde = Math.max(...ys) - Math.min(...ys);
  const e = Math.min(250 / (bredde || 1), 170 / (hoyde || 1));
  const marg = 36;
  const B = bredde * e + 2 * marg, H = hoyde * e + 2 * marg;
  const P = Object.fromEntries(navn.map((n) => [n, [marg + (t.punkter[n][0] - Math.min(...xs)) * e, marg + (Math.max(...ys) - t.punkter[n][1]) * e]]));
  const sx = navn.reduce((s, n) => s + P[n][0], 0) / navn.length, sy = navn.reduce((s, n) => s + P[n][1], 0) / navn.length;
  const enhet = (u, v) => { const l = Math.hypot(u, v) || 1; return [u / l, v / l]; };
  const sti = (liste) => liste.map(([a, b]) => `M${r1(P[a][0])} ${r1(P[a][1])}L${r1(P[b][0])} ${r1(P[b][1])}`).join("");
  const ut = [svgStart(B, H, t.beskrivelse, "fig-skisse")];
  if (t.stiplede?.length) ut.push(`<path class="fig-strek" d="${sti(t.stiplede)}"/>`);
  ut.push(`<path class="fig-kant" d="${sti(t.linjer)}"/>`);

  // Vinkelbuer og rette vinkler. Små vinkler får større bue, så tallet får plass.
  for (const v of t.vinkler || []) {
    const q = P[v.topp], a = P[v.ben[0]], b = P[v.ben[1]];
    const ua = enhet(a[0] - q[0], a[1] - q[1]), ub = enhet(b[0] - q[0], b[1] - q[1]);
    if (v.tekst === "rett") {
      const s = 10;
      ut.push(`<path class="fig-vinkel" d="M${r1(q[0] + ua[0] * s)} ${r1(q[1] + ua[1] * s)}L${r1(q[0] + (ua[0] + ub[0]) * s)} ${r1(q[1] + (ua[1] + ub[1]) * s)}L${r1(q[0] + ub[0] * s)} ${r1(q[1] + ub[1] * s)}"/>`);
      continue;
    }
    const grader = Math.acos(Math.max(-1, Math.min(1, ua[0] * ub[0] + ua[1] * ub[1]))) * 180 / Math.PI;
    const rad = grader < 35 ? 30 : 20;
    const kryss = ua[0] * ub[1] - ua[1] * ub[0];
    ut.push(`<path class="fig-vinkel" d="M${r1(q[0] + ua[0] * rad)} ${r1(q[1] + ua[1] * rad)}A${rad} ${rad} 0 0 ${kryss > 0 ? 1 : 0} ${r1(q[0] + ub[0] * rad)} ${r1(q[1] + ub[1] * rad)}"/>`);
    const m = enhet(ua[0] + ub[0], ua[1] + ub[1]);
    ut.push(`<text class="fig-maal" x="${r1(q[0] + m[0] * (rad + 15))}" y="${r1(q[1] + m[1] * (rad + 15) + 4)}" text-anchor="middle">${esc(v.tekst)}</text>`);
  }

  // Navn på punktene, bort fra midten av figuren
  for (const n of navn) {
    const q = P[n], u = enhet(q[0] - sx, q[1] - sy);
    ut.push(`<text class="fig-navn" x="${r1(q[0] + u[0] * 14)}" y="${r1(q[1] + u[1] * 14 + 5)}" text-anchor="middle">${esc(n)}</text>`);
  }

  // Mål ved strekene, på siden bort fra midten (eller bort fra et gitt punkt)
  for (const [side, verdi] of Object.entries(t.sider || {})) {
    const { tekst, bort } = typeof verdi === "string" ? { tekst: verdi } : verdi;
    const a = P[side[0]], b = P[side[1]];
    if (!a || !b || !tekst) continue;
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const [fx, fy] = bort ? P[bort] : [sx, sy];
    let nv = enhet(-(b[1] - a[1]), b[0] - a[0]);
    if ((mx - fx) * nv[0] + (my - fy) * nv[1] < 0) nv = [-nv[0], -nv[1]];
    const anker = Math.abs(nv[0]) < 0.35 ? "middle" : nv[0] > 0 ? "start" : "end";
    ut.push(`<text class="fig-maal" x="${r1(mx + nv[0] * 7)}" y="${r1(my + nv[1] * 12 + 4)}" text-anchor="${anker}">${esc(tekst)}</text>`);
  }
  ut.push("</svg>");
  return ut.join("");
}
