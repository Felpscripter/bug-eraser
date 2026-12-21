import type { DragEvent } from 'react';
import { Badge } from './Badge';
import { checklistProgress, formatDue, isOverdue } from '../lib/taskUtils';
import { PRIORITIES, STATUSES, TASK_TYPES, TEST_TYPES, labelOf } from '../lib/types';
import type { Task } from '../lib/types';

export function TaskCard({
  task,
  systemName,
  onOpen,
  onMove,
}: {
  task: Task;
  systemName: string | null;
  onOpen: () => void;
  onMove: (direction: -1 | 1) => void;
}) {
  const progress = checklistProgress(task);
  const statusIndex = STATUSES.findIndex((s) => s.value === task.status);

  const onDragStart = (e: DragEvent) => {
    e.dataTransfer.setData('text/plain', task.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  return (
    <article
      className="card"
      draggable
      onDragStart={onDragStart}
      onClick={onOpen}
      tabIndex={0}
      role="button"
      aria-label={`Open task: ${task.title}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onOpen();
      }}
    >
      <div className="card-badges">
        <Badge kind="type" value={task.taskType}>{labelOf(TASK_TYPES, task.taskType)}</Badge>
        <Badge kind="test" value={task.testType}>{labelOf(TEST_TYPES, task.testType)}</Badge>
        <Badge kind="priority" value={task.priority}>{labelOf(PRIORITIES, task.priority)}</Badge>
      </div>
      <h3 className="card-title">{task.title}</h3>
      {systemName && <p className="card-system">{systemName}</p>}
      {progress.total > 0 && (
        <div className="card-progress" aria-label={`Checklist ${progress.done} of ${progress.total} done`}>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progress.pct}%` }} />
          </div>
          <span className="progress-label">{progress.done}/{progress.total}</span>
        </div>
      )}
      <div className="card-footer">
        {task.dueDate ? (
          <span className={`card-due${isOverdue(task) ? ' card-due-overdue' : ''}`}>
            {isOverdue(task) ? 'Overdue · ' : 'Due '}{formatDue(task.dueDate)}
          </span>
        ) : (
          <span />
        )}
        <span className="card-move">
          <button
            type="button"
            className="move-btn"
            disabled={statusIndex <= 0}
            aria-label="Move to previous column"
            title="Move to previous column"
            onClick={(e) => {
              e.stopPropagation();
              onMove(-1);
            }}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m10 3-5 5 5 5" /></svg>
          </button>
          <button
            type="button"
            className="move-btn"
            disabled={statusIndex >= STATUSES.length - 1}
            aria-label="Move to next column"
            title="Move to next column"
            onClick={(e) => {
              e.stopPropagation();
              onMove(1);
            }}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5" /></svg>
          </button>
        </span>
      </div>
    </article>
  );
}
