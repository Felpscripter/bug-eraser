import type { PointerEvent as ReactPointerEvent } from 'react';
import { checklistProgress } from '../lib/taskUtils';
import { PRIORITIES, STATUSES, labelOf } from '../lib/types';
import type { Task } from '../lib/types';

export function TaskCard({
  task,
  onOpen,
  onMove,
  isDragSource = false,
  onPointerDown,
}: {
  task: Task;
  onOpen: () => void;
  onMove: (direction: -1 | 1) => void;
  isDragSource?: boolean;
  onPointerDown?: (e: ReactPointerEvent<HTMLElement>) => void;
}) {
  const progress = checklistProgress(task);
  const statusIndex = STATUSES.findIndex((s) => s.value === task.status);
  const priorityLabel = labelOf(PRIORITIES, task.priority);

  return (
    <article
      className={`card${isDragSource ? ' card-drag-source' : ''}`}
      onPointerDown={onPointerDown}
      onClick={onOpen}
      tabIndex={0}
      role="button"
      aria-label={`Open task: ${task.title}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onOpen();
      }}
    >
      <div className="card-top">
        <span
          className={`priority-mark priority-${task.priority}`}
          title={`${priorityLabel} priority`}
          aria-label={`${priorityLabel} priority`}
        >
          <i />
          <i />
          <i />
        </span>
        {task.taskType === 'bug' && <span className="bug-dot" title="Bug" aria-label="Bug" />}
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
      <h3 className="card-title">{task.title}</h3>
      {progress.total > 0 && (
        <div className="card-progress" aria-label={`Checklist ${progress.done} of ${progress.total} done`}>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progress.pct}%` }} />
          </div>
          <span className="progress-label">{progress.done}/{progress.total}</span>
        </div>
      )}
    </article>
  );
}
