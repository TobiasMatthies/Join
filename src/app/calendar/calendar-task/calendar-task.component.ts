import { NgStyle } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { TASK_STATUS_LABELS } from '../../models/calendar.model';
import { Task } from '../../models/tasks.model';

@Component({
  selector: 'app-calendar-task',
  templateUrl: './calendar-task.component.html',
  styleUrls: ['./calendar-task.component.css'],
  imports: [NgStyle],
})
export class CalendarTaskComponent {
  @Input() task: Task;
  /** compact: single line (month view), otherwise full card */
  @Input() compact = false;
  @Input() overdue = false;
  @Input() pastDone = false;
  @Output() selected = new EventEmitter<Task>();

  get statusLabel(): string {
    return TASK_STATUS_LABELS[this.task.status] ?? this.task.status;
  }

  get ariaLabel(): string {
    const parts = [this.task.title, this.statusLabel];
    if (this.overdue) {
      parts.push('overdue');
    }
    return parts.join(', ');
  }
}
