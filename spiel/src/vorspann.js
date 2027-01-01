// Ladebild mit Teaser. Läuft als gewöhnliches Skript vor allem anderen, damit vom ersten Augenblick an ein fertiges Bild steht.
// Beim ersten Start läuft der Teaser ganz, danach steht nur ein Bild mit Logo, und zwar so lange, wie wirklich geladen wird. Antippen überspringt.
// main.js meldet den Fortschritt über schritt() und das Ende über fertig(). window.__startbilder füllt nur die Fassung als eine Datei.
(() => {
  const DAUER = 14600, LANG = 20000, W = document.getElementById('vorspann'), bilder = [...W.querySelectorAll('img')], text = W.querySelector('.vfuss span'), balken = W.querySelector('.vfuss u');
  const merke = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
  const still = () => (merke('labyrinth-ruhig') ?? (matchMedia('(prefers-reduced-motion: reduce)').matches ? '1' : '0')) === '1';
  let film = false, bereit = false, offen = true, uhr = 0, anteil = 0.04, danach = null, fehler = false;
  const setze = (b) => { if (b.getAttribute('src')) return; const n = `${innerWidth > innerHeight ? 'quer' : 'hoch'}-${b.dataset.b}`; b.decoding = 'async'; b.src = window.__startbilder?.[n] ?? `daten/start/${n}.webp`; };
  const schreibe = () => { if (!fehler) text.textContent = bereit ? (film ? 'Tippen zum Überspringen' : '') : 'Das Spiel wird geladen'; };
  function zeigeFilm() {
    film = true; for (const b of bilder) { b.classList.remove('da'); setze(b); } const los = () => { if (!film || !offen) return; W.classList.add('film'); uhr = setTimeout(ende, DAUER); };
    W.classList.remove('kurz', 'still', 'film'); void W.offsetWidth; schreibe(); Promise.race([bilder[0].decode().catch(() => {}), new Promise((f) => setTimeout(f, 1500))]).then(los);
  }
  /** Ein Bild und das Logo. Bei jedem Start ein anderes, zuerst das mit den Helden. */
  function zeigeBild(nr) { film = false; clearTimeout(uhr); for (const b of bilder) b.classList.remove('da'); const b = bilder.at(nr); setze(b); b.classList.add('da'); W.classList.remove('film'); W.classList.add(still() ? 'still' : 'kurz'); schreibe(); }
  function ende() { film = false; clearTimeout(uhr); merke('labyrinth-teaser', '1'); schreibe(); if (bereit) geh(); }
  function geh() {
    if (!offen) return; offen = false; W.classList.add('geht'); document.documentElement.classList.remove('vorspann'); window.__app?.wecke?.(); const f = danach; danach = null; f?.();
    setTimeout(() => { if (!offen) { W.hidden = true; W.classList.remove('film', 'kurz'); } }, 750);
  }
  function tippe() { if (!offen || fehler) return; if (film) { const b = bereit; ende(); if (!b) zeigeBild(-1); } }
  W.addEventListener('click', tippe); addEventListener('keydown', (e) => { if (offen) { e.stopPropagation(); if (['Enter', ' ', 'Escape'].includes(e.key)) { e.preventDefault(); tippe(); } } }, true);
  /** Erst wenn es danach noch hängt, war der Fehler wirklich einer. */
  const klappt = (was) => { if (bereit || fehler) return; fehler = true; film = false; clearTimeout(uhr); if (!W.classList.contains('kurz')) zeigeBild(-1); text.textContent = was; const k = document.createElement('button'); k.textContent = 'Neu laden'; k.onclick = (e) => { e.stopPropagation(); location.reload(); }; text.after(k); };
  let gestolpert = false; const stolpere = () => { if (bereit || gestolpert) return; gestolpert = true; setTimeout(() => klappt('Das Laden hat nicht geklappt. Prüfe die Verbindung und lade neu.'), 6000); };
  addEventListener('unhandledrejection', stolpere); addEventListener('error', (e) => { if (e.target === window || e.target?.tagName === 'SCRIPT') stolpere(); }, true); setTimeout(() => { if (!bereit && !fehler) text.textContent = 'Das dauert länger als sonst, das Spiel lädt noch'; }, LANG);
  document.documentElement.classList.add('vorspann');
  window.__vorspann = {
    get offen() { return offen; },
    schritt(a) { anteil = Math.max(anteil, a); balken.style.transform = `scaleX(${anteil})`; },
    fertig() { if (bereit) return; this.schritt(1); bereit = true; W.classList.add('bereit'); W.querySelector('.vfuss button')?.remove(); fehler = false; schreibe(); if (!film) setTimeout(geh, 250); },
    ueberspringe() { if (!offen || !bereit) return false; tippe(); return true; },
    /** Aus dem Startmenü: noch einmal ganz ansehen. */
    zeige(tue) { if (offen) return; offen = true; danach = tue; W.hidden = false; W.classList.remove('geht'); document.documentElement.classList.add('vorspann'); if (still()) { film = true; for (const b of bilder) b.classList.remove('da'); setze(bilder[4]); bilder[4].classList.add('da'); W.classList.add('still'); text.textContent = 'Tippen zum Schließen'; } else zeigeFilm(); },
  };
  const n = +(merke('labyrinth-starts') ?? 0); merke('labyrinth-starts', String(n + 1)); if (merke('labyrinth-teaser') === '1' || still()) { zeigeBild([4, 1, 3, 2, 0][n % 5]); if (still()) merke('labyrinth-teaser', '1'); } else zeigeFilm();
})();
