// Die Seite „Relikte“: sechs Plätze der Stadt, alles Gefundene und die Paare, die zusammen mehr können.
import { zeichen } from './zeichen.js';
import { PLAETZE } from './relikte.js';

const bild = (d, extra = '') => `<span class="ding relikt" style="--s:${d ? d.farbe : '#4a4238'}" ${extra}>${d ? zeichen(d.zeichen, d.farbe) : ''}</span>`;

export function seiteRelikte(f) {
  const s = f.app.spiel, d = f.app.daten, r = s.relikte, alle = r.alle, kampf = s.zustand === 'welle', platz = f.reliktplatz;
  const plaetze = Array.from({ length: PLAETZE }, (_, i) => { const d = alle[r.an[i]]; return `<button class="rplatz${platz === i ? ' an' : ''}" data-a="rplatz" data-w="${i}" aria-label="Platz ${i + 1}: ${d?.name ?? 'leer'}">${bild(d)}<small>${d?.name ?? 'leer'}</small></button>`; }).join('');
  const eins = (k) => { const d = alle[k], an = r.an.includes(k); return `<div class="eintrag">${bild(d)}<p><b style="color:${d.farbe}">${d.name}</b><br>${d.text}</p>${an ? `<button data-a="rweg" data-w="${k}" ${kampf ? 'disabled' : ''}>Ablegen</button>` : `<button class="gruen" data-a="ran" data-w="${k}" ${kampf ? 'disabled' : ''}>Nutzen</button>`}</div>`; };
  const paare = r.paare.filter((p) => p.aus.some((k) => r.besitz.includes(k))).map((p) => ({ p, da: p.aus.filter((k) => r.besitz.includes(k)).length, gilt: r.gilt(p) })).sort((a, b) => b.gilt - a.gilt || b.da - a.da);
  return `<p class="tipp">Relikte gehören der Stadt und ändern die Regeln für alle. Sechs wirken zugleich. Es gibt sie nur von Bossen, Anführern und Wagnissen.${kampf ? ' Wechseln geht zwischen den Wellen.' : ''}</p>
    <div class="rplaetze">${plaetze}</div>
    <h2>Gefunden ${r.besitz.length}/${Object.keys(alle).length}</h2>${r.besitz.length ? [...r.besitz].sort((a, b) => r.an.includes(b) - r.an.includes(a)).map(eins).join('') : '<p>Noch keins. Der erste besiegte Boss hat sicher eins dabei.</p>'}
    ${paare.length ? `<h2>Paare</h2>${paare.map(({ p, da, gilt }) => `<div class="eintrag rezept${gilt ? ' gilt' : ''}"><span class="zut">${p.aus.map((k) => bild(alle[k], r.besitz.includes(k) ? '' : 'data-fehlt')).join('+')}</span><p><b class="${gilt ? 'gold' : ''}">${p.name}</b><br>${p.text}<br><small>${gilt ? 'Wirkt gerade.' : da === 2 ? 'Du hast beide. Lege sie zusammen an.' : `Es fehlt: ${p.aus.filter((k) => !r.besitz.includes(k)).map((k) => alle[k].name).join(', ')}`}</small></p>${da === 2 && !gilt ? `<button data-a="rpaar" data-w="${r.paare.indexOf(p)}" ${kampf ? 'disabled' : ''}>Nutzen</button>` : ''}</div>`).join('')}` : ''}`;
}

/** Führt eine Tat dieser Seite aus und liefert den Satz dazu. */
export function tueRelikte(f, a, w) {
  const r = f.app.spiel.relikte, alle = r.alle; if (a === 'rplatz') { f.reliktplatz = f.reliktplatz === +w ? null : +w; return ''; }
  if (a === 'rweg') { const q = r.lege(r.an.indexOf(w), null); return q.ok ? `Abgelegt: ${alle[w].name}` : q.grund; }
  if (a === 'ran') { const frei = r.an.indexOf(null), i = f.reliktplatz ?? (frei >= 0 ? frei : -1); if (i < 0) return 'Alle sechs Plätze sind belegt. Tippe oben auf den Platz, der frei werden soll.'; const q = r.lege(i, w); if (q.ok) f.reliktplatz = null; return q.ok ? `${alle[w].name} wirkt jetzt` : q.grund; }
  if (a === 'rpaar') { const p = r.paare[+w]; for (const k of p.aus) if (!r.an.includes(k)) { let i = r.an.indexOf(null); if (i < 0) i = r.an.findIndex((n) => !p.aus.includes(n)); const q = r.lege(i, k); if (!q.ok) return q.grund; } return `${p.name} wirkt jetzt`; }
  return null;
}
