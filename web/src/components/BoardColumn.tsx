import type { PointerEvent as ReactPointerEvent } from 'react';
import { TaskCard } from './TaskCard';
import { columnColorHex } from '../lib/types';
import { useI18n } from '../lib/i18n';
import type { BoardColumn as BoardColumnType, Id, Task, TaskStatus } from '../lib/types';

export function BoardColumn({
  column,
  tasks,
  hasFilters,
  isDragOver,
  canMovePrev,
  canMoveNext,
  draggingTaskId,
  onOpenTask,
  onMoveTask,
  onAddTask,
  onCardPointerDown,
}: {
  column: BoardColumnType;
  tasks: Task[];
  hasFilters: boolean;
  isDragOver: boolean;
  canMovePrev: boolean;
  canMoveNext: boolean;
  draggingTaskId: Id | null;
  onOpenTask: (task: Task) => void;
  onMoveTask: (task: Task, direction: -1 | 1) => void;
  onAddTask: (status: TaskStatus) => void;
  onCardPointerDown: (task: Task, e: ReactPointerEvent<HTMLElement>) => void;
}) {
  const { t, columnName, language } = useI18n();
  const displayName = columnName(column);
  return (
    <section
      className={`column${isDragOver ? ' column-dragover' : ''}`}
      data-status={column.id}
      aria-label={t('board.columnAria', { column: displayName })}
    >
      <div className="column-header">
        <span className="column-dot" style={{ background: columnColorHex(column.color) }} aria-hidden="true" />
        <h2>{displayName}</h2>
        <span className="column-count">{new Intl.NumberFormat(language).format(tasks.length)}</span>
        <button
          type="button"
          className="icon-btn icon-btn-small column-add"
          aria-label={t('board.addTaskTo', { column: displayName })}
          title={t('board.addTaskTo', { column: displayName })}
          onClick={() => onAddTask(column.id)}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" /></svg>
        </button>
      </div>
      <div className="column-cards">
        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            isDragSource={draggingTaskId === task.id}
            canMovePrev={canMovePrev}
            canMoveNext={canMoveNext}
            onOpen={() => onOpenTask(task)}
            onMove={(direction) => onMoveTask(task, direction)}
            onPointerDown={(e) => onCardPointerDown(task, e)}
          />
        ))}
        {tasks.length === 0 && (
          <p className="column-empty">{hasFilters ? t('board.noMatches') : t('board.noTasks')}</p>
        )}
      </div>
    </section>
  );
}
