// Übersetzt den Gegenstands-Katalog (daten/katalog.json, Maße wie in Warcraft III) in die Werte des Spiels.
import { pruefeHeldenbauten } from './heldenbau.js';
import { baueRaenge } from './heldengaben.js';
// Der Katalog bleibt unverändert, der Maßstab steht in gegenstaende.json unter `massstab`.
const TYP = { magic: 'magie', spell: 'zauber', normal: 'normal', chaos: 'chaos', hero: 'held', pierce: 'stich', siege: 'belagerung' };
const komma = (n, k = 1) => `${+n.toFixed(k)}`.replace('.', ','), proz = (n) => `${Math.round(n * 100)} %`;
const ATTRIBUTE = { permanentStrength: 'str', permanentAgility: 'agi', permanentIntelligence: 'int' }, NAMEN = { str: 'Stärke', agi: 'Beweglichkeit', int: 'Intelligenz' };

/** Ein Eintrag je Art von Treffereffekt: Katalogwerte p und Maßstab `feld` (Pixel je Kachel) werden zu Spielwerten. */
const PROC = {
  critical_strike: (p) => ({ art: 'krit', faktor: p.multiplier, text: `${proz(p.chance)} Chance auf ${komma(p.multiplier)}-fachen Schaden.` }),
  cleave: (p, feld) => ({ art: 'spalten', radius: p.aoeRadius / feld, anteil: p.damagePercent, fern: p.meleeOnly ? 0 : p.rangedPenaltyFactor ?? 1, typ: p.ignoresArmor ? 'chaos' : TYP[p.damageType], text: `Trifft Umstehende mit ${proz(p.damagePercent)} Schaden${p.meleeOnly ? ' (nur im Nahkampf)' : (p.rangedPenaltyFactor ?? 1) < 1 ? ', im Fernkampf weniger' : ''}.` }),
  poison_dot: (p) => ({ art: 'gift', jeSekunde: p.damagePerSecond, dauer: p.durationSeconds, max: p.maxStacks ?? 1, text: `Gift: ${p.damagePerSecond} Schaden je Sekunde, ${komma(p.durationSeconds)} s lang, stapelt bis ${p.maxStacks ?? 1}-fach.` }),
  fire_splash: (p, feld) => ({ art: 'feuer', schaden: p.flatBonusDamage ?? 0, anteil: p.splashPercent ?? 0, radius: p.aoeRadius / feld, typ: TYP[p.damageType], text: `Feuer: ${p.flatBonusDamage ?? 0} Flächenschaden, Umstehende bekommen dazu ${proz(p.splashPercent ?? 0)} des Treffers.` }),
  frost_slow: (p) => ({ art: 'frost', schaden: p.flatBonusDamage ?? 0, typ: TYP[p.damageType], bremse: 1 - p.moveSpeedSlow, traege: p.attackSpeedSlow ?? 0, dauer: p.durationSeconds, text: `Frost: ${p.flatBonusDamage ?? 0} Schaden, ${komma(p.durationSeconds)} s lang ${proz(p.moveSpeedSlow)} langsamer.` }),
  chain_lightning: (p, feld) => ({ art: 'blitz', schaden: p.baseDamage, ziele: p.bounces + 1, weite: p.bounceRange / feld, abfall: p.bounceDamageDecay ?? 1, typ: TYP[p.damageType], text: `${proz(p.chance)} Chance auf Kettenblitz: ${p.baseDamage} Schaden, ${p.bounces} Sprünge.` }),
  purge: (p) => ({ art: 'bannen', dauer: p.durationSeconds, bremse: p.initialMoveSpeedSlow, loest: !!p.dispelsBuffs, text: `${proz(p.chance)} Chance auf Bannen: bremst um ${proz(p.initialMoveSpeedSlow)}${p.dispelsBuffs ? ' und löst Schutzschilde' : ''}.` }),
  armor_reduction: (p) => ({ art: 'bruch', wert: -p.armorDelta, dauer: p.durationSeconds, text: `Verderbnis: −${-p.armorDelta} Rüstung für ${komma(p.durationSeconds)} s, auch unter null.` }),
};

function leseDing(q, g, meta) {
  const { feld, gold } = g.massstab, s = q.stats ?? {}, stufe = Object.keys(g.seltenheit).find((k) => g.seltenheit[k].katalog === q.rarity), [zeichen, farbe] = g.aussehen[q.id] ?? [{ weapon: 'klinge', speed: 'handschuh', orb: 'orb', tome: 'buch' }[q.category] ?? 'stern', meta.rarityColors[q.rarity]];
  const d = { name: q.name, gruppe: q.category, zeichen, farbe, seltenheit: stufe, preis: Math.round((q.goldCost ?? q.totalGoldValue) * gold), laden: !!q.shopAvailable, luft: !!q.enablesAirAttack, rang: q.orbPriority ?? 0, effekte: [] };
  const setze = (k, v) => { if (v) d[k] = v; };
  setze('schaden', s.bonusDamage); setze('tempo', s.iasBonus); setze('grundzeit', s.batReductionFlat); setze('lauf', s.moveSpeedFlat / feld); setze('ruestung', s.armorBonus); setze('lp', s.maxHpBonus); setze('sicht', s.trueSightRadius / feld);
  const werte = Object.fromEntries(Object.entries(ATTRIBUTE).filter(([k]) => s[k]).map(([k, a]) => [a, s[k]]));
  if (q.consumable && (s.grantLevels || Object.keys(werte).length)) {
    d.foliant = { werte, stufen: s.grantLevels ?? 0 }; d[q.autoConsumeOnPickup ? 'sofort' : 'lesbar'] = q.autoConsumeOnPickup ? 'foliant' : true;
    d.text = `Dauerhaft ${[s.grantLevels && `+${s.grantLevels} Stufe`, ...Object.entries(werte).map(([a, n]) => `+${n} ${NAMEN[a]}`)].filter(Boolean).join(', ')}.`;
  }
  for (const e of q.passiveEffects ?? []) {
    if (e.type === 'spell_shield') d.abwehr = e.cooldownSeconds;
    if (e.type === 'revive_on_death') d.wiederkehr = { nach: e.reviveDelaySeconds, lp: e.restoreHpPercent, mana: e.restoreManaPercent, schutz: e.invulnerableAfterSeconds };
  }
  for (const p of q.onHitProcs ?? []) {
    if (p.type === 'lifesteal') { d.raub = { nah: p.meleePercent, fern: p.rangedPercent }; continue; }
    if (!PROC[p.type]) { console.warn(`Unbekannter Treffereffekt ${p.type} an ${q.id}`); continue; }
    g.effekte[`${q.id}/${p.id}`] = { chance: p.chance, abkling: p.cooldownSeconds, gruppe: p.stackGroup, ...PROC[p.type](p, feld) }; d.effekte.push(`${q.id}/${p.id}`);
  }
  if (g.platz[q.id]) d.platz = g.platz[q.id]; if (g.satz[q.id]) d.satz = g.satz[q.id];
  g.dinge[q.id] = d;
}

/** Ergänzt die Fundlisten des Katalogs um die eigenen Gegenstände. */
const RUNENENDE = ['', 'b', 'c', 'd', 'e'];
const mehrFunde = (t, dazu, seltenheit, uralt, spaet) => ({ ...t, uralt, spaet, waveTierUnlocks: { ...t.waveTierUnlocks, ...(uralt ? { ancient: uralt.ab } : {}) }, poolsByRarity: Object.fromEntries(Object.entries({ ...t.poolsByRarity, ...(uralt ? { ancient: [] } : {}) }).map(([r, liste]) => [r, [...liste, ...Object.entries(dazu[Object.keys(seltenheit).find((k) => seltenheit[k].katalog === r)] ?? {}).map(([itemId, weight]) => ({ itemId, weight }))]])) });

/** Baut aus den geladenen Dateien die fertigen Spieldaten. */
export function verbinde(daten) {
  pruefeHeldenbauten(daten.heldenbauten, daten.helden.helden);
  const { katalog: k } = daten, c = k.meta.config, g = structuredClone(daten.gegenstaende), eigene = g.dinge; g.dinge = {};
  for (const s of Object.values(g.seltenheit)) s.farbe = k.meta.rarityColors[s.katalog] ?? s.farbe;
  for (const q of k.items) leseDing(q, g, k.meta);
  // Der große Schatz: weitere Teile, Rezepte, Sets und die Relikte.
  const q = structuredClone(daten.kraefte ?? {}), z = structuredClone(daten.schatz ?? {}); for (const k of ['dinge', 'effekte']) z[k] = { ...z[k], ...q[k] }; z.rezepte = [...(z.rezepte ?? []), ...(q.rezepte ?? [])]; for (const [r, l] of Object.entries(q.fundeDazu ?? {})) z.fundeDazu = { ...z.fundeDazu, [r]: { ...z.fundeDazu?.[r], ...l } }; Object.assign(eigene, z.dinge); Object.assign(g.effekte, z.effekte); Object.assign(g.saetze, z.saetze); Object.assign(g, { relikte: z.relikte ?? {}, reliktpaare: z.reliktpaare ?? [], reliktfund: z.reliktfund, uralt: z.uralt, spaetbeute: z.spaetbeute });
  for (const [r, l] of Object.entries(z.fundeDazu ?? {})) g.fundeDazu[r] = { ...g.fundeDazu[r], ...l };
  // Die Meisterschmiede bringt eigene Stücke mit. Sie stehen nicht in den Fundlisten, sondern bilden eine eigene Fundart, damit alte Beute nicht seltener wird.
  const m = structuredClone(daten.meister ?? { dinge: {}, effekte: {}, rezepte: [] }); Object.assign(eigene, m.dinge); Object.assign(g.effekte, m.effekte); g.meister = { ...m, dinge: undefined, effekte: undefined, rezepte: undefined, grund: Object.keys(m.dinge).filter((k) => m.dinge[k].meister === 'grund'), selten: Object.keys(m.dinge).filter((k) => m.dinge[k].meister === 'selten') };
  for (const [id, d] of Object.entries(eigene)) g.dinge[id] = { gruppe: 'eigen', ...d };
  // Sobald der Katalog Rezepte mitbringt, ersetzen sie die vorläufigen aus gegenstaende.json.
  if (k.craftingRecipes?.length) { for (const r of k.craftingRecipes) leseDing(r.result, g, k.meta); g.rezepte = k.craftingRecipes.map((r) => ({ aus: r.ingredients.flatMap((z) => Array(z.quantity).fill(z.itemId)), wird: r.result.id, gold: Math.round(r.recipeGoldCost * g.massstab.gold) })); }
  g.rezepte.push(...(z.rezepte ?? []), ...m.rezepte);
  // Schaden in Prozent: Waffen je nach Seltenheit ganz, alles andere mit Schaden zur Hälfte. Er wächst mit dem Helden mit.
  for (const d of Object.values(g.dinge)) if (d.schaden && d.platz && g.wucht?.[d.seltenheit]) d.wucht = Math.round(g.wucht[d.seltenheit] * (d.platz === 'waffe' ? 1 : 0.5) * 1000) / 1000;
  // Schaden an Ausrüstung gibt es nur in Prozent, wie das Angriffstempo. `schaden` in den Daten ist die Grundzahl: So viel Prozent macht sie aus, wenn der Held selbst `schadenMass` Schaden hat.
  for (const d of Object.values(g.dinge)) if (d.platz) { if (d.schaden) { d.wucht = Math.round(((d.wucht ?? 0) + d.schaden / g.schadenMass) * 100) / 100; delete d.schaden; } for (const k of ['panzerkraft', 'laufkraft', 'geizkraft']) if (d[k]) d[k] = Math.round(d[k] / g.schadenMass * 1000) / 1000; }
  // Jede Rune gibt es in fünf Stufen. Die höheren heißen in den Kennungen kraftb bis krafte.
  g.runen = Object.fromEntries(Object.entries(g.runen).flatMap(([k, r]) => r.stufen.map((werte, i) => [k + RUNENENDE[i], { ...r, name: `${r.name}${['', ' II', ' III', ' IV', ' V'][i]}`, text: r.texte[i], werte, stufe: i + 1, art: k, mehr: i < r.stufen.length - 1 ? k + RUNENENDE[i + 1] : null }])));
  // Neun feste Plätze statt der sechs freien aus dem Katalog.
  Object.assign(g, { tasche: g.plaetze.length, lager: g.lagerplaetze, verkauf: k.meta.formulas.sellRefundFactor, funde: mehrFunde(k.dropTables, g.fundeDazu, g.seltenheit, g.uralt, g.spaetbeute), effekteJeSekunde: c.maxVisualProcEffectsPerSecond });
  const regeln = { ...daten.helden.regeln, tempoMax: c.iasCap, tempoMin: c.iasMin, grundzeitMin: c.minBatCap, stapeln: c.orbStackMode === 'classic_single_orb' ? 'ein-orb' : 'frei', pechschutz: c.usePseudoRandomDistribution };
  // Die Karten von „Wechselnde Fronten“ findet man unter `karten[id]` wie jede andere, in der Aufzählung stehen weiter nur die klassischen.
  const karten = daten.fronten ? Object.assign(Object.create({ ...daten.fronten, ...daten.grenzland }), daten.karten) : daten.karten;
  return { ...daten, heldenbauten: baueRaenge(daten.heldenbauten), karten, karte: daten.karte ?? Object.values(daten.karten)[0], helden: { ...daten.helden, regeln }, gegenstaende: g };
}
