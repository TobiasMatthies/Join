import { TestBed } from '@angular/core/testing';
import { Task } from '../models/tasks.model';
import { CalendarService } from './calendar.service';

function task(partial: Omit<Partial<Task>, 'dueDate'> & { dueDate: any }): Task {
  return {
    title: 'Task',
    assignedTo: [],
    category: { name: 'Sales', color: '#000' },
    urgency: { name: 'low', image: '', imageDetail: '' },
    description: '',
    subtasks: [],
    status: 'toDo',
    id: 1,
    ...partial,
  } as Task;
}

describe('CalendarService', () => {
  let service: CalendarService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CalendarService);
  });

  it('month view returns full weeks starting on monday', () => {
    service.setView('month');
    service.anchorDate = new Date(2026, 11, 3); // Dec 2026
    const days = service.getVisibleDays();

    expect(days.length % 7).toBe(0);
    expect(days[0].key).toBe('2026-11-30'); // Monday
    expect(days[days.length - 1].key).toBe('2027-01-03'); // Sunday
    expect(days.find((d) => d.key === '2026-12-01').inCurrentMonth).toBeTrue();
    expect(days[0].inCurrentMonth).toBeFalse();
  });

  it('month view handles leap years', () => {
    service.setView('month');
    service.anchorDate = new Date(2028, 1, 10);
    const keys = service.getVisibleDays().map((d) => d.key);

    expect(keys).toContain('2028-02-29');
  });

  it('week view returns monday to sunday', () => {
    service.setView('week');
    service.anchorDate = new Date(2026, 11, 3); // Thursday
    const days = service.getVisibleDays();

    expect(days.length).toBe(7);
    expect(days[0].key).toBe('2026-11-30');
    expect(days[6].key).toBe('2026-12-06');
  });

  it('three day view starts at the anchor and crosses month borders', () => {
    service.setView('threeDays');
    service.anchorDate = new Date(2026, 11, 30);

    expect(service.getVisibleDays().map((d) => d.key)).toEqual([
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
    ]);
  });

  it('next/prev move by view unit, also across years', () => {
    service.setView('month');
    service.anchorDate = new Date(2026, 11, 31);
    service.next();
    expect(service.toDateKey(service.anchorDate)).toBe('2027-01-01');
    service.prev();
    service.prev();
    expect(service.toDateKey(service.anchorDate)).toBe('2026-11-01');

    service.setView('week');
    service.anchorDate = new Date(2026, 11, 30);
    service.next();
    expect(service.toDateKey(service.anchorDate)).toBe('2027-01-06');

    service.setView('threeDays');
    service.anchorDate = new Date(2026, 0, 1);
    service.prev();
    expect(service.toDateKey(service.anchorDate)).toBe('2025-12-29');
  });

  it('marks today', () => {
    service.setView('week');
    service.today();

    expect(service.getVisibleDays().filter((d) => d.isToday).length).toBe(1);
  });

  it('getDueKey reads strings without timezone shift and ignores invalid values', () => {
    expect(service.getDueKey(task({ dueDate: '2026-12-03' }))).toBe('2026-12-03');
    expect(service.getDueKey(task({ dueDate: undefined }))).toBeNull();
    expect(service.getDueKey(task({ dueDate: 'garbage' }))).toBeNull();
  });

  it('isOverdue: past + not done only', () => {
    const today = '2026-12-03';

    expect(service.isOverdue(task({ dueDate: '2026-12-02' }), today)).toBeTrue();
    expect(service.isOverdue(task({ dueDate: '2026-12-03' }), today)).toBeFalse();
    expect(service.isOverdue(task({ dueDate: '2026-12-04' }), today)).toBeFalse();
    expect(
      service.isOverdue(task({ dueDate: '2026-12-02', status: 'done' }), today),
    ).toBeFalse();
    expect(
      service.isPastDone(task({ dueDate: '2026-12-02', status: 'done' }), today),
    ).toBeTrue();
  });

  it('getTasksByDay groups, sorts and skips tasks without due date', () => {
    const tasks = [
      task({ id: 1, title: 'B', dueDate: '2099-01-01' }),
      task({ id: 2, title: 'A', dueDate: '2099-01-01' }),
      task({ id: 3, title: 'Z', dueDate: '2099-01-01', urgency: { name: 'urgent', image: '', imageDetail: '' } }),
      task({ id: 4, dueDate: undefined }),
    ];
    const map = service.getTasksByDay(tasks);

    expect(map.size).toBe(1);
    expect(map.get('2099-01-01').map((t) => t.id)).toEqual([3, 2, 1]);
    expect(service.getTasksByDay(null).size).toBe(0);
  });

  it('getTasksByDay puts overdue tasks first', () => {
    const tasks = [
      task({ id: 1, dueDate: '2000-01-01', status: 'done' }),
      task({ id: 2, dueDate: '2000-01-01', status: 'toDo', urgency: { name: 'low', image: '', imageDetail: '' } }),
    ];

    expect(service.getTasksByDay(tasks).get('2000-01-01').map((t) => t.id)).toEqual([2, 1]);
  });

  it('initDefaultView only applies once', () => {
    service.initDefaultView(500);
    expect(service.view).toBe('threeDays');
    service.setView('week');
    service.initDefaultView(1400);
    expect(service.view).toBe('week');
  });
});
