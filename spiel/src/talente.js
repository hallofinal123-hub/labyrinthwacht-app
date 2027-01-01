// Regeln für Talentbäume: Was ist gewählt, was darf man wählen, was gilt danach? Reine Funktionen, ohne Spiel und ohne Grafik.
// Ein Baum hat Äste. In jedem Ast steht die Reihenfolge fest: Wurzel (0) -> genau eine von zwei Varianten (1, 2) -> Vertiefung (3) -> Schlussstein (4, nur bei der Wacht).
// Helden haben dazu späte Talente (ab Welle 31): unter jedem Ast zwei Meistertalente, von denen eins gewählt werden darf, und zwei Ausbauten für die Art der stärksten Fähigkeit.
// Dadurch kann es weder Kreise noch unerreichbare Knoten geben. Unter den Ästen eines Heldenbaums stehen zwei oder drei Abschlüsse (Arten), von denen einer gewählt werden darf.

/** Ast und Stelle eines Knotens, sonst null. Meistertalente haben die Stelle 5, Abschlüsse 9, Ausbauten 10. */
export function finde(baum, id) {
  for (const ast of baum.aeste) { const i = ast.knoten.findIndex((k) => k.id === id); if (i >= 0) return { ast, i, knoten: ast.knoten[i] }; const m = ast.meister?.find((k) => k.id === id); if (m) return { ast, i: 5, knoten: m }; }
  const a = baum.abschluss?.find((k) => k.id === id); if (a) return { ast: null, i: 9, knoten: a };
  const b = baum.ausbau?.find((k) => k.id === id); return b ? { ast: null, i: 10, knoten: b } : null;
}
export const alleKnoten = (baum) => [...baum.aeste.flatMap((a) => [...a.knoten, ...(a.meister ?? [])]), ...(baum.abschluss ?? []), ...(baum.ausbau ?? [])];

/** Warum dieser Knoten gerade nicht wählbar ist, sonst null. `lage`: { punkte: insgesamt verdiente Punkte, sperre(knoten): eigener Grund oder null } */
export function hindernis(baum, auswahl, id, { punkte = Infinity, sperre = () => null } = {}) {
  const f = finde(baum, id); if (!f) return 'Dieses Talent gibt es nicht'; const { ast, i, knoten } = f, hat = (k) => !!k && auswahl.includes(k.id); if (hat(knoten)) return 'Schon gewählt';
  if (i === 5) {
    if (!hat(ast.knoten[3])) return `Zuerst ${ast.knoten[3].name}`; const anderer = ast.meister.find((k) => k !== knoten && hat(k)); if (anderer) return `Du hast ${anderer.name} gewählt`;
  } else if (i === 10) {
    if (!baum.abschluss.some(hat)) return 'Zuerst eine Art wählen'; const anderer = baum.ausbau.find((k) => k !== knoten && hat(k)); if (anderer) return `Du hast ${anderer.name} gewählt`;
  } else if (ast) {
    const [wurzel, links, rechts, tiefe] = ast.knoten;
    if (i > 0 && !hat(wurzel)) return `Zuerst ${wurzel.name}`;
    if (i === 1 && hat(rechts)) return `Du hast ${rechts.name} gewählt`; if (i === 2 && hat(links)) return `Du hast ${links.name} gewählt`;
    if (i >= 3 && !hat(links) && !hat(rechts)) return `Zuerst ${links.name} oder ${rechts.name}`;
    if (i === 4) { if (!hat(tiefe)) return `Zuerst ${tiefe.name}`; const anderer = baum.aeste.map((a) => a.knoten[4]).find((k) => k !== knoten && hat(k)); if (anderer) return `Nur ein Schlussstein: Du hast ${anderer.name}`; }
  } else {
    const anderer = baum.abschluss.find((k) => k !== knoten && hat(k)); if (anderer) return `Du hast ${anderer.name} gewählt`;
    if (auswahl.length < baum.abschlussAb) return `Erst ${baum.abschlussAb} Talente in den Ästen`;
  }
  return sperre(knoten) ?? (auswahl.length >= punkte ? 'Kein Punkt frei' : null);
}

/** Behält aus einer Auswahl nur, was nach den Regeln zusammenpasst, gleich in welcher Reihenfolge es dasteht. */
export function bereinige(baum, auswahl, lage = {}) {
  const gut = [], offen = [...new Set(Array.isArray(auswahl) ? auswahl.filter((k) => typeof k === 'string') : [])]; let neu = true;
  while (neu) { neu = false; for (let q = 0; q < offen.length; q++) if (!hindernis(baum, gut, offen[q], lage)) { gut.push(...offen.splice(q, 1)); neu = true; break; } }
  return { auswahl: gut, raus: offen };
}

/** Setzt die Zahlen eines Knotens in seinen Text ein: {name} und {name%}. */
export const fuelle = (text, w = {}) => text.replace(/\{(\w+)(%?)\}/g, (_, k, p) => (p ? `${+(w[k] * 100).toFixed(1)}`.replace('.', ',') + ' %' : `${w[k]}`.replace('.', ',')));

/** Prüft den Aufbau eines Baums. Liefert die Fehler als Sätze. `kennt(knoten)` prüft seine Wirkung. */
export function pruefeBaum(baum, { stellen = 4, kennt = () => null } = {}) {
  const fehler = [], schon = new Set(); for (const a of baum.aeste) if (a.knoten.length !== stellen) fehler.push(`Ast ${a.name}: ${a.knoten.length} statt ${stellen} Knoten`); else if (a.meister && a.meister.length !== 2) fehler.push(`Ast ${a.name}: ${a.meister.length} statt 2 Meistertalente`);
  for (const k of alleKnoten(baum)) { if (schon.has(k.id)) fehler.push(`${k.id} gibt es doppelt`); schon.add(k.id); if (!k.name || k.text === undefined) fehler.push(`${k.id}: Name oder Text fehlt`); const g = kennt(k); if (g) fehler.push(`${k.id}: ${g}`); if (/\{|undefined|NaN/.test(fuelle(k.text ?? '', k.w))) fehler.push(`${k.id}: Im Text fehlt ein Wert`); }
  return fehler;
}
