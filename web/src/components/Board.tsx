import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { BoardColumn } from './BoardColumn';
import { TaskCard } from './TaskCard';
import type { BoardColumn as BoardColumnType, Task, TaskStatus } from '../lib/types';

type DragState = {
  task: Task;
  x: number;
  y: number;
  offsetX: number;
  offsetY: number;
  width: number;
};

type PendingDrag = {
  task: Task;
  startX: number;
  startY: number;
  offsetX: number;
  offsetY: number;
  width: number;
};

export function Board({
  columns,
  tasks,
  hasFilters,
  onOpenTask,
  onMoveTask,
  onAddTask,
  onDropTask,
}: {
  columns: BoardColumnType[];
  tasks: Task[];
  hasFilters: boolean;
  onOpenTask: (task: Task) => void;
  onMoveTask: (task: Task, direction: -1 | 1) => void;
  onAddTask: (status: TaskStatus) => void;
  onDropTask: (task: Task, status: TaskStatus) => void;
}) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<TaskStatus | null>(null);
  const pendingRef = useRef<PendingDrag | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const dragOverRef = useRef<TaskStatus | null>(null);
  const suppressClickUntilRef = useRef(0);
  const onDropTaskRef = useRef(onDropTask);
  onDropTaskRef.current = onDropTask;
  const columnsRef = useRef(columns);
  columnsRef.current = columns;

  useEffect(() => {
    const statusAtPoint = (x: number, y: number): TaskStatus | null => {
      const el = document.elementFromPoint(x, y);
      const column = el instanceof HTMLElement ? el.closest<HTMLElement>('[data-status]') : null;
      const status = column?.dataset.status;
      return status && columnsRef.current.some((column) => column.id === status) ? status : null;
    };

    const onPointerMove = (e: PointerEvent) => {
      const pending = pendingRef.current;
      if (pending && !dragRef.current) {
        const moved = Math.hypot(e.clientX - pending.startX, e.clientY - pending.startY);
        if (moved < 6) return;
        const next: DragState = {
          task: pending.task,
          x: e.clientX,
          y: e.clientY,
          offsetX: pending.offsetX,
          offsetY: pending.offsetY,
          width: pending.width,
        };
        dragRef.current = next;
        setDrag(next);
        document.body.classList.add('is-dragging-card');
      }
      if (dragRef.current) {
        const next = { ...dragRef.current, x: e.clientX, y: e.clientY };
        dragRef.current = next;
        setDrag(next);
        const status = statusAtPoint(e.clientX, e.clientY);
        dragOverRef.current = status;
        setDragOverStatus(status);
      }
    };

    const finishDrag = (commit: boolean) => {
      const current = dragRef.current;
      const target = dragOverRef.current;
      if (current && commit && target && target !== current.task.status) {
        onDropTaskRef.current(current.task, target);
      }
      if (current) suppressClickUntilRef.current = Date.now() + 250;
      pendingRef.current = null;
      dragRef.current = null;
      dragOverRef.current = null;
      setDrag(null);
      setDragOverStatus(null);
      document.body.classList.remove('is-dragging-card');
    };

    const onPointerUp = () => finishDrag(true);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finishDrag(false);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      document.body.classList.remove('is-dragging-card');
    };
  }, []);

  const onCardPointerDown = (task: Task, e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    if (e.target instanceof HTMLElement && e.target.closest('button')) return;
    const rect = e.currentTarget.getBoundingClientRect();
    pendingRef.current = {
      task,
      startX: e.clientX,
      startY: e.clientY,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      width: rect.width,
    };
  };

  const handleOpenTask = (task: Task) => {
    if (Date.now() < suppressClickUntilRef.current) return;
    onOpenTask(task);
  };

  return (
    <div
      className="board"
      style={{ gridTemplateColumns: `repeat(${Math.max(columns.length, 1)}, minmax(228px, 1fr))` }}
    >
      {columns.map((column, index) => (
        <BoardColumn
          key={column.id}
          column={column}
          tasks={tasks.filter((t) => t.status === column.id)}
          hasFilters={hasFilters}
          isDragOver={dragOverStatus === column.id}
          canMovePrev={index > 0}
          canMoveNext={index < columns.length - 1}
          draggingTaskId={drag?.task.id ?? null}
          onOpenTask={handleOpenTask}
          onMoveTask={onMoveTask}
          onAddTask={onAddTask}
          onCardPointerDown={onCardPointerDown}
        />
      ))}
      {drag && (
        <div
          className="card-drag-overlay"
          style={{
            left: drag.x - drag.offsetX,
            top: drag.y - drag.offsetY,
            width: drag.width,
          }}
          aria-hidden="true"
        >
          <TaskCard task={drag.task} onOpen={() => undefined} onMove={() => undefined} />
        </div>
      )}
    </div>
  );
}
