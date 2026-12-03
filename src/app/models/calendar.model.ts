import { Task } from './tasks.model';

export type CalendarView = 'month' | 'week' | 'threeDays';

export type CalendarDay = {
  /** local date as 'yyyy-MM-dd' */
  key: string;
  date: Date;
  inCurrentMonth: boolean;
  isToday: boolean;
};

export const TASK_STATUS_LABELS: Record<Task['status'], string> = {
  triage: 'Triage',
  toDo: 'To do',
  inProgress: 'In Progress',
  awaitingFeedback: 'Awaiting feedback',
  done: 'Done',
};
