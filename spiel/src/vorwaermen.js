// Übersetzt Shader, bevor sie gebraucht werden. Sonst steht das Bild beim ersten Gegner, Treffer oder Fund und beim Abschalten der Schatten kurz still.
import { traegt } from './bild3d/ausstattung3d.js';

/** Malt einmal, was erst in der Welle auftauchen kann: Gegner, auch unsichtbar und mit Leuchtrand, Geschoss, Geisterross oder Spiegelbild,
 * Ausrüstung am Helden, Turm mit Baugerüst, auch angetippt, Goldzahl und Beute. Neue Oberflächen aus `modelle.js` hier ergänzen.
 * Muss vor `bild.male` laufen, das übermalt alles noch im selben Bild. Liefert den Beutestein für `inRuhe`. */
export function waermeGegner(bild, spiel, art) {
  const { r, szene, kamera, sammler, modelle, glanz } = bild, g = modelle.gegner(art), u = modelle.gegner(art), fund = { x: -99, y: -99 };
  u.netze.forEach((m) => { m.material = (u.stoffe ?? modelle).verborgen; });
  const [geist, ruestung] = [modelle.spiegelhaft, modelle.heldstoff].map((stoff) => { const m = modelle.geschoss('pfeil'); m.material = stoff; return m; });
  const proben = [g, u, geist, ruestung, modelle.geschoss('pfeil'), modelle.turm('pfeil', 0), modelle.turm('pfeil', 0, modelle.turmGewaehlt)]; szene.add(...proben);
  bild.effekte.schreibe(0, -50, 0, '+1', '#ffd84a', 1); bild.gleicheDinge({ schatten: spiel.schatten, tuerme: spiel.tuerme, beute: { aktiv: [fund] } }, 0, 0); // beides liegt weit außerhalb, dort sieht es niemand
  const stein = bild.funde.get(fund).stein;
  szene.updateMatrixWorld(); sammler.fern = false; bild.gelaende.stelleFern(false); /* von Weitem gäbe es keine Ränder und keine vollen Bäume, die kämen sonst alle beim ersten Heranzoomen. `male` stellt beides neu */ sammler.leuchte(g.rumpf, '#ffffff', 1); sammler.umrande(ruestung, '#000000'); sammler.sammle([proben]); r.shadowMap.needsUpdate = bild.sonne.castShadow; bild.schattenUhr = 0; // der Schatten der Probe darf nicht stehen bleiben
  const abseits = []; szene.traverse((m) => { if (m.geometry && m.frustumCulled) { m.frustumCulled = false; abseits.push(m); } }); // auch, was gerade neben dem Bild steht: sonst kommt es beim ersten Schwenk alles auf einmal
  r.setRenderTarget(glanz.geht ? glanz.bild : null); for (const m of [bild.effekte.zahlen.aktiv.at(-1).m, stein]) r.compile(m, kamera, szene); r.render(szene, kamera);
  if (modelle.grob) { bild.gelaende.stelleFern(true); r.shadowMap.needsUpdate = bild.sonne.castShadow; r.render(szene, kamera); } r.setRenderTarget(null); // die Bäume einmal nah, einmal fern: sonst entsteht die andere Fassung beim ersten Zoomen
  for (const m of abseits) m.frustumCulled = true;
  szene.remove(...proben); bild.lege(g); bild.lege(u); return stein;
}

/** Was erst jetzt geht, weil der Held geladen sein muss: sein Aufblitzen bei Treffern und von allem die Fassung ohne Schatten.
 * Auf schwachen Geräten schaltet die Automatik die Schatten mitten in der Welle ab.
 * Liefert eine Funktion, die je Aufruf höchstens `ms` lang arbeitet und wahr meldet, solange noch etwas fehlt. */
export function inRuhe({ r, szene, kamera, glanz, sonne, guete, heldModelle, beutestoffe }, stein, ms = 3) {
  const alles = [...heldModelle.values()].flatMap((g) => g.netze.filter((m) => m.fein).map((m) => [m, m.fein.blitz]));
  for (const stoff of Object.values(beutestoffe).flat()) alles.push([stein, stoff]);
  szene.traverse((m) => { if (m.material && m.layers.mask) alles.push([m, m.material]); }); // Ebene 0 aus: malt das Bündel, nicht das Teil selbst. Auch Verstecktes, etwa Ringe: die Schutzblase nutzt denselben Shader
  const liste = sonne.castShadow && guete.wahl !== 'hoch' ? [...alles.map((a) => [...a, true]), ...alles] : alles;
  return () => {
    const bis = performance.now() + ms, licht = sonne.castShadow; r.setRenderTarget(glanz.geht ? glanz.bild : null);
    try { while (liste.length && performance.now() < bis) { const [m, stoff, ohne] = liste.pop(), alt = m.material; sonne.castShadow = licht && !ohne; m.material = stoff; try { r.compile(m, kamera, szene); } finally { m.material = alt; } } }
    finally { sonne.castShadow = licht; r.compile(kamera, kamera, szene); r.setRenderTarget(null); } // leerer Lauf: three.js merkt sich sonst „kein Schattenlicht“ und baut im nächsten Bild die Schattenshader neu
    return liste.length > 0;
  };
}

/** Auf dem Handy zeigt das ganze Feld gröbere Körper. Beim ersten Herauszoomen entstünden alle in einem Bild.
 * Liefert für jedes Teil, dem seine grobe Form oder Schattenform noch fehlt, einen kleinen Auftrag. */
export function fehlendeFormen({ sammler, modelle, heldModelle, tuerme, gegner }) {
  const liste = []; if (!modelle.grob) return liste;
  for (const g of [...gegner.values(), ...tuerme.values(), ...heldModelle.values()]) g.traverse((m) => {
    if (!m.isMesh || m.istRand || m.isInstancedMesh) return; const form = m.voll ?? m.geometry;
    if (m.isSkinnedMesh) { if (!sammler.grobe.has(form)) liste.push(() => sammler.gleich(form)); return; }
    if (sammler.stoffe.has(m.material) && !(sammler.grobe.has(form) && sammler.schatten.has(form))) liste.push(() => { const b = sammler.bei(m.material); b.form(sammler.gleich(form)); b.form(sammler.schattenform(form)); });
  });
  return liste;
}

/** Baut eine Gegnerart fertig, bevor sie zum ersten Mal kommt: Körper, gröbere Fassungen und am Ende ihr Bild. Je Schritt ein kleines Stück.
 * Sonst entsteht alles in dem Bild, in dem der erste durchs Tor tritt. */
export function* bereiteGegner(bild, art, male) {
  const { modelle, sammler } = bild; if (modelle.fremde?.kennt(art)) yield* modelle.fremde.bereite(art, modelle.grob); yield;
  const g = bild.frei[art]?.at(-1) ?? modelle.gegner(art); if (!bild.frei[art]?.length) { g.visible = false; (bild.frei[art] ??= []).push(g); } yield;
  yield* bereiteTeile(g, modelle, sammler); male(art);
}
/** Meldet die Formen aller Teile beim Bündel an, dazu ihre gröberen Fassungen. */
function* bereiteTeile(g, modelle, sammler) {
  const teile = []; g.traverse((m) => { if (m.isMesh && !m.isSkinnedMesh && !m.isInstancedMesh && sammler.stoffe.has(m.material)) teile.push(m); });
  for (const m of teile) { const form = m.geometry, b = sammler.bei(m.material); if (sammler.fern) b.form(sammler.gleich(form)); else b.form(form); yield; if (modelle.grob) { b.form(sammler.gleich(form)); yield; b.form(sammler.schattenform(form)); yield; } }
}

/** Figuren, die ein Held rufen kann: Begleiter, Diener, Spiegelbilder. Bodenzeichen wie das Totem zählen nicht dazu, sie sind keine Figuren. */
const ZEICHEN = new Set(['totem', 'wall', 'dickicht', 'knochen', 'banner', 'mine']);
export function begleiter({ helden, daten }) {
  const da = new Set(), suche = (o) => { if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (k === 'figur') { if (!ZEICHEN.has(v)) da.add(v); } else suche(v); };
  for (const h of helden) { suche(h.daten.faehigkeiten.map((k) => daten.helden.faehigkeiten[k])); suche(daten.spaet?.helden[h.id]); } return [...da];
}
/** Baut einen Begleiter, bevor er zum ersten Mal gerufen wird. Sonst entsteht er in dem Bild, in dem gekämpft wird. */
export function* bereiteBegleiter(bild, figur) {
  const { modelle, sammler } = bild, frei = (bild.freieGeister ??= {}); if (frei[figur]?.length || [...bild.geister.values()].some((g) => g.art === figur)) return; yield* modelle.bereite(figur);
  const g = bild.neuerGeist(figur); g.visible = false; (frei[figur] ??= []).push(g); yield; yield* bereiteTeile(g, modelle, sammler);
}
/** Baut, was ein Held aus dem Lager anlegen könnte. Im Kampf legt er es dann ohne Pause an. */
export function* bereiteAusstattung(bild, held, code) { const d = held.ding(code); if (d?.platz) for (const t of traegt({ plaetze: [d.platz], tasche: [code], ding: () => d })) { bild.modelle.ausstattung(t); yield; } }
