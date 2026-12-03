import { Injectable } from '@angular/core';
import { TASK_STATUS_LABELS } from '../models/calendar.model';
import { Task } from '../models/tasks.model';
import { CalendarService } from './calendar.service';

@Injectable({
  providedIn: 'root',
})
export class IcsExportService {
  constructor(private calendarService: CalendarService) {}

  /**
   * builds an iCalendar (RFC 5545) string with one all-day event per task.
   * Tasks without a valid due date are skipped.
   */
  generate(tasks: Task[] | null | undefined, now: Date = new Date()): string {
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Join//Task Calendar//EN',
      'CALSCALE:GREGORIAN',
      'X-WR-CALNAME:Join Tasks',
    ];
    const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

    for (const task of tasks ?? []) {
      const dueKey = this.calendarService.getDueKey(task);
      if (!dueKey) {
        continue;
      }
      lines.push(
        'BEGIN:VEVENT',
        `UID:${task.id}@join`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${dueKey.replace(/-/g, '')}`,
        `DTEND;VALUE=DATE:${this.nextDay(dueKey)}`,
        `SUMMARY:${this.escape(task.title ?? '')}`,
        `DESCRIPTION:${this.escape(this.describe(task))}`,
      );
      if (task.category?.name) {
        lines.push(`CATEGORIES:${this.escape(task.category.name)}`);
      }
      lines.push('TRANSP:TRANSPARENT', 'END:VEVENT');
    }

    lines.push('END:VCALENDAR');
    return lines.map((line) => this.fold(line)).join('\r\n') + '\r\n';
  }

  download(tasks: Task[] | null | undefined, fileName = 'join-tasks.ics') {
    const blob = new Blob([this.generate(tasks)], {
      type: 'text/calendar;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  private describe(task: Task): string {
    const parts = [
      task.description,
      `Status: ${TASK_STATUS_LABELS[task.status] ?? task.status}`,
      task.urgency?.name ? `Urgency: ${task.urgency.name}` : '',
      task.category?.name ? `Category: ${task.category.name}` : '',
      task.assignedTo?.length
        ? `Assigned to: ${task.assignedTo.map((c) => c.name).join(', ')}`
        : '',
    ];
    return parts.filter(Boolean).join('\n');
  }

  /** 'yyyy-MM-dd' -> 'yyyyMMdd' of the following day (DTEND of all-day events is exclusive) */
  private nextDay(key: string): string {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d + 1))
      .toISOString()
      .slice(0, 10)
      .replace(/-/g, '');
  }

  private escape(text: string): string {
    return text
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\;')
      .replace(/,/g, '\\,')
      .replace(/\r\n|\r|\n/g, '\\n');
  }

  /** folds lines to max. 75 octets, without splitting multi-byte characters */
  private fold(line: string): string {
    const encoder = new TextEncoder();
    const chunks: string[] = [];
    let current = '';
    let bytes = 0;
    let limit = 75;

    for (const char of line) {
      const size = encoder.encode(char).length;
      if (bytes + size > limit) {
        chunks.push(current);
        current = '';
        bytes = 0;
        limit = 74; // continuation lines start with a space
      }
      current += char;
      bytes += size;
    }
    chunks.push(current);
    return chunks.join('\r\n ');
  }
}
