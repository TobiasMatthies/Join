import { DatePipe } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CalendarDay, CalendarView } from '../../models/calendar.model';
import { Task } from '../../models/tasks.model';
import { CalendarService } from '../../services/calendar.service';
import { CalendarTaskComponent } from '../calendar-task/calendar-task.component';

@Component({
  selector: 'app-calendar-grid',
  templateUrl: './calendar-grid.component.html',
  styleUrls: ['./calendar-grid.component.css'],
  imports: [DatePipe, CalendarTaskComponent],
})
export class CalendarGridComponent {
  @Input() days: CalendarDay[] = [];
  @Input() tasksByDay = new Map<string, Task[]>();
  @Input() view: CalendarView = 'month';
  @Output() taskSelected = new EventEmitter<Task>();
  @Output() moreSelected = new EventEmitter<CalendarDay>();

  /** max. tasks shown per day in the month view */
  readonly maxPerDay = 3;
  readonly today = this.calendarService.toDateKey(new Date());

  constructor(public calendarService: CalendarService) {}

  tasksOf(day: CalendarDay): Task[] {
    return this.tasksByDay.get(day.key) ?? [];
  }

  get weekdays(): CalendarDay[] {
    return this.days.slice(0, 7);
  }
}
