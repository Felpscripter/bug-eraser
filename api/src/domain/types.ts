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
export const TASK_STATUSES = [
  "todo",
  "in_progress",
  "in_review",
  "done",
] as const;
export const SEVERITIES = ["low", "medium", "high", "critical"] as const;
export const CHECKLIST_ORIGINS = ["manual", "ai"] as const;

export type TaskType = (typeof TASK_TYPES)[number];
export type TestType = (typeof TEST_TYPES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type TaskStatus = (typeof TASK_STATUSES)[number];
export type Severity = (typeof SEVERITIES)[number];
export type ChecklistOrigin = (typeof CHECKLIST_ORIGINS)[number];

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
