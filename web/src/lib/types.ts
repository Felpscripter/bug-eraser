export type Id = string;

export type TaskType = 'feature' | 'bug' | 'retest' | 'release';
export type TestType = 'functional' | 'exploratory' | 'smoke' | 'regression' | 'api' | 'mobile';
export type Priority = 'low' | 'medium' | 'high' | 'critical';
export type Severity = 'low' | 'medium' | 'high' | 'critical';
export type TaskStatus = 'todo' | 'in_progress' | 'in_review' | 'done';

export interface SystemItem {
  id: Id;
  name: string;
  devUrl: string | null;
  stagingUrl: string | null;
  productionUrl: string | null;
}

export interface ChecklistItem {
  id: Id;
  text: string;
  done: boolean;
  origin: string | null;
  position: number;
}

export interface Task {
  id: Id;
  title: string;
  taskType: TaskType;
  testType: TestType;
  systemId: Id | null;
  priority: Priority;
  status: TaskStatus;
  description: string | null;
  externalLink: string | null;
  dueDate: string | null;
  stepsToReproduce: string | null;
  expectedResult: string | null;
  actualResult: string | null;
  severity: Severity | null;
  evidenceUrl: string | null;
  assigneeDev: string | null;
  checklist: ChecklistItem[];
}

export type SystemInput = Omit<SystemItem, 'id'>;
export type TaskInput = Omit<Task, 'id' | 'checklist'>;

export const STATUSES: { value: TaskStatus; label: string }[] = [
  { value: 'todo', label: 'To do' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'in_review', label: 'In review' },
  { value: 'done', label: 'Done' },
];

export const TASK_TYPES: { value: TaskType; label: string }[] = [
  { value: 'feature', label: 'Feature' },
  { value: 'bug', label: 'Bug' },
  { value: 'retest', label: 'Retest' },
  { value: 'release', label: 'Release' },
];

export const TEST_TYPES: { value: TestType; label: string }[] = [
  { value: 'functional', label: 'Functional' },
  { value: 'exploratory', label: 'Exploratory' },
  { value: 'smoke', label: 'Smoke' },
  { value: 'regression', label: 'Regression' },
  { value: 'api', label: 'API' },
  { value: 'mobile', label: 'Mobile' },
];

export const PRIORITIES: { value: Priority; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

export function labelOf<T extends string>(options: { value: T; label: string }[], value: T): string {
  return options.find((o) => o.value === value)?.label ?? value;
}
