import { DatePipe } from '@angular/common';
import { Component, HostListener, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { LayoutComponent } from '../layout/layout.component';
import { CalendarDay, CalendarView } from '../models/calendar.model';
import { Task } from '../models/tasks.model';
import { WindowWidthService } from '../layout/window-width.service';
import { AppStateService } from '../services/app-state.service';
import { CalendarService } from '../services/calendar.service';
import { DataStorageService } from '../services/data-storage.service';
import { IcsExportService } from '../services/ics-export.service';
import { CalendarGridComponent } from './calendar-grid/calendar-grid.component';
import { CalendarTaskComponent } from './calendar-task/calendar-task.component';

@Component({
  selector: 'app-calendar',
  templateUrl: './calendar.component.html',
  styleUrls: ['./calendar.component.css'],
  imports: [
    LayoutComponent,
    CalendarGridComponent,
    CalendarTaskComponent,
    DatePipe,
  ],
})
export class CalendarComponent implements OnInit {
  loaded = false;
  selectedDay: CalendarDay | null = null;

  readonly views: { value: CalendarView; label: string }[] = [
    { value: 'month', label: 'Month' },
    { value: 'week', label: 'Week' },
    { value: 'threeDays', label: '3 days' },
  ];

  private cachedDays: CalendarDay[] = [];
  private cachedDaysKey = '';
  private cachedTasksRef: Task[] | null = null;
  private cachedTasksLength = -1;
  private cachedTasksByDay = new Map<string, Task[]>();

  constructor(
    public calendarService: CalendarService,
    public appStateService: AppStateService,
    private dataStorageService: DataStorageService,
    private windowWidthService: WindowWidthService,
    private icsExportService: IcsExportService,
    private router: Router,
  ) {}

  async ngOnInit() {
    this.calendarService.initDefaultView(
      this.windowWidthService.getWindowWidth(),
    );

    if (!this.appStateService.tasks || this.appStateService.tasks.length < 1) {
      this.appStateService.tasks =
        (await this.dataStorageService.getItem('tasks.json')) ?? [];
    }
    this.loaded = true;
  }

  get tasks(): Task[] {
    return this.appStateService.tasks ?? [];
  }

  /** days of the current view, recalculated only when view/anchor/day changes */
  get days(): CalendarDay[] {
    const s = this.calendarService;
    const key = `${s.view}|${s.toDateKey(s.anchorDate)}|${s.toDateKey(new Date())}`;

    if (key !== this.cachedDaysKey) {
      this.cachedDaysKey = key;
      this.cachedDays = s.getVisibleDays();
    }
    return this.cachedDays;
  }

  get tasksByDay(): Map<string, Task[]> {
    const tasks = this.tasks;

    if (
      tasks !== this.cachedTasksRef ||
      tasks.length !== this.cachedTasksLength
    ) {
      this.cachedTasksRef = tasks;
      this.cachedTasksLength = tasks.length;
      this.cachedTasksByDay = this.calendarService.getTasksByDay(tasks);
    }
    return this.cachedTasksByDay;
  }

  get selectedDayTasks(): Task[] {
    return this.selectedDay
      ? (this.tasksByDay.get(this.selectedDay.key) ?? [])
      : [];
  }

  openTask(task: Task) {
    this.router.navigate(['/board'], { queryParams: { taskId: task.id } });
  }

  openDay(day: CalendarDay) {
    this.selectedDay = day;
  }

  @HostListener('document:keydown.escape')
  closeDay() {
    this.selectedDay = null;
  }

  exportCalendar() {
    this.icsExportService.download(this.tasks);
  }
}
