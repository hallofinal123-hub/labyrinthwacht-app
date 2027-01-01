// Läuft als eigener Arbeiter neben dem Spiel und packt Heldenmodelle aus.
import { bediene } from './nebenwerk.js';
import { rechneModell, tragbar } from './bild3d/formrechnen.js';
bediene((_, [text]) => rechneModell(text), tragbar);
