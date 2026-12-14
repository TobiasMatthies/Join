import { NgClass } from '@angular/common';
import { Component, EventEmitter, HostListener, Output } from '@angular/core';
import { AiFilter, DUE_LABELS, DueFilter, MultiFilterKey, URGENCY_OPTIONS, UNASSIGNED } from '../../models/task-filter.model';
import { AppStateService } from '../../services/app-state.service';
import { FilterChip, TaskFilterService } from '../../services/task-filter.service';

@Component({
  selector: 'app-task-filter',
  templateUrl: './task-filter.component.html',
  styleUrls: ['./task-filter.component.css'],
  imports: [NgClass],
})
export class TaskFilterComponent {
  /** emits whenever the filter changed (board writes it to the URL) */
  @Output() changed = new EventEmitter<void>();

  panelOpen = false;
  readonly urgencyOptions = URGENCY_OPTIONS;
  readonly unassigned = UNASSIGNED;
  readonly dueOptions = Object.entries(DUE_LABELS) as [DueFilter, string][];
  readonly aiOptions: { value: AiFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'ai', label: 'AI generated' },
    { value: 'manual', label: 'Manual' },
  ];

  constructor(
    public filterService: TaskFilterService,
    public appStateService: AppStateService,
  ) {}

  get activeCount(): number {
    return this.filterService.chips().length;
  }

  isSelected(key: MultiFilterKey, value: string): boolean {
    return (this.filterService.filter[key] as string[]).includes(value);
  }

  toggle(key: MultiFilterKey, value: string) {
    this.filterService.toggle(key, value);
    this.changed.emit();
  }

  setAi(value: AiFilter) {
    this.filterService.setAi(value);
    this.changed.emit();
  }

  removeChip(chip: FilterChip) {
    this.filterService.removeChip(chip);
    this.changed.emit();
  }

  clearAll() {
    this.filterService.clear();
    this.changed.emit();
  }

  @HostListener('document:keydown.escape')
  closePanel() {
    this.panelOpen = false;
  }
}
