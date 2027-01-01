// Kleines Bild im Browser am PC: ein eigenes kleines Fenster über allen anderen (Document Picture-in-Picture, Chrome und Edge ab 116, Firefox ab 151).
// Es zeigt dasselbe wie das schwebende Bild am Handy: Feld, Leben, Welle, dazu Anhalten und nächste Welle. Das Spiel selbst bleibt in seiner Seite.
// Solange das kleine Bild offen ist, gibt sein Fenster den Takt vor, denn eine verdeckte Seite bekommt vom Browser keine Bilder mehr.
const STIL = `*{box-sizing:border-box}html,body{height:100%;margin:0}body{display:grid;grid-template-rows:30px minmax(0,1fr) auto;background:#11151a;color:#f3ead8;font:600 15px/1 Barlow,system-ui,sans-serif;user-select:none;overflow:hidden}
header{display:flex;align-items:center;justify-content:center;gap:16px}#stand{padding:3px 8px;border-radius:9px;background:#ffffff1c;font-size:13px}#stand.kampf{background:#7a2d22}#stand.ruht{background:#ffd24a;color:#241a00}header [data-z]::before{margin-right:6px;content:attr(data-z);color:var(--f)}#flaeche{position:relative;min-height:0;overflow:hidden}canvas{position:absolute;inset:0;width:100%;height:100%}
#ruht{position:absolute;inset:0;display:grid;place-content:center;background:#0009;font-size:20px}#ruht[hidden]{display:none}nav{display:flex;gap:6px;padding:6px}button{flex:1;min-height:36px;padding:0 6px;border:1px solid #5b6670;border-radius:6px;background:#27313a;color:inherit;font:inherit;cursor:pointer}button:hover{background:#34414c}button:focus-visible{outline:2px solid #ffd24a;outline-offset:1px}button:disabled{opacity:.45;cursor:default}#los{border-color:#7fd45a;background:#2c5a2a}`;

/** Fenstergröße für ein Feld: 380 Punkte an der langen Seite, dazu Platz für Kopf und Knöpfe. */
export function mass(b, h) { const k = 380 / Math.max(b, h); return { width: Math.max(260, Math.round(b * k)), height: Math.max(180, Math.round(h * k)) + 78 }; }

export class Kleinbild {
  /** `bei(an)` ruft das Spiel, wenn das kleine Bild auf- oder zugeht, `taste(k)` ein Knopf darin. `welt` lässt sich in Tests ersetzen. */
  constructor({ bei, taste, geraet = globalThis.Geraet, welt = globalThis.window }) { Object.assign(this, { bei, taste, geraet, welt, fenster: null, kommt: false, zuletzt: '' }); }
  /** Die Apps haben eigene Wege. In einer eingebetteten Seite erlaubt der Browser kein zweites Fenster. */
  get kann() { const w = this.welt; return !this.geraet && !!w?.documentPictureInPicture && w.top === w; }
  get offen() { return !!this.fenster; }
  /** Wer gerade den Takt gibt: das kleine Fenster oder die Seite. */
  get takt() { return this.fenster ?? this.welt; }

  /** Muss direkt aus einem Klick oder Tastendruck kommen, sonst lehnt der Browser ab. Liefert, ob es offen ist. */
  async zeige(b, h) {
    if (!this.kann) return false; if (this.fenster || this.kommt) return true; this.kommt = true;
    try {
      const f = await this.welt.documentPictureInPicture.requestWindow(mass(b, h)), d = f.document;
      d.title = 'Labyrinthwacht'; d.documentElement.lang = 'de'; const s = d.createElement('style'); s.textContent = STIL; d.head.append(s);
      d.body.innerHTML = '<header><span id="leben" data-z="♥" style="--f:#ff4a4a"></span><span id="welle" data-z="⚑" style="--f:#5ab8ff"></span><span id="stand" role="status"></span></header><div id="flaeche"><canvas></canvas><div id="ruht" hidden>Angehalten</div></div><nav><button id="pause"></button><button id="los">Nächste Welle</button><button id="gross">Zum Spiel</button></nav>';
      const $ = (id) => d.getElementById(id); this.teile = { leben: $('leben'), welle: $('welle'), stand: $('stand'), ruht: $('ruht'), pause: $('pause'), los: $('los'), flaeche: $('flaeche') }; this.c = d.querySelector('canvas'); this.g = this.c.getContext('2d');
      $('pause').onclick = () => this.taste('pause'); $('los').onclick = () => this.taste('welle'); $('gross').onclick = () => { this.welt.focus(); this.schliesse(); };
      f.addEventListener('resize', () => this.bei(true)); f.addEventListener('pagehide', () => this.weg(f)); this.zuletzt = ''; this.fenster = f; this.bei(true); return true;
    } catch (e) { console.warn('Kleines Bild nicht möglich:', e.message); return false; } finally { this.kommt = false; }
  }
  schliesse() { const f = this.fenster; if (f) { this.weg(f); f.close(); } }
  weg(f) { if (this.fenster !== f) return; this.fenster = this.teile = this.c = this.g = null; this.bei(false); }

  /** Platz für das Feld in Punkten, danach richtet sich die Kamera. */
  get platz() { const r = this.teile.flaeche.getBoundingClientRect(); return { width: r.width, height: r.height }; }
  /** Überträgt das eben gemalte Bild. Muss im selben Zug wie das Malen laufen, danach ist die 3D-Fläche leer. */
  male(quelle) { if (!this.g || !quelle.width || !quelle.height) return; const c = this.c; if (c.width !== quelle.width || c.height !== quelle.height) { c.width = quelle.width; c.height = quelle.height; } else this.g.clearRect(0, 0, c.width, c.height); this.g.drawImage(quelle, 0, 0); }
  /** Schreibt nur, was sich geändert hat. */
  stelle({ leben, welle, pause, ruft, kampf = false }) {
    const t = this.teile, k = `${[leben, welle, pause, ruft, kampf]}`; if (!t || k === this.zuletzt) return; this.zuletzt = k;
    t.leben.textContent = leben; t.welle.textContent = welle; t.pause.textContent = pause ? 'Weiter' : 'Pause'; t.ruht.hidden = !pause; t.los.disabled = !ruft; t.stand.textContent = pause ? 'Pause' : kampf ? 'Welle läuft' : 'Bauzeit'; t.stand.className = pause ? 'ruht' : kampf ? 'kampf' : '';
    t.stand.ownerDocument.title = `${t.stand.textContent} · Labyrinthwacht`;
  }
}
