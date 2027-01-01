// „Zurück“ an einer Stelle: Zurück-Geste und -Taste von Android, Esc am PC, der Knopf unten am Daumen und im Handy-Browser dessen Zurück.
// Jedes Mal geht es genau einen Schritt zurück, dorthin, woher man kam.
const $ = (id) => document.getElementById(id);
const RUHE = 400, VORRAT = 4; // So lange schluckt die Leiste Tipps nach dem Schließen. So viele Schritte hält der Browser bereit.

export class Zurueck {
  constructor(app, ui) {
    this.app = app; this.ui = ui; this.taub = 0; $('daumen').onclick = () => { this.gehe(); this.taub = performance.now() + RUHE; };
    // Unter dem Knopf liegt „Welle starten“: Ein Tipp zu viel darf dort nichts auslösen.
    for (const art of ['pointerdown', 'click']) $('leiste').addEventListener(art, (e) => { if (performance.now() < this.taub) { e.stopPropagation(); e.preventDefault(); } }, true);
    if (!window.Geraet && !window.Capacitor && matchMedia('(pointer:coarse)').matches) this.imBrowser();
  }

  /** Einen Schritt zurück. false: Hier gibt es kein Zurück, die App darf in den Hintergrund. */
  gehe() {
    const u = this.ui, k = $('karte'); if (window.__vorspann?.offen) return window.__vorspann.ueberspringe();
    if (u.plaetze.offen) { u.plaetze.zurueck(); return true; } if (u.rang.offen) { u.rang.schliesse(true); return true; }
    if (u.auswahl.offen) { u.auswahl.zurueck(); return true; } if (u.einstellungen.offen) { u.einstellungen.schliesse(); return true; } if (u.fenster.offen) { u.fenster.zurueck(); return true; }
    if (k.classList.contains('an')) { if (u.kartezurueck) { k.classList.remove('an'); u.kartezurueck(); } return true; } // Ohne Weg zurück muss man wählen, zum Beispiel einen Segen
    if (u.vorbereitung.offen) { u.vorbereitung.zurueck(); return true; } if (u.spielmenue.offen) { u.spielmenue.schliesse(); return true; } if (u.haupt.offen) return u.haupt.zurueck(); if (!this.app.laeuft) return false;
    if (u.horn.brichAb()) return true; if (u.schnell.offen) { u.schnell.schliesse(); return true; } if (u.trupp.offen || u.trupp.punkte) { u.trupp.schliesse(); return true; } if (u.wahl || u.art) { u.abwahl(); return true; } u.menue(); return true;
  }

  /** Der Browser kennt nur seinen Verlauf. Einige Einträge auf Vorrat, nach jedem Tipp aufgefüllt, fangen sein Zurück ab. */
  imBrowser() {
    const n = () => history.state?.schritt ?? 0;
    addEventListener('pointerup', () => { try { for (let i = n() + 1; i <= VORRAT; i++) history.pushState({ schritt: i }, ''); } catch { /* dann verlässt Zurück eben die Seite */ } });
    addEventListener('popstate', () => { if (!this.gehe()) history.go(-n() - 1); });
  }
}
