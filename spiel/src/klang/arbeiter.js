// Läuft als eigener Arbeiter neben dem Spiel und rechnet Klänge aus.
import { bediene } from '../nebenwerk.js';
import { rechneKlang } from './klangwerk.js';
bediene(rechneKlang);
