---
name: interview
description: Use whenever a new feature is being planned and there are open product decisions, architecture decisions or implementation details that are not yet clear. Runs structured question rounds (most important questions first, each with a recommended answer that the user can accept with "Ja") until everything is resolved, then writes the feature plan including all questions and answers to docs/<feature>/. Trigger on "plane Feature X", "neues Feature", "wir wollen X bauen", "interview mich", or before implementing anything non-trivial with open decisions.
---

# Interview-Skill: Feature-Planung per Frage-Runden

Ziel: Alle offenen Produkt-, Architektur- und Umsetzungsentscheidungen eines neuen Features klaeren, **bevor** Code geschrieben wird, und das Ergebnis als Plan unter `docs/<feature>/` festhalten.

## Ablauf

### 1. Kontext sammeln (kurz, vor der ersten Frage)

- Feature-Beschreibung des Nutzers lesen.
- Relevanten Code im Repo ansehen (siehe `CLAUDE.md`: Routing, Services, Feature-Ordner, Theming, Firebase-Zugriff ueber `DataStorageService`), damit Fragen konkret und auf die bestehende Architektur bezogen sind.
- Bestehende Plaene in `docs/` pruefen (z. B. `docs/calendar-plan.md`) und deren Stil uebernehmen.
- **Nichts fragen, was sich aus Code oder Doku beantworten laesst.** Stattdessen als Annahme im Plan vermerken.

### 2. Offene Fragen sammeln und sortieren

Alle offenen Punkte in drei Kategorien auflisten (nur intern, nicht dem Nutzer als Wand zeigen):

- **Produkt**: Scope, Nutzerfluss, Rollen, Edge Cases, was gehoert *nicht* dazu
- **Architektur**: Datenmodell, Services/State, Routing, Persistenz (Firebase), Wiederverwendung bestehender Komponenten
- **Umsetzung**: UI-Details, Validierung, Responsive/Dark-Mode, Tests, Reihenfolge/Meilensteine

**Sortierung nach Relevanz:** Fragen zuerst, deren Antwort andere Fragen veraendert oder verwirft (Scope und Datenmodell vor UI-Details). Abhaengige Fragen kommen in spaetere Runden.

### 3. Frage-Runde durchfuehren

Pro Runde per `AskUserQuestion` maximal 4 Fragen stellen, die wichtigsten zuerst.

**Formulierungsregeln fuer jede Frage:**

- Die Frage enthaelt immer einen **konkreten Vorschlag** und ist so formuliert, dass "Ja" ihn akzeptiert.
  Beispiel: *"Sollen Tasks im Kalender nach `dueDate` angezeigt und per Klick im Board-Detail (`/board?taskId=<id>`) geoeffnet werden?"*
- Die **erste Option** ist immer die empfohlene Loesung, beschriftet mit `Ja, so umsetzen (Recommended)` bzw. dem Vorschlag + `(Recommended)`. In der Beschreibung kurz begruenden, warum.
- Die weiteren Optionen (1-3) sind echte Alternativen mit knappen Trade-offs. "Other"/Freitext stellt das Tool automatisch bereit.
- Keine Fragen ohne Empfehlung. Wenn wirklich keine sinnvolle Empfehlung moeglich ist, zuerst selbst recherchieren und erst dann fragen.
- Ein Thema pro Frage, kurze `header` (max. 12 Zeichen), jede Frage fuer sich verstaendlich.

### 4. Antworten auswerten und weiterfragen

- Nach jeder Runde Antworten einordnen und pruefen: Entstehen **Folgefragen**? Wurden Fragen durch Antworten hinfaellig? Gibt es Widersprueche?
- Neue Folgefragen wieder nach Relevanz sortieren und die naechste Runde starten.
- **Wiederholen, bis keine offene Frage mehr uebrig ist.** Nicht vorzeitig abbrechen, aber auch keine Fragen erfinden: triviale Details mit sinnvollem Default als Annahme im Plan festhalten.
- Bereits getroffene Entscheidungen nicht erneut zur Diskussion stellen.
- Antwortet der Nutzer mit Freitext oder einer Alternative, die Entscheidung so uebernehmen und Auswirkungen auf andere Fragen beruecksichtigen.

### 5. Plan schreiben

Wenn alle Fragen beantwortet sind, Plan anlegen unter:

```
docs/<feature>/plan.md
```

`<feature>` = kurzer kebab-case-Name (z. B. `docs/calendar/plan.md`). Bei grossem Umfang duerfen weitere Dateien im selben Ordner liegen (z. B. `data-model.md`), `plan.md` bleibt der Einstieg. Vorher pruefen, ob der Ordner schon existiert; bestehende Dateien nicht ueberschreiben, sondern ergaenzen oder den Nutzer fragen.

**Struktur von `plan.md`:**

```markdown
# <Feature-Name>

## Ziel
Kurze Beschreibung: was und warum.

## Scope
- In Scope
- Out of Scope

## Entscheidungen (Fragen & Antworten)
Chronologisch nach Runden, jeweils:

### Runde 1
| # | Kategorie | Frage | Empfehlung | Antwort des Nutzers |
|---|-----------|-------|------------|---------------------|
| 1 | Produkt | ... | ... | Ja (Empfehlung uebernommen) / <abweichende Antwort> |

(Bei Bedarf pro Frage ein Absatz mit Begruendung/Konsequenzen.)

## Annahmen
Punkte, die nicht gefragt wurden, weil Code/Doku oder ein Default sie klaeren.

## Architektur & Datenmodell
Betroffene Services, Komponenten, Routen, Firebase-Endpunkte, Modelle.

## Umsetzungsschritte
Nummerierte, kleine, einzeln pruefbare Schritte (inkl. Tests, Dark-Mode via `--c-*`/`--s-*` Tokens, Responsive).

## Risiken / offene Punkte
Nur falls noch etwas bewusst offen bleibt.
```

Der Abschnitt **Entscheidungen (Fragen & Antworten)** ist Pflicht und muss alle gestellten Fragen mit den Antworten des Nutzers wortgetreu bzw. sinngemaess enthalten, auch die mit "Ja" akzeptierten.

### 6. Abschluss

- Dem Nutzer kurz den Pfad des Plans nennen und die 3-5 wichtigsten Entscheidungen zusammenfassen.
- Fragen, ob mit der Umsetzung begonnen werden soll. **Nicht** ungefragt mit der Implementierung starten.

## Nicht tun

- Keine Fragen stellen, die sich aus dem Code beantworten lassen.
- Keine Fragen ohne Empfehlung.
- Nicht mehr als 4 Fragen pro Runde.
- Keinen Plan schreiben, solange wesentliche Fragen offen sind.
