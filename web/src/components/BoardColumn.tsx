import type { DragEvent } from 'react';
import { TaskCard } from './TaskCard';
import type { Task, TaskStatus } from '../lib/types';

export function BoardColumn({
  column,
  tasks,
  hasFilters,
  isDragOver,
  onOpenTask,
  onMoveTask,
  onAddTask,
  onDragOver,
  onDragLeave,
  onDrop,
}: {
  column: { value: TaskStatus; label: string };
  tasks: Task[];
  hasFilters: boolean;
  isDragOver: boolean;
  onOpenTask: (task: Task) => void;
  onMoveTask: (task: Task, direction: -1 | 1) => void;
  onAddTask: (status: TaskStatus) => void;
  onDragOver: (e: DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: DragEvent) => void;
}) {
  return (
    <section
      className={`column column-${column.value}${isDragOver ? ' column-dragover' : ''}`}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      aria-label={`${column.label} column`}
    >
      <div className="column-header">
        <span className="column-dot" aria-hidden="true" />
        <h2>{column.label}</h2>
        <span className="column-count">{tasks.length}</span>
        <button
          type="button"
          className="icon-btn icon-btn-small column-add"
          aria-label={`Add task to ${column.label}`}
          title={`Add task to ${column.label}`}
          onClick={() => onAddTask(column.value)}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" /></svg>
        </button>
      </div>
      <div className="column-cards">
        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            onOpen={() => onOpenTask(task)}
            onMove={(direction) => onMoveTask(task, direction)}
          />
        ))}
        {tasks.length === 0 && (
          <p className="column-empty">{hasFilters ? 'No matches' : 'No tasks'}</p>
        )}
      </div>
    </section>
  );
}
