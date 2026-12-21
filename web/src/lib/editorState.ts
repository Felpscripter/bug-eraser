import type { SystemItem, Task, TaskStatus } from './types';

export interface ConfirmState {
  title: string;
  message: string;
  actionLabel: string;
  onConfirm: () => void;
}

export type TaskEditor = { mode: 'new'; status: TaskStatus } | { mode: 'edit'; task: Task };
export type SystemEditor = { mode: 'new' } | { mode: 'edit'; system: SystemItem };
