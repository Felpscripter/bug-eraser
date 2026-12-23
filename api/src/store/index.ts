import type {
  BoardColumn,
  ChecklistItem,
  ChecklistItemInput,
  ColumnInput,
  ColumnPatch,
  DeleteColumnResult,
  System,
  SystemInput,
  SystemPatch,
  Task,
  TaskFilters,
  TaskInput,
  TaskPatch,
} from "../domain/types";

export interface Store {
  readonly kind: "memory" | "mysql";
  init(): Promise<void>;
  close(): Promise<void>;

  listColumns(): Promise<BoardColumn[]>;
  getColumn(id: string): Promise<BoardColumn | null>;
  createColumn(input: ColumnInput): Promise<BoardColumn>;
  updateColumn(id: string, patch: ColumnPatch): Promise<BoardColumn | null>;
  deleteColumn(id: string): Promise<DeleteColumnResult>;

  listSystems(): Promise<System[]>;
  getSystem(id: number): Promise<System | null>;
  createSystem(input: SystemInput): Promise<System>;
  updateSystem(id: number, patch: SystemPatch): Promise<System | null>;
  deleteSystem(id: number): Promise<boolean>;

  listTasks(filters: TaskFilters): Promise<Task[]>;
  getTask(id: number): Promise<Task | null>;
  createTask(input: TaskInput): Promise<Task>;
  updateTask(id: number, patch: TaskPatch): Promise<Task | null>;
  deleteTask(id: number): Promise<boolean>;

  addChecklistItem(
    taskId: number,
    input: ChecklistItemInput,
  ): Promise<ChecklistItem | null>;
  updateChecklistItem(
    taskId: number,
    itemId: number,
    patch: { text?: string; done?: boolean },
  ): Promise<ChecklistItem | null>;
  deleteChecklistItem(taskId: number, itemId: number): Promise<boolean>;
}

export function shouldUseMemory(env: NodeJS.ProcessEnv = process.env): boolean {
  return !env.DB_HOST || env.NODE_ENV === "test";
}

export function matchesFilters(task: Task, filters: TaskFilters): boolean {
  if (filters.status && task.status !== filters.status) return false;
  if (filters.priority && task.priority !== filters.priority) return false;
  if (filters.taskType && task.taskType !== filters.taskType) return false;
  if (filters.systemId !== undefined && task.systemId !== filters.systemId)
    return false;
  if (filters.q) {
    const haystack = [
      task.title,
      task.description,
      task.assigneeDev,
      task.stepsToReproduce,
    ]
      .join(" ")
      .toLowerCase();
    if (!haystack.includes(filters.q.toLowerCase())) return false;
  }
  return true;
}

export function slugifyColumnName(name: string): string {
  const slug = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 56);
  return slug || "column";
}

export function uniqueColumnId(name: string, existing: Set<string>): string {
  const base = slugifyColumnName(name);
  if (!existing.has(base)) return base;
  for (let suffix = 2; ; suffix++) {
    const candidate = `${base}_${suffix}`;
    if (!existing.has(candidate)) return candidate;
  }
}

export function orderColumns(columns: BoardColumn[]): BoardColumn[] {
  return [...columns]
    .sort((a, b) => a.position - b.position || a.id.localeCompare(b.id))
    .map((column, index) => ({ ...column, position: index }));
}

export function normalizeColumns(columns: BoardColumn[]): BoardColumn[] {
  return columns.map((column, index) => ({ ...column, position: index }));
}

export function insertColumn(
  columns: BoardColumn[],
  column: BoardColumn,
  position: number | undefined,
): BoardColumn[] {
  const ordered = orderColumns(columns);
  const index =
    position === undefined
      ? ordered.length
      : Math.min(Math.max(position, 0), ordered.length);
  ordered.splice(index, 0, column);
  return normalizeColumns(ordered);
}

export function moveColumn(
  columns: BoardColumn[],
  id: string,
  position: number,
): BoardColumn[] {
  const ordered = orderColumns(columns);
  const from = ordered.findIndex((column) => column.id === id);
  if (from < 0) return ordered;
  const [column] = ordered.splice(from, 1);
  const index = Math.min(Math.max(position, 0), ordered.length);
  ordered.splice(index, 0, column);
  return normalizeColumns(ordered);
}
