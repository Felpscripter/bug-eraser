export const TASK_TYPES = ["feature", "bug", "retest", "release"] as const;
export const TEST_TYPES = [
  "functional",
  "exploratory",
  "smoke",
  "regression",
  "api",
  "mobile",
] as const;
export const PRIORITIES = ["low", "medium", "high", "critical"] as const;
export const COLUMN_COLORS = [
  "gray",
  "yellow",
  "purple",
  "green",
  "blue",
  "red",
  "orange",
  "pink",
] as const;
export const SEVERITIES = ["low", "medium", "high", "critical"] as const;
export const CHECKLIST_ORIGINS = ["manual", "ai"] as const;
export const ENVIRONMENTS = ["dev", "staging", "production"] as const;
export const REPRODUCIBILITIES = ["always", "sometimes", "once"] as const;

export type TaskType = (typeof TASK_TYPES)[number];
export type TestType = (typeof TEST_TYPES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type TaskStatus = string;
export type ColumnColor = (typeof COLUMN_COLORS)[number];
export type Severity = (typeof SEVERITIES)[number];
export type ChecklistOrigin = (typeof CHECKLIST_ORIGINS)[number];
export type Environment = (typeof ENVIRONMENTS)[number];
export type Reproducibility = (typeof REPRODUCIBILITIES)[number];

export interface BoardColumn {
  id: string;
  name: string;
  color: ColumnColor;
  position: number;
}

export const DEFAULT_COLUMNS: BoardColumn[] = [
  { id: "todo", name: "To do", color: "gray", position: 0 },
  { id: "in_progress", name: "In progress", color: "yellow", position: 1 },
  { id: "in_review", name: "In review", color: "purple", position: 2 },
  { id: "done", name: "Done", color: "green", position: 3 },
];

export interface ColumnInput {
  name: string;
  color?: ColumnColor;
  position?: number;
}

export type ColumnPatch = Partial<ColumnInput>;

export interface DeleteColumnResult {
  deleted: boolean;
  movedTasks: number;
  movedTo: string | null;
}

export interface System {
  id: number;
  name: string;
  devUrl: string;
  stagingUrl: string;
  productionUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChecklistItem {
  id: number;
  text: string;
  done: boolean;
  origin: ChecklistOrigin;
  position: number;
}

export interface Task {
  id: number;
  title: string;
  taskType: TaskType;
  testType: TestType;
  systemId: number | null;
  priority: Priority;
  status: TaskStatus;
  description: string;
  externalLink: string;
  dueDate: string | null;
  stepsToReproduce: string;
  expectedResult: string;
  actualResult: string;
  severity: Severity | null;
  evidenceUrl: string;
  assigneeDev: string;
  environment: Environment | null;
  reproducibility: Reproducibility | null;
  buildVersion: string;
  deviceInfo: string;
  checklist: ChecklistItem[];
  createdAt: string;
  updatedAt: string;
}

export type SystemInput = Partial<
  Pick<System, "name" | "devUrl" | "stagingUrl" | "productionUrl">
> & { name: string };

export type SystemPatch = Partial<
  Pick<System, "name" | "devUrl" | "stagingUrl" | "productionUrl">
>;

export interface ChecklistItemInput {
  text: string;
  done?: boolean;
  origin?: ChecklistOrigin;
}

export interface TaskInput {
  title: string;
  taskType?: TaskType;
  testType?: TestType;
  systemId?: number | null;
  priority?: Priority;
  status?: TaskStatus;
  description?: string;
  externalLink?: string;
  dueDate?: string | null;
  stepsToReproduce?: string;
  expectedResult?: string;
  actualResult?: string;
  severity?: Severity | null;
  evidenceUrl?: string;
  assigneeDev?: string;
  environment?: Environment | null;
  reproducibility?: Reproducibility | null;
  buildVersion?: string;
  deviceInfo?: string;
  checklist?: ChecklistItemInput[];
}

export type TaskPatch = Partial<Omit<TaskInput, "checklist">>;

export interface TaskFilters {
  q?: string;
  status?: TaskStatus;
  systemId?: number;
  priority?: Priority;
  taskType?: TaskType;
}
