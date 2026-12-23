export type Id = string;

export type TaskType = 'feature' | 'bug' | 'retest' | 'release';
export type TestType = 'functional' | 'exploratory' | 'smoke' | 'regression' | 'api' | 'mobile';
export type Priority = 'low' | 'medium' | 'high' | 'critical';
export type Severity = 'low' | 'medium' | 'high' | 'critical';
export type Environment = 'dev' | 'staging' | 'production';
export type Reproducibility = 'always' | 'sometimes' | 'once';
export type TaskStatus = string;
export type ColumnColor = 'gray' | 'yellow' | 'purple' | 'green' | 'blue' | 'red' | 'orange' | 'pink';

export interface BoardColumn {
  id: string;
  name: string;
  color: ColumnColor;
  position: number;
}

export interface ColumnInput {
  name: string;
  color?: ColumnColor;
  position?: number;
}

export type ColumnPatch = Partial<ColumnInput>;

export const COLUMN_COLORS: { value: ColumnColor; label: string; hex: string }[] = [
  { value: 'gray', label: 'Gray', hex: '#98989f' },
  { value: 'yellow', label: 'Yellow', hex: '#ffd60a' },
  { value: 'purple', label: 'Purple', hex: '#bf5af2' },
  { value: 'green', label: 'Green', hex: '#30d158' },
  { value: 'blue', label: 'Blue', hex: '#0a84ff' },
  { value: 'red', label: 'Red', hex: '#ff453a' },
  { value: 'orange', label: 'Orange', hex: '#ff9f0a' },
  { value: 'pink', label: 'Pink', hex: '#ff375f' },
];

export function columnColorHex(color: ColumnColor): string {
  return COLUMN_COLORS.find((entry) => entry.value === color)?.hex ?? '#98989f';
}

export const DEFAULT_COLUMNS: BoardColumn[] = [
  { id: 'todo', name: 'To do', color: 'gray', position: 0 },
  { id: 'in_progress', name: 'In progress', color: 'yellow', position: 1 },
  { id: 'in_review', name: 'In review', color: 'purple', position: 2 },
  { id: 'done', name: 'Done', color: 'green', position: 3 },
];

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
  environment: Environment | null;
  reproducibility: Reproducibility | null;
  buildVersion: string | null;
  deviceInfo: string | null;
  checklist: ChecklistItem[];
}

export type SystemInput = Omit<SystemItem, 'id'>;
export type TaskInput = Omit<Task, 'id' | 'checklist'>;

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

export const ENVIRONMENTS: { value: Environment; label: string }[] = [
  { value: 'dev', label: 'Dev' },
  { value: 'staging', label: 'Staging' },
  { value: 'production', label: 'Production' },
];

export const REPRODUCIBILITIES: { value: Reproducibility; label: string }[] = [
  { value: 'always', label: 'Always' },
  { value: 'sometimes', label: 'Sometimes' },
  { value: 'once', label: 'Once' },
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
