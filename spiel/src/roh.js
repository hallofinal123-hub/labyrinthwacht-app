// Packt Text aus den Datendateien in Bytes um. Der frühere Weg rief je Zeichen eine Funktion auf, bei 20 Millionen Zeichen kostete das beim Start den größten Teil der Rechenzeit.
/** Base64 zu Bytes. Kann der Browser es selbst, macht er es selbst. */
export function roh(text) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(text);
  const s = atob(text), n = s.length, b = new Uint8Array(n); for (let i = 0; i < n; i++) b[i] = s.charCodeAt(i); return b;
}
