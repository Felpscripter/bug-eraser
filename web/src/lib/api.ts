import type { BoardColumn, ChecklistItem, ColumnColor, ColumnInput, ColumnPatch, Id, SystemInput, SystemItem, Task, TaskInput } from './types';

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, '') || '/api';

type Raw = Record<string, unknown>;

function asString(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;
  return String(value);
}

function unwrapList(payload: unknown): Raw[] {
  if (Array.isArray(payload)) return payload as Raw[];
  if (payload && typeof payload === 'object') {
    const obj = payload as Raw;
    for (const key of ['data', 'items', 'results']) {
      if (Array.isArray(obj[key])) return obj[key] as Raw[];
    }
  }
  return [];
}

function unwrapOne(payload: unknown): Raw | null {
  if (!payload || typeof payload !== 'object') return null;
  const obj = payload as Raw;
  if (obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data)) return obj.data as Raw;
  return obj;
}

export function normalizeColumn(raw: Raw, index = 0): BoardColumn {
  return {
    id: String(raw.id),
    name: String(raw.name ?? 'Untitled column'),
    color: (asString(raw.color) as ColumnColor) || 'gray',
    position: typeof raw.position === 'number' ? raw.position : index,
  };
}

export function normalizeSystem(raw: Raw): SystemItem {
  return {
    id: String(raw.id),
    name: String(raw.name ?? 'Untitled system'),
    devUrl: asString(raw.devUrl),
    stagingUrl: asString(raw.stagingUrl),
    productionUrl: asString(raw.productionUrl),
  };
}

export function normalizeChecklistItem(raw: Raw, index = 0): ChecklistItem {
  return {
    id: String(raw.id),
    text: String(raw.text ?? ''),
    done: Boolean(raw.done),
    origin: asString(raw.origin),
    position: typeof raw.position === 'number' ? raw.position : index,
  };
}

export function normalizeTask(raw: Raw): Task {
  const checklistRaw = Array.isArray(raw.checklist) ? (raw.checklist as Raw[]) : [];
  return {
    id: String(raw.id),
    title: String(raw.title ?? 'Untitled task'),
    taskType: (raw.taskType as Task['taskType']) || 'feature',
    testType: (raw.testType as Task['testType']) || 'functional',
    systemId: raw.systemId === null || raw.systemId === undefined ? null : String(raw.systemId),
    priority: (raw.priority as Task['priority']) || 'medium',
    status: (raw.status as Task['status']) || 'todo',
    description: asString(raw.description),
    externalLink: asString(raw.externalLink),
    dueDate: asString(raw.dueDate),
    stepsToReproduce: asString(raw.stepsToReproduce),
    expectedResult: asString(raw.expectedResult),
    actualResult: asString(raw.actualResult),
    severity: (asString(raw.severity) as Task['severity']) || null,
    evidenceUrl: asString(raw.evidenceUrl),
    assigneeDev: asString(raw.assigneeDev),
    environment: (asString(raw.environment) as Task['environment']) || null,
    reproducibility: (asString(raw.reproducibility) as Task['reproducibility']) || null,
    buildVersion: asString(raw.buildVersion),
    deviceInfo: asString(raw.deviceInfo),
    checklist: checklistRaw
      .map((item, i) => normalizeChecklistItem(item, i))
      .sort((a, b) => a.position - b.position),
  };
}

async function request(path: string, init?: RequestInit, timeoutMs = 8000): Promise<unknown> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...init,
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    });
    if (!response.ok) throw new Error(`API responded ${response.status} on ${path}`);
    if (response.status === 204) return null;
    const text = await response.text();
    return text ? (JSON.parse(text) as unknown) : null;
  } finally {
    window.clearTimeout(timer);
  }
}

const json = (body: unknown): RequestInit => ({ body: JSON.stringify(body) });

export const api = {
  async listColumns(): Promise<BoardColumn[]> {
    return unwrapList(await request('/columns', undefined, 3000)).map(normalizeColumn);
  },
  async createColumn(input: ColumnInput): Promise<BoardColumn | null> {
    const raw = unwrapOne(await request('/columns', { method: 'POST', ...json(input) }));
    return raw ? normalizeColumn(raw) : null;
  },
  async updateColumn(id: string, input: ColumnPatch): Promise<BoardColumn | null> {
    const raw = unwrapOne(await request(`/columns/${id}`, { method: 'PATCH', ...json(input) }));
    return raw ? normalizeColumn(raw) : null;
  },
  async deleteColumn(id: string): Promise<{ deleted: boolean; movedTasks: number; movedTo: string | null }> {
    const raw = unwrapOne(await request(`/columns/${id}`, { method: 'DELETE' }));
    return {
      deleted: Boolean(raw?.deleted),
      movedTasks: typeof raw?.movedTasks === 'number' ? raw.movedTasks : 0,
      movedTo: asString(raw?.movedTo),
    };
  },
  async listSystems(): Promise<SystemItem[]> {
    return unwrapList(await request('/systems', undefined, 3000)).map(normalizeSystem);
  },
  async listTasks(): Promise<Task[]> {
    return unwrapList(await request('/tasks', undefined, 3000)).map(normalizeTask);
  },
  async createSystem(input: SystemInput): Promise<SystemItem | null> {
    const raw = unwrapOne(await request('/systems', { method: 'POST', ...json(input) }));
    return raw ? normalizeSystem(raw) : null;
  },
  async updateSystem(id: Id, input: SystemInput): Promise<SystemItem | null> {
    const raw = unwrapOne(await request(`/systems/${id}`, { method: 'PATCH', ...json(input) }));
    return raw ? normalizeSystem(raw) : null;
  },
  async deleteSystem(id: Id): Promise<void> {
    await request(`/systems/${id}`, { method: 'DELETE' });
  },
  async createTask(input: TaskInput): Promise<Task | null> {
    const raw = unwrapOne(await request('/tasks', { method: 'POST', ...json(input) }));
    return raw ? normalizeTask(raw) : null;
  },
  async updateTask(id: Id, input: Partial<TaskInput>): Promise<Task | null> {
    const raw = unwrapOne(await request(`/tasks/${id}`, { method: 'PATCH', ...json(input) }));
    return raw ? normalizeTask(raw) : null;
  },
  async deleteTask(id: Id): Promise<void> {
    await request(`/tasks/${id}`, { method: 'DELETE' });
  },
  async addChecklistItem(taskId: Id, text: string, position: number): Promise<ChecklistItem | Task | null> {
    const raw = unwrapOne(
      await request(`/tasks/${taskId}/checklist`, { method: 'POST', ...json({ text, done: false, origin: 'manual', position }) }),
    );
    if (!raw) return null;
    return Array.isArray(raw.checklist) ? normalizeTask(raw) : normalizeChecklistItem(raw, position);
  },
  async updateChecklistItem(
    taskId: Id,
    itemId: Id,
    patch: Partial<Pick<ChecklistItem, 'text' | 'done'>>,
  ): Promise<ChecklistItem | Task | null> {
    const raw = unwrapOne(await request(`/tasks/${taskId}/checklist/${itemId}`, { method: 'PATCH', ...json(patch) }));
    if (!raw) return null;
    return Array.isArray(raw.checklist) ? normalizeTask(raw) : normalizeChecklistItem(raw);
  },
  async deleteChecklistItem(taskId: Id, itemId: Id): Promise<void> {
    await request(`/tasks/${taskId}/checklist/${itemId}`, { method: 'DELETE' });
  },
};
