// Alle Größen an einer Stelle, in Rasterzellen (1 K = 1 Feld). Gemessen wird mit werkzeuge/pruefung/masstafel.cjs.
/** Neigung der Kamera über dem Boden (Bogenmaß) und senkrechter Blickwinkel (Grad). */
export const KAMERA = { neigung: 0.93, blick: 30 };
/** Gemeinsamer Faktor aller Helden. Dazu kommt `groesse` je Held aus daten/helden.json. */
export const HELDGROESSE = 1.3;
/** Faktor je Gegner und je Begleiter. */
export const GROESSE = { ghul: 1.22, ratte: 1.25, luchs: 1.12, ritter: 1.24, kraehe: 1.25, riese: 1.12, meuchler: 1.24, schamane: 1.16, skelett: 1.22, golem: 1.02, baer: 1.1, daemon: 1.15, treant: 1.05, waechter: 1.13, lindwurm: 1.05, spinnling: 1.15, brutmutter: 1.05, kupferkaefer: 1.3, knochentrommler: 1.17, windrochen: 1.12, harzschnecke: 1.2, aschenlaeufer: 1.16, laternenmotte: 1.22, glockengiesser: 1.3, dornenhirsch: 1.0, bluete: 1.1, sturmherr: 1.2, eisenkoloss: 1.2, nebelkoenigin: 1.26, geschuetz: 0.95, eber: 1.25, spiegelbild: 1.4, geisterross: 1.05, marionette: 1.1 };
/** So hoch darf ein Turm ohne Juwel werden, sonst steht er als Wand vor der nächsten Reihe. */
const HOECHSTENS = 2.05;
/** Jede Ausbaustufe macht den Turm etwas höher. Breiter wird nur der Kern, der Fuß bleibt in seiner Zelle. */
export const turmmass = (hoehe, stufe) => ({ hoch: Math.min(1 + stufe * 0.036, HOECHSTENS / hoehe), breit: 1 + Math.min(stufe, 3) * 0.02 });

/** Halbe Breite des Sockels je Stufe. Zwischen zwei Nachbarn bleibt eine Fuge, der Weg daneben frei. */
const FUSS = [0.42, 0.425, 0.43, 0.44, 0.445, 0.45], KERN = 0.3;
/** Halbe Breite, mit der die Teile gebaut sind: ab Stufe IV steht die Festung ringsum. */
const roh = (stufe) => (stufe > 2 ? 0.655 : [0.475, 0.485, 0.52][stufe]);
const enge = (stufe) => { const s = Math.min(stufe, 5); return (FUSS[s] - KERN) / (roh(s) - KERN); };
/** Drehende Köpfe: ab hier werden Rohre und Bögen herangerückt, und wie stark. */
const KOPF = { kern: 0.38, eng: 0.72 };
/** Rückt alles, was über den Kern hinausragt, an ihn heran. Der Kern behält seine Masse, der Turm wirkt dadurch schwerer. `dreht`: im Kreis statt je Achse, für den drehenden Kopf. */
export function schlank(form, stufe, dreht = false, eng = dreht ? KOPF.eng : enge(stufe)) {
  const kern = dreht ? KOPF.kern : KERN;
  const p = form.attributes.position, n = form.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), z = p.getZ(i);
    if (dreht) { const l = Math.hypot(x, z); if (l > kern) { const f = (kern + (l - kern) * eng) / l; p.setX(i, x * f); p.setZ(i, z * f); } continue; }
    const ex = Math.abs(x) > kern, ez = Math.abs(z) > kern; if (!ex && !ez) continue;
    if (ex) p.setX(i, rueck(x, kern, eng)); if (ez) p.setZ(i, rueck(z, kern, eng));
    x = n.getX(i) / (ex ? eng : 1); z = n.getZ(i) / (ez ? eng : 1); const y = n.getY(i), l = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / l, y / l, z / l);
  }
  return form;
}
const rueck = (v, kern, eng) => Math.sign(v) * (kern + (Math.abs(v) - kern) * eng);
/** Dieselbe Verschiebung für einen einzelnen Ort [x, y, z]. */
export function schlankOrt([x, y, z], stufe) { const eng = enge(stufe), f = (v) => (Math.abs(v) > KERN ? rueck(v, KERN, eng) : v); return [f(x), y, f(z)]; }
/** Abstand der Mündung von der Mitte, passend zum herangerückten Kopf. */
export const schlankVor = (v) => (v > KOPF.kern ? KOPF.kern + (v - KOPF.kern) * KOPF.eng : v);
/** Ort eines beweglichen Teils am drehenden Kopf, im Kreis herangerückt wie der Kopf selbst. */
export const schlankKopf = ([x, y, z]) => { const l = Math.hypot(x, z), f = l > KOPF.kern ? schlankVor(l) / l : 1; return [x * f, y, z * f]; };
