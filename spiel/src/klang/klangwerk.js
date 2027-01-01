// Klänge ausrechnen, neben dem Bild. Früher lief das im selben Faden: 948 Klänge, je bis zu 35 ms am PC und ein Vielfaches am Handy, mitten in den ersten Wellen.
import { Nebenwerk, neuerArbeiter } from '../nebenwerk.js';
import { klang } from './klaenge.js';
import { kulisse, musik } from './schleifen.js';
import { ruf } from './rufe.js';

const WERK = { klang, kulisse, musik, ruf };
export const rechneKlang = async (art, teile) => WERK[art](...teile);
export class Klangwerk extends Nebenwerk { constructor(baue = () => neuerArbeiter('klang', new URL('./arbeiter.js', import.meta.url))) { super(baue, rechneKlang); } }
