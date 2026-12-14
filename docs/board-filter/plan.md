# Board-Task-Filter

**Status (2026-12-14):** Umgesetzt und reviewt (Schritte 1–5; Filter-Button im Secondary-Stil in der Kopfzeile). Schritt 6 (Leerzustand „No tasks match your filters“) wurde bewusst nicht umgesetzt. Offen: manuelle Prüfung im Browser (Schritt 7). `ng build` lief in der Sandbox nicht (natives lightningcss-Binary für Linux fehlt), `tsc` ist sauber, 11 Service-Specs grün.

## Ziel
Auf der Board-Seite lassen sich Tasks nach Urgency, Assigned to, Kategorie, Fälligkeit und „AI-generiert“ filtern, damit Nutzer schnell die relevanten Tasks finden.

## Scope
**In Scope**
- Filter: Urgency, Assigned to (inkl. „Unassigned“), Kategorie, Fälligkeit (überfällig / heute / diese Woche / ohne Datum), AI-generiert
- Filter-Button + Dropdown-Panel, aktive Filter als entfernbare Chips, „Clear all“
- Filter-Zustand in URL-Query-Params
- Kombination mit bestehender Textsuche („Find Task“)
- Drag-and-Drop bleibt bei aktivem Filter funktionsfähig

**Out of Scope**
- Sortierung (kollidiert mit manueller Drag-and-Drop-Reihenfolge)
- Filter nach Status (Spalten bilden ihn ab)
- Speicherung in localStorage / Firebase

## Entscheidungen (Fragen & Antworten)

### Runde 1
| # | Kategorie | Frage | Empfehlung | Antwort des Nutzers |
|---|-----------|-------|------------|---------------------|
| 1 | Produkt | Welche Filter? | Urgency, Assigned to, Kategorie, Fälligkeit | Empfehlung übernommen **plus AI-generiert-Filter** |
| 2 | Produkt | Verknüpfungslogik | ODER innerhalb, UND zwischen Filtern | Ja |
| 3 | Produkt | Sortierung zusätzlich? | Nein, nur Filtern | Ja (nur Filtern) |
| 4 | Umsetzung | Filter-UI | Dropdown-Panel + Chips + Clear all | Ja |

### Runde 2
| # | Kategorie | Frage | Empfehlung | Antwort des Nutzers |
|---|-----------|-------|------------|---------------------|
| 5 | Architektur | Persistenz der Filter | URL-Query-Params | Ja |
| 6 | Architektur | Zusammenspiel mit Textsuche | UND-verknüpft, eigene Filterlogik | Ja |
| 7 | Produkt | Drag-and-Drop bei aktivem Filter | Erlaubt, Statusänderung korrekt, Reihenfolge ignoriert | Ja |
| 8 | Produkt | Assignee-Optionen | Alle Kontakte + „Unassigned“ | Ja |

## Annahmen
- `Contact` hat keine ID → Identifikation über `email` (Query-Param URL-encoded).
- Urgency-Werte über `task.urgency.name`, Kategorie über `task.category.name`.
- „Diese Woche“ = Montag–Sonntag (wie im Kalender, Wochenstart Montag); Datumsvergleich über `yyyy-MM-dd`-Strings wie im Kalender (`dueDate` ist de facto ein String).
- „Überfällig“ = `dueDate < heute` und `status !== 'done'` (wie im Kalender).
- AI-generiert: Auswahl „Nur AI“ / „Nur manuell“; `aiGenerated` undefined = manuell.
- UI-Texte Englisch, Code-Bezeichner Englisch, Farben nur über `--c-*`/`--s-*`-Tokens.
- Query-Params werden mit `replaceUrl: true` gesetzt (keine History-Einträge pro Klick); `taskId`-Param bleibt unberührt (`queryParamsHandling: 'merge'`).

## Architektur & Datenmodell
- **Neu** `src/app/models/task-filter.model.ts`: `TaskFilter` (`urgency: string[]`, `assignees: string[]`, `categories: string[]`, `due: DueFilter[]`, `ai: 'all'|'ai'|'manual'`) + `EMPTY_TASK_FILTER`.
- **Neu** `src/app/services/task-filter.service.ts`: hält aktuellen Filter + Suchtext, Pure-Funktion `applyFilters(tasks)`, (De-)Serialisierung von/zu Query-Params, `activeChips()`, `clear()`.
- **Neu** `src/app/board/task-filter/task-filter.component.*`: Button, Dropdown-Panel, Chips, Clear all (standalone).
- **Änderung** `board.component.*`: `searchTasks()` nutzt Service statt `document.getElementById`; `filteredTasks` wird aus `applyFilters` abgeleitet; Filter-Komponente neben Suche eingebunden; Filter bei `ngOnInit` aus Query-Params lesen.
- **Änderung** `onDrop`: Bei aktivem Filter nur Statuswechsel (`changeStatus` auf `appStateService.tasks`), kein `moveItemInArray` auf der ungefilterten Liste; sicherstellen, dass `transferItem` die richtigen Indizes nutzt.
- Keine Firebase-/Backend-Änderungen.

## Umsetzungsschritte
1. Modell `TaskFilter` anlegen.
2. `TaskFilterService` mit `applyFilters`, Query-Param-Serialisierung und Textsuche; Unit-Tests (je Filter, ODER/UND, leere Filter, Fälligkeits-Grenzfälle, Unassigned).
3. `task-filter`-Komponente: Button, Panel (Checkbox-Gruppen), Chips, Clear all; Dark-Mode via Tokens; Responsive (Panel auf Mobile als Vollbreite).
4. Board integrieren: Suche auf Service umstellen, Query-Params lesen/schreiben, Filter an `app-board-column` durchreichen.
5. Drag-and-Drop bei aktivem Filter absichern (Statuswechsel korrekt, Reihenfolge unverändert).
6. Leerzustand: Hinweis „No tasks match your filters“ (Spalten bleiben sichtbar).
7. Manuelle Prüfung: Light/Dark, Mobile, Reload mit Query-Params, `/board?taskId=` weiterhin funktionsfähig; `pnpm build`.

## Risiken / offene Punkte
- `dueDate` ist als `Date` typisiert, wird aber vermutlich als String gespeichert (Zeitzonen-Thema aus dem Kalender-Plan); Vergleich daher String-basiert.
- `cdkDropListData` ist aktuell die ungefilterte Liste, Indizes in `transferItem` können bei aktivem Filter/Suche nicht zu den sichtbaren Elementen passen (bestehendes Verhalten, wird in Schritt 5 geprüft).
- `ng test` läuft im Sandbox mangels Chrome evtl. nicht.
