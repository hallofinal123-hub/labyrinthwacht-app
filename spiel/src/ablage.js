// Der Weg ins Netz: eine Datei in einem privaten GitHub-Repo des Spielers. Der Schlüssel dafür bleibt auf dem Gerät.
const DATEI = 'spielstand.json', NETZ = 'https://api.github.com/repos/', ZEIT = 20000;
const inText = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0)));
const inB64 = (t) => { const b = new TextEncoder().encode(t); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
export const REPO = /^[\w.-]{1,39}\/[\w.-]{1,100}$/;

export class Ablage {
  constructor({ repo, schluessel }, hole = (...a) => fetch(...a)) { if (!REPO.test(repo ?? '')) throw new Error('Der Name des Repos fehlt.'); Object.assign(this, { repo, schluessel, hole }); }
  async frage(pfad, o = {}) {
    let a; try { a = await this.hole(`${NETZ}${this.repo}${pfad}`, { ...o, cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${this.schluessel}`, ...(o.body ? { 'Content-Type': 'application/json' } : {}) }, signal: AbortSignal.timeout?.(ZEIT) }); } catch { throw new Error('Gerade keine Verbindung ins Internet.'); }
    if (a.status === 401) throw Object.assign(new Error('GitHub nimmt den Schlüssel nicht an. Er ist falsch oder abgelaufen.'), { zugang: true }); if (a.status === 403 || a.status === 429) throw Object.assign(new Error('Der Schlüssel darf hier nicht schreiben, oder GitHub bremst gerade.'), { zugang: a.status === 403 }); return a;
  }
  /** Prüft beim Einrichten: Repo da, privat, beschreibbar. */
  async pruefe() { const a = await this.frage(''); if (a.status === 404) throw Object.assign(new Error('Dieses Repo sieht der Schlüssel nicht. Hast du es beim Erstellen ausgewählt?'), { zugang: true }); if (!a.ok) throw new Error(`GitHub antwortet mit ${a.status}.`); if (!(await a.json()).private) throw new Error('Das Repo ist öffentlich. Für Spielstände nehme ich nur ein privates.'); }
  async lies() {
    const a = await this.frage(`/contents/${DATEI}`); if (a.status === 404) { await this.pruefe(); return null; } if (!a.ok) throw new Error(`GitHub antwortet mit ${a.status}.`); const o = await a.json(); let text = o.content; if (!text) { const b = await this.frage(`/git/blobs/${o.sha}`); if (!b.ok) throw new Error(`GitHub antwortet mit ${b.status}.`); text = (await b.json()).content; } // über 1 MB kommt der Inhalt getrennt
    let stand; try { stand = JSON.parse(inText(text)); } catch { throw new Error('Der Stand im Netz ist unlesbar. Er bleibt unberührt.'); } if (stand?.v !== 1 || typeof stand.partien !== 'object') throw new Error('Der Stand im Netz kommt aus einer neueren Fassung des Spiels.'); return { stand, marke: o.sha };
  }
  async schreibe(stand, marke) { const a = await this.frage(`/contents/${DATEI}`, { method: 'PUT', body: JSON.stringify({ message: 'Spielstand', content: inB64(JSON.stringify(stand)), ...(marke ? { sha: marke } : {}) }) }); if (a.status === 409 || a.status === 422) return { besetzt: true }; if (a.status === 404) throw Object.assign(new Error('Der Schlüssel darf in dieses Repo nicht schreiben.'), { zugang: true }); if (!a.ok) throw new Error(`GitHub antwortet mit ${a.status}.`); return { ok: true }; }
}
