import type { PointerEvent as ReactPointerEvent } from 'react';
import { checklistProgress } from '../lib/taskUtils';
import { useI18n } from '../lib/i18n';
import type { MessageKey } from '../lib/i18n';
import type { Task } from '../lib/types';

export function TaskCard({
  task,
  onOpen,
  onMove,
  isDragSource = false,
  canMovePrev = false,
  canMoveNext = false,
  onPointerDown,
}: {
  task: Task;
  onOpen: () => void;
  onMove: (direction: -1 | 1) => void;
  isDragSource?: boolean;
  canMovePrev?: boolean;
  canMoveNext?: boolean;
  onPointerDown?: (e: ReactPointerEvent<HTMLElement>) => void;
}) {
  const { t, language } = useI18n();
  const progress = checklistProgress(task);
  const priorityLabel = t(`priority.${task.priority}` as MessageKey);
  const number = (value: number) => new Intl.NumberFormat(language).format(value);

  return (
    <article
      className={`card${isDragSource ? ' card-drag-source' : ''}`}
      onPointerDown={onPointerDown}
      onClick={onOpen}
      tabIndex={0}
      role="button"
      aria-label={t('card.openTask', { title: task.title })}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onOpen();
      }}
    >
      <div className="card-top">
        <span
          className={`priority-mark priority-${task.priority}`}
          title={t('card.priority', { priority: priorityLabel })}
          aria-label={t('card.priority', { priority: priorityLabel })}
        >
          <i />
          <i />
          <i />
        </span>
        {task.taskType === 'bug' && <span className="bug-dot" title={t('card.bug')} aria-label={t('card.bug')} />}
        <span className="card-move">
          <button
            type="button"
            className="move-btn"
            disabled={!canMovePrev}
            aria-label={t('card.movePrev')}
            title={t('card.movePrev')}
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
            disabled={!canMoveNext}
            aria-label={t('card.moveNext')}
            title={t('card.moveNext')}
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
        <div className="card-progress" aria-label={t('card.checklistProgress', { done: number(progress.done), total: number(progress.total) })}>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progress.pct}%` }} />
          </div>
          <span className="progress-label">{number(progress.done)}/{number(progress.total)}</span>
        </div>
      )}
    </article>
  );
}
