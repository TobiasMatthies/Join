# Plan: Kalender-Seite für Join

> **Wiederverwendbar:** Nach Plan-Freigabe als `docs/calendar-plan.md` im Repo ablegen (Schritt 0). Während der Umsetzung Checkboxen abhaken (`[ ]` → `[x]`) und den Status-Block pflegen.

**Status:** Umsetzung weitgehend abgeschlossen (Stand 2026-12-03). Offen: manuelle Prüfung im Browser (Light/Dark, Responsive, Klick → Board, .ics-Import) und Board-Spec für den Query-Param. Zeitzonen-Thema (`dueDate`-Typ) bewusst nachgelagert.

**Abweichungen vom Plan:** UI-Texte sind Englisch (wie der Rest der App: „Overdue“, „Today“, „+N more“). Statuslabels liegen als `TASK_STATUS_LABELS` in `src/app/models/calendar.model.ts`. Calendar-Spec/ICS-Spec wurden ohne Browser per Node+jasmine-core geprüft (16/16 grün); `ng test` selbst konnte im Sandbox mangels Chrome nicht laufen.
**Erstellt:** 2026-12-03
**Projekt:** Join (Angular 21, Tailwind v4, Firebase Realtime DB, pnpm)

## 1. Kontext

Join ist ein Kanban-Taskmanager. Es gibt Summary, Board, Add Task und Contacts, aber keine zeitliche Übersicht. Der Kalender zeigt alle Tasks anhand ihres `dueDate` an und führt per Klick ins Board zur Task-Detailansicht.

## 2. Anforderungen

1. Jeder Task erscheint am Tag seines `dueDate`.
2. Klick auf einen Task → Weiterleitung zum Board, Detailansicht des Tasks ist geöffnet.
3. Ansichten: **Monat**, **Woche**, **3 Tage**.
4. Abgelaufene Tasks bleiben sichtbar. Abgelaufen und nicht `done` → visuell hervorgehoben.
5. (Optional) Export, importierbar in beliebige Kalender-Apps.
6. Design wie der Rest der App: Tailwind, Light-/Dark-Mode über Tokens, gleiche Ordner-/Dateistruktur.

## 3. Entscheidungsprotokoll

| # | Thema | Entscheidung | Begründung / Alternativen |
|---|-------|--------------|---------------------------|
| D1 | Kalender-Technik | **Selbstgebaut** mit nativem `Date` + Tailwind, keine neue Dependency | Es gibt keine Datums-/Kalender-Lib im Projekt. FullCalendar/angular-calendar wären schwer an `--c-*`-Tokens und Dark-Mode anzupassen und groß. Alle drei Ansichten sind dasselbe Grid mit 7 / 7 / 3 Spalten. |
| D2 | Task-Klick | **Query-Param** `/board?taskId=<id>` | Verlinkbar, refresh-fest. Alternative (Service-State) geht bei Refresh verloren. Param wird nach dem Öffnen entfernt. |
| D3 | Angezeigte Infos | Titel (immer), **Dringlichkeit**, **Kategorie**, **zugewiesene Kontakte** (Avatar-Kürzel), **Status** | Entscheidung des Nutzers. In der Monatszelle kompakt (Titel + Kategorie-Farbbalken + Urgency-Icon), vollständig in Wochen-/3-Tage-Ansicht. |
| D4 | Task-Umfang | **Alle Tasks inkl. `triage`**, Triage dezent gekennzeichnet | „Alle aktuellen Tasks“. Kein Filter im ersten Umfang. |
| D5 | Export | **Client-seitiger `.ics`-Download** (Ganztags-Events) | Kein Backend nötig. Nur Snapshot. Live-Abo-URL bräuchte Server + Auth → außerhalb des Umfangs. |
| D6 | Standard-Ansicht | **Monat**; Umschalter Monat/Woche/3 Tage, Zurück-/Vor-Pfeile, „Heute“-Button. **Mobile (<lg): Standard 3 Tage** | Monatsraster ist auf Handy zu eng. |
| D7 | Overflow Monat | **Max. 3 Tasks pro Tag + „+N weitere“** | Klick auf „+N“ öffnet Tagesliste (Popover/Overlay). |
| D8 | Plan-Datei | `docs/calendar-plan.md`, **Deutsch**, Code-Bezeichner englisch | Im Repo versioniert. |
| D9 | „Abgelaufen“ | `dueDate < heute` **und** `status !== 'done'` → hervorgehoben (rot, z. B. `custom-red-urgent`-Farbe + Icon/Text „Überfällig“). Abgelaufene `done`-Tasks normal, leicht abgedunkelt | Vorgabe des Nutzers. Vergleich über `yyyy-MM-dd`-Strings. |
| D10 | Wochenstart | Montag | Annahme (DE-Nutzer). Als Konstante, leicht änderbar. |

## 4. Erkenntnisse aus der Codebasis (Grundlage)

- **Task** (`src/app/models/tasks.model.ts`): `dueDate` ist typisiert als `Date`, zur Laufzeit aber ein **`'yyyy-MM-dd'`-String** (aus `<input type="date">`, `add-task.service.ts`). `new Date('yyyy-MM-dd')` parst als UTC → Off-by-one-Gefahr. **Immer String-Keys bzw. manuelles Parsen** (`y, m-1, d`) verwenden.
- **Task-Detail:** `TaskDetailService.openTaskDetailView(task)`. Die Overlay-UI (`app-task-detail-info` / `app-task-detail-edit`) wird in `board.component.html` gerendert. Es gibt keinen Route-/Query-Param-Mechanismus.
- **Daten laden:** `DataStorageService.fetchData()` (aus `AuthService.userLogin()`, nicht awaited). `BoardComponent.ngOnInit` hat Fallback `if (appState.tasks.length < 1) getItem('tasks.json')`. Firebase liefert `null` bei leerer Collection.
- **Routing:** flaches Array in `src/app/app.routes.ts`, `canActivate: [AuthGuard]`, nicht lazy.
- **Navbar:** `src/app/navbar/navbar.component.html`, 4 feste `<a routerLink>`-Einträge. Mobil unten (`flex-col`, Icons über Text), ab `lg` Sidebar. Icons sind SVGs in `src/assets/img`. Dark-Mode-Einfärbung nur für in `src/styles.css` gelistete Dateinamen (`.dark img[src$="Vector-9.svg"]`).
- **Seiten-Struktur:** `src/app/<feature>/<feature>.component.{ts,html,css,spec.ts}`, Template mit `<app-layout>`, Komponenten implizit standalone mit `imports: [...]`, Constructor-Injection, Plain-Field-State.
- **Styling:** Tokens `bg-page`, `bg-surface`, `bg-raised`, `text-ink`, `border-line`, `bg-track`, `bg-overlay`, `bg-custom-blue-active`, `shadow-custom-card`. Karten: `rounded-3xl bg-raised p-4 shadow-custom-card`. Urgency-Farben: `custom-red-urgent`, `custom-orange-medium`, `custom-green-low`. Kategorie-Farbe inline per `[ngStyle]`.
- **Tests:** Karma/Jasmine, minimale „should create“-Specs. Spec-Einzellauf: `ng test --include='src/app/calendar/**/*.spec.ts'`.
- **Zu verifizieren in Schritt 1:** ob `AuthService.autoLogin()` beim Refresh `fetchData()` auslöst (nicht gelesen).

## 5. Zielarchitektur

```
src/app/calendar/
  calendar.component.{ts,html,css,spec.ts}      # Seite: <app-layout>, Toolbar, View-State, Export-Button
  calendar-grid/                                 # rendert Tage-Spalten/-Zellen (Monat/Woche/3 Tage)
    calendar-grid.component.{ts,html,css,spec.ts}
  calendar-task/                                 # einzelner Task-Chip (compact | full), overdue-Styling
    calendar-task.component.{ts,html,css,spec.ts}
src/app/services/calendar.service.ts             # View-State + Datumslogik (reine Funktionen testbar)
src/app/services/ics-export.service.ts           # .ics-Erzeugung + Download
```

**CalendarService (Plain Fields):** `view: 'month' | 'week' | 'threeDays'`, `anchorDate` (Date, lokal). Methoden: `getVisibleDays(): CalendarDay[]` (Monat: Wochen vollständig mit Randtagen; Woche: Mo–So; 3 Tage: ab anchor), `next()`, `prev()`, `today()`, `setView()`, `toDateKey(date)`, `getTasksByDay(tasks): Map<string, Task[]>`, `isOverdue(task)`. `CalendarDay`: `{ key, date, inCurrentMonth, isToday }`.

**Task-Klick:** `router.navigate(['/board'], { queryParams: { taskId: task.id } })`. `BoardComponent.ngOnInit` liest `ActivatedRoute.queryParamMap`, wartet auf geladene Tasks, findet per `id` (Typ beachten: Param ist String → `Number()`), ruft `taskDetailService.openTaskDetailView(task)` und entfernt den Param (`router.navigate([], { queryParams: { taskId: null }, queryParamsHandling: 'merge', replaceUrl: true })`). Unbekannte ID → ignorieren.

**Sortierung pro Tag:** überfällige zuerst, dann nach Urgency (urgent > medium > low), dann Titel.

## 6. Umsetzungsschritte

### Schritt 0 – Plan ablegen
- [x] Diese Datei nach `docs/calendar-plan.md` kopieren (Ordner `docs/` anlegen) und committen.

### Schritt 1 – Grundlagen klären
- [x] `AuthService.autoLogin()` lesen: **Ja** – `autoLogin()` → `userLogin()` → `fetchData()` (nicht awaited). Tasks können beim ersten Rendern noch leer sein, daher lädt die Kalender-Seite wie das Board bei leerem State per `getItem('tasks.json')` nach.
- [x] Datenlade-Strategie für die Kalender-Seite festlegen: Muster von `BoardComponent.ngOnInit` übernehmen (Fallback `getItem('tasks.json')`, `null` → `[]`).

### Schritt 2 – Datumslogik (testgetrieben)
- [x] `src/app/services/calendar.service.ts` anlegen (`providedIn: 'root'`, Constructor-Injection, Plain Fields).
- [x] `toDateKey`, `getVisibleDays` für alle drei Ansichten, `next/prev/today`, `getTasksByDay`, `isOverdue`, Sortierung.
- [x] Spec `calendar.service.spec.ts`: Monatswechsel, Jahreswechsel, Schaltjahr (Feb 2028), Wochenstart Montag, Randtage, 3-Tage-Fenster über Monatsgrenze, `isOverdue` (heute = nicht überfällig, `done` = nicht überfällig), Task ohne/ungültiges `dueDate` wird übersprungen.

### Schritt 3 – Seite, Route, Navigation
- [x] `calendar.component.*` mit `<app-layout>` anlegen (Muster `summary.component`).
- [x] Route `{ path: 'calendar', component: CalendarComponent, canActivate: [AuthGuard] }` in `src/app/app.routes.ts`.
- [x] Navbar-Eintrag in `navbar.component.html` (zwischen Board und Add Task oder nach Contacts; `routerLinkActive="bg-custom-blue-active"`).
- [x] Icon: bevorzugt neue SVG in `src/assets/img` + Eintrag in der Dark-Mode-Liste in `src/styles.css`; alternativ inline-SVG mit `currentColor`.
- [ ] Mobile prüfen: 5 Einträge bei ~360 px (Padding `px-2 sm:px-6` ggf. anpassen).

### Schritt 4 – Toolbar & Grid
- [x] Toolbar: Titel (Monat/Jahr bzw. Datumsbereich, via `DatePipe`), Zurück/Vor, „Heute“, Umschalter Monat/Woche/3 Tage, Export-Button (Schritt 7).
- [x] Mobile (<lg) Standard-Ansicht 3 Tage; Desktop Monat (z. B. via `WindowWidthService`, falls vorhanden – sonst `window.innerWidth` beim Init).
- [x] `calendar-grid`: Monat 7-spaltiges Raster mit Wochentag-Kopfzeile; Woche 7 Spalten; 3 Tage 3 Spalten. Heute-Markierung (`bg-custom-blue-active`/Ring), Tage außerhalb des Monats abgedunkelt.
- [x] Nur Tokens verwenden (`bg-raised`, `border-line`, `text-ink`), keine festen Farben → Dark-Mode automatisch.

### Schritt 5 – Task-Darstellung
- [x] `calendar-task` mit Modus `compact` (Monat: Titel, Kategorie-Farbbalken, Urgency-Icon) und `full` (Woche/3 Tage: zusätzlich Kategorie-Chip, Avatar-Kürzel der Kontakte, Status-Badge).
- [x] Überfällig (D9): rote Hervorhebung (Rand/Hintergrund + Text „Überfällig“ oder Icon). `done` + vergangen: abgedunkelt. `triage`: dezentes Badge.
- [x] Status-Labels einheitlich zum Board (`toDo` → „To do“ usw.; vorhandene Bezeichnungen im Board nachschlagen).
- [x] Monat: max. 3 Tasks/Tag, „+N weitere“ öffnet Tagesliste (Overlay mit `bg-overlay`, Schließen per Klick außerhalb/Escape).
- [x] Zugänglichkeit: Tasks als `<button>`, `aria-label` mit Titel + Fälligkeit/Überfällig.

### Schritt 6 – Klick → Board-Detailansicht
- [x] Klick navigiert mit `?taskId=<id>`.
- [x] `board.component.ts`: Query-Param auswerten (nach Laden der Tasks), Detailansicht öffnen, Param entfernen. Kein Verhalten ändern, wenn Param fehlt.
- [ ] Test: Spec für Board-Param-Logik (bekannte ID, unbekannte ID, Tasks noch nicht geladen).

### Schritt 7 – .ics-Export (optional, D5)
- [x] `src/app/services/ics-export.service.ts`: `VCALENDAR` (`VERSION:2.0`, `PRODID`), je Task ein `VEVENT`: `UID:<task.id>@join`, `DTSTAMP`, `DTSTART;VALUE=DATE:yyyymmdd`, `DTEND;VALUE=DATE:` (Folgetag), `SUMMARY`, `DESCRIPTION` (Beschreibung, Status, Urgency, Kategorie, Zugewiesene), `CATEGORIES`.
- [x] RFC-5545-Details: CRLF-Zeilenenden, Escaping von `, ; \ \n`, Zeilenfaltung bei 75 Oktetten.
- [x] Download via `Blob` + `URL.createObjectURL`, Dateiname `join-tasks.ics`.
- [x] Spec: Escaping, Folgetag über Monats-/Jahresgrenze, leere Task-Liste.
- [ ] Manuell: Import in Google Calendar / Apple Kalender prüfen.

### Schritt 8 – Politur & Absicherung
- [x] Leerzustand (keine Tasks / Firebase `null`) ohne Fehler; Ladezustand.
- [ ] Light-/Dark-Mode in allen drei Ansichten visuell prüfen (Theme-Toggle im Header).
- [ ] Responsive: 360 px, 768 px, ≥1024 px.
- [x] `CLAUDE.md`: Routing-Liste und Feature-Ordner um `calendar` ergänzen.
- [x] Status-Block oben aktualisieren.

## 7. Verifikation (End-to-End)

1. `pnpm install && pnpm start` → http://localhost:4200, einloggen.
2. Tasks mit Fälligkeiten anlegen: heute, gestern (nicht done), gestern (done), nächster Monat, 5+ Tasks am selben Tag, Monats-/Jahresgrenze.
3. `/calendar`: Tasks erscheinen am korrekten Tag (kein Off-by-one); Ansicht-Umschalter, Pfeile, „Heute“ funktionieren; Standard Monat (Desktop) / 3 Tage (Mobile).
4. Gestern + nicht done ist hervorgehoben; gestern + done nicht.
5. „+N weitere“ zeigt die restlichen Tasks.
6. Klick auf Task → `/board`, Detailansicht offen, URL ohne `taskId`. Direktaufruf `/board?taskId=<id>` nach Refresh funktioniert ebenfalls.
7. Dark-Mode: alle Ansichten lesbar, keine festen Hell-Farben.
8. Export: `.ics` herunterladen und in eine Kalender-App importieren; Ganztags-Events am richtigen Tag.
9. `pnpm test` (bzw. `ng test --include='src/app/calendar/**/*.spec.ts'`) und `pnpm build` laufen fehlerfrei.

## 8. Risiken / offene Punkte

- `dueDate`-Typ ist `Date`, Laufzeitwert ist String → nicht in `Date` per `new Date(string)` umwandeln (UTC-Problem). Optional später Modell-Typ korrigieren (außerhalb des Umfangs).
- Datenladung beim Refresh (Schritt 1 verifizieren).
- Fünf Navbar-Einträge auf kleinen Displays.
- `.ics` ist ein Snapshot; Aktualisierungen erfordern erneuten Export.
