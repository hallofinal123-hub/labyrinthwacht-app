// Weiche Bewegung der fein modellierten Helden: ein Körper mit Knochen statt starrer Teile. Knie, Ellbogen, Hüfte und Saum biegen sich.
// Liest nur den Spielzustand, ändert ihn nie. Schritte hängen am zurückgelegten Weg: Ein Fuß, der steht, bleibt am Boden stehen.
import * as T from '../../lib/three.min.js';

const PI = Math.PI, PI2 = PI * 2, sin = Math.sin, cos = Math.cos, klemm = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const weich = (a, b, v) => { const t = klemm((v - a) / (b - a)); return t * t * (3 - 2 * t); }, misch = (a, b, t) => a + (b - a) * t;

/**
 * Eigenart je Held. wucht: wie schwer er auftritt (0 leicht, 1 schwer). hieb: Art des Angriffs, siehe HIEBE. arm: das Glied mit der Waffe. wechsel: schlägt abwechselnd mit beiden. polster: ausladende Schulterstücke bleiben an der Schulter.
 * ellbogen und hand im Raum der Schulter, x nach außen. griff: ab dieser Ebene [x, y, z, Abstand, unten, oben, Abstand oben] gehört ein Punkt zur Waffe in der Hand und lässt sich eigens kippen, ebenso alles unter der ersten Höhe und über der zweiten ab dem zweiten Abstand (mit der Schräge am Ende).
 * traeg: wie stark ein Arm beim Gehen mitschwingt. fluegel: am Rumpf sitzen Flügel.
 */
const HAENGT = { ellbogen: [0.05, -0.185, -0.01], hand: [0.09, -0.36, 0.02] }, STAB = { ellbogen: [0.06, -0.17, 0.03], hand: [0.15, -0.22, 0.26], griff: [0, 0, 1, 0.185, -0.32, 0, 0.12], traeg: 0.35 };
const GRUND = { wucht: 0.4, hieb: 'schlag', am: 'arm', arm: HAENGT, halten: HAENGT };
export const HALTUNG = {
  krieger: { wucht: 0.9, arm: { ...HAENGT, traeg: 0.65 } }, waldlaeufer: { wucht: 0.1, hieb: 'bogen', am: 'halten', halten: { ...HAENGT, hand: [0.13, -0.34, 0.03], griff: [1, 0, 0, 0.122, -0.38, -0.21, 0.1, 0.25], haengt: 0.6, traeg: 0.5 } },
  magier: { wucht: 0.3, hieb: 'stab', am: 'halten', halten: STAB }, paladin: { wucht: 0.6, arm: { ellbogen: [0.05, -0.18, 0.02], hand: [0.13, -0.22, 0.22], traeg: 0.5 }, halten: { ...HAENGT, traeg: 0.45 } },
  schurke: { wucht: 0, hieb: 'stoss', wechsel: true }, priester: { wucht: 0.15, hieb: 'stab', am: 'halten', halten: STAB, fluegel: true }, schamane: { wucht: 0.55, am: 'halten', halten: { ...HAENGT, traeg: 0.7 } },
  hexer: { wucht: 0.1, hieb: 'stab', am: 'halten', halten: STAB }, druide: { wucht: 0.8, hieb: 'stab', am: 'halten', halten: { ...STAB, hand: [0.18, -0.22, 0.34], griff: [0, 0, 1, 0.26, -0.42, 1, 1] } }, todesritter: { wucht: 0.95, hieb: 'stoss', wechsel: true },
  tueftler: { wucht: 0.7, arm: { ellbogen: [0.06, -0.15, 0.03], hand: [0.13, -0.14, 0.26], traeg: 0.5 } }, moench: { wucht: 0.25, hieb: 'stoss', wechsel: true }, bardin: { wucht: 0.1, hieb: 'laute', am: 'arm', arm: { ellbogen: [0.03, -0.15, 0.04], hand: [-0.15, -0.22, 0.2], traeg: 0.06 }, halten: { ellbogen: [0.07, -0.14, 0.09], hand: [0.18, -0.02, 0.26], traeg: 0.06 } },
  drachenblut: { wucht: 0.7, hieb: 'schlag', wechsel: true, fluegel: true }, bestienmeister: { wucht: 0.8, arm: { ellbogen: [0.06, -0.17, 0.02], hand: [0.14, -0.16, 0.25], traeg: 0.35 } },
  alchemistin: { wucht: 0.25, hieb: 'schlag', arm: { ellbogen: [0.09, -0.16, 0.06], hand: [0.15, -0.08, 0.2], traeg: 0.4 }, halten: { ...STAB, traeg: 0.3 } }, scharfschuetzin: { wucht: 0.3, hieb: 'schuss' }, steinmetzin: { wucht: 0.75, arm: { ...HAENGT, traeg: 0.7 }, halten: { ...HAENGT, traeg: 0.6 } },
  spiegelfechterin: { wucht: 0.1, hieb: 'lanze', am: 'halten', halten: STAB, fluegel: true }, puppenspielerin: { wucht: 0, hieb: 'faeden', am: 'arm' },
  wegzeichnerin: { polster: true, wucht: 0.15, hieb: 'stab', am: 'halten', arm: { ellbogen: [0.053, -0.153, -0.007], hand: [0.1, -0.325, 0.003], traeg: 0.7 }, halten: { ellbogen: [0.045, -0.123, 0.027], hand: [0.139, -0.189, 0.212], griff: [0, 0, 1, 0.162, -9, -0.109, 0.13], traeg: 0.3 } },
  glockenlauscher: { polster: true, wucht: 0.7, zittert: true, hieb: 'stab', am: 'halten', arm: { ellbogen: [0.056, -0.154, -0.014], hand: [0.101, -0.358, 0.028], traeg: 0.7 }, halten: { ellbogen: [0.015, -0.161, 0.028], hand: [0.095, -0.201, 0.264], griff: [0, 0, 1, 0.214, -9, -0.121, 0.13], traeg: 0.3 } },
  windlotsin: { polster: true, wucht: 0.1, hieb: 'lanze', am: 'halten', arm: { ellbogen: [0.027, -0.144, -0.005], hand: [0.062, -0.332, 0.011], traeg: 0.7 }, halten: { ellbogen: [0.026, -0.145, 0.015], hand: [0.147, -0.153, 0.254], griff: [0, 0, 1, 0.204, -9, -0.073, 0.13], traeg: 0.3 } },
  ofenhueter: { polster: true, wucht: 0.8, glimmt: true, liegehoch: 0.3, hieb: 'hau', am: 'halten', arm: { ellbogen: [0.073, -0.137, 0.003], hand: [0.107, -0.346, 0.045], traeg: 0.7 }, halten: { ellbogen: [0.04, -0.141, 0.032], hand: [0.138, -0.198, 0.253], griff: [0, 0, 1, 0.203, -9, -0.118, 0.13], traeg: 0.3 } },
  gezeitenhueterin: { polster: true, wucht: 0.1, hieb: 'stab', am: 'halten', arm: { ellbogen: [0.053, -0.145, -0.016], hand: [0.089, -0.284, 0.024], traeg: 0.7 }, halten: { ellbogen: [0.034, -0.115, 0.032], hand: [0.122, -0.144, 0.225], griff: [0, 0, 1, 0.175, -9, -0.064, 0.13], traeg: 0.3 } },
  quartiermeister: { polster: true, wucht: 0.2, liegehoch: 0.19, hieb: 'stoss', am: 'halten', arm: { ellbogen: [0.048, -0.141, 0.0], hand: [0.087, -0.339, 0.035], traeg: 0.7 }, halten: { ellbogen: [0.043, -0.138, 0.033], hand: [0.111, -0.222, 0.209], griff: [0, 0, 1, 0.159, -9, 9, 9], traeg: 0.3 } },
  schwurwaechterin: { polster: true, wucht: 0.9, hieb: 'hau', am: 'halten', arm: { ellbogen: [0.058, -0.154, -0.01], hand: [0.138, -0.223, 0.105], griff: [0, 0, 1, 0.115, -9, 9, 9], traeg: 0.12, fest: 0.4 }, halten: { ellbogen: [0.028, -0.129, 0.032], hand: [0.118, -0.181, 0.211], griff: [0, 0, 1, 0.161, -0.241, -0.101, 0.13], traeg: 0.3 } },
  sternleser: { polster: true, wucht: 0.2, hieb: 'stab', am: 'halten', arm: { ellbogen: [0.034, -0.135, -0.014], hand: [0.061, -0.271, 0.009], traeg: 0.7 }, halten: { ellbogen: [0.033, -0.088, 0.028], hand: [0.13, -0.1, 0.223], griff: [0, 0, 1, 0.173, -9, -0.02, 0.13], traeg: 0.3 } },
  speerwerferin: { polster: true, wucht: 0.35, hieb: 'lanze', am: 'halten', arm: { ellbogen: [0.052, -0.151, 0.007], hand: [0.087, -0.303, 0.029], traeg: 0.7 }, halten: { ellbogen: [0.038, -0.147, 0.038], hand: [0.111, -0.165, 0.217], griff: [0, 0, 1, 0.167, -9, -0.085, 0.13], traeg: 0.3 } },
  riesenfaeller: { polster: true, wucht: 1, hieb: 'hau', am: 'halten', arm: { ellbogen: [0.055, -0.128, -0.013], hand: [0.092, -0.29, 0.013], traeg: 0.7 }, halten: { ellbogen: [0.03, -0.128, 0.026], hand: [0.087, -0.158, 0.235], griff: [0, 0, 1, 0.185, -9, -0.078, 0.13], traeg: 0.3 } },
  kugelschwingerin: { polster: true, wucht: 0.7, hieb: 'schwung', am: 'halten', arm: { ellbogen: [0.038, -0.143, 0.004], hand: [0.09, -0.313, 0.032], traeg: 0.7 }, halten: { ellbogen: [0.038, -0.147, 0.026], hand: [0.123, -0.264, 0.205], griff: [0, 0, 1, 0.155, -0.344, -0.184, 0.13], traeg: 0.3 } },
  bergbrecher: { polster: true, wucht: 1, hieb: 'schlag', am: 'halten', arm: { ellbogen: [0.057, -0.161, -0.004], hand: [0.102, -0.349, 0.02], traeg: 0.7 }, halten: { ellbogen: [0.05, -0.184, 0.035], hand: [0.093, -0.21, 0.254], traeg: 0.2 } },
  sturmfaust: { polster: true, wucht: 0.6, hieb: 'stoss', wechsel: true, arm: { ellbogen: [0.042, -0.119, -0.01], hand: [0.102, -0.26, 0.009], traeg: 0.5 }, halten: { ellbogen: [0.042, -0.119, -0.01], hand: [0.102, -0.26, 0.009], traeg: 0.4 } },
  funkenmeisterin: { polster: true, wucht: 0.15, hieb: 'stab', am: 'halten', arm: { ellbogen: [0.052, -0.11, 0.0], hand: [0.104, -0.302, 0.025], traeg: 0.7 }, halten: { ellbogen: [0.058, -0.117, 0.034], hand: [0.133, -0.144, 0.192], griff: [0, 0, 1, 0.142, -9, -0.064, 0.13], traeg: 0.3 } },
  imkerin: { polster: true, wucht: 0.3, hieb: 'schlag', fluegel: true, am: 'halten', arm: { ellbogen: [0.052, -0.11, 0], hand: [0.104, -0.302, 0.025], traeg: 0.7 }, halten: { ellbogen: [0.058, -0.117, 0.034], hand: [0.133, -0.144, 0.192], griff: [0, 0, 1, 0.142, -9, -0.064, 0.13], traeg: 0.3 } },
  stollenbohrer: { polster: true, wucht: 0.9, hieb: 'stoss', am: 'halten', arm: { ellbogen: [0.08, -0.122, 0.003], hand: [0.118, -0.308, 0.05], traeg: 0.6 }, halten: { ellbogen: [0.044, -0.125, 0.035], hand: [0.12, -0.136, 0.155], traeg: 0.15 } },
  tintenmeisterin: { polster: true, wucht: 0.15, hieb: 'schwung', am: 'halten', arm: { ellbogen: [0.047, -0.185, -0.01], hand: [0.084, -0.36, 0.02], traeg: 0.6 }, halten: { ellbogen: [0.056, -0.173, 0.028], hand: [0.14, -0.224, 0.247], griff: [0, -0.25, 1, 0.16, -9, -0.144, 0.13], traeg: 0.3 } },
  tonwaechter: { polster: true, wucht: 1, hieb: 'schlag', wechsel: true, am: 'arm', arm: { ellbogen: [0.085, -0.2, 0.01], hand: [0.13, -0.41, 0.12], traeg: 0.4 }, halten: { ellbogen: [0.085, -0.2, 0.01], hand: [0.13, -0.41, 0.12], traeg: 0.4 } },
  drachenlenker: { polster: true, wucht: 0.3, hieb: 'stab', am: 'halten', arm: { ellbogen: [0.05, -0.185, -0.01], hand: [0.09, -0.319, 0.107], traeg: 0.55 }, halten: { ellbogen: [0.05, -0.185, -0.01], hand: [0.09, -0.124, 0.157], griff: [0, 0.4, 1, 0.075, -9, -0.044, 0.1], traeg: 0.25 } },
  sporengaertnerin: { polster: true, wucht: 0.1, hieb: 'stab', am: 'halten', arm: { ellbogen: [0.061, -0.134, -0.005], hand: [0.133, -0.231, 0.073], traeg: 0.75 }, halten: { ellbogen: [0.061, -0.134, -0.005], hand: [0.133, -0.108, 0.117], griff: [0, 0, 1, 0.067, -9, -0.028, 0.13], traeg: 0.3 } },
  polschmied: { polster: true, wucht: 0.8, hieb: 'stoss', wechsel: true, am: 'arm', arm: { ellbogen: [0.056, -0.174, -0.011], hand: [0.107, -0.085, 0.141], traeg: 0.35 }, halten: { ellbogen: [0.056, -0.174, -0.011], hand: [0.107, -0.085, 0.141], traeg: 0.35 } },
  glasblaeserin: { polster: true, wucht: 0.05, hieb: 'stab', am: 'halten', arm: { ellbogen: [0.063, -0.162, -0.011], hand: [0.185, -0.267, 0.080], traeg: 0.6 }, halten: { ellbogen: [0.063, -0.162, -0.011], hand: [0.185, -0.091, 0.108], griff: [0, 0, 1, 0.058, -9, -0.011, 0.13], traeg: 0.25 } },
  waagmeister: { polster: true, wucht: 0.6, hieb: 'stab', am: 'halten', arm: { ellbogen: [0.056, -0.154, -0.014], hand: [0.101, -0.358, 0.028], traeg: 0.5 }, halten: { ellbogen: [0.015, -0.161, 0.028], hand: [0.095, -0.201, 0.264], griff: [0, 0, 1, 0.214, -9, -0.121, 0.13], traeg: 0.2 } },
  leuchtfeuertraegerin: { polster: true, wucht: 0.55, hieb: 'schlag', am: 'halten', arm: { ellbogen: [0.027, -0.144, -0.005], hand: [0.062, -0.332, 0.011], traeg: 0.65 }, halten: { ellbogen: [0.026, -0.145, 0.015], hand: [0.147, -0.153, 0.254], griff: [0, 0, 1, 0.204, -9, -0.073, 0.13], traeg: 0.3 } },
  sturmreiter: { wucht: 0.5, reitet: true, hieb: 'lanze', am: 'halten', arm: { ellbogen: [0.05, -0.2, 0], hand: [-0.06, -0.21, 0.2], traeg: 0.12 }, halten: { ellbogen: [0.06, -0.19, 0.02], hand: [0.07, -0.13, 0.21], griff: [0, 0, 1, 0.14, -0.3, 0.13, 0.12], traeg: 0.12 } },
};
/** Je Hieb die Zutaten [Schulter vor, Arm nach außen, Ellbogen, Waffe kippen] für Ausholen und Schlag, erst Waffenarm, dann der andere. leib: wie stark sich der Oberkörper mitdreht und vorbeugt. */
const HIEBE = {
  schlag: { waffe: [[-2.35, 0.28, -0.95, 0], [-0.85, -0.22, 0.1, 0]], frei: [[-0.55, 0.12, -0.7, 0], [0.5, 0.18, -0.35, 0]], dreh: 1, beug: 1 },
  hau: { waffe: [[-2.35, 0.28, -0.95, -0.7], [-0.85, -0.22, 0.1, 1.15]], frei: [[-0.55, 0.12, -0.7, 0], [0.5, 0.18, -0.35, 0]], dreh: 1, beug: 1 },
  schwung: { waffe: [[0.75, 0.3, -0.3, 1.0], [-1.15, -0.15, 0.1, -1.7]], frei: [[-0.75, 0.15, -0.8, 0], [0.55, 0.2, -0.35, 0]], dreh: 1.25, beug: 0.9 },
  stoss: { waffe: [[0.6, 0.18, -1.7, 0], [-1.5, -0.12, 0.08, 0]], frei: [[-0.75, 0.05, -1.35, 0], [0.2, 0.12, -1.3, 0]], dreh: 1.25, beug: 0.75 },
  lanze: { waffe: [[0.35, 0.2, 0.1, 1.0], [-1.0, -0.05, 0.75, 1.35]], frei: [[-0.7, 0.1, -0.9, 0], [0.45, 0.2, -0.3, 0]], dreh: 1.1, beug: 0.9 },
  stab: { waffe: [[-0.25, 0.12, -0.25, -0.22], [-1.0, -0.04, 0.75, 0.42]], frei: [[-0.7, 0.22, -0.9, 0], [-1.05, 0.3, -0.35, 0]], dreh: 0.45, beug: 0.45 },
  bogen: { waffe: [[-1.42, 0.06, 0, 0], [-1.42, 0.06, 0, 0.1]], frei: [[-1.35, 0.35, -2.0, 0], [-0.9, 0.75, -1.6, 0]], dreh: 0.35, beug: 0.1 },
  schuss: { waffe: [[-1.45, -0.05, 0.05, 0], [-1.8, 0, -0.25, 0]], frei: [[0.25, 0.25, -0.5, 0], [0.3, 0.3, -0.6, 0]], dreh: 0.4, beug: -0.25 },
  laute: { waffe: [[-0.12, 0.05, -0.15, 0], [0.14, -0.04, 0.22, 0]], frei: [[0, 0.04, -0.06, 0], [0, 0, 0.08, 0]], dreh: 0.35, beug: 0.4 },
  faeden: { waffe: [[-0.9, 0.25, -1.2, 0], [-1.35, 0.5, -0.25, 0]], frei: [[-0.9, 0.25, -1.2, 0], [-1.35, 0.5, -0.25, 0]], dreh: 0, beug: 0.35 },
};
/** Wer hier steht, bekommt Knochen. Alle anderen bewegen sich wie bisher. */
export const hatHaut = (art) => art.startsWith('held-') && art.slice(5) in HALTUNG;

// ---------- Haut ----------
/** Beiwerk mit eigenem Knochen, nur bei Helden, deren Modell es mitbringt. Spitze und Bart gehören zum Netz des Kopfes, der Rest sind eigene Stücke. */
const BEIWERK = ['hutspitze', 'bart', 'ring0', 'ring1', 'kugel0', 'kugel1', 'haar', 'pendel0', 'pendel1', 'pendel2', 'pendel3', 'windsack', 'sackende', 'band', 'ofen', 'tropfen0', 'tropfen1', 'tropfen2', 'kapuze', 'koecher0', 'koecher1', 'kamm'];
const NAMEN = ['huefte', 'brust', 'kopf', 'arm', 'elle', 'halten', 'speiche', 'bein0', 'schien0', 'fuss0', 'bein1', 'schien1', 'fuss1', 'saum0', 'saum1', 'griffA', 'griffH', 'fluegel0', 'fluegel1', 'umhang', 'bein2', 'schien2', 'fuss2', 'bein3', 'schien3', 'fuss3', 'hals', 'schweif', ...BEIWERK];
const ELTERN = { brust: 'huefte', kopf: 'brust', arm: 'brust', elle: 'arm', halten: 'brust', speiche: 'halten', bein0: 'huefte', schien0: 'bein0', fuss0: 'schien0', bein1: 'huefte', schien1: 'bein1', fuss1: 'schien1', saum0: 'huefte', saum1: 'huefte', griffA: 'elle', griffH: 'speiche', fluegel0: 'brust', fluegel1: 'brust', umhang: 'brust', bein2: 'huefte', schien2: 'bein2', fuss2: 'schien2', bein3: 'huefte', schien3: 'bein3', fuss3: 'schien3', hals: 'huefte', schweif: 'huefte', hutspitze: 'kopf', bart: 'kopf', ring0: 'brust', ring1: 'brust', kugel0: 'griffH', kugel1: 'griffH', haar: 'kopf', pendel0: 'brust', pendel1: 'brust', pendel2: 'brust', pendel3: 'brust', windsack: 'griffH', sackende: 'windsack', band: 'kopf', ofen: 'brust', tropfen0: 'brust', tropfen1: 'brust', tropfen2: 'brust', kapuze: 'kopf', koecher0: 'brust', koecher1: 'brust', kamm: 'kopf' };
/** Wo die Gelenke sitzen. Alles im Raum der ganzen Figur. */
function gelenke(orte, H, mass) {
  const b = orte.bein0, h = b[1], s = orte.arm, huefthoehe = Math.max(h, s[1] * 0.47), o = { huefte: [0, h, 0], brust: [0, h + (s[1] - h) * 0.34, -0.01], kopf: orte.kopf };
  for (const [a, e, f] of [['arm', 'elle', 'griffA'], ['halten', 'speiche', 'griffH']]) { const q = orte[a], v = Math.sign(q[0]), an = (w) => [q[0] + v * w[0] * mass, q[1] + w[1] * mass, q[2] + w[2] * mass]; o[a] = q; o[e] = an(H[a].ellbogen); o[f] = an(H[a].hand); }
  for (const i of [0, 1]) o[`fluegel${i}`] = [(i ? 0.09 : -0.09) * mass, s[1] - 0.07, -0.09]; o.umhang = orte.umhang ?? [0, s[1], -0.1];
  for (const i of [0, 1, 2, 3]) { const q = orte[`bein${i}`]; if (!q) continue; o[`bein${i}`] = q; o[`schien${i}`] = [q[0], q[1] * 0.5, q[2]]; o[`fuss${i}`] = [q[0], q[1] * 0.16, q[2]]; }
  for (const k of BEIWERK) if (orte[k]) o[k] = orte[k];
  if (H.reitet) { o.huefte = [0, h + 0.1, -0.02]; o.brust = [0, 0.88, -0.02]; o.hals = [0, 0.72, 0.38]; o.schweif = [0, 0.8, -0.5]; }
  for (const i of [0, 1]) { const q = orte[`bein${i}`]; o[`saum${i}`] = [Math.sign(q[0]) * 0.07, huefthoehe, 0]; }
  return o;
}
/** Fügt die Teile zu einer Haut zusammen und verteilt jeden Punkt auf bis zu vier Knochen. */
function baueHaut(form, orte, H, mass) {
  const o = gelenke(orte, H, mass), nr = Object.fromEntries(NAMEN.filter((k) => o[k]).map((k, i) => [k, i])), n = Object.values(form).reduce((s, g) => s + g.attributes.position.count, 0), ort = new Float32Array(n * 3), senk = new Float32Array(n * 3), uv = new Float32Array(n * 2), wer = new Uint8Array(n * 4), wie = new Float32Array(n * 4); let ab = 0;
  const schreib = (i, l) => { let s = 0; for (const [, w] of l) s += w; l.forEach(([k, w], d) => { wer[i * 4 + d] = nr[k]; wie[i * 4 + d] = w / s; }); };
  for (const [name, g] of Object.entries(form)) {
    const p = g.attributes.position.array, m = p.length / 3, [ox, oy, oz] = name === 'rumpf' ? [0, 0, 0] : orte[name]; senk.set(g.attributes.normal.array, ab * 3); uv.set(g.attributes.uv.array, ab * 2);
    const teil = name === 'rumpf' ? (H.reitet ? reittier : rumpfteil(o, H)) : name === 'umhang' ? (x, y) => { const w = weich(0, -0.12, y); return [['brust', 1 - w], ['umhang', w]]; } : name === 'kopf' ? kopfteil(o) : name === 'windsack' ? sackteil(o) : BEIWERK.includes(name) ? () => [[name, 1]] : name.startsWith('bein') ? beinteil(name, orte[name][1]) : armteil(name, Math.sign(ox), H[name], mass, H.polster);
    for (let i = 0; i < m; i++) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], k = ab + i; ort[k * 3] = x + ox; ort[k * 3 + 1] = y + oy; ort[k * 3 + 2] = z + oz; schreib(k, teil(x, y, z)); }
    ab += m;
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(ort, 3)); g.setAttribute('normal', new T.BufferAttribute(senk, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new T.BufferAttribute(wer, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(wie, 4)); return { form: g, orte: o };
}
/** Hutspitze, Bart, Haare, Kapuzenzipfel und Helmkamm geben nach, der Rest des Kopfes ist fest. Punkte liegen im Raum des Kopfes. */
function kopfteil({ kopf: k, hutspitze: s, bart: b, haar: h, kapuze: z0, kamm: c }) {
  return (x, y, z) => {
    const teile = [s && ['hutspitze', weich(s[1] - k[1] - 0.03, s[1] - k[1] + 0.2, y)], b && ['bart', weich(b[1] - k[1] + 0.01, b[1] - k[1] - 0.17, y) * weich(0.07, 0.11, z)], h && ['haar', weich(h[1] - k[1], h[1] - k[1] - 0.24, y) * Math.max(weich(-0.03, -0.09, z), weich(0.06, 0.085, Math.abs(x)))], z0 && ['kapuze', weich(z0[2] - k[2] + 0.02, z0[2] - k[2] - 0.12, z)], c && ['kamm', weich(c[1] - k[1], c[1] - k[1] + 0.12, y)]];
    for (const q of teile) if (q && q[1]) return [['kopf', 1 - q[1]], q]; return [['kopf', 1]];
  };
}
/** Der Windsack biegt sich nach hinten hin immer weiter. */
function sackteil({ windsack: a, sackende: b }) { const l = a[2] - b[2]; return (x, y, z) => { const w = weich(-l * 0.4, -l * 1.6, z); return [['windsack', 1 - w], ['sackende', w]]; }; }
function rumpfteil(o, H) {
  const taille = o.brust[1], hoch = o.saum0[1]; return (x, y, z) => {
    const b = weich(taille - 0.09, taille + 0.09, y), s = weich(hoch + 0.03, hoch - 0.16, y) * (1 - b), r = weich(-0.05, 0.05, x), f = H.fluegel && b > 0.99 ? weich(0.15, 0.24, Math.abs(x)) * weich(0.03, -0.03, z) : 0; if (f) return [['brust', 1 - f], [x < 0 ? 'fluegel0' : 'fluegel1', f]]; return [['brust', b], ['huefte', (1 - b) * (1 - s)], ['saum0', s * (1 - r)], ['saum1', s * r]];
  };
}
/** Pferd mit Hals und Schweif, darauf der Oberkörper des Reiters. Seine Beine liegen fest am Sattel. */
function reittier(x, y, z) {
  const s = weich(-0.5, -0.6, z); if (s) return [['huefte', 1 - s], ['schweif', s]];
  const k = weich(0.55, 0.72, y) * (y > 0.93 ? weich(0.22, 0.28, z) : weich(0.3, 0.46, z)), b = weich(0.82, 0.96, y) * (1 - k); return [['hals', k], ['brust', b], ['huefte', 1 - k - b]];
}
function beinteil(name, h) { const i = name.slice(4); return (x, y, z) => { const t = -y / h, u = weich(0.36, 0.64, t), f = Math.max(weich(0.76, 0.9, t), t > 0.7 ? weich(0.07, 0.1, z) : 0); return [[name, 1 - u], [`schien${i}`, u * (1 - f)], [`fuss${i}`, u * f]]; }; }
function armteil(name, v, { ellbogen: e, hand: h, griff }, mass, polster) {
  const unten = name === 'arm' ? 'elle' : 'speiche', faust = name === 'arm' ? 'griffA' : 'griffH', E = new T.Vector3(e[0] * v, e[1], e[2]), a = E.clone().normalize(), q = new T.Vector3(h[0] * v, h[1], h[2]).sub(E).normalize().add(a).normalize(), p = new T.Vector3(), d = new T.Vector3();
  return (x, y, z) => {
    p.set(x, y, z).divideScalar(mass); let w = weich(-0.055, 0.055, d.copy(p).sub(E).dot(q)); const l = p.dot(a), ab = d.copy(p).addScaledVector(a, -l).length(); w = Math.max(w, weich(0.13, 0.17, ab) * weich(0.16, 0.2, p.length()) * (polster ? weich(-0.04, -0.12, p.y) : 1));
    const vorn = griff ? p.x * v * griff[0] + p.y * griff[1] + p.z * griff[2] : 0, g = griff ? Math.max(weich(griff[3] - 0.02, griff[3] + 0.02, vorn), weich(griff[4] + 0.02, griff[4] - 0.02, y / mass), weich(griff[5], griff[5] + 0.03, y / mass) * weich(griff[6] - 0.01, griff[6] + 0.01, vorn + Math.max(0, p.y) * (griff[7] ?? 0))) : 0; return [[name, (1 - w) * (1 - g)], [unten, w * (1 - g)], [faust, g]];
  };
}

/** Baut aus einem feinen Modell eine Figur mit Knochen, im selben Aufbau wie die starren Figuren. */
export function hautfigur(g, f, grob, art) {
  const H = { ...GRUND, ...HALTUNG[art.slice(5)] }, lager = f.haut ??= {}, d = lager[grob ? 'grob' : 'voll'] ??= baueHaut(grob ? f.grob : f.voll, f.orte, H, f.hoehe / 1.15), kn = {}, namen = NAMEN.filter((n) => d.orte[n]), liste = namen.map((n) => { const b = new T.Bone(); b.name = n; kn[n] = b; return b; });
  for (const n of namen) { const p = d.orte[n], e = ELTERN[n], q = e ? d.orte[e] : [0, 0, 0]; kn[n].position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); (e ? kn[e] : g.innen).add(kn[n]); }
  const m = new T.SkinnedMesh(d.form, f.stoff); m.fein = f; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.innen.add(m); m.bind(new T.Skeleton(liste, namen.map((n) => new T.Matrix4().makeTranslation(-d.orte[n][0], -d.orte[n][1], -d.orte[n][2]))), new T.Matrix4());
  g.rumpf = m; g.knochen = kn; g.H = H; g.hmass = { h: d.orte.bein0[1], huefte: d.orte.huefte, saum: d.orte.saum0[1], kutte: d.orte.bein0[1] < 0.3 }; g.brustraum = new T.Group(); g.brustraum.position.set(-d.orte.brust[0], -d.orte.brust[1], -d.orte.brust[2]); kn.brust.add(g.brustraum); return g;
}

// ---------- Bewegung ----------
const ARME = [['arm', 'elle', 'griffA'], ['halten', 'speiche', 'griffH']];
/** Beugt ein Bein so, dass der Knöchel bei (z, y) steht, gemessen ab der Hüfte nach vorn und nach unten. Das Knie zeigt nach vorn. */
function beuge(kn, i, z, tief, h, kipp, vor) {
  const la = h * 0.5, lb = h * 0.34, d = klemm(Math.hypot(z, tief), 0.06, (la + lb) * 0.9995), k = Math.acos(klemm((la * la + d * d - lb * lb) / (2 * la * d), -1, 1)), q = PI - Math.acos(klemm((la * la + lb * lb - d * d) / (2 * la * lb), -1, 1)), um = kn.bein2 && i > 1 ? -1 : 1, o = -(Math.atan2(z, tief) + k * um);
  kn[`bein${i}`].rotation.x = o - vor; kn[`schien${i}`].rotation.x = q * um; kn[`fuss${i}`].rotation.x = -o - q * um + kipp;
}
/** Verlauf eines Hiebs: holt aus, trifft bei `treff`, schwingt nach. Ausholen von 0 bis 1, Schlag von 0 bis 1, Rest klingt ab. */
export function hiebkurve(t, treff) { const los = treff * 0.62; return { aus: weich(0, los, t) * (1 - weich(los, treff * 1.04, t)), schlag: weich(los, treff * 1.04, t) * (1 - weich(treff + (1 - treff) * 0.35, 1, t)) }; }

/** Das Reittier: im Schritt setzt ein Huf nach dem anderen auf, schneller wird daraus ein Galopp. */
function trabe(kn, z, m, weg, renn, t, atem, hieb, fall) {
  const e = z.eile, h = m.h, steht = misch(0.62, 0.42, renn), A = h * misch(0.32, 0.5, renn); if (z.v > 0.02) z.huf = ((z.huf ?? 0) + weg * steht / (2 * A)) % 1; const p = z.huf ?? 0, f = PI2 * p;
  const nick = sin(f + 0.6) * misch(0.012, 0.09, renn) * e - hieb.aus * 0.03 + hieb.schlag * 0.05, hoch = (cos(f + 0.9) * -0.5 + 0.5) * renn * 0.07 * e - 0.02 * e - fall * h * 0.35, r = kn.huefte; r.position.set(0, m.huefte[1] + hoch + sin(2 * f) * 0.008 * e, m.huefte[2]); r.rotation.set(nick, 0, -z.kurve * 0.025 * e + sin(f) * 0.012 * e * (1 - renn));
  for (const [i, schritt, galopp] of [[0, 0.25, 0.5], [1, 0.75, 0.63], [2, 0, 0], [3, 0.5, 0.13]]) {
    const ph = (p + misch(schritt, galopp, renn)) % 1; let zz, y = 0, kipp = 0; if (ph < steht) { const u = ph / steht; zz = A * (1 - 2 * u); kipp = weich(0.75, 1, u) * 0.35; } else { const u = (ph - steht) / (1 - steht), s = u * u * (3 - 2 * u); zz = A * (2 * s - 1); y = h * misch(0.18, 0.32, renn) * sin(PI * u); kipp = misch(0.35, 0, u) + sin(PI * u) * 0.7; }
    const lz = kn[`bein${i}`].position.z; beuge(kn, i, zz * e + (i > 1 ? -0.012 : 0.01), h * 0.835 + hoch - lz * nick - y * e, h, kipp * e, nick); kn[`bein${i}`].rotation.z = -r.rotation.z;
  }
  kn.hals.rotation.set(-nick * 1.3 + sin(f + 1.4) * misch(0.05, 0.1, renn) * e + atem * 0.02 + sin(t * 0.37) * 0.05 * (1 - e), z.kurve * 0.05 + sin(t * 0.5) * sin(t * 0.23) * 0.16 * (1 - e), 0);
  kn.schweif.rotation.set(0.12 + e * misch(0.2, 0.65, renn) + sin(f * 2 + 1) * 0.08 * e, sin(t * 1.7) * 0.12 * (1 - e) - z.kurve * 0.06, sin(t * 1.3 + 1) * 0.12);
}

/** Neigung des Waffenarms samt Oberkörper, damit der Windsack waagrecht bleibt. */
const q0 = (kn, vor) => kn.halten.rotation.x + kn.speiche.rotation.x + kn.griffH.rotation.x + vor;
const d0 = (g, n) => (g.ruheort ??= {})[n] ??= g.knochen[n].position.y;

/** o: zeit, dt, weg (in dieser Szene), kurve (Drehung je Sekunde), liegt (0 steht, 1 gefallen), treffer (wird gerade getroffen). */
export function bewegeHeld(g, { zeit, dt, weg = 0, kurve = 0, liegt = 0, treffer = false, ruhig = false }) {
  const kn = g.knochen, H = g.H, m = g.hmass, z = g.lage ??= { v: 0, eile: 0, phase: 0, saum: 0, saumv: 0, ruck: 0, kurve: 0, armv: {}, auf: 0, lag: 0, eigen: (g.id * 1.37) % PI2 }, w = H.wucht, h = m.h, t = zeit + z.eigen, sanft = (r) => 1 - Math.exp(-dt * r);
  const tempo = dt > 0 ? klemm(weg / dt / g.scale.x, 0, 6) : 0, altv = z.v; z.v += (tempo - z.v) * sanft(14); z.eile += ((tempo > 0.12 ? 1 : 0) - z.eile) * sanft(tempo > 0.12 ? 13 : 9); z.kurve += (klemm(kurve, -6, 6) - z.kurve) * sanft(8); const e = z.eile, renn = weich(0.9, 2.4, z.v);
  if (z.lag > 0.4 && liegt === 0) z.auf = 1; z.lag = liegt; z.auf = Math.max(0, z.auf - dt * 1.1); if (treffer && !z.traf) z.ruck = 1; z.traf = treffer; z.ruck *= Math.exp(-dt * 9);
  // Schritt
  const steht = misch(0.62, 0.4, renn), A = m.kutte ? 0.13 : h * misch(0.38, 0.5, renn), lang = 2 * A / steht, hub = (m.kutte ? 0.03 : h * misch(0.13, 0.3, renn)); if (z.v > 0.02) z.phase = (z.phase + weg / g.scale.x / lang) % 1;
  const hieb = g.schwung > 0 ? hiebkurve(1 - g.schwung, g.trefft ?? 0.45) : { aus: 0, schlag: 0 }, atem = ruhig ? 0 : sin(t * 1.9), pendel = (1 - e) * (ruhig ? 0 : 1), seite = sin(t * 0.43) * 0.014 * pendel;
  if (g.schwung > (z.schwung ?? 0) + 0.3 && H.wechsel) z.links = !z.links; z.schwung = g.schwung; const am = z.links ? (H.am === 'arm' ? 'halten' : 'arm') : H.am, B = HIEBE[H.hieb], seite2 = kn[am].position.x < 0 ? 1 : -1;
  const fall = weich(0, 0.3, liegt), hock = Math.max(fall * 0.3, weich(0, 1, z.auf) * 0.42) + hieb.schlag * 0.05 * (1 - e) + hieb.aus * 0.02, takt = cos(PI2 * 2 * (z.phase - steht / 2)), dreh = cos(PI2 * z.phase) * e;
  const tief = h * (e * misch(0.05, 0.11, renn) + 0.012) + h * hock - takt * e * h * misch(0.028, -0.06, renn) * (0.7 + w * 0.6) + (atem * 0.002);
  if (!H.reitet) kn.huefte.position.set(m.huefte[0] + seite, m.huefte[1] - tief, m.huefte[2]); kn.huefte.rotation.set(0, dreh * 0.13 + (hieb.aus * -0.14 + hieb.schlag * 0.2) * seite2 * B.dreh, sin(PI2 * z.phase) * e * (0.035 + w * 0.045) - seite * 1.4);
  if (H.reitet) trabe(kn, z, m, weg / g.scale.x, renn, t, atem * pendel, hieb, fall); else for (const i of [0, 1]) {
    const ph = (z.phase + i * 0.5) % 1, ruhe = (i ? 0.014 : -0.012) - hieb.schlag * (i ? -0.035 : 0.03) * (1 - e); let zz, y, kipp;
    if (ph < steht) { const u = ph / steht; zz = A * (1 - 2 * u); y = weich(0.72, 1, u) * h * 0.07; kipp = -0.32 * (1 - weich(0, 0.16, u)) * (1 - renn * 0.5) + weich(0.66, 1, u) * 0.6; }
    else { const u = (ph - steht) / (1 - steht), s = u * u * (3 - 2 * u); zz = A * (2 * s - 1); y = hub * sin(PI * u) ** 0.8 + (1 - weich(0, 0.4, u)) * h * 0.07; kipp = misch(0.6, -0.32 * (1 - renn * 0.5), weich(0.05, 0.85, u)); }
    zz = zz * e + ruhe * (1 - e); y *= e; kipp *= e; const b = kn[`bein${i}`];
    if (m.kutte) { b.position.z = zz + 0.0; b.position.y = tief + y - (h - h); kn[`fuss${i}`].rotation.x = kipp * 0.6; } else beuge(kn, i, zz, h * 0.84 - tief - y, h, kipp, 0); b.rotation.z = -seite / h - kn.huefte.rotation.z; b.rotation.y = -kn.huefte.rotation.y * 0.8 + (i ? 0.08 : -0.08) * (1 - e);
    const s = kn[`saum${i}`]; s.rotation.x = -Math.atan2(zz, m.saum) * 0.72 * e + z.saum + hock * -0.5;
  }
  // Saum hängt mit etwas Trägheit nach
  const zug = z.v * 0.055 + (z.v - altv) * 0.5; z.saumv += ((zug - z.saum) * 90 - z.saumv * 11) * Math.min(dt, 0.04); z.saum = klemm(z.saum + z.saumv * Math.min(dt, 0.04), -0.5, 0.6);
  // Oberkörper
  const vor = e * misch(0.05, 0.17, renn) + (hieb.schlag * 0.3 - hieb.aus * 0.13) * B.beug - z.ruck * 0.14 + fall * -0.12 + z.auf * 0.45;
  kn.brust.rotation.set(vor - (H.reitet ? kn.huefte.rotation.x * 0.7 : 0) + atem * 0.012 * (1 - e * 0.5), -dreh * 0.27 + (hieb.aus * -0.42 + hieb.schlag * 0.5) * seite2 * B.dreh + sin(t * 0.31) * 0.05 * pendel, -kn.huefte.rotation.z * 1.2 - z.kurve * 0.018 * (0.4 + e)); kn.brust.scale.set(1 + atem * 0.006, 1 + atem * 0.004, 1 + atem * 0.012);
  const blick = ruhig ? 0 : sin(t * 0.55) * sin(t * 0.21) * 0.55 * pendel * (1 - Math.min(1, (hieb.aus + hieb.schlag) * 2)); kn.kopf.rotation.set(-vor * 0.75 + atem * 0.012 + z.ruck * 0.2 + fall * 0.35, blick - kn.brust.rotation.y * 0.75 - kn.huefte.rotation.y * 0.8 + z.kurve * 0.04, -kn.brust.rotation.z * 0.6);
  // Arme schwingen gegen die Beine, die Waffe holt aus und schlägt
  const folge = sanft(38), liegen = weich(0.35, 0.8, liegt); for (const [arm, elle, griff] of ARME) {
    const i = kn[arm].position.x < 0 ? 0 : 1, v = i ? 1 : -1, traeg = H[arm].traeg ?? 1, gegen = cos(PI2 * (z.phase + i * 0.5)) * e * traeg, q = z.armv[arm] ??= [0, 0, 0, 0], [auf, zu] = B[arm === am ? 'waffe' : 'frei'], fest = H[arm].fest ?? 1, mix = (d) => fest * (auf[d] * hieb.aus + zu[d] * hieb.schlag);
    const x = gegen * misch(0.34, 0.55, renn) - e * 0.06 * traeg + atem * 0.018 * (1 - e) + mix(0) + fall * -0.6 * (1 - liegen) - z.ruck * 0.2 - z.auf * 0.5, aussen = (0.03 + w * 0.05 + e * renn * 0.06 + atem * 0.008) * traeg + mix(1) + fall * 0.45 + liegen * 0.35;
    const bg = -(0.1 + e * misch(0.22, 0.8, renn) - gegen * 0.2) * traeg + mix(2) - z.auf * 0.5 - fall * 0.3 * (1 - liegen), dran = Math.min(1, hieb.aus + hieb.schlag), kipp = -(x + bg + vor) * (H[arm].haengt ? 1 - H[arm].haengt * (1 - dran) : 1) + mix(3);
    [x, aussen * v, H[arm].griff || H[arm].hand[2] > 0.15 ? bg : Math.min(0.12, bg), kipp].forEach((n, d) => { q[d] += (n - q[d]) * folge; }); kn[arm].rotation.set(q[0], v * 1.45 * liegen, q[1], 'XZY'); kn[elle].rotation.x = q[2]; if (H[arm].griff) kn[griff].rotation.x = q[3] * (1 - liegen);
  }
  for (const i of [0, 1]) { const f = kn[`fluegel${i}`], v = i ? 1 : -1; f.rotation.set(0, v * (0.1 * atem + e * (0.3 + 0.12 * sin(t * 7)) - hieb.aus * 0.35 + hieb.schlag * 0.15 + liegen * 0.4), v * (atem * 0.03 + hieb.aus * 0.2)); }
  // Beiwerk: hängt der Bewegung etwas nach, Ringe drehen gegeneinander
  if (kn.bart) kn.bart.rotation.set(-vor * 0.55 + z.saum * 0.9 + atem * 0.03 * pendel + z.ruck * 0.3 - weich(0.35, 0.8, liegt) * 0.3, 0, sin(PI2 * z.phase) * e * 0.12 + sin(t * 1.3) * 0.04 * pendel - z.kurve * 0.03);
  if (kn.hutspitze) kn.hutspitze.rotation.set(z.saum * 1.1 - takt * e * 0.07 + sin(t * 1.5) * 0.045 * pendel + hieb.aus * 0.2 - hieb.schlag * 0.3 + z.ruck * 0.35, 0, -dreh * 0.12 + z.kurve * 0.05 + sin(t * 0.9) * 0.05 * pendel);
  if (kn.ring0) { const dreht = ruhig ? 0 : t; kn.ring0.rotation.set(-vor * 0.8, 0, -dreht * 0.22); kn.ring1.rotation.set(-vor * 0.8, 0, dreht * 0.36); }
  if (kn.kugel0) { const dreht = z.kugel = (z.kugel ?? 0) + (ruhig ? 0 : dt * (0.8 + 9 * (hieb.aus + hieb.schlag))), g2 = 1 + hieb.schlag * 0.22; kn.kugel0.rotation.set(0, dreht, 0); kn.kugel0.scale.setScalar(g2); if (kn.kugel1) { kn.kugel1.rotation.set(dreht * -1.3, 0, 0); kn.kugel1.scale.setScalar(g2); } }
  // Nachklang: Oves Gabel zittert nach dem Schlag, Tamos Ofen und Haken glühen auf
  z.nach = Math.max(z.nach ?? 0, hieb.schlag) * Math.exp(-dt * 3.2);
  if (H.zittert) kn.griffH.rotation.z = sin(t * 46) * 0.045 * z.nach * (1 - hieb.aus);
  const glimm = H.glimmt && g.rumpf.fein?.stoff?.glutstark; if (glimm) glimm.value = 0.8 + (ruhig ? 0 : sin(t * 2.3) * 0.12) + hieb.aus * 0.35 + z.nach * 0.9;
  const weht = ruhig ? 0 : 1, schwer = z.saum * 0.8 - vor * 0.5, wipp = takt * e;
  if (kn.haar) kn.haar.rotation.set(schwer + z.saum * 0.4 + sin(t * 1.4) * 0.03 * pendel + z.ruck * 0.3 - wipp * 0.05, 0, sin(PI2 * z.phase + 0.6) * e * 0.09 + sin(t * 1.1) * 0.035 * pendel - z.kurve * 0.04);
  for (let i = 0; i < 4; i++) { const p = kn[`pendel${i}`]; if (p) p.rotation.set(-vor * 0.7 + sin(PI2 * 2 * z.phase + i * 1.3) * e * 0.3 + (hieb.schlag - hieb.aus) * 0.35 + sin(t * 1.7 + i * 1.1) * 0.05 * weht, 0, sin(PI2 * z.phase + i * 1.9) * e * 0.28 + sin(t * 2.1 + i * 1.7) * 0.07 * weht); }
  if (kn.windsack) { const fest = 0.25 + e * 0.5; kn.windsack.rotation.set(-q0(kn, vor) - 0.1 * (1 - e) + sin(t * 3.1) * 0.05 * weht, sin(t * 1.9) * 0.16 * weht * (1.2 - fest) - z.kurve * 0.09, 0); kn.sackende.rotation.set(sin(t * 5.3 + 1) * 0.11 * weht - 0.24 * (1 - e), sin(t * (4 + e * 3)) * 0.2 * weht - z.kurve * 0.08, 0); }
  if (kn.band) kn.band.rotation.set(schwer * 0.8 + sin(t * (3.4 + e * 4)) * 0.13 * weht - 0.12 * (1 - e), sin(t * 2.7 + 1) * 0.2 * weht - z.kurve * 0.08, 0);
  if (kn.ofen) { kn.ofen.position.y = d0(g, 'ofen') - wipp * 0.012; kn.ofen.rotation.set(-wipp * 0.035 + z.saum * 0.12 + hieb.schlag * 0.06, 0, sin(PI2 * z.phase + 0.5) * e * 0.05); }
  if (kn.tropfen0) { const lauf = z.kreis = (z.kreis ?? 0) + (weht ? dt * (0.5 + 2.2 * (hieb.aus + hieb.schlag)) : 0); for (let i = 0; i < 3; i++) { const a = lauf + i * 2.094, p = kn[`tropfen${i}`], r = g.kreis ??= Math.hypot(p.position.x, p.position.z); p.position.set(sin(a) * r, g.kreishoch ??= p.position.y, cos(a) * r); p.position.y += sin(t * 1.6 + i * 2) * 0.03; p.rotation.y = a; } }
  if (kn.kapuze) kn.kapuze.rotation.set(schwer * 0.7 + sin(t * 1.3) * 0.035 * pendel - wipp * 0.06, 0, sin(PI2 * z.phase + 0.7) * e * 0.1 - z.kurve * 0.04);
  for (const i of [0, 1]) { const k = kn[`koecher${i}`]; if (k) k.rotation.set(-wipp * 0.05 + z.saum * 0.15, 0, sin(PI2 * z.phase + i * 1.2) * e * 0.05); }
  if (kn.kamm) kn.kamm.rotation.set(z.saum * 0.55 - wipp * 0.05 + (hieb.aus - hieb.schlag) * 0.14 + sin(t * 1.6) * 0.02 * pendel, 0, -dreh * 0.07 + z.kurve * 0.03);
  kn.umhang.rotation.set(0.04 + z.saum * 1.6 + sin(t * (1.6 + e * 6)) * (0.02 + e * 0.05), 0, sin(t * 1.1) * 0.02 - z.kurve * 0.03);
  g.innen.position.y = 0; if (H.reitet) g.innen.rotation.set(0, 0, weich(0.12, 0.62, liegt) * 1.45); else g.innen.rotation.set(-weich(0.12, 0.62, liegt) * 1.5, 0, 0); if (liegt > 0) g.innen.position.y = weich(0.12, 0.62, liegt) * (H.reitet ? 0.3 : H.liegehoch ?? 0.13);
}
