// Aussehen der Karten: Farben, Licht, Wetter und Bewuchs je Gelände. Neue Gelände kommen hier dazu.
// unterholz = dichter Bewuchs am Rand, feld = Halme an den Rasterkreuzungen, zeichen = große Wahrzeichen, teich.orte = [Seite, Höhe im Bild, Radius].
// gras = Grundfläche, pflaster = Steine des Wegs, schwelle = ab dieser Helligkeit leuchtet etwas nach.
export const LANDSCHAFT = {
  wald: {
    himmel: '#2b3a36', nebel: ['#54665e', 30, 62], oben: '#b4d0ff', unten: '#5e624e', umgebung: 1.85, sonne: ['#ffdca4', 3.8, [-9, 15, 5]], schwelle: 1,
    gras: ['#6a7a48', ['#59693f', '#84904f', '#61733f'], ['#566840', '#8a9656', '#74844c']], erde: ['#75654f', ['#5f5241', '#87765d', '#6a5b47']], fels: ['#7b736a', ['#5c564f', '#968c7e', '#6b645c']], pflaster: ['#7d7260', ['#b9ab90', '#c4b79c', '#aea086', '#bcb09a']],
    wasser: ['#0d3d5c', '#2a7a94'], satt: 0.94, flecken: 1,
    wetter: [{ art: 'blaetter', farben: ['#d8b04a', '#8fb04a', '#c8763a'], n: 46 }, { art: 'pollen', farben: ['#fff2b0', '#d8ff9a'], n: 60 }],
    unterholz: [['gras', 0.5], ['farn', 0.66], ['wildblume', 0.86], ['kiesel', 0.94], ['fliegenpilz', 1]], n: 520, feld: [['gras', 0.9], ['wildblume', 1]], teich: { art: 'see', orte: [[1, 0.2, 1.15]], rand: ['schilf', 'fels', 'farn'], darauf: 'seerose' }, zeichen: [['stumpf', 1], ['stumpf', 0.8]],
    hindernis: ['tanne', 'tanne', 'fels'], wuchs: [['tanne', 0.42], ['baum', 0.6]], land: { wuchs: [['tanne', 0.42], ['baum', 0.74]] }, klein: [['busch', 0.3], ['fels', 0.36], ['blume', 0.5], ['gras', 1]],
  },
  frost: {
    himmel: '#3a4c60', nebel: ['#8aa2bc', 28, 58], oben: '#c4dcff', unten: '#7888a8', umgebung: 1.7, sonne: ['#ffe6c4', 2.7, [-10, 12, 4]], schwelle: 1.25,
    gras: ['#bcc8d4', ['#a2b2c6', '#d4dee6', '#b0bed0'], ['#9cacc2', '#dce6ee', '#c4d0dc']], erde: ['#6c7484', ['#586072', '#808a9a', '#626a7c']], fels: ['#66707f', ['#4c5564', '#8792a2', '#586272']], pflaster: ['#4e5868', ['#7e8a9c', '#8c98a8', '#727e90', '#8692a4']],
    wasser: ['#1a4a6a', '#7ac0dc'], satt: 0.75,
    wetter: [{ art: 'schnee', farben: ['#ffffff', '#e4f0ff'], n: 170 }, { art: 'treiben', farben: ['#ffffff'], n: 70 }],
    unterholz: [['schneegras', 0.5], ['schneewehe', 0.75], ['kiesel', 1]], n: 260, feld: [['schneegras', 1]], teich: { art: 'eis', orte: [[-1, 1.5, 1.3], [1, -3.2, 1.05]], rand: ['schneefels', 'eiskristall', 'schneewehe'] }, zeichen: [['eisnadel', 1.15], ['eisnadel', 0.95], ['eisnadel', 1.05], ['eisnadel', 0.8]],
    hindernis: ['schneetanne', 'eiskristall', 'schneefels'], wuchs: [['schneetanne', 0.55], ['eiskristall', 0.62]], land: { wiese: [[0.9, 0.95, 1.02], [1.04, 1.03, 1.02]], fels: [1.3, 1.34, 1.4], kahl: 0.3 }, klein: [['schneefels', 0.35], ['eiskristall', 0.42], ['schneegras', 0.8]],
  },
  duene: {
    himmel: '#4a3e34', nebel: ['#b89a72', 30, 60], oben: '#ffe8c8', unten: '#8a7050', umgebung: 1.6, sonne: ['#ffe2b8', 3.2, [-11, 11, 6]], schwelle: 1.15,
    gras: ['#b0a07c', ['#a08e6a', '#c0b08a', '#a89672'], ['#9a8864', '#cabb96', '#b8a884']], erde: ['#8a6c4a', ['#745a3c', '#9c7e58', '#806444']], fels: ['#96785a', ['#765c42', '#b0906c', '#84684c']], pflaster: ['#6e5a42', ['#d0bc94', '#dac8a2', '#c4b088', '#d4c09a']],
    wasser: ['#0f5a64', '#48b0a4'], satt: 0.68, strasse: true,
    wetter: [{ art: 'sand', farben: ['#f0d8a4', '#d8b880'], n: 130 }],
    unterholz: [['duerrgras', 0.6], ['kiesel', 0.9], ['knochen', 1]], n: 230, feld: [['duerrgras', 0.7], ['kiesel', 1]], teich: { art: 'oase', orte: [[1, 1.2, 1.2]], rand: ['schilf', 'palme', 'schilf', 'sandfels'], darauf: 'seerose' }, zeichen: [['obelisk', 1.05], ['obelisk', 0.9], ['obelisk', 1]],
    hindernis: ['ruine', 'sandfels', 'ruine'], wuchs: [['palme', 0.3], ['kaktus', 0.5], ['ruine', 0.58]], land: { wiese: [[0.94, 0.87, 0.8], [1.12, 1.02, 0.9]], weg: 0.92, fels: [1.25, 1.2, 1.12], kahl: 0.5, unterholz: [['duerrgras', 0.7], ['kiesel', 0.94], ['knochen', 1]], klein: [['sandfels', 0.35], ['knochen', 0.39], ['kaktus', 0.5], ['duerrgras', 0.9]] }, klein: [['sandfels', 0.35], ['knochen', 0.45], ['kaktus', 0.55], ['duerrgras', 0.9]],
  },
  glut: {
    himmel: '#1c1214', nebel: ['#4a2420', 26, 56], oben: '#c89a9a', unten: '#6a3a30', umgebung: 1.35, sonne: ['#ffb07a', 2.9, [-8, 14, 6]], schwelle: 1, glut: 1,
    gras: ['#544a48', ['#463c3c', '#625654', '#4c4242'], ['#443a3a', '#665a56', '#584c4a']], erde: ['#4a3834', ['#3a2a28', '#5c4640', '#42302c']], fels: ['#4c4244', ['#342c30', '#665856', '#3e3438']], pflaster: ['#3c3032', ['#a8968a', '#b4a296', '#9a887e', '#ac9a8e']],
    wasser: ['#8a1a04', '#ffa02a'], satt: 0.6,
    wetter: [{ art: 'funken', farben: ['#ff8a2a', '#ffc04a', '#ff5a1a'], n: 130 }, { art: 'schnee', farben: ['#6a5a58', '#8a7a74'], n: 50 }],
    unterholz: [['kiesel', 0.7], ['dunkelfels', 0.85], ['lavastein', 1]], n: 150, feld: [['kiesel', 1]], teich: { art: 'lava', orte: [[1, 1.6, 1.2], [-1, -2.4, 1.05]], rand: ['basalt', 'dunkelfels', 'basalt'] }, zeichen: [['basalt', 1.2], ['basalt', 1], ['basalt', 1.3], ['basalt', 0.9]],
    hindernis: ['lavastein', 'dunkelfels', 'lavastein'], wuchs: [['totbaum', 0.3], ['lavastein', 0.5]], land: { wiese: [[1.08, 1.12, 1.3], [1.36, 1.3, 1.4]], fels: [1.6, 1.5, 1.5], kahl: 0.5, raster: 0.66 }, klein: [['dunkelfels', 0.45], ['knochen', 0.55], ['lavastein', 0.6]],
  },
  moor: {
    himmel: '#141c2a', nebel: ['#2c4450', 24, 50], oben: '#8ab0e8', unten: '#3a4a50', umgebung: 1.7, sonne: ['#b4ccff', 2.2, [8, 15, 4]], schwelle: 0.9,
    gras: ['#46564e', ['#3a4a46', '#54645a', '#40504a'], ['#384844', '#586a5e', '#4c5e54']], erde: ['#4a463e', ['#3a3832', '#5a564c', '#444038']], fels: ['#4e565e', ['#3a424a', '#68727a', '#444c54']], pflaster: ['#4a4e50', ['#92968e', '#9ea29a', '#868a84', '#969a94']],
    wasser: ['#0c2a2c', '#2c7a5a'], nebelbank: '#7aa8a0', satt: 0.8,
    wetter: [{ art: 'gluehwuermchen', farben: ['#a8ff7a', '#7affd0', '#d8ff8a'], n: 60 }, { art: 'irrlicht', farben: ['#5affd8', '#7ab8ff', '#8affb0'], n: 12 }],
    unterholz: [['moorgras', 0.7], ['kiesel', 0.8], ['pilz', 0.86], ['farn', 1]], n: 420, feld: [['moorgras', 1]], teich: { art: 'sumpf', orte: [[1, 2.2, 1.3], [-1, -0.8, 1.2], [1, -3.4, 0.95]], rand: ['schilf', 'krummbaum', 'schilf', 'pilz'] }, zeichen: [['krummbaum', 1.1], ['irrlaterne', 1], ['krummbaum', 0.95], ['irrlaterne', 1], ['krummbaum', 1.2]],
    hindernis: ['totbaum', 'grabstein', 'pilz'], wuchs: [['totbaum', 0.32], ['pilz', 0.46]], land: { wiese: [[1.1, 1.08, 1.08], [1.4, 1.32, 1.18]], weg: 0.92, raster: 0.55, fels: [1.5, 1.5, 1.42], kahl: 0.5, wuchs: [['totbaum', 0.2], ['krummbaum', 0.36], ['pilz', 0.46]] }, klein: [['grabstein', 0.2], ['pilz', 0.36], ['fels', 0.44], ['moorgras', 1]],
  },
};
// Mühlenklamm: die Waldlandschaft, dazu ein Bach mit Mühlrad. Der Damm entsteht aus der Felsreihe der Karte.
LANDSCHAFT.klamm = { ...LANDSCHAFT.wald, land: { ...LANDSCHAFT.wald.land, fels: [1.12, 1.08, 1] }, bach: true, teich: { art: 'see', orte: [], rand: ['schilf', 'fels', 'farn'], darauf: 'seerose' }, wasser: ['#1a5468', '#4aa0ac'], wetter: [{ art: 'blaetter', farben: ['#d8b04a', '#8fb04a'], n: 40 }, { art: 'gischt', farben: ['#ffffff', '#d8f4ff'], n: 70 }], sonne: ['#ffe0b0', 3.7, [-10, 14, 6]], hindernis: ['fels', 'busch', 'tanne'] };
Object.assign(LANDSCHAFT, {
  herbst: {
    himmel: '#4a3a30', nebel: ['#a88a68', 30, 64], oben: '#ffe0c0', unten: '#6e5a44', umgebung: 1.7, sonne: ['#ffc890', 3.8, [-11, 11, 6]], schwelle: 1.05,
    gras: ['#8a7a42', ['#75683a', '#a4904e', '#7e7040'], ['#6e6a3a', '#b89a4e', '#94824a']], erde: ['#6e5238', ['#5a4230', '#80624a', '#644a34']], fels: ['#857a6c', ['#665c50', '#a09484', '#746a5c']], pflaster: ['#6a5a4a', ['#b8a68e', '#c4b298', '#a8967e', '#bcaa92']],
    wasser: ['#1a4456', '#4a8a94'], satt: 0.84, flecken: 1,
    wetter: [{ art: 'blaetter', farben: ['#e8842a', '#d8b03a', '#c8502a'], n: 90 }, { art: 'pollen', farben: ['#ffd890'], n: 30 }],
    unterholz: [['laubhaufen', 0.45], ['gras', 0.68], ['farn', 0.8], ['fliegenpilz', 0.9], ['kiesel', 1]], n: 480, feld: [['laubhaufen', 0.45], ['duerrgras', 0.85], ['wildblume', 1]], teich: { art: 'see', orte: [[-1, 1.4, 1.2]], rand: ['schilf', 'fels', 'laubhaufen'], darauf: 'seerose' }, zeichen: [['ruine', 1.5], ['stumpf', 1.1], ['ruine', 1.4], ['stumpf', 1]],
    hindernis: ['herbstbaum', 'fels', 'kuerbis', 'stumpf'], wuchs: [['herbstbaum', 0.42], ['goldtanne', 0.58]], land: { wiese: [[1.06, 1.06, 1.1], [1.36, 1.2, 1.06]], fels: [1.3, 1.24, 1.14], kahl: 0.6 }, klein: [['busch', 0.2], ['fels', 0.3], ['kuerbis', 0.4], ['laubhaufen', 0.9]],
  },
  sterne: {
    himmel: '#120e2a', nebel: ['#3a2e66', 26, 58], oben: '#b4b4f0', unten: '#453e5c', umgebung: 1.7, sonne: ['#e4dcff', 2.9, [8, 14, 5]], schwelle: 0.95,
    gras: ['#4a5068', ['#3c4258', '#5c6480', '#444a62'], ['#3a4a62', '#6a6a90', '#50587a']], erde: ['#3a3052', ['#2c2442', '#4a3e66', '#342a4c']], fels: ['#56507a', ['#403a60', '#716a98', '#4a4470']], pflaster: ['#4a4456', ['#cfc6b8', '#dad2c4', '#beb6aa', '#d4ccbe']],
    wasser: ['#1a1450', '#7a5ad8'], satt: 0.7,
    wetter: [{ art: 'gluehwuermchen', farben: ['#ffe27a', '#d8a8ff', '#8ac8ff'], n: 90 }, { art: 'pollen', farben: ['#c8b0ff', '#ffffff'], n: 90 }],
    unterholz: [['nachtgras', 0.65], ['kiesel', 0.78], ['sternkristall', 0.86], ['pilz', 1]], n: 380, feld: [['nachtgras', 0.9], ['kiesel', 1]], teich: { art: 'oase', orte: [[1, 1.8, 1.3], [-1, -2.6, 1.15]], rand: ['sternkristall', 'nachtfels', 'nachtgras'] }, zeichen: [['schwebfels', 1.2], ['schwebfels', 1], ['schwebfels', 1.35], ['schwebfels', 0.95], ['schwebfels', 1.1]],
    hindernis: ['nachtfels', 'sternkristall', 'nachtfels'], wuchs: [['sternkristall', 0.18], ['krummbaum', 0.34], ['nachtfels', 0.44]], land: { wiese: [[0.86, 1.06, 1.12], [1.12, 1.24, 1.3]], fels: [1.3, 1.25, 1.3], kahl: 0.5, weg: 0.95, raster: 0.5 }, klein: [['sternkristall', 0.12], ['pilz', 0.24], ['nachtfels', 0.34], ['nachtgras', 0.95]],
  },
  kueste: {
    himmel: '#5a8aa0', nebel: ['#a8d0dc', 34, 70], oben: '#d0ecff', unten: '#8a8468', umgebung: 1.55, sonne: ['#fff0cc', 3.5, [-9, 15, 6]], schwelle: 1.15,
    gras: ['#84904e', ['#6e7c42', '#a0a45e', '#7a8848'], ['#64803c', '#b4ac70', '#90985a']], erde: ['#c4aa78', ['#ac9264', '#d8c090', '#b89e6e']], fels: ['#8a8e90', ['#6c7072', '#a8acac', '#7a7e80']], pflaster: ['#7a6a50', ['#c8b490', '#d4c09c', '#b8a480', '#ccb894']],
    wasser: ['#0a5a7c', '#3ab8c4'], satt: 0.92,
    wetter: [{ art: 'pollen', farben: ['#ffffff', '#fff2c0'], n: 40 }, { art: 'treiben', farben: ['#ffffff'], n: 24 }],
    unterholz: [['duerrgras', 0.45], ['gras', 0.68], ['muschel', 0.84], ['kiesel', 1]], n: 420, feld: [['duerrgras', 0.6], ['gras', 0.85], ['muschel', 1]], teich: { art: 'oase', orte: [[-1, -4.6, 1.7], [-1, -2.6, 2], [-1, -0.4, 1.9], [-1, 1.7, 2.1], [-1, 4, 1.8], [1, 2.4, 1.3]], rand: ['schilf', 'strandfels', 'duerrgras'] }, zeichen: [['pfahl', 1.5], ['boje', 1.4], ['pfahl', 1.4], ['boje', 1.3]],
    hindernis: ['strandfels', 'pfahl', 'strandfels', 'busch'], wuchs: [['palme', 0.2], ['baum', 0.32], ['strandfels', 0.42]], land: { wiese: [[0.92, 0.94, 0.9], [1.08, 1.04, 0.95]], fels: [1.15, 1.14, 1.08], kahl: 1.3, weg: 0.95 }, klein: [['strandfels', 0.25], ['busch', 0.4], ['muschel', 0.55], ['duerrgras', 0.95]],
  },
});
// Die zehn Grenzlande (1.40.0). Jede Landschaft baut auf Formen und Bodenbildern einer vorhandenen auf (`wie`) und hat eigene Farben, eigenes Licht und Wetter.
// Sie hängen als Vorrat hinter LANDSCHAFT: `LANDSCHAFT.honig` geht überall, die Aufzählung nennt weiter nur Landschaften mit eigener Datei.
const nach = (wie, { land = {}, ...q }) => ({ ...LANDSCHAFT[wie], ...q, wie, land: { ...LANDSCHAFT[wie].land, ...land } });
const GRENZE = {
  honig: nach('herbst', { himmel: '#5a4222', nebel: ['#c8a05a', 32, 68], oben: '#ffe8b0', sonne: ['#ffc86a', 4, [-10, 12, 6]], wasser: ['#6a3a08', '#f0b43a'], satt: 0.95, land: { wiese: [[1.12, 1.1, 0.8], [1.42, 1.22, 0.76]] }, wetter: [{ art: 'pollen', farben: ['#ffe07a', '#fff2b8'], n: 90 }, { art: 'blaetter', farben: ['#f0b43a', '#d88a2a'], n: 36 }] }),
  zeche: nach('sterne', { himmel: '#101c28', nebel: ['#2a4c5c', 26, 58], oben: '#a0dcf0', unten: '#4a4238', umgebung: 1.6, sonne: ['#d4f2ff', 2.8, [7, 14, 6]], wasser: ['#06343c', '#4ad8d0'], satt: 0.72, land: { wiese: [[0.9, 1.06, 0.98], [1.2, 1.26, 1.1]], fels: [1.1, 1.34, 1.4] }, wetter: [{ art: 'pollen', farben: ['#8af0ff', '#c8fff4'], n: 80 }, { art: 'gluehwuermchen', farben: ['#ffc46a', '#7af0e0'], n: 40 }] }),
  tusche: nach('frost', { himmel: '#8a8c90', nebel: ['#c8c6c0', 28, 60], oben: '#f2f0ec', unten: '#8c8880', umgebung: 1.55, sonne: ['#fff2e0', 2.6, [-9, 14, 5]], wasser: ['#101822', '#4a5866'], satt: 0.28, land: { wiese: [[0.92, 0.9, 0.86], [1.04, 1.01, 0.96]], fels: [0.86, 0.86, 0.9] }, wetter: [{ art: 'treiben', farben: ['#2a2c34', '#6a6c74'], n: 40 }, { art: 'schnee', farben: ['#ffffff', '#f4ecdc'], n: 50 }] }),
  brennofen: nach('glut', { himmel: '#2a1810', nebel: ['#7a4a30', 28, 60], oben: '#ffd0a8', unten: '#7a4c34', umgebung: 1.5, sonne: ['#ffbe84', 3.2, [-9, 13, 6]], glut: 0, satt: 0.86, land: { wiese: [[1.5, 1.12, 0.92], [1.9, 1.4, 1.1]], fels: [2, 1.46, 1.2] } }),
  himmel: nach('kueste', { himmel: '#8ec4ea', nebel: ['#d8ecf8', 32, 72], oben: '#e8f6ff', unten: '#9aa6b8', umgebung: 1.6, sonne: ['#fff4d8', 3.4, [-8, 16, 5]], wasser: ['#b4d4ec', '#f4fbff'], satt: 0.82, land: { wiese: [[0.86, 0.98, 1.02], [1.02, 1.1, 1.06]], fels: [1.3, 1.34, 1.4], kahl: 0.35 }, wetter: [{ art: 'treiben', farben: ['#ffffff', '#eaf6ff'], n: 80 }, { art: 'blaetter', farben: ['#ffffff', '#f0b8c8'], n: 24 }] }),
  moos: nach('moor', { himmel: '#122420', nebel: ['#2c5a4c', 25, 54], oben: '#8ae8d0', unten: '#3e5244', umgebung: 1.75, sonne: ['#c8ffe0', 2.3, [8, 15, 4]], wasser: ['#08302c', '#3ad8a4'], nebelbank: '#6ad8b0', satt: 1, land: { wiese: [[0.9, 1.24, 0.92], [1.14, 1.56, 1.04]] }, wetter: [{ art: 'gluehwuermchen', farben: ['#7affc0', '#c8ff7a', '#7ae8ff'], n: 90 }, { art: 'pollen', farben: ['#a8ffd8'], n: 50 }] }),
  polar: nach('frost', { himmel: '#243448', nebel: ['#5c7894', 27, 58], oben: '#a8ccf4', unten: '#5c6880', umgebung: 1.6, sonne: ['#ffdcb0', 2.5, [-11, 10, 5]], wasser: ['#0c2c48', '#4a9cc4'], satt: 0.9, land: { wiese: [[0.78, 0.86, 0.98], [0.92, 0.98, 1.06]], fels: [1.05, 1.12, 1.24] } }),
  glas: nach('sterne', { himmel: '#1c2448', nebel: ['#4a5c9a', 28, 62], oben: '#c8d8ff', unten: '#5c5474', umgebung: 1.8, sonne: ['#ffe4f4', 3.1, [8, 14, 5]], wasser: ['#143a78', '#7ad4f4'], satt: 0.95, land: { wiese: [[0.92, 1.02, 1.3], [1.2, 1.16, 1.5]], fels: [1.24, 1.4, 1.6] }, wetter: [{ art: 'pollen', farben: ['#8ae0ff', '#ffb8e8', '#fff0a8'], n: 120 }] }),
  basar: nach('duene', { himmel: '#5a3c2c', nebel: ['#d8a878', 32, 66], oben: '#ffe0b8', unten: '#96683c', sonne: ['#ffd090', 3.5, [-12, 10, 6]], satt: 0.9, land: { wiese: [[1.06, 0.88, 0.72], [1.24, 1.02, 0.82]] }, wetter: [{ art: 'sand', farben: ['#ffd89a', '#e8a860'], n: 80 }, { art: 'pollen', farben: ['#ffe8a8'], n: 40 }] }),
  kap: nach('kueste', { himmel: '#26364e', nebel: ['#5a7894', 30, 66], oben: '#b8d4f8', unten: '#5c6470', umgebung: 1.55, sonne: ['#ffd8a4', 2.9, [-12, 9, 5]], wasser: ['#06243e', '#2c7ca0'], satt: 0.84, land: { wiese: [[0.76, 0.86, 0.9], [0.94, 0.96, 0.98]], fels: [0.98, 1.04, 1.14], kahl: 0.5 }, wetter: [{ art: 'treiben', farben: ['#ffffff', '#d8e8f4'], n: 60 }, { art: 'gischt', farben: ['#ffffff'], n: 40 }] }),
};
Object.setPrototypeOf(LANDSCHAFT, GRENZE);
/** Landschaft, deren Formen, Tiere und Geräusche gelten. */
export const grundart = (art) => LANDSCHAFT[art]?.wie ?? art;
