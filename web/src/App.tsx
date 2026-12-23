import { useEffect, useMemo, useRef, useState } from 'react';
import { Board } from './components/Board';
import { ConfirmDialog } from './components/ConfirmDialog';
import { Header } from './components/Header';
import { SettingsView } from './components/SettingsView';
import type { View } from './components/Header';
import { SystemForm } from './components/SystemForm';
import { TaskDetail } from './components/TaskDetail';
import { TaskForm } from './components/TaskForm';
import { ThemeToggle } from './components/ThemeToggle';
import type { Theme } from './components/ThemeToggle';
import { Toolbar } from './components/Toolbar';
import { api } from './lib/api';
import { demoColumns, demoSystems, demoTasks } from './lib/demo';
import type { ConfirmState, SystemEditor, TaskEditor } from './lib/editorState';
import { uid } from './lib/taskUtils';
import {
  ensureTaskColumns,
  insertColumn,
  moveColumn,
  orderColumns,
  uniqueColumnId,
} from './lib/columns';
import type {
  BoardColumn,
  ColumnInput,
  ColumnPatch,
  Id,
  SystemInput,
  SystemItem,
  Task,
  TaskInput,
  TaskStatus,
} from './lib/types';

export default function App() {
  const [view, setView] = useState<View>('board');
  const [loading, setLoading] = useState(true);
  const [demoMode, setDemoMode] = useState(false);
  const [columns, setColumns] = useState<BoardColumn[]>([]);
  const [systems, setSystems] = useState<SystemItem[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [search, setSearch] = useState('');
  const [systemFilter, setSystemFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [selectedTaskId, setSelectedTaskId] = useState<Id | null>(null);
  const [taskEditor, setTaskEditor] = useState<TaskEditor | null>(null);
  const [systemEditor, setSystemEditor] = useState<SystemEditor | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [sidebarHidden, setSidebarHidden] = useState(
    () => window.localStorage.getItem('bug-eraser-sidebar') === 'hidden',
  );
  const [sidebarClosing, setSidebarClosing] = useState(false);
  const [theme, setTheme] = useState<Theme>(() =>
    window.localStorage.getItem('bug-eraser-theme') === 'light' ? 'light' : 'dark',
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem('bug-eraser-theme', theme);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'light' ? '#f5f5f7' : '#0b0c0e');
  }, [theme]);
  const hideSidebar = () => {
    if (sidebarClosing) return;
    setSidebarClosing(true);
    window.setTimeout(() => {
      setSidebarHidden(true);
      setSidebarClosing(false);
    }, 220);
  };
  const toastTimer = useRef<number | undefined>(undefined);

  const notify = (message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3600);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [loadedColumns, loadedSystems, loadedTasks] = await Promise.all([
          api.listColumns(),
          api.listSystems(),
          api.listTasks(),
        ]);
        if (cancelled) return;
        setColumns(ensureTaskColumns(loadedColumns, loadedTasks));
        setSystems(loadedSystems);
        setTasks(loadedTasks);
        setDemoMode(false);
      } catch {
        if (cancelled) return;
        try {
          const saved = window.localStorage.getItem('bug-eraser-demo');
          const parsed = saved
            ? (JSON.parse(saved) as { columns?: BoardColumn[]; systems?: SystemItem[]; tasks?: Task[] })
            : null;
          const demoTaskList = Array.isArray(parsed?.tasks) ? parsed.tasks : demoTasks();
          const demoColumnList =
            Array.isArray(parsed?.columns) && parsed.columns.length > 0
              ? parsed.columns
              : demoColumns();
          setColumns(ensureTaskColumns(demoColumnList, demoTaskList));
          setSystems(Array.isArray(parsed?.systems) ? parsed.systems : demoSystems());
          setTasks(demoTaskList);
        } catch {
          const demoTaskList = demoTasks();
          setColumns(ensureTaskColumns(demoColumns(), demoTaskList));
          setSystems(demoSystems());
          setTasks(demoTaskList);
        }
        setDemoMode(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    window.localStorage.setItem('bug-eraser-sidebar', sidebarHidden ? 'hidden' : 'shown');
  }, [sidebarHidden]);

  useEffect(() => {
    if (!demoMode || loading) return;
    try {
      window.localStorage.setItem('bug-eraser-demo', JSON.stringify({ columns, systems, tasks }));
    } catch {
      return;
    }
  }, [demoMode, loading, columns, systems, tasks]);

  const systemName = (systemId: Id | null): string | null =>
    systemId ? (systems.find((s) => s.id === systemId)?.name ?? null) : null;

  const selectedTask = selectedTaskId ? (tasks.find((t) => t.id === selectedTaskId) ?? null) : null;

  const filteredTasks = useMemo(() => {
    const query = search.trim().toLowerCase();
    return tasks.filter((task) => {
      if (systemFilter && task.systemId !== systemFilter) return false;
      if (priorityFilter && task.priority !== priorityFilter) return false;
      if (!query) return true;
      const haystack = [task.title, task.description ?? '', task.assigneeDev ?? '', systemName(task.systemId) ?? '']
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks, search, systemFilter, priorityFilter, systems]);

  const hasFilters = search.trim() !== '' || systemFilter !== '' || priorityFilter !== '';

  const patchTaskLocal = (taskId: Id, patch: Partial<Task>) =>
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, ...patch } : t)));

  const moveTask = async (task: Task, status: TaskStatus) => {
    if (task.status === status) return;
    const previous = task.status;
    patchTaskLocal(task.id, { status });
    if (demoMode) return;
    try {
      await api.updateTask(task.id, { status });
    } catch {
      patchTaskLocal(task.id, { status: previous });
      notify('Could not move the task — the API did not respond. The card was put back.');
    }
  };

  const moveTaskBy = (task: Task, direction: -1 | 1) => {
    const index = columns.findIndex((column) => column.id === task.status);
    const next = columns[index + direction];
    if (next) void moveTask(task, next.id);
  };

  const saveTask = async (input: TaskInput) => {
    if (!taskEditor || saving) return;
    setSaving(true);
    try {
      if (taskEditor.mode === 'new') {
        if (demoMode) {
          setTasks((prev) => [{ ...input, id: uid('task'), checklist: [] }, ...prev]);
        } else {
          const created = await api.createTask(input);
          if (created) setTasks((prev) => [created, ...prev]);
          else setTasks(await api.listTasks());
        }
        notify('Task created.');
      } else {
        const id = taskEditor.task.id;
        if (demoMode) {
          patchTaskLocal(id, input);
        } else {
          const updated = await api.updateTask(id, input);
          if (updated) {
            setTasks((prev) => prev.map((t) => (t.id === id ? { ...updated, checklist: updated.checklist.length ? updated.checklist : t.checklist } : t)));
          } else {
            patchTaskLocal(id, input);
          }
        }
        notify('Task saved.');
      }
      setTaskEditor(null);
    } catch {
      notify('Could not save the task — the API did not respond.');
    } finally {
      setSaving(false);
    }
  };

  const askDeleteTask = (task: Task) => {
    setConfirm({
      title: 'Delete task?',
      message: `"${task.title}" and its checklist will be permanently deleted.`,
      actionLabel: 'Delete task',
      onConfirm: () => {
        setConfirm(null);
        void (async () => {
          try {
            if (!demoMode) await api.deleteTask(task.id);
            setTasks((prev) => prev.filter((t) => t.id !== task.id));
            setSelectedTaskId(null);
            notify('Task deleted.');
          } catch {
            notify('Could not delete the task — the API did not respond.');
          }
        })();
      },
    });
  };

  const addChecklistItem = async (task: Task, text: string) => {
    const position = task.checklist.length;
    const tempId = uid('item');
    patchTaskLocal(task.id, {
      checklist: [...task.checklist, { id: tempId, text, done: false, origin: 'manual', position }],
    });
    if (demoMode) return;
    try {
      const result = await api.addChecklistItem(task.id, text, position);
      if (result && 'checklist' in result) {
        setTasks((prev) => prev.map((t) => (t.id === task.id ? result : t)));
      } else if (result) {
        setTasks((prev) =>
          prev.map((t) =>
            t.id === task.id ? { ...t, checklist: t.checklist.map((i) => (i.id === tempId ? result : i)) } : t,
          ),
        );
      }
    } catch {
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, checklist: t.checklist.filter((i) => i.id !== tempId) } : t)),
      );
      notify('Could not add the checklist item — the API did not respond.');
    }
  };

  const updateChecklistItem = async (task: Task, itemId: Id, patch: { text?: string; done?: boolean }) => {
    const previous = task.checklist;
    patchTaskLocal(task.id, {
      checklist: task.checklist.map((i) => (i.id === itemId ? { ...i, ...patch } : i)),
    });
    if (demoMode) return;
    try {
      const result = await api.updateChecklistItem(task.id, itemId, patch);
      if (result && 'checklist' in result) {
        setTasks((prev) => prev.map((t) => (t.id === task.id ? result : t)));
      }
    } catch {
      patchTaskLocal(task.id, { checklist: previous });
      notify('Could not update the checklist item — the API did not respond.');
    }
  };

  const deleteChecklistItem = async (task: Task, itemId: Id) => {
    const previous = task.checklist;
    patchTaskLocal(task.id, { checklist: task.checklist.filter((i) => i.id !== itemId) });
    if (demoMode) return;
    try {
      await api.deleteChecklistItem(task.id, itemId);
    } catch {
      patchTaskLocal(task.id, { checklist: previous });
      notify('Could not delete the checklist item — the API did not respond.');
    }
  };

  const saveSystem = async (input: SystemInput) => {
    if (!systemEditor || saving) return;
    setSaving(true);
    try {
      if (systemEditor.mode === 'new') {
        if (demoMode) {
          setSystems((prev) => [...prev, { ...input, id: uid('system') }]);
        } else {
          const created = await api.createSystem(input);
          if (created) setSystems((prev) => [...prev, created]);
          else setSystems(await api.listSystems());
        }
        notify('System created.');
      } else {
        const id = systemEditor.system.id;
        if (demoMode) {
          setSystems((prev) => prev.map((s) => (s.id === id ? { ...s, ...input } : s)));
        } else {
          const updated = await api.updateSystem(id, input);
          setSystems((prev) => prev.map((s) => (s.id === id ? (updated ?? { ...s, ...input }) : s)));
        }
        notify('System saved.');
      }
      setSystemEditor(null);
    } catch {
      notify('Could not save the system — the API did not respond.');
    } finally {
      setSaving(false);
    }
  };

  const askDeleteSystem = (system: SystemItem) => {
    const linked = tasks.filter((t) => t.systemId === system.id).length;
    setConfirm({
      title: 'Delete system?',
      message:
        linked > 0
          ? `"${system.name}" will be deleted. Its ${linked} linked task${linked === 1 ? '' : 's'} will stay on the board without a system.`
          : `"${system.name}" will be permanently deleted.`,
      actionLabel: 'Delete system',
      onConfirm: () => {
        setConfirm(null);
        void (async () => {
          try {
            if (!demoMode) await api.deleteSystem(system.id);
            setSystems((prev) => prev.filter((s) => s.id !== system.id));
            setTasks((prev) => prev.map((t) => (t.systemId === system.id ? { ...t, systemId: null } : t)));
            if (systemFilter === system.id) setSystemFilter('');
            notify('System deleted.');
          } catch {
            notify('Could not delete the system — the API did not respond.');
          }
        })();
      },
    });
  };

  const createColumn = async (input: ColumnInput) => {
    if (saving) return;
    setSaving(true);
    try {
      if (demoMode) {
        const column: BoardColumn = {
          id: uniqueColumnId(input.name, new Set(columns.map((entry) => entry.id))),
          name: input.name,
          color: input.color ?? 'gray',
          position: columns.length,
        };
        setColumns((prev) => insertColumn(prev, column, input.position));
      } else {
        const created = await api.createColumn(input);
        if (created) {
          setColumns((prev) => insertColumn(prev, created, created.position));
        } else {
          setColumns(orderColumns(await api.listColumns()));
        }
      }
      notify('Column created.');
    } catch {
      notify('Could not create the column — the API did not respond.');
    } finally {
      setSaving(false);
    }
  };

  const updateColumn = async (column: BoardColumn, patch: ColumnPatch) => {
    const previous = columns;
    setColumns((prev) => {
      let next = prev.map((entry) =>
        entry.id === column.id
          ? {
              ...entry,
              ...(patch.name !== undefined ? { name: patch.name } : {}),
              ...(patch.color !== undefined ? { color: patch.color } : {}),
            }
          : entry,
      );
      if (patch.position !== undefined) {
        next = moveColumn(next, column.id, patch.position);
      }
      return orderColumns(next);
    });
    if (demoMode) return;
    try {
      await api.updateColumn(column.id, patch);
    } catch {
      setColumns(previous);
      notify('Could not update the column — the API did not respond.');
    }
  };

  const askDeleteColumn = (column: BoardColumn) => {
    if (columns.length <= 1) return;
    const remaining = columns.filter((entry) => entry.id !== column.id);
    const movedTo = remaining[0];
    const linked = tasks.filter((task) => task.status === column.id).length;
    setConfirm({
      title: 'Delete column?',
      message:
        linked > 0
          ? `"${column.name}" will be deleted. Its ${linked} task${linked === 1 ? '' : 's'} will move to "${movedTo.name}".`
          : `"${column.name}" will be permanently deleted.`,
      actionLabel: 'Delete column',
      onConfirm: () => {
        setConfirm(null);
        void (async () => {
          try {
            let movedTasks = linked;
            let targetId = movedTo.id;
            if (!demoMode) {
              const result = await api.deleteColumn(column.id);
              movedTasks = result.movedTasks;
              targetId = result.movedTo ?? movedTo.id;
            }
            setColumns(orderColumns(remaining));
            setTasks((prev) =>
              prev.map((task) =>
                task.status === column.id ? { ...task, status: targetId } : task,
              ),
            );
            notify(
              movedTasks > 0
                ? `Column deleted. ${movedTasks} task${movedTasks === 1 ? '' : 's'} moved to the first column.`
                : 'Column deleted.',
            );
          } catch {
            notify('Could not delete the column — the API did not respond.');
          }
        })();
      },
    });
  };

  const onDropTask = (task: Task, status: TaskStatus) => {
    void moveTask(task, status);
  };

  return (
    <div className={`app${sidebarHidden ? ' app-sidebar-hidden' : ''}`}>
      {!sidebarHidden && (
        <Header
          view={view}
          onViewChange={setView}
          demoMode={demoMode}
          loading={loading}
          onHide={hideSidebar}
          closing={sidebarClosing}
        />
      )}
      {sidebarHidden && (
        <button
          type="button"
          className="sidebar-show-btn"
          aria-label="Show sidebar"
          title="Show sidebar"
          onClick={() => setSidebarHidden(false)}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="2.5" width="12" height="11" rx="2" /><path d="M6 2.5v11" /></svg>
        </button>
      )}
      <ThemeToggle
        theme={theme}
        onToggle={() => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))}
      />

      <main className="main">
        {loading ? (
          <div className="loading" role="status">
            <div className="spinner" aria-hidden="true" />
            <p>Loading…</p>
          </div>
        ) : view === 'board' ? (
          <>
            <Toolbar
              search={search}
              onSearchChange={setSearch}
              systemFilter={systemFilter}
              onSystemFilterChange={setSystemFilter}
              priorityFilter={priorityFilter}
              onPriorityFilterChange={setPriorityFilter}
              systems={systems}
              hasFilters={hasFilters}
              onClearFilters={() => {
                setSearch('');
                setSystemFilter('');
                setPriorityFilter('');
              }}
              filteredCount={filteredTasks.length}
              totalCount={tasks.length}
              onNewTask={() => setTaskEditor({ mode: 'new', status: columns[0]?.id ?? 'todo' })}
            />

            {tasks.length === 0 ? (
              <div className="empty-state">
                <h2>No tasks yet</h2>
                <p>Create your first test task.</p>
              </div>
            ) : (
              <Board
                columns={columns}
                tasks={filteredTasks}
                hasFilters={hasFilters}
                onOpenTask={(task) => setSelectedTaskId(task.id)}
                onMoveTask={moveTaskBy}
                onAddTask={(status) => setTaskEditor({ mode: 'new', status })}
                onDropTask={onDropTask}
              />
            )}
          </>
        ) : (
          <SettingsView
            columns={columns}
            systems={systems}
            tasks={tasks}
            saving={saving}
            onCreateColumn={(input) => void createColumn(input)}
            onUpdateColumn={(column, patch) => void updateColumn(column, patch)}
            onDeleteColumn={askDeleteColumn}
            onNewSystem={() => setSystemEditor({ mode: 'new' })}
            onEditSystem={(system) => setSystemEditor({ mode: 'edit', system })}
            onDeleteSystem={askDeleteSystem}
          />
        )}
      </main>

      {selectedTask && !taskEditor && (
        <TaskDetail
          task={selectedTask}
          systemName={systemName(selectedTask.systemId)}
          columns={columns}
          onClose={() => setSelectedTaskId(null)}
          onEdit={() => setTaskEditor({ mode: 'edit', task: selectedTask })}
          onDelete={() => askDeleteTask(selectedTask)}
          onAddChecklist={(text) => void addChecklistItem(selectedTask, text)}
          onToggleChecklist={(itemId, done) => void updateChecklistItem(selectedTask, itemId, { done })}
          onEditChecklist={(itemId, text) => void updateChecklistItem(selectedTask, itemId, { text })}
          onDeleteChecklist={(itemId) => void deleteChecklistItem(selectedTask, itemId)}
          notify={notify}
        />
      )}

      {taskEditor && (
        <TaskForm editor={taskEditor} systems={systems} columns={columns} onClose={() => setTaskEditor(null)} onSave={(input) => void saveTask(input)} saving={saving} />
      )}

      {systemEditor && (
        <SystemForm editor={systemEditor} onClose={() => setSystemEditor(null)} onSave={(input) => void saveSystem(input)} saving={saving} />
      )}

      {confirm && <ConfirmDialog confirm={confirm} onClose={() => setConfirm(null)} />}

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
