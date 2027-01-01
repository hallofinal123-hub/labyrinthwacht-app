// Was der Held trägt, sieht man ihm an: die Waffe auf dem Rücken, die Rüstung an Schultern, Brust und Gürtel, den Kopfschmuck
// und die Kugeln, die um ihn kreisen. Alle Teile hängen am Körper und ändern die Trefferfläche nicht.
import { teil, zacke, rundum, kasten, HOLZ, DUNKELHOLZ, GOLD } from './baukasten.js';
import { schlauch, platte, schneide, beide, setz, kugel, kegel, rohr } from './figur.js';

const PI = Math.PI;
const griff = (lang = 0.2, y = -0.32) => [teil(rohr(0.018, 0.02, lang, 7), 'holz', DUNKELHOLZ, [0, y, 0]), teil(kugel(0.03, 7), 'gold', GOLD, [0, y - lang / 2 - 0.01, 0])];
/** Waffen stehen aufrecht um den Ursprung und werden danach schräg auf den Rücken gelegt. */
const WAFFE = {
  klinge: (c) => [teil(schneide([[-0.2, 0.05], [0.05, 0.062], [0.3, 0.048], [0.46, 0.001]], 0.018), 'metall', c, [0, 0, 0], { hell: 1.15 }), teil(kasten(0.2, 0.035, 0.045), 'gold', GOLD, [0, -0.21, 0]), ...griff()],
  kralle: (c) => [-1, 0, 1].flatMap((v) => [teil(schlauch([[v * 0.06, -0.24, 0, 0.032], [v * 0.13, 0.05, 0.03, 0.036, 0.018], [v * 0.1, 0.34 - Math.abs(v) * 0.06, 0.09, 0.001]], 8), 'metall', c, [0, 0, 0], { hell: 1.15 })]).concat([teil(rohr(0.095, 0.08, 0.1, 9), 'leder', DUNKELHOLZ, [0, -0.27, 0], { s: [1.2, 1, 0.6] }), teil(rohr(0.1, 0.1, 0.025, 9), 'gold', GOLD, [0, -0.22, 0], { s: [1.2, 1, 0.62] })]),
  axt: (c) => [teil(rohr(0.02, 0.022, 0.76, 7), 'holz', HOLZ, [0, 0, 0]), ...beide((v) => [teil(platte([[0.015, -0.07], [0.12, -0.13], [0.2, -0.12], [0.225, 0], [0.2, 0.12], [0.12, 0.13], [0.015, 0.07]].map(([x, y]) => [v * x, y]), 0.02, 0.012), 'metall', c, [0, 0.26, 0], { hell: 1.1 })]), teil(kegel(0.03, 0.12, 6), 'metall', c, [0, 0.43, 0])],
  hammer: (c) => [teil(rohr(0.022, 0.024, 0.72, 7), 'holz', HOLZ, [0, -0.03, 0]), teil(kasten(0.36, 0.17, 0.16), 'metall', '#98a2b0', [0, 0.31, 0]), ...beide((v) => [teil(kasten(0.03, 0.2, 0.19), 'gold', GOLD, [v * 0.17, 0.31, 0])]), teil(zacke(0.055), 'kristall', c, [0, 0.31, 0.09], { hell: 2.2, flach: true }), teil(zacke(0.055), 'kristall', c, [0, 0.31, -0.09], { hell: 2.2, flach: true })],
  bogen: (c) => [teil(schlauch([[-0.1, -0.44, 0, 0.012], [0.05, -0.27, 0, 0.026], [0.1, 0, 0, 0.032], [0.05, 0.27, 0, 0.026], [-0.1, 0.44, 0, 0.012]], 8), 'holz', c), teil(rohr(0.006, 0.006, 0.87, 4), 'glatt', '#fff6e0', [-0.1, 0, 0], { hell: 1.3 }), teil(rohr(0.04, 0.04, 0.12, 8), 'leder', DUNKELHOLZ, [0.1, 0, 0]), teil(rohr(0.022, 0.028, 0.14, 9), 'gold', GOLD, [0.14, 0.05, 0.02], { r: [PI / 2, 0, 0] })],
  speer: (c) => [teil(rohr(0.017, 0.02, 0.86, 7), 'holz', HOLZ, [0, -0.06, 0]), teil(platte([[0, 0.24], [0.075, 0.12], [0.03, -0.04], [-0.03, -0.04], [-0.075, 0.12]], 0.022, 0.012), 'metall', c, [0, 0.38, 0], { hell: 1.2 }), teil(rohr(0.034, 0.034, 0.05, 8), 'gold', GOLD, [0, 0.32, 0])],
  sense: (c) => [teil(rohr(0.018, 0.022, 0.84, 7), 'holz', DUNKELHOLZ, [0, -0.04, 0]), teil(schlauch([[0, 0.38, 0, 0.045, 0.016], [0.17, 0.41, 0, 0.05, 0.014], [0.32, 0.32, 0, 0.03, 0.01], [0.4, 0.18, 0, 0.001]], 8), 'metall', c, [0, 0, 0], { hell: 1.3 }), teil(kugel(0.04, 8), 'gold', GOLD, [0, 0.38, 0])],
  dolche: (c) => beide((v) => setz([teil(schneide([[-0.05, 0.036], [0.16, 0.042], [0.32, 0.001]], 0.014), 'metall', c, [0, 0, 0], { hell: 1.2 }), teil(kasten(0.13, 0.028, 0.035), 'gold', GOLD, [0, -0.06, 0]), ...griff(0.13, -0.13)], [v * 0.03, 0, v * 0.02], [0, 0, v * 0.75])),
  stab: (c) => [teil(rohr(0.018, 0.024, 0.86, 7), 'holz', DUNKELHOLZ, [0, -0.04, 0]), ...beide((v) => [teil(schlauch([[v * 0.02, 0.33, 0, 0.018], [v * 0.11, 0.42, 0, 0.02], [v * 0.07, 0.55, 0, 0.001]], 7), 'gold', GOLD)]), teil(zacke(0.075), 'kristall', c, [0, 0.46, 0], { s: [0.8, 1.35, 0.8], hell: 2.3, flach: true })],
};
const schale = (c, gross = 1, feld = 'platte') => beide((v) => [teil(kugel(0.115 * gross, 11), feld, c, [v * 0.285, 0.775, 0], { s: [1.05, 0.78, 1.12], r: [0, 0, -v * 0.35] }), teil(rohr(0.112 * gross, 0.122 * gross, 0.022, 16), 'gold', GOLD, [v * 0.295, 0.735, 0], { r: [0, 0, -v * 0.35], s: [1.05, 1, 1.12] })]);
const kragen = (c, feld = 'platte') => [teil(rohr(0.105, 0.155, 0.07, 14), feld, c, [0, 0.79, -0.005], { s: [1.15, 1, 1] }), teil(rohr(0.108, 0.108, 0.018, 14), 'gold', GOLD, [0, 0.827, -0.005], { s: [1.15, 1, 1] })];
const guertel = (c) => [teil(rohr(0.168, 0.172, 0.06, 18), 'leder', DUNKELHOLZ, [0, 0.43, 0], { s: [1, 1, 0.84] }), teil(kasten(0.09, 0.08, 0.03), 'gold', GOLD, [0, 0.43, 0.145]), teil(zacke(0.026), 'kristall', c, [0, 0.43, 0.167], { hell: 2, flach: true })];
const RUESTUNG = {
  ruestung: (c) => [...schale(c), ...kragen(c), ...guertel('#8ac8ff'), teil(rohr(0.2, 0.16, 0.25, 20), 'schuppe', c, [0, 0.615, 0], { s: [1.08, 1, 0.8] }), teil(rohr(0.166, 0.166, 0.02, 20), 'gold', GOLD, [0, 0.49, 0], { s: [1.08, 1, 0.8] })],
  dornen: (c) => [...schale('#5a7048'), ...kragen('#5a7048'), ...guertel(c), ...beide((v) => [0, 1, 2].map((i) => teil(kegel(0.034, 0.19 - i * 0.02, 6), 'glatt', c, [v * (0.27 + i * 0.075), 0.885 - i * 0.055, (i - 1) * 0.05], { r: [0, 0, -v * (0.25 + i * 0.5)], hell: 1.2 }))), ...[-1, 0, 1].map((v) => teil(kegel(0.026, 0.13, 6), 'glatt', c, [v * 0.075, 0.63 - Math.abs(v) * 0.03, 0.2], { r: [PI / 2, 0, 0], hell: 1.2 }))],
  umhang: (c) => [...schale(c, 0.8, 'stoff'), teil(rohr(0.115, 0.2, 0.1, 18), 'stoff', c, [0, 0.79, -0.01], { s: [1.25, 1, 1.05] }), ...guertel(c), ...rundum(14, (x, z) => teil(kugel(0.045, 7), 'fell', c, [x * 0.225, 0.755, z * 0.19], { hell: 1.25 })), teil(zacke(0.04), 'kristall', c, [0, 0.77, 0.17], { hell: 2.3, flach: true })],
};
const KUGEL = (a, b) => [teil(kugel(0.075, 12), 'glatt', a, [0, 0, 0], { hell: 1.9 }), teil(kugel(0.03, 8), 'glatt', '#fff', [0.025, 0.035, 0.04], { hell: 2 }), ...(b ? rundum(6, (x, z) => teil(kugel(0.028, 7), 'glatt', b, [x * 0.095, 0, z * 0.095], { hell: 2 })) : [teil(rohr(0.1, 0.1, 0.012, 18), 'gold', GOLD, [0, 0, 0], { r: [0.4, 0, 0.3] })])];

/** Verwandte Formen teilen sich einen Bauplan, das Zeichen hinter dem Doppelpunkt ändert nur das Bild im Fenster. */
const WIE = { messer: 'klinge', windklinge: 'klinge', henker: 'klinge', zweiklingen: 'dolche', armbrust: 'bogen', kolbenwaffe: 'hammer', keule: 'hammer', runenhammer: 'hammer', wams: 'ruestung', schuppen: 'ruestung' }, form = (tafel, z) => { const k = z.split(':')[0]; return tafel[k] ?? tafel[WIE[k]]; };

/** Liste der sichtbaren Teile: Schlüssel, Bauplan, wo es hängt. `orte` sind die Kennungen aus der Tasche mit ihren fertigen Werten. */
export function traegt(held) {
  const g = held.plaetze, l = []; let n = 0;
  held.tasche.forEach((code, i) => {
    const d = code && held.ding(code); if (!d) return;
    if (g[i] === 'waffe' && form(WAFFE, d.zeichen)) l.push({ guete: d.seltenheit, key: `w-${d.zeichen}-${d.farbe}`, baue: () => setz(form(WAFFE, d.zeichen)(d.farbe).flat(3), [0, 0.68, -0.27], [0.12, 0, 0.72], 1.15), farbe: d.farbe, art: 'waffe' });
    if (g[i] === 'ruestung' && form(RUESTUNG, d.zeichen)) l.push({ guete: d.seltenheit, key: `r-${d.zeichen}-${d.farbe}`, baue: () => form(RUESTUNG, d.zeichen)(d.farbe).flat(3), art: 'ruestung' });
    if (g[i] === 'kugel') l.push({ guete: d.seltenheit, key: `k-${d.farbe}-${d.farbe2 ?? ''}`, baue: () => KUGEL(d.farbe, d.farbe2).flat(3), farbe: d.farbe, art: 'kugel', nr: n++ });
  });
  return l;
}
