# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Package manager is **pnpm** (lockfile is `pnpm-lock.yaml`; `package-lock.json` is git-ignored).

- `pnpm install` — install deps
- `pnpm start` (`ng serve`) — dev server at http://localhost:4200
- `pnpm build` — production build to `dist/join/` (Firebase Hosting serves this dir, with an SPA rewrite to `index.html`)
- `pnpm test` (`ng test`) — Karma + Jasmine; single spec: `ng test --include='src/app/contacts/**/*.spec.ts'`
- No lint script is configured. Prettier (with `prettier-plugin-tailwindcss`) is installed; `.editorconfig` mandates 2-space indent and single quotes in TS.

## Architecture

Angular 21 app ("Join", a Kanban-style task manager) bootstrapped in `src/main.ts` via `bootstrapApplication` — there is no root `NgModule`. Providers (Forms, DragDrop, HttpClient, router) are registered there. Components are mostly NgModule-era style classes with constructor injection; only pipes and a few custom components are `standalone: true`. Styling is Tailwind CSS v4 (`@tailwindcss/postcss`) plus global CSS in `src/styles.css`.

**Routing** (`src/app/app.routes.ts`): `''`, `summary`, `board`, `calendar`, `add-task`, `contacts`, `help` are guarded by `AuthGuard` (checks `AuthService.user` BehaviorSubject; redirects to `/welcome`). Public: `welcome`, `login`, `signup`, `forgot-password`, `create-request`, `legal-notice`. Unknown paths redirect to `welcome`.

**Backend: no custom server.** Two Firebase services are called directly over HTTP via `HttpClient`:
- Auth: Firebase Identity Toolkit REST API (`AuthService`), user held in a `BehaviorSubject<User>`.
- Data: Firebase Realtime Database at `join-12c12-default-rtdb.firebaseio.com`, accessed in `DataStorageService` via `getItem(endpoint)` / `setItem(obj, endpoint)` against `tasks.json`, `contacts.json`, `categories.json`, authenticated with the user's token as an `auth` query param. `setItem` is a whole-collection `PUT` (fire-and-forget), so callers write the full array back.

**State** lives in plain-field services (no NgRx/signals-store):
- `AppStateService` — in-memory `tasks`, `contacts`, `categories`; populated once by `DataStorageService.fetchData()`.
- `DataStorageService` ↔ `AuthService` have a circular dependency; `DataStorageService` resolves `AuthService` lazily through `Injector` — keep that pattern.
- `AddTaskService` owns the add/edit-task reactive form and overlay UI flags; `TaskDetailService` handles task detail/edit state; `ChooseUrgencyService` (in `add-task/`) holds urgency selection.

**Theming**: `ThemeService` toggles a `dark` class on `<html>` (stored in localStorage, falls back to OS preference; `index.html` applies the same logic pre-bootstrap to avoid a flash). Colors are CSS custom properties (`--c-*`, `--s-*`) defined in `:root` and overridden in `:root.dark` in `src/styles.css` — use those tokens rather than hard-coded colors so dark mode works.

**Feature folders** under `src/app/`: `board` (columns, task detail/edit, drag-and-drop via CDK; opens a task detail from `/board?taskId=<id>`; task filter (urgency, assignee, category, due date, AI-generated) + text search via `TaskFilterService`, filter state lives in the URL, e.g. `/board?urgency=urgent&assignee=<email>`; plan in `docs/board-filter/plan.md`), `calendar` (hand-built month/week/3-day view of tasks by `dueDate`; logic in `CalendarService`, `.ics` export in `IcsExportService`; plan in `docs/calendar-plan.md`), `add-task`, `contacts`, `summary`, `auth`, `email-requests` (tasks arrive in a `triage` status), `headers`, `navbar`, `layout`, `customComponents`, `models`, `services`. Task statuses: `triage | toDo | inProgress | awaitingFeedback | done`.
