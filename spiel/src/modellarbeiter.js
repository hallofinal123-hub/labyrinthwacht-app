// Läuft als eigener Arbeiter neben dem Spiel und packt Helden, Gegner, Türme und Landschaften aus.
import { bediene } from './nebenwerk.js';
import { AUSPACKER, tragbar } from './bild3d/formrechnen.js';
bediene((art, teile) => AUSPACKER[art](...teile), (x) => tragbar(x));
