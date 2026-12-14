import { Injectable } from '@angular/core';
import { Params } from '@angular/router';
import {
  AiFilter,
  DUE_LABELS,
  DueFilter,
  MultiFilterKey,
  TaskFilter,
  UNASSIGNED,
  emptyTaskFilter,
} from '../models/task-filter.model';
import { Task } from '../models/tasks.model';
import { AppStateService } from './app-state.service';
import { CalendarService } from './calendar.service';

export type FilterChip = {
  key: MultiFilterKey | 'ai';
  value: string;
  label: string;
};

const DUE_VALUES = Object.keys(DUE_LABELS) as DueFilter[];

@Injectable({
  providedIn: 'root',
})
export class TaskFilterService {
  filter: TaskFilter = emptyTaskFilter();
  searchText = '';

  constructor(
    private calendarService: CalendarService,
    private appStateService: AppStateService,
  ) {}

  /** true if at least one filter (not the text search) is set */
  get isActive(): boolean {
    const f = this.filter;
    return (
      f.urgency.length + f.assignees.length + f.categories.length + f.due.length > 0 ||
      f.ai !== 'all'
    );
  }

  /** filters by text search and all active filters (OR inside a filter, AND between filters) */
  apply(tasks: Task[]): Task[] {
    const todayKey = this.calendarService.toDateKey(new Date());

    return (tasks ?? []).filter(
      (task) =>
        this.matchesSearch(task) &&
        this.matchesUrgency(task) &&
        this.matchesAssignees(task) &&
        this.matchesCategory(task) &&
        this.matchesDue(task, todayKey) &&
        this.matchesAi(task),
    );
  }

  toggle(key: MultiFilterKey, value: string) {
    const list = this.filter[key] as string[];
    const index = list.indexOf(value);

    if (index >= 0) {
      list.splice(index, 1);
    } else {
      list.push(value);
    }
  }

  setAi(value: AiFilter) {
    this.filter.ai = value;
  }

  clear() {
    this.filter = emptyTaskFilter();
  }

  chips(): FilterChip[] {
    const chips: FilterChip[] = [];
    const f = this.filter;

    f.urgency.forEach((v) => chips.push({ key: 'urgency', value: v, label: v }));
    f.assignees.forEach((v) =>
      chips.push({ key: 'assignees', value: v, label: this.assigneeLabel(v) }),
    );
    f.categories.forEach((v) => chips.push({ key: 'categories', value: v, label: v }));
    f.due.forEach((v) => chips.push({ key: 'due', value: v, label: DUE_LABELS[v] }));

    if (f.ai !== 'all') {
      chips.push({ key: 'ai', value: f.ai, label: f.ai === 'ai' ? 'AI generated' : 'Manual' });
    }
    return chips;
  }

  removeChip(chip: FilterChip) {
    if (chip.key === 'ai') {
      this.filter.ai = 'all';
    } else {
      this.toggle(chip.key, chip.value);
    }
  }

  /** serializes the filter for `/board?urgency=urgent,low&assignee=...`; empty filters are null (removes the param) */
  toQueryParams(): Params {
    const f = this.filter;
    const join = (list: string[]) =>
      list.length ? list.map(encodeURIComponent).join(',') : null;

    return {
      urgency: join(f.urgency),
      assignee: join(f.assignees),
      category: join(f.categories),
      due: join(f.due),
      ai: f.ai === 'all' ? null : f.ai,
    };
  }

  fromQueryParams(params: { get(name: string): string | null }) {
    const split = (name: string) =>
      (params.get(name) ?? '')
        .split(',')
        .filter(Boolean)
        .map((v) => this.safeDecode(v));
    const ai = params.get('ai');

    this.filter = {
      urgency: split('urgency'),
      assignees: split('assignee'),
      categories: split('category'),
      due: split('due').filter((v): v is DueFilter => DUE_VALUES.includes(v as DueFilter)),
      ai: ai === 'ai' || ai === 'manual' ? ai : 'all',
    };
  }

  /** the router already decodes params once; a stray '%' in a hand-edited URL must not throw */
  private safeDecode(value: string): string {
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }

  private assigneeLabel(value: string): string {
    if (value === UNASSIGNED) {
      return 'Unassigned';
    }
    return this.appStateService.contacts?.find((c) => c.email === value)?.name ?? value;
  }

  private matchesSearch(task: Task): boolean {
    const text = this.searchText.trim().toLowerCase();

    return (
      !text ||
      (task.title ?? '').toLowerCase().includes(text) ||
      (task.description ?? '').toLowerCase().includes(text)
    );
  }

  private matchesUrgency(task: Task): boolean {
    const list = this.filter.urgency;
    return !list.length || list.includes(task.urgency?.name);
  }

  private matchesAssignees(task: Task): boolean {
    const list = this.filter.assignees;
    if (!list.length) {
      return true;
    }

    const assigned = task.assignedTo ?? [];
    if (!assigned.length) {
      return list.includes(UNASSIGNED);
    }
    return assigned.some((contact) => list.includes(contact.email));
  }

  private matchesCategory(task: Task): boolean {
    const list = this.filter.categories;
    return !list.length || list.includes(task.category?.name);
  }

  private matchesDue(task: Task, todayKey: string): boolean {
    const list = this.filter.due;
    if (!list.length) {
      return true;
    }

    const key = this.calendarService.getDueKey(task);
    return list.some((due) => this.matchesDueOption(due, task, key, todayKey));
  }

  private matchesDueOption(
    due: DueFilter,
    task: Task,
    key: string | null,
    todayKey: string,
  ): boolean {
    if (due === 'noDate') {
      return !key;
    }
    if (!key) {
      return false;
    }
    if (due === 'overdue') {
      return this.calendarService.isOverdue(task, todayKey);
    }
    if (due === 'today') {
      return key === todayKey;
    }
    return this.isInCurrentWeek(key);
  }

  private isInCurrentWeek(key: string): boolean {
    const start = this.calendarService.startOfWeek(new Date());
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);

    return (
      key >= this.calendarService.toDateKey(start) &&
      key <= this.calendarService.toDateKey(end)
    );
  }

  private matchesAi(task: Task): boolean {
    const ai = this.filter.ai;
    return ai === 'all' || (ai === 'ai') === !!task.aiGenerated;
  }
}
