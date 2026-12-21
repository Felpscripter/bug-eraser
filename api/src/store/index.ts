import type {
  ChecklistItem,
  ChecklistItemInput,
  System,
  SystemInput,
  SystemPatch,
  Task,
  TaskFilters,
  TaskInput,
  TaskPatch,
} from "../domain/types";

/**
 * One store interface, two implementations:
 * - MemoryStore (store/memory.ts): used when DB_HOST is not set or
 *   NODE_ENV=test, so tests and local checks run without Docker.
 * - MysqlStore (store/mysql.ts): used in Docker, where DB_HOST=db points
 *   at the MySQL service. That is the real, persistent store.
 */
export interface Store {
  readonly kind: "memory" | "mysql";
  init(): Promise<void>;
  close(): Promise<void>;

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

/** Memory store unless a real database host is configured outside tests. */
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
