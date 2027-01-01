// Nur auf der Spielseite: nimmt das Ladebild weg, sobald das Spiel da ist, und sagt Bescheid, wenn es nicht klappt.
(() => {
  const w = document.getElementById('warten'), text = w.querySelector('span'), beginn = Date.now(); let fehler = false;
  const knopf = () => { if (w.querySelector('button')) return; const b = document.createElement('button'); b.textContent = 'Neu laden'; b.style.cssText = 'min-height:48px;padding:8px 22px;font-size:18px'; b.onclick = () => location.reload(); w.append(b); };
  const falsch = () => { if (!w.isConnected) return; fehler = true; text.textContent = 'Das Laden hat nicht geklappt. Prüfe die Verbindung und lade neu. Hilft das nicht, ist der Browser vielleicht zu alt.'; knopf(); };
  addEventListener('unhandledrejection', falsch); addEventListener('error', falsch, true);
  const uhr = setInterval(() => {
    if (window.__app?.ui) { clearInterval(uhr); w.remove(); return; }
    if (!fehler && Date.now() - beginn > 20000) { text.textContent = 'Die Verbindung ist langsam, das Spiel lädt noch …'; knopf(); }
  }, 200);
})();
