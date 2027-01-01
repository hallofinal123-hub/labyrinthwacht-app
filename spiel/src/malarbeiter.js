// Läuft als eigener Arbeiter neben dem Spiel und malt die Bilder der Gegenstände und Fähigkeiten aus gemalt.js.
import { bediene } from './nebenwerk.js';
import { male } from './gemalt.js';
bediene(async (art, [name, farbe]) => new FileReaderSync().readAsDataURL(await male(name, farbe).convertToBlob()));
