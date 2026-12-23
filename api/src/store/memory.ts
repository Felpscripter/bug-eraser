import { buildSeed } from "../data/seed";
import {
  insertColumn,
  matchesFilters,
  moveColumn,
  orderColumns,
  uniqueColumnId,
  type Store,
} from "./index";
import {
  DEFAULT_COLUMNS,
  type BoardColumn,
  type ChecklistItem,
  type ChecklistItemInput,
  type ColumnInput,
  type ColumnPatch,
  type DeleteColumnResult,
  type System,
  SystemInput,
  SystemPatch,
  Task,
  TaskFilters,
  TaskInput,
  TaskPatch,
} from "../domain/types";

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export class MemoryStore implements Store {
  readonly kind = "memory" as const;

  private columns = new Map<string, BoardColumn>();
  private systems = new Map<number, System>();
  private tasks = new Map<number, Task>();
  private nextSystemId = 1;
  private nextTaskId = 1;
  private nextChecklistId = 1;

  async init(): Promise<void> {
    if (this.columns.size === 0) {
      for (const column of DEFAULT_COLUMNS) {
        this.columns.set(column.id, clone(column));
      }
    }
    if (this.systems.size > 0 || this.tasks.size > 0) return;
    const seed = buildSeed();
    for (const system of seed.systems) {
      this.systems.set(system.id, clone(system));
      this.nextSystemId = Math.max(this.nextSystemId, system.id + 1);
    }
    for (const task of seed.tasks) {
      this.tasks.set(task.id, clone(task));
      this.nextTaskId = Math.max(this.nextTaskId, task.id + 1);
      for (const item of task.checklist) {
        this.nextChecklistId = Math.max(this.nextChecklistId, item.id + 1);
      }
    }
  }

  async close(): Promise<void> {}

  async listColumns(): Promise<BoardColumn[]> {
    return orderColumns([...this.columns.values()]).map(clone);
  }

  async getColumn(id: string): Promise<BoardColumn | null> {
    const column = this.columns.get(id);
    return column ? clone(column) : null;
  }

  async createColumn(input: ColumnInput): Promise<BoardColumn> {
    const id = uniqueColumnId(input.name, new Set(this.columns.keys()));
    const column: BoardColumn = {
      id,
      name: input.name,
      color: input.color ?? "gray",
      position: input.position ?? this.columns.size,
    };
    const ordered = insertColumn(
      [...this.columns.values()],
      column,
      input.position,
    );
    this.columns = new Map(ordered.map((entry) => [entry.id, entry]));
    return clone(this.columns.get(id) as BoardColumn);
  }

  async updateColumn(
    id: string,
    patch: ColumnPatch,
  ): Promise<BoardColumn | null> {
    const column = this.columns.get(id);
    if (!column) return null;
    if (patch.name !== undefined) column.name = patch.name;
    if (patch.color !== undefined) column.color = patch.color;
    let ordered = orderColumns([...this.columns.values()]);
    if (patch.position !== undefined) {
      ordered = moveColumn(ordered, id, patch.position);
    }
    this.columns = new Map(ordered.map((entry) => [entry.id, entry]));
    return clone(this.columns.get(id) as BoardColumn);
  }

  async deleteColumn(id: string): Promise<DeleteColumnResult> {
    if (!this.columns.has(id)) {
      return { deleted: false, movedTasks: 0, movedTo: null };
    }
    const remaining = orderColumns(
      [...this.columns.values()].filter((column) => column.id !== id),
    );
    const movedTo = remaining[0]?.id ?? null;
    let movedTasks = 0;
    if (movedTo) {
      for (const task of this.tasks.values()) {
        if (task.status === id) {
          task.status = movedTo;
          task.updatedAt = new Date().toISOString();
          movedTasks++;
        }
      }
    }
    this.columns = new Map(remaining.map((entry) => [entry.id, entry]));
    return { deleted: true, movedTasks, movedTo };
  }

  async listSystems(): Promise<System[]> {
    return [...this.systems.values()]
      .sort((a, b) => a.id - b.id)
      .map(clone);
  }

  async getSystem(id: number): Promise<System | null> {
    const system = this.systems.get(id);
    return system ? clone(system) : null;
  }

  async createSystem(input: SystemInput): Promise<System> {
    const now = new Date().toISOString();
    const system: System = {
      id: this.nextSystemId++,
      name: input.name,
      devUrl: input.devUrl ?? "",
      stagingUrl: input.stagingUrl ?? "",
      productionUrl: input.productionUrl ?? "",
      createdAt: now,
      updatedAt: now,
    };
    this.systems.set(system.id, system);
    return clone(system);
  }

  async updateSystem(
    id: number,
    patch: SystemPatch,
  ): Promise<System | null> {
    const system = this.systems.get(id);
    if (!system) return null;
    Object.assign(system, patch, { updatedAt: new Date().toISOString() });
    return clone(system);
  }

  async deleteSystem(id: number): Promise<boolean> {
    if (!this.systems.delete(id)) return false;
    for (const task of this.tasks.values()) {
      if (task.systemId === id) task.systemId = null;
    }
    return true;
  }

  async listTasks(filters: TaskFilters): Promise<Task[]> {
    return [...this.tasks.values()]
      .filter((task) => matchesFilters(task, filters))
      .sort((a, b) => a.id - b.id)
      .map(clone);
  }

  async getTask(id: number): Promise<Task | null> {
    const task = this.tasks.get(id);
    return task ? clone(task) : null;
  }

  async createTask(input: TaskInput): Promise<Task> {
    const now = new Date().toISOString();
    const task: Task = {
      id: this.nextTaskId++,
      title: input.title,
      taskType: input.taskType ?? "feature",
      testType: input.testType ?? "functional",
      systemId: input.systemId ?? null,
      priority: input.priority ?? "medium",
      status: input.status ?? orderColumns([...this.columns.values()])[0]?.id ?? "todo",
      description: input.description ?? "",
      externalLink: input.externalLink ?? "",
      dueDate: input.dueDate ?? null,
      stepsToReproduce: input.stepsToReproduce ?? "",
      expectedResult: input.expectedResult ?? "",
      actualResult: input.actualResult ?? "",
      severity: input.severity ?? null,
      evidenceUrl: input.evidenceUrl ?? "",
      assigneeDev: input.assigneeDev ?? "",
      environment: input.environment ?? null,
      reproducibility: input.reproducibility ?? null,
      buildVersion: input.buildVersion ?? "",
      deviceInfo: input.deviceInfo ?? "",
      checklist: (input.checklist ?? []).map((item, index) => ({
        id: this.nextChecklistId++,
        text: item.text,
        done: item.done ?? false,
        origin: item.origin ?? "manual",
        position: index,
      })),
      createdAt: now,
      updatedAt: now,
    };
    this.tasks.set(task.id, task);
    return clone(task);
  }

  async updateTask(id: number, patch: TaskPatch): Promise<Task | null> {
    const task = this.tasks.get(id);
    if (!task) return null;
    Object.assign(task, patch, { updatedAt: new Date().toISOString() });
    return clone(task);
  }

  async deleteTask(id: number): Promise<boolean> {
    return this.tasks.delete(id);
  }

  async addChecklistItem(
    taskId: number,
    input: ChecklistItemInput,
  ): Promise<ChecklistItem | null> {
    const task = this.tasks.get(taskId);
    if (!task) return null;
    const position =
      task.checklist.reduce((max, item) => Math.max(max, item.position), -1) +
      1;
    const item: ChecklistItem = {
      id: this.nextChecklistId++,
      text: input.text,
      done: input.done ?? false,
      origin: input.origin ?? "manual",
      position,
    };
    task.checklist.push(item);
    task.updatedAt = new Date().toISOString();
    return clone(item);
  }

  async updateChecklistItem(
    taskId: number,
    itemId: number,
    patch: { text?: string; done?: boolean },
  ): Promise<ChecklistItem | null> {
    const task = this.tasks.get(taskId);
    const item = task?.checklist.find((entry) => entry.id === itemId);
    if (!task || !item) return null;
    Object.assign(item, patch);
    task.updatedAt = new Date().toISOString();
    return clone(item);
  }

  async deleteChecklistItem(
    taskId: number,
    itemId: number,
  ): Promise<boolean> {
    const task = this.tasks.get(taskId);
    if (!task) return false;
    const before = task.checklist.length;
    task.checklist = task.checklist.filter((item) => item.id !== itemId);
    if (task.checklist.length === before) return false;
    task.updatedAt = new Date().toISOString();
    return true;
  }
}
