import {
  CdkDragDrop,
  DragDropModule,
  moveItemInArray,
  transferArrayItem,
} from '@angular/cdk/drag-drop';
import { Component, DoCheck, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { NgClass } from '@angular/common';
import { AddTaskOverlayComponent } from '../add-task/add-task-overlay/add-task-overlay.component';
import { ButtonPrimaryComponent } from '../customComponents/button-primary/button-primary.component';
import { LayoutComponent } from '../layout/layout.component';
import { Task } from '../models/tasks.model';
import { AddTaskService } from '../services/add-task.service';
import { AppStateService } from '../services/app-state.service';
import { DataStorageService } from '../services/data-storage.service';
import { TaskDetailService } from '../services/task-detail.service';
import { TaskFilterService } from '../services/task-filter.service';
import { BoardColumnComponent } from './board-column/board-column.component';
import { FilterTasksPipe } from './filter-tasks.pipe';
import { TaskFilterComponent } from './task-filter/task-filter.component';
import { TaskDetailEditComponent } from './task-detail-edit/task-detail-edit.component';
import { TaskDetailInfoComponent } from './task-detail-info/task-detail-info.component';

@Component({
  selector: 'app-board',
  templateUrl: './board.component.html',
  styleUrls: ['./board.component.css'],
  imports: [
    LayoutComponent,
    ButtonPrimaryComponent,
    DragDropModule,
    NgClass,
    BoardColumnComponent,
    AddTaskOverlayComponent,
    TaskDetailInfoComponent,
    TaskDetailEditComponent,
    FilterTasksPipe,
    TaskFilterComponent,
  ],
})
export class BoardComponent implements OnInit, DoCheck {
  filteredTasks: Task[] = [];
  columns = [
    {
      title: 'Triage',
      status: 'triage',
      id: 'triageList',
      connectedTo: [
        'todoList',
        'inProgressList',
        'awaitingFeedbackList',
        'doneList',
      ],
    },
    {
      title: 'To do',
      status: 'toDo',
      id: 'todoList',
      connectedTo: [
        'triageList',
        'inProgressList',
        'awaitingFeedbackList',
        'doneList',
      ],
    },
    {
      title: 'In Progress',
      status: 'inProgress',
      id: 'inProgressList',
      connectedTo: [
        'triageList',
        'todoList',
        'awaitingFeedbackList',
        'doneList',
      ],
    },
    {
      title: 'Awaiting feedback',
      status: 'awaitingFeedback',
      id: 'awaitingFeedbackList',
      connectedTo: ['triageList', 'todoList', 'inProgressList', 'doneList'],
    },
    {
      title: 'Done',
      status: 'done',
      id: 'doneList',
      connectedTo: [
        'triageList',
        'todoList',
        'inProgressList',
        'awaitingFeedbackList',
      ],
    },
  ];

  constructor(
    public appStateService: AppStateService,
    public taskDetailService: TaskDetailService,
    public addTaskService: AddTaskService,
    public taskFilterService: TaskFilterService,
    private dataStorageService: DataStorageService,
    private route: ActivatedRoute,
    private router: Router,
  ) {}

  async ngOnInit() {
    if (this.appStateService.tasks.length < 1) {
      this.appStateService.tasks =
        await this.dataStorageService.getItem('tasks.json');
    }

    await this.loadMissingFilterData();
    this.taskFilterService.searchText = '';
    this.taskFilterService.fromQueryParams(this.route.snapshot.queryParamMap);
    this.refreshFilteredTasks();
    this.openTaskFromQueryParam();
  }

  /**
   * keeps the filtered list in sync when tasks are added, edited or removed.
   * Tasks are edited in place, so an active filter has to be re-evaluated on every check;
   * without a filter this only re-points to the current tasks array.
   */
  ngDoCheck() {
    this.refreshFilteredTasks();
  }

  get filterActive(): boolean {
    return this.taskFilterService.isActive || !!this.taskFilterService.searchText.trim();
  }

  private async loadMissingFilterData() {
    if (!this.appStateService.contacts?.length) {
      this.appStateService.contacts =
        (await this.dataStorageService.getItem('contacts.json')) ?? [];
    }
    if (!this.appStateService.categories?.length) {
      this.appStateService.categories =
        (await this.dataStorageService.getItem('categories.json')) ?? [];
    }
  }

  /** without an active filter the original array is used, so the board stays live */
  refreshFilteredTasks() {
    if (!this.filterActive) {
      this.filteredTasks = this.appStateService.tasks;
      return;
    }

    const next = this.taskFilterService.apply(this.appStateService.tasks);
    const unchanged =
      next.length === this.filteredTasks.length &&
      next.every((task, i) => task === this.filteredTasks[i]);

    if (!unchanged) {
      this.filteredTasks = next;
    }
  }

  /** writes the active filters to the URL (taskId param is kept) */
  onFilterChanged() {
    this.refreshFilteredTasks();
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: this.taskFilterService.toQueryParams(),
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  /**
   * opens the detail view for `/board?taskId=<id>` (e.g. coming from the calendar)
   * and removes the param afterwards, so a refresh doesn't reopen it
   */
  openTaskFromQueryParam() {
    const taskId = this.route.snapshot.queryParamMap.get('taskId');

    if (taskId === null) {
      return;
    }

    const task = (this.appStateService.tasks ?? []).find(
      (task) => String(task.id) === taskId,
    );

    if (task) {
      this.taskDetailService.openTaskDetailView(task);
    }

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { taskId: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  changeStatus(event: CdkDragDrop<any>, status: string) {
    let draggedTask;
    draggedTask = this.appStateService.tasks.find(
      (task) => task.id == +event.item.data,
    );

    draggedTask['status'] = status;
    this.dataStorageService.setItem(this.appStateService.tasks, 'tasks.json');
  }

  onDrop(event: CdkDragDrop<any>, status: string) {
    if (event.previousContainer === event.container) {
      if (!this.filterActive) {
        this.keepItem(event);
      }
    } else {
      this.changeStatus(event, status);
      if (!this.filterActive) {
        this.transferItem(event);
      }
    }
  }

  keepItem(event: CdkDragDrop<any>) {
    moveItemInArray(
      event.container.data,
      event.previousIndex,
      event.currentIndex,
    );
  }

  transferItem(event: CdkDragDrop<any>) {
    transferArrayItem(
      event.previousContainer.data,
      event.container.data,
      event.previousIndex,
      event.currentIndex,
    );
  }

  searchTasks(text: string) {
    this.taskFilterService.searchText = text;
    this.refreshFilteredTasks();
  }
}
