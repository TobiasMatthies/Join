export type DueFilter = 'overdue' | 'today' | 'thisWeek' | 'noDate';
export type AiFilter = 'all' | 'ai' | 'manual';
export type MultiFilterKey = 'urgency' | 'assignees' | 'categories' | 'due';

export type TaskFilter = {
  urgency: string[];
  /** contact emails; `UNASSIGNED` marks tasks without contacts */
  assignees: string[];
  categories: string[];
  due: DueFilter[];
  ai: AiFilter;
};

export const UNASSIGNED = '__unassigned__';

export const DUE_LABELS: Record<DueFilter, string> = {
  overdue: 'Overdue',
  today: 'Today',
  thisWeek: 'This week',
  noDate: 'No due date',
};

export const URGENCY_OPTIONS = ['urgent', 'medium', 'low'];

export function emptyTaskFilter(): TaskFilter {
  return { urgency: [], assignees: [], categories: [], due: [], ai: 'all' };
}
