import type { DragEvent } from 'react';
import { BoardColumn } from './BoardColumn';
import { STATUSES } from '../lib/types';
import type { Id, Task, TaskStatus } from '../lib/types';

export function Board({
  tasks,
  hasFilters,
  dragOverStatus,
  onDragOverStatusChange,
  systemName,
  onOpenTask,
  onMoveTask,
  onAddTask,
  onDrop,
}: {
  tasks: Task[];
  hasFilters: boolean;
  dragOverStatus: TaskStatus | null;
  onDragOverStatusChange: (status: TaskStatus | null | ((prev: TaskStatus | null) => TaskStatus | null)) => void;
  systemName: (systemId: Id | null) => string | null;
  onOpenTask: (task: Task) => void;
  onMoveTask: (task: Task, direction: -1 | 1) => void;
  onAddTask: (status: TaskStatus) => void;
  onDrop: (e: DragEvent, status: TaskStatus) => void;
}) {
  return (
    <div className="board">
      {STATUSES.map((column) => (
        <BoardColumn
          key={column.value}
          column={column}
          tasks={tasks.filter((t) => t.status === column.value)}
          hasFilters={hasFilters}
          isDragOver={dragOverStatus === column.value}
          systemName={systemName}
          onOpenTask={onOpenTask}
          onMoveTask={onMoveTask}
          onAddTask={onAddTask}
          onDragOver={(e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            onDragOverStatusChange(column.value);
          }}
          onDragLeave={() => onDragOverStatusChange((prev) => (prev === column.value ? null : prev))}
          onDrop={(e) => onDrop(e, column.value)}
        />
      ))}
    </div>
  );
}
