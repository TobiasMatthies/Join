import { TestBed } from '@angular/core/testing';
import { UNASSIGNED } from '../models/task-filter.model';
import { Task } from '../models/tasks.model';
import { CalendarService } from './calendar.service';
import { TaskFilterService } from './task-filter.service';

const anna = { name: 'Anna', email: 'anna@x.de', phoneNumber: 1, backgroundColor: '#000', abbrevation: 'A' };
const ben = { name: 'Ben', email: 'ben@x.de', phoneNumber: 2, backgroundColor: '#000', abbrevation: 'B' };

function task(partial: Omit<Partial<Task>, 'dueDate'> & { dueDate?: any }): Task {
  return {
    title: 'Task',
    assignedTo: [],
    category: { name: 'Sales', color: '#000' },
    urgency: { name: 'low', image: '', imageDetail: '' },
    description: '',
    subtasks: [],
    status: 'toDo',
    id: 1,
    dueDate: '2026-01-01',
    ...partial,
  } as Task;
}

describe('TaskFilterService', () => {
  let service: TaskFilterService;
  let calendar: CalendarService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TaskFilterService);
    calendar = TestBed.inject(CalendarService);
  });

  it('returns everything without filters', () => {
    expect(service.apply([task({}), task({})]).length).toBe(2);
  });

  it('combines values of one filter with OR', () => {
    const tasks = [
      task({ urgency: { name: 'urgent', image: '', imageDetail: '' } }),
      task({ urgency: { name: 'medium', image: '', imageDetail: '' } }),
      task({}),
    ];
    service.filter.urgency = ['urgent', 'medium'];
    expect(service.apply(tasks).length).toBe(2);
  });

  it('combines different filters with AND', () => {
    const tasks = [
      task({ urgency: { name: 'urgent', image: '', imageDetail: '' }, assignedTo: [anna] }),
      task({ urgency: { name: 'urgent', image: '', imageDetail: '' }, assignedTo: [ben] }),
    ];
    service.filter.urgency = ['urgent'];
    service.filter.assignees = [anna.email];
    expect(service.apply(tasks).length).toBe(1);
  });

  it('filters unassigned tasks and by contact', () => {
    const tasks = [task({ assignedTo: [anna, ben] }), task({ assignedTo: [] })];
    service.filter.assignees = [UNASSIGNED];
    expect(service.apply(tasks)).toEqual([tasks[1]]);
    service.filter.assignees = [ben.email];
    expect(service.apply(tasks)).toEqual([tasks[0]]);
  });

  it('filters by category and ai flag', () => {
    const tasks = [
      task({ category: { name: 'Tech', color: '#000' }, aiGenerated: true }),
      task({}),
    ];
    service.filter.categories = ['Tech'];
    expect(service.apply(tasks).length).toBe(1);
    service.clear();
    service.setAi('ai');
    expect(service.apply(tasks)).toEqual([tasks[0]]);
    service.setAi('manual');
    expect(service.apply(tasks)).toEqual([tasks[1]]);
  });

  it('filters by due date options', () => {
    const today = calendar.toDateKey(new Date());
    const tasks = [
      task({ dueDate: '2000-01-01' }),
      task({ dueDate: '2000-01-01', status: 'done' }),
      task({ dueDate: today }),
      task({ dueDate: undefined }),
    ];
    service.filter.due = ['overdue'];
    expect(service.apply(tasks)).toEqual([tasks[0]]);
    service.filter.due = ['today'];
    expect(service.apply(tasks)).toEqual([tasks[2]]);
    service.filter.due = ['thisWeek'];
    expect(service.apply(tasks)).toEqual([tasks[2]]);
    service.filter.due = ['noDate'];
    expect(service.apply(tasks)).toEqual([tasks[3]]);
  });

  it('combines text search with filters', () => {
    const tasks = [task({ title: 'Fix Bug' }), task({ title: 'Write docs' })];
    service.searchText = 'bug';
    expect(service.apply(tasks)).toEqual([tasks[0]]);
  });

  it('round-trips the filter through query params', () => {
    service.filter.assignees = ['a,b@x.de'];
    service.filter.due = ['today'];
    service.setAi('ai');
    const params = service.toQueryParams();
    const map = new Map<string, string | null>(Object.entries(params));
    service.clear();
    service.fromQueryParams({ get: (name) => map.get(name) ?? null });
    expect(service.filter.assignees).toEqual(['a,b@x.de']);
    expect(service.filter.due).toEqual(['today']);
    expect(service.filter.ai).toBe('ai');
  });

  it('ignores unknown values and survives malformed encoding in query params', () => {
    const map = new Map<string, string>([
      ['category', '100%'],
      ['due', 'today,bogus'],
      ['ai', 'nonsense'],
    ]);
    service.fromQueryParams({ get: (name) => map.get(name) ?? null });
    expect(service.filter.categories).toEqual(['100%']);
    expect(service.filter.due).toEqual(['today']);
    expect(service.filter.ai).toBe('all');
  });

  it('builds chips and removes them again', () => {
    service.filter.urgency = ['urgent'];
    service.filter.assignees = [UNASSIGNED];
    service.setAi('manual');
    const chips = service.chips();
    expect(chips.map((c) => c.label)).toEqual(['urgent', 'Unassigned', 'Manual']);
    chips.forEach((chip) => service.removeChip(chip));
    expect(service.isActive).toBeFalse();
  });

  it('treats Monday and Sunday of the current week as this week, but not the neighbours', () => {
    const start = calendar.startOfWeek(new Date());
    const day = (offset: number) =>
      calendar.toDateKey(new Date(start.getFullYear(), start.getMonth(), start.getDate() + offset));
    const tasks = [-1, 0, 6, 7].map((offset) => task({ dueDate: day(offset) }));
    service.filter.due = ['thisWeek'];
    expect(service.apply(tasks)).toEqual([tasks[1], tasks[2]]);
  });
});
