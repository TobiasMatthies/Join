import { Injectable } from '@angular/core';
import { CalendarDay, CalendarView } from '../models/calendar.model';
import { Task } from '../models/tasks.model';

const URGENCY_RANK: Record<string, number> = { urgent: 0, medium: 1, low: 2 };

@Injectable({
  providedIn: 'root',
})
export class CalendarService {
  view: CalendarView = 'month';
  anchorDate: Date = new Date();

  /** the first day of the week (0 = Sunday, 1 = Monday) */
  readonly weekStartsOn = 1;

  private viewInitialized = false;

  /**
   * sets the default view once per app session: month on desktop, three days on mobile
   */
  initDefaultView(windowWidth: number) {
    if (this.viewInitialized) {
      return;
    }
    this.view = windowWidth < 1024 ? 'threeDays' : 'month';
    this.viewInitialized = true;
  }

  setView(view: CalendarView) {
    this.view = view;
  }

  today() {
    this.anchorDate = new Date();
  }

  next() {
    this.shift(1);
  }

  prev() {
    this.shift(-1);
  }

  private shift(direction: 1 | -1) {
    const a = this.anchorDate;

    if (this.view === 'month') {
      this.anchorDate = new Date(a.getFullYear(), a.getMonth() + direction, 1);
    } else {
      const step = this.view === 'week' ? 7 : 3;
      this.anchorDate = new Date(
        a.getFullYear(),
        a.getMonth(),
        a.getDate() + direction * step,
      );
    }
  }

  /**
   * returns the days of the current view.
   * month: full weeks including days of the neighbouring months
   */
  getVisibleDays(): CalendarDay[] {
    const a = this.anchorDate;
    let start: Date;
    let amount: number;

    if (this.view === 'month') {
      const first = new Date(a.getFullYear(), a.getMonth(), 1);
      const last = new Date(a.getFullYear(), a.getMonth() + 1, 0);
      start = this.startOfWeek(first);
      const end = this.startOfWeek(last);
      amount = this.daysBetween(start, end) + 7;
    } else if (this.view === 'week') {
      start = this.startOfWeek(a);
      amount = 7;
    } else {
      start = new Date(a.getFullYear(), a.getMonth(), a.getDate());
      amount = 3;
    }

    const todayKey = this.toDateKey(new Date());
    const days: CalendarDay[] = [];

    for (let i = 0; i < amount; i++) {
      const date = new Date(
        start.getFullYear(),
        start.getMonth(),
        start.getDate() + i,
      );
      const key = this.toDateKey(date);
      days.push({
        key,
        date,
        inCurrentMonth: date.getMonth() === a.getMonth(),
        isToday: key === todayKey,
      });
    }

    return days;
  }

  private startOfWeek(date: Date): Date {
    const offset = (date.getDay() - this.weekStartsOn + 7) % 7;
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() - offset);
  }

  private daysBetween(from: Date, to: Date): number {
    const utcFrom = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
    const utcTo = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
    return Math.round((utcTo - utcFrom) / 86400000);
  }

  /** local date -> 'yyyy-MM-dd' */
  toDateKey(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  }

  /**
   * returns the due date of a task as 'yyyy-MM-dd' or null if it is missing/invalid.
   * Strings are not parsed with `new Date()` to avoid UTC shifts.
   */
  getDueKey(task: Task): string | null {
    const due: unknown = task?.dueDate;

    if (due instanceof Date) {
      return isNaN(due.getTime()) ? null : this.toDateKey(due);
    }
    if (typeof due === 'string') {
      const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(due);
      return match ? `${match[1]}-${match[2]}-${match[3]}` : null;
    }
    return null;
  }

  /** overdue = due date is before today and the task is not done */
  isOverdue(task: Task, todayKey: string = this.toDateKey(new Date())): boolean {
    const key = this.getDueKey(task);
    return !!key && key < todayKey && task.status !== 'done';
  }

  /** a task that is in the past but already done */
  isPastDone(task: Task, todayKey: string = this.toDateKey(new Date())): boolean {
    const key = this.getDueKey(task);
    return !!key && key < todayKey && task.status === 'done';
  }

  /**
   * groups tasks by due date. Within a day: overdue first, then by urgency, then by title
   */
  getTasksByDay(tasks: Task[] | null | undefined): Map<string, Task[]> {
    const map = new Map<string, Task[]>();
    const todayKey = this.toDateKey(new Date());

    for (const task of tasks ?? []) {
      const key = this.getDueKey(task);
      if (!key) {
        continue;
      }
      if (!map.has(key)) {
        map.set(key, []);
      }
      map.get(key).push(task);
    }

    map.forEach((list) =>
      list.sort((a, b) => this.compareTasks(a, b, todayKey)),
    );

    return map;
  }

  private compareTasks(a: Task, b: Task, todayKey: string): number {
    const overdue = +this.isOverdue(b, todayKey) - +this.isOverdue(a, todayKey);
    if (overdue !== 0) {
      return overdue;
    }
    const urgency =
      (URGENCY_RANK[a.urgency?.name] ?? 3) - (URGENCY_RANK[b.urgency?.name] ?? 3);
    if (urgency !== 0) {
      return urgency;
    }
    return (a.title ?? '').localeCompare(b.title ?? '');
  }
}
