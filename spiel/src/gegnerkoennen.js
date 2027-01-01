// Was die sechs neueren Gegner und die Bosse Morgran und Skara können. Ohne Grafik.
// Die Werte stehen in gegner.json unter `kann` und `koennen`. Alles, was sich ein Gegner merkt, liegt in `g.k` und beginnt mit jedem Gegner neu.
const weit = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/** Regulärer Bodengegner: kein Boss, kein Flieger, keine Blüte. */
const laeufer = (g) => !g.daten.leben && !g.daten.flug && !g.daten.ding;
const gebannt = (s, g) => g.stummBis > s.zeit || g.bannBis >= s.zeit;

const SCHRITT = {
  /** Knochentrommler: holt sichtbar aus. Eine Betäubung dabei bricht den Schlag ab. */
  trommel(s, g, k, dt) {
    const z = g.k; z.uhr ??= k.erst; if (g.betaeubt > 0) { if (z.holt > 0) { z.holt = 0; z.uhr = k.alle; s.melde('gegnerkraft', { art: 'gestoert', g, x: g.x, y: g.y }); } return; }
    if (z.holt > 0) {
      if ((z.holt -= dt) > 0) return; z.holt = 0; z.uhr = k.alle;
      const ziele = s.umkreis(g.x, g.y, k.radius, g).filter((q) => laeufer(q) && q.daten.kann?.art !== 'trommel').sort((a, b) => weit(a, g) - weit(b, g)).slice(0, k.zahl);
      for (const q of ziele) { q.marsch = k.tempo; q.marschBis = s.zeit + k.dauer; } s.melde('gegnerkraft', { art: 'trommel', g, x: g.x, y: g.y, r: k.radius, ziele }); return;
    }
    if ((z.uhr -= dt) <= 0) z.holt = k.ausholen;
  },
  /** Windrochen: nach einer Strecke zieht er die Flossen an und gleitet dann schneller. Bremsen wirken weiter. */
  schub(s, g, k, dt) {
    const z = g.k; if (z.gleitet > 0) { z.gleitet -= dt; if (z.gleitet <= 0) z.flog = 0; return; } if (g.betaeubt > 0) return;
    if (z.holt > 0) { if ((z.holt -= dt) > 0) return; z.holt = 0; z.gleitet = k.dauer; g.sturm = 1 + k.tempo; g.sturmBis = s.zeit + k.dauer; s.melde('gegnerkraft', { art: 'schub', g, x: g.x, y: g.y }); return; }
    if ((z.flog ??= -k.einfuehrung) >= k.felder) z.holt = k.ausholen;
  },
  /** Harzschnecke: lässt nach je drei gelaufenen Feldern einen Tropfen zurück. */
  harz(s, g, k) {
    const z = g.k; if ((z.lief ?? 0) < k.felder) return; if (s.tropfen.filter((t) => t.von === g && t.nr === g.nr).length >= k.hoechstens) return;
    z.lief = 0; s.tropfen.push({ x: g.x, y: g.y, bis: s.zeit + k.dauer, dauer: k.dauer, von: g, nr: g.nr, k }); s.melde('gegnerkraft', { art: 'harz', g, x: g.x, y: g.y });
  },
  /** Aschenläufer: glüht ab halbem Leben einmal auf. Frost oder Betäubung am Ende der Zündzeit löscht ihn. */
  glut(s, g, k, dt) {
    const z = g.k; if (z.holt === undefined) { if (g.lp > g.maxLp * k.schwelle) return; z.holt = k.ausholen; s.melde('gegnerkraft', { art: 'zuendet', g, x: g.x, y: g.y }); return; }
    if (z.holt <= 0 || (z.holt -= dt) > 0) return; z.holt = 0; z.aus = g.bremszeit > 0 || g.betaeubt > 0; if (!z.aus) { z.zuendOrt = { x: g.x, y: g.y, rest: g.rest }; g.sturm = 1 + k.tempo; g.sturmBis = s.zeit + k.dauer; }
    s.melde('gegnerkraft', { art: z.aus ? 'geloescht' : 'glut', g, x: g.x, y: g.y });
  },
  /** Laternenmotte: zieht nach dem Aufleuchten bis zu zwei Schützen auf sich. */
  locken(s, g, k, dt) {
    const z = g.k; z.uhr ??= k.erst; if (g.betaeubt > 0) { if (z.holt > 0) { z.holt = 0; z.uhr = k.alle; } return; }
    if (z.holt > 0) {
      if ((z.holt -= dt) > 0) return; z.holt = 0; z.uhr = k.alle; const l = s.tuerme.filter((t) => lockbar(s, t) && weit(t, g) <= s.reichweite(t)).sort((a, b) => weit(a, g) - weit(b, g)).slice(0, k.zahl);
      for (const t of l) t.lockung = { g, nr: g.nr, bis: s.zeit + k.dauer, wieder: s.zeit + k.alle }; if (l.length) s.melde('gegnerkraft', { art: 'locken', g, x: g.x, y: g.y, tuerme: l }); return;
    }
    if ((z.uhr -= dt) <= 0 && s.zielbar(g)) z.holt = k.ausholen;
  },
};

/** Türme, die eine Motte ablenken kann: Einzelschuss gegen Flieger, übliche Zielwahl, keine Wachtürme, keine Bossjäger. */
export function lockbar(s, t) {
  const d = t.daten; return !!d.typ && !!d.luft && !!d.tempo && t.ziel === 'erster' && !(t.lahmBis > s.zeit) && !(t.lockung?.wieder > s.zeit) && !(d.sicht || d.held || d.flaeche || d.umkreis || d.ziele || d.stampft || d.strahl || d.wachen || d.boden || d.salve || d.raketen || d.zieht || d.bossfaktor || d.seele || d.aura || d.spiegelt);
}
/** Auf wen ein abgelenkter Turm zielt. Fällt die Motte oder fliegt sie aus der Reichweite, ist er sofort wieder frei. */
export function gelockt(s, t) {
  const l = t.lockung; if (!l?.g) return null; if (l.bis > s.zeit && !l.g.weg && l.g.nr === l.nr && t.ziel === 'erster' && s.zielbar(l.g) && weit(l.g, t) <= s.reichweite(t) && !s.wacht.marken) return l.g; l.g = null; return null;
}

/** Einmal je Schritt für jeden Gegner mit `kann`, auch wenn er betäubt ist. */
export function gegnerSchritt(s, g, dt) { SCHRITT[g.daten.kann.art]?.(s, g, g.daten.kann, dt); }
/** Zählt echte Strecke, nicht Zeit. */
export function gelaufen(g, weg) { const z = g.k; if (z.holt > 0 || z.gleitet > 0) return; if (g.daten.kann.art === 'schub') z.flog = (z.flog ?? -g.daten.kann.einfuehrung) + weg; if (g.daten.kann.art === 'harz') z.lief = (z.lief ?? 0) + weg; }

/** Harztropfen: Der erste verletzte Bodengegner, der darüberläuft, heilt sich. Wer nicht heilen darf, verbraucht keinen. */
export function tropfenSchritt(s) {
  if (!s.tropfen.length) return;
  for (const t of s.tropfen) for (const g of s.gegner.aktiv) {
    if (g.weg || g.liegt > 0 || g.lp >= g.maxLp || !laeufer(g) || g.daten.kann?.art === 'harz' || g.stummBis > s.zeit || g.harzBis > s.zeit || weit(t, g) > t.k.radius) continue;
    const n = s.heile(g, g.maxLp * t.k.heilt, [g], t); g.harzBis = s.zeit + t.k.sperre; t.bis = 0; s.melde('gegnerkraft', { art: 'harzheilung', g, x: g.x, y: g.y, summe: n }); break;
  }
  s.tropfen = s.tropfen.filter((t) => t.bis > s.zeit);
}

/** Direkter Treffer. Liefert den Schaden, der durchkommt. Was ein Angreifer im selben Augenblick mehrfach austeilt, zählt als ein Treffer. */
export function direkt(s, g, menge, quelle) {
  const k = g.daten.kann; if (k?.art === 'platten') { const z = g.k; if (z.um === s.zeit && z.wer === quelle) return menge * z.mal; if (g.platten > 0) { g.platten--; z.um = s.zeit; z.wer = quelle; z.mal = 1 - k.minder; s.melde('gegnerkraft', { art: 'platte', g, x: g.x, y: g.y, noch: g.platten }); return menge * z.mal; } }
  if (g.k.hall) stoere(s, g, quelle); return menge;
}
/** Schützt vor dem Schaden, solange die Hülle hält. */
export function huelle(s, g, menge) { if (!(g.huelle > 0)) return menge; if (g.huelleBis <= s.zeit) { g.huelle = 0; return menge; } if (gebannt(s, g)) return menge; const n = Math.min(g.huelle, menge); g.huelle -= n; if (g.huelle <= 1e-6) { g.huelle = 0; s.melde('gegnerkraft', { art: 'huelleweg', g, x: g.x, y: g.y }); } return menge - n; }

// ---------- Morgran ----------
/** Ein weiterer Angreifer löscht einen Riss an der Glocke. Jeder Turm und jeder Held zählt einmal. */
export function stoere(s, g, quelle) {
  const h = g.k.hall; if (!h || !quelle || h.wer.has(quelle)) return; h.wer.add(quelle); const noch = h.braucht - h.wer.size; s.melde('gegnerkraft', { art: 'riss', g, x: g.x, y: g.y, noch });
  if (noch <= 0) { g.k.hall = null; g.k.schief = s.zeit + 3; s.melde('gegnerkraft', { art: 'hallbruch', g, x: g.x, y: g.y }); }
}
function hallSchritt(s, g, dt) {
  const k = g.daten.koennen, z = g.k; if (!z.halb && g.lp <= g.maxLp * k.phase) { z.halb = true; s.melde('gegnerkraft', { art: 'glockebricht', g, x: g.x, y: g.y }); }
  const h = z.hall; if (!h || g.betaeubt > 0 || (h.rest -= dt) > 0) return; z.hall = null; if (gebannt(s, g)) return;
  g.huelle = g.huelleVoll = g.maxLp * k.schild; g.huelleBis = s.zeit + k.dauer; g.huelleDauer = k.dauer; s.melde('gegnerkraft', { art: 'hall', g, x: g.x, y: g.y, r: 1.8 });
}

// ---------- Skara ----------
function lasseBluehen(s, g, k) {
  const n = s.erzeuge({ art: 'bluete', welle: g.welle, lp: g.maxLp * k.lp }), w = g.winkel + Math.PI / 2 * (g.k.bluete % 2 ? 1 : -1);
  Object.assign(n, { x: g.x + Math.cos(w) * 0.42, y: g.y + Math.sin(w) * 0.42, kachel: g.kachel, zielKachel: g.kachel, etappe: g.etappe, rest: 9999, gold: 0, torMal: 9, von: g, vonNr: g.nr, bis: s.zeit + k.dauer }); return n;
}
/** Blüten warten auf ihren Rückimpuls. Ohne ihren Hirsch verwelken sie. */
export function bluetenSchritt(s, n) {
  const g = n.von, k = g?.daten.koennen; if (!g || g.weg || g.nr !== n.vonNr) { n.weg = true; return; } if (n.bis > s.zeit) return; n.weg = true;
  const heilt = !gebannt(s, g); if (heilt) s.heile(g, g.maxLp * k.heilt, [g, n]); s.melde('gegnerkraft', { art: heilt ? 'bluetenheilung' : 'bluetewelkt', g, n, x: n.x, y: n.y, summe: g.maxLp * k.heilt });
}
export function blueteFaellt(s, n) { n.weg = true; const g = n.von, k = g?.daten.koennen; if (g && !g.weg && g.nr === n.vonNr) { g.sturm = 1 - k.bremst; g.sturmBis = s.zeit + k.bremsdauer; } s.melde('gegnerkraft', { art: 'bluetefaellt', g, n, x: n.x, y: n.y }); }

export const NEUE_BOSSE = {
  bronzehall(s, g, k) { const dauer = g.k.halb ? k.ausholenHalb : k.ausholen; g.k.hall = { rest: dauer, dauer, braucht: k.quellen, wer: new Set() }; return { form: 'bronzehall', ziele: [], dauer }; },
  /** Je Schwelle genau eine Blüte. Fallen mehrere Schwellen auf einmal, folgen sie im Abstand von `alle` Sekunden. */
  geweihbluete(s, g, k) { const i = g.k.bluete ?? 0; if (i >= k.schwellen.length || g.lp > g.maxLp * k.schwellen[i]) return false; g.k.bluete = i + 1; const n = lasseBluehen(s, g, k); return { form: 'geweihbluete', ziele: [{ x: n.x, y: n.y }], n }; },
};
/** Läuft in jedem Schritt, unabhängig von der Uhr der Fähigkeit. */
export function bossTakt(s, g, dt) { if (g.daten.koennen.art === 'bronzehall') hallSchritt(s, g, dt); }
