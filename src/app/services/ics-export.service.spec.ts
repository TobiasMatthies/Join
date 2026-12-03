import { TestBed } from '@angular/core/testing';
import { Task } from '../models/tasks.model';
import { IcsExportService } from './ics-export.service';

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

describe('IcsExportService', () => {
  let service: IcsExportService;
  const now = new Date(Date.UTC(2026, 11, 3, 10, 0, 0));

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(IcsExportService);
  });

  it('creates an empty calendar for no tasks', () => {
    const ics = service.generate([], now);

    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('END:VCALENDAR');
    expect(ics).not.toContain('BEGIN:VEVENT');
  });

  it('creates all-day events with exclusive end across month/year borders', () => {
    const ics = service.generate([task({ dueDate: '2026-12-31' })], now);

    expect(ics).toContain('DTSTART;VALUE=DATE:20261231');
    expect(ics).toContain('DTEND;VALUE=DATE:20270101');
    expect(ics).toContain('DTSTAMP:20261203T100000Z');
    expect(ics).toContain('UID:1@join');
  });

  it('escapes special characters and uses CRLF', () => {
    const ics = service.generate(
      [task({ dueDate: '2026-12-03', title: 'a, b; c\\d', description: 'line1\nline2' })],
      now,
    );

    expect(ics).toContain('SUMMARY:a\\, b\; c\\\\d');
    expect(ics).toContain('line1\\nline2');
    expect(ics.split('\r\n').length).toBeGreaterThan(5);
    expect(ics.replace(/\r\n/g, '')).not.toContain('\n');
  });

  it('folds long lines to 75 octets', () => {
    const ics = service.generate(
      [task({ dueDate: '2026-12-03', title: 'ä'.repeat(100) })],
      now,
    );

    for (const line of ics.split('\r\n')) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    }
  });

  it('skips tasks without a due date', () => {
    expect(service.generate([task({ dueDate: undefined })], now)).not.toContain('VEVENT');
  });
});
