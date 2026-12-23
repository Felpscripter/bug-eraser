import type { BoardColumn, Task } from './types';

export function orderColumns(columns: BoardColumn[]): BoardColumn[] {
  return [...columns]
    .sort((a, b) => a.position - b.position || a.id.localeCompare(b.id))
    .map((column, index) => ({ ...column, position: index }));
}

export function normalizeColumns(columns: BoardColumn[]): BoardColumn[] {
  return columns.map((column, index) => ({ ...column, position: index }));
}

export function slugifyColumnName(name: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 56);
  return slug || 'column';
}

export function uniqueColumnId(name: string, existing: Set<string>): string {
  const base = slugifyColumnName(name);
  if (!existing.has(base)) return base;
  for (let suffix = 2; ; suffix++) {
    const candidate = `${base}_${suffix}`;
    if (!existing.has(candidate)) return candidate;
  }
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

export function columnLabel(columns: BoardColumn[], status: string): string {
  return columns.find((column) => column.id === status)?.name ?? status;
}

export function ensureTaskColumns(
  columns: BoardColumn[],
  tasks: Task[],
): BoardColumn[] {
  const ordered = orderColumns(columns);
  const known = new Set(ordered.map((column) => column.id));
  for (const task of tasks) {
    if (!known.has(task.status)) {
      known.add(task.status);
      ordered.push({
        id: task.status,
        name: task.status
          .split(/[_-]+/)
          .filter(Boolean)
          .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
          .join(' '),
        color: 'gray',
        position: ordered.length,
      });
    }
  }
  return normalizeColumns(ordered);
}
