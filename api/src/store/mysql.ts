import mysql from "mysql2/promise";
import type { Pool, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { buildSeed } from "../data/seed";
import {
  insertColumn,
  moveColumn,
  orderColumns,
  uniqueColumnId,
  type Store,
} from "./index";
import {
  DEFAULT_COLUMNS,
  type BoardColumn,
  type ChecklistItem,
  type ChecklistItemInput,
  type ColumnInput,
  type ColumnPatch,
  type DeleteColumnResult,
  type System,
  SystemInput,
  SystemPatch,
  Task,
  TaskFilters,
  TaskInput,
  TaskPatch,
} from "../domain/types";

const CREATE_TABLES = [
  `CREATE TABLE IF NOT EXISTS board_columns (
    id VARCHAR(64) NOT NULL,
    name VARCHAR(120) NOT NULL,
    color VARCHAR(20) NOT NULL DEFAULT 'gray',
    position INT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_columns_position (position)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS systems (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    dev_url VARCHAR(2048) NOT NULL DEFAULT '',
    staging_url VARCHAR(2048) NOT NULL DEFAULT '',
    production_url VARCHAR(2048) NOT NULL DEFAULT '',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS tasks (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    title VARCHAR(500) NOT NULL,
    task_type ENUM('feature','bug','retest','release') NOT NULL DEFAULT 'feature',
    test_type ENUM('functional','exploratory','smoke','regression','api','mobile') NOT NULL DEFAULT 'functional',
    system_id INT UNSIGNED NULL,
    priority ENUM('low','medium','high','critical') NOT NULL DEFAULT 'medium',
    status VARCHAR(64) NOT NULL DEFAULT 'todo',
    description TEXT NOT NULL,
    external_link VARCHAR(2048) NOT NULL DEFAULT '',
    due_date DATE NULL,
    steps_to_reproduce TEXT NOT NULL,
    expected_result TEXT NOT NULL,
    actual_result TEXT NOT NULL,
    severity ENUM('low','medium','high','critical') NULL,
    evidence_url VARCHAR(2048) NOT NULL DEFAULT '',
    assignee_dev VARCHAR(255) NOT NULL DEFAULT '',
    environment ENUM('dev','staging','production') NULL,
    reproducibility ENUM('always','sometimes','once') NULL,
    build_version VARCHAR(255) NOT NULL DEFAULT '',
    device_info VARCHAR(255) NOT NULL DEFAULT '',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_tasks_status (status),
    KEY idx_tasks_system (system_id),
    KEY idx_tasks_priority (priority),
    KEY idx_tasks_type (task_type),
    CONSTRAINT fk_tasks_system FOREIGN KEY (system_id)
      REFERENCES systems (id) ON DELETE SET NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS checklist_items (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    task_id INT UNSIGNED NOT NULL,
    text VARCHAR(1000) NOT NULL,
    done TINYINT(1) NOT NULL DEFAULT 0,
    origin ENUM('manual','ai') NOT NULL DEFAULT 'manual',
    position INT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_checklist_task (task_id, position),
    CONSTRAINT fk_checklist_task FOREIGN KEY (task_id)
      REFERENCES tasks (id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
];

type ColumnRow = RowDataPacket & {
  id: string;
  name: string;
  color: BoardColumn["color"];
  position: number;
};

type SystemRow = RowDataPacket & {
  id: number;
  name: string;
  dev_url: string;
  staging_url: string;
  production_url: string;
  created_at: string;
  updated_at: string;
};

type TaskRow = RowDataPacket & {
  id: number;
  title: string;
  task_type: Task["taskType"];
  test_type: Task["testType"];
  system_id: number | null;
  priority: Task["priority"];
  status: Task["status"];
  description: string;
  external_link: string;
  due_date: string | null;
  steps_to_reproduce: string;
  expected_result: string;
  actual_result: string;
  severity: Task["severity"];
  evidence_url: string;
  assignee_dev: string;
  environment: Task["environment"];
  reproducibility: Task["reproducibility"];
  build_version: string;
  device_info: string;
  created_at: string;
  updated_at: string;
};

type ChecklistRow = RowDataPacket & {
  id: number;
  task_id: number;
  text: string;
  done: number;
  origin: ChecklistItem["origin"];
  position: number;
};

function toIso(value: string): string {
  return value.includes("T") ? value : `${value.replace(" ", "T")}Z`;
}

function toMysqlDateTime(iso: string): string {
  return iso.slice(0, 19).replace("T", " ");
}

function mapColumn(row: ColumnRow): BoardColumn {
  return { id: row.id, name: row.name, color: row.color, position: row.position };
}

function mapSystem(row: SystemRow): System {
  return {
    id: row.id,
    name: row.name,
    devUrl: row.dev_url,
    stagingUrl: row.staging_url,
    productionUrl: row.production_url,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

function mapChecklistItem(row: ChecklistRow): ChecklistItem {
  return {
    id: row.id,
    text: row.text,
    done: Boolean(row.done),
    origin: row.origin,
    position: row.position,
  };
}

function mapTask(row: TaskRow, checklist: ChecklistItem[]): Task {
  return {
    id: row.id,
    title: row.title,
    taskType: row.task_type,
    testType: row.test_type,
    systemId: row.system_id,
    priority: row.priority,
    status: row.status,
    description: row.description,
    externalLink: row.external_link,
    dueDate: row.due_date ? String(row.due_date).slice(0, 10) : null,
    stepsToReproduce: row.steps_to_reproduce,
    expectedResult: row.expected_result,
    actualResult: row.actual_result,
    severity: row.severity,
    evidenceUrl: row.evidence_url,
    assigneeDev: row.assignee_dev,
    environment: row.environment ?? null,
    reproducibility: row.reproducibility ?? null,
    buildVersion: row.build_version ?? "",
    deviceInfo: row.device_info ?? "",
    checklist,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

const TASK_COLUMNS: Record<keyof TaskPatch, string> = {
  title: "title",
  taskType: "task_type",
  testType: "test_type",
  systemId: "system_id",
  priority: "priority",
  status: "status",
  description: "description",
  externalLink: "external_link",
  dueDate: "due_date",
  stepsToReproduce: "steps_to_reproduce",
  expectedResult: "expected_result",
  actualResult: "actual_result",
  severity: "severity",
  evidenceUrl: "evidence_url",
  assigneeDev: "assignee_dev",
  environment: "environment",
  reproducibility: "reproducibility",
  buildVersion: "build_version",
  deviceInfo: "device_info",
};

export class MysqlStore implements Store {
  readonly kind = "mysql" as const;
  private pool: Pool;

  constructor(env: NodeJS.ProcessEnv = process.env) {
    this.pool = mysql.createPool({
      host: env.DB_HOST,
      port: Number(env.DB_PORT ?? 3306),
      user: env.DB_USER ?? "bug_eraser",
      password: env.DB_PASSWORD ?? "",
      database: env.DB_NAME ?? "bug_eraser",
      waitForConnections: true,
      connectionLimit: 10,
      timezone: "Z",
      dateStrings: true,
    });
  }

  async init(): Promise<void> {
    const attempts = 15;
    for (let attempt = 1; ; attempt++) {
      try {
        for (const statement of CREATE_TABLES) {
          await this.pool.query(statement);
        }
        break;
      } catch (error) {
        if (attempt >= attempts) throw error;
        console.log(
          `Waiting for MySQL (attempt ${attempt}/${attempts})...`,
        );
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    }
    await this.migrateTaskStatus();
    await this.migrateTaskBugFields();
    await this.seedColumnsIfEmpty();
    await this.seedIfEmpty();
  }

  private async migrateTaskStatus(): Promise<void> {
    const [rows] = await this.pool.query<RowDataPacket[]>(
      `SELECT DATA_TYPE AS dataType
         FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'tasks'
          AND COLUMN_NAME = 'status'`,
    );
    if (rows[0]?.dataType === "enum") {
      await this.pool.query(
        "ALTER TABLE tasks MODIFY status VARCHAR(64) NOT NULL DEFAULT 'todo'",
      );
    }
  }

  private async migrateTaskBugFields(): Promise<void> {
    const [rows] = await this.pool.query<RowDataPacket[]>(
      `SELECT COLUMN_NAME AS columnName
         FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'tasks'`,
    );
    const existing = new Set(rows.map((row) => String(row.columnName)));
    const additions: Record<string, string> = {
      environment: "ENUM('dev','staging','production') NULL",
      reproducibility: "ENUM('always','sometimes','once') NULL",
      build_version: "VARCHAR(255) NOT NULL DEFAULT ''",
      device_info: "VARCHAR(255) NOT NULL DEFAULT ''",
    };
    for (const [column, definition] of Object.entries(additions)) {
      if (!existing.has(column)) {
        await this.pool.query(
          `ALTER TABLE tasks ADD COLUMN ${column} ${definition}`,
        );
      }
    }
  }

  private async seedColumnsIfEmpty(): Promise<void> {
    const [rows] = await this.pool.query<RowDataPacket[]>(
      "SELECT COUNT(*) AS total FROM board_columns",
    );
    if (Number(rows[0].total) > 0) return;
    for (const column of DEFAULT_COLUMNS) {
      await this.pool.query(
        "INSERT INTO board_columns (id, name, color, position) VALUES (?, ?, ?, ?)",
        [column.id, column.name, column.color, column.position],
      );
    }
  }

  private async seedIfEmpty(): Promise<void> {
    const [rows] = await this.pool.query<RowDataPacket[]>(
      "SELECT COUNT(*) AS total FROM systems",
    );
    if (Number(rows[0].total) > 0) return;

    const seed = buildSeed();
    const connection = await this.pool.getConnection();
    try {
      await connection.beginTransaction();
      for (const system of seed.systems) {
        await connection.query(
          `INSERT INTO systems
             (id, name, dev_url, staging_url, production_url, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            system.id,
            system.name,
            system.devUrl,
            system.stagingUrl,
            system.productionUrl,
            toMysqlDateTime(system.createdAt),
            toMysqlDateTime(system.updatedAt),
          ],
        );
      }
      for (const task of seed.tasks) {
        await connection.query(
          `INSERT INTO tasks
             (id, title, task_type, test_type, system_id, priority, status,
              description, external_link, due_date, steps_to_reproduce,
              expected_result, actual_result, severity, evidence_url,
              assignee_dev, environment, reproducibility, build_version,
              device_info, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            task.id,
            task.title,
            task.taskType,
            task.testType,
            task.systemId,
            task.priority,
            task.status,
            task.description,
            task.externalLink,
            task.dueDate,
            task.stepsToReproduce,
            task.expectedResult,
            task.actualResult,
            task.severity,
            task.evidenceUrl,
            task.assigneeDev,
            task.environment,
            task.reproducibility,
            task.buildVersion,
            task.deviceInfo,
            toMysqlDateTime(task.createdAt),
            toMysqlDateTime(task.updatedAt),
          ],
        );
        for (const item of task.checklist) {
          await connection.query(
            `INSERT INTO checklist_items
               (id, task_id, text, done, origin, position)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [item.id, task.id, item.text, item.done ? 1 : 0, item.origin, item.position],
          );
        }
      }
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async close(): Promise<void> {
    await this.pool.end();
  }

  async listColumns(): Promise<BoardColumn[]> {
    const [rows] = await this.pool.query<ColumnRow[]>(
      "SELECT * FROM board_columns ORDER BY position, id",
    );
    return orderColumns(rows.map(mapColumn));
  }

  async getColumn(id: string): Promise<BoardColumn | null> {
    const [rows] = await this.pool.query<ColumnRow[]>(
      "SELECT * FROM board_columns WHERE id = ?",
      [id],
    );
    return rows[0] ? mapColumn(rows[0]) : null;
  }

  private async persistColumnOrder(columns: BoardColumn[]): Promise<void> {
    const connection = await this.pool.getConnection();
    try {
      await connection.beginTransaction();
      for (const column of orderColumns(columns)) {
        await connection.query(
          "UPDATE board_columns SET position = ? WHERE id = ?",
          [column.position, column.id],
        );
      }
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async createColumn(input: ColumnInput): Promise<BoardColumn> {
    const existing = await this.listColumns();
    const id = uniqueColumnId(
      input.name,
      new Set(existing.map((column) => column.id)),
    );
    const column: BoardColumn = {
      id,
      name: input.name,
      color: input.color ?? "gray",
      position: input.position ?? existing.length,
    };
    await this.pool.query(
      "INSERT INTO board_columns (id, name, color, position) VALUES (?, ?, ?, ?)",
      [column.id, column.name, column.color, column.position],
    );
    await this.persistColumnOrder(
      insertColumn(existing, column, input.position),
    );
    return (await this.getColumn(id)) as BoardColumn;
  }

  async updateColumn(
    id: string,
    patch: ColumnPatch,
  ): Promise<BoardColumn | null> {
    const existing = await this.getColumn(id);
    if (!existing) return null;
    const assignments: string[] = [];
    const params: unknown[] = [];
    if (patch.name !== undefined) {
      assignments.push("name = ?");
      params.push(patch.name);
    }
    if (patch.color !== undefined) {
      assignments.push("color = ?");
      params.push(patch.color);
    }
    if (assignments.length > 0) {
      await this.pool.query(
        `UPDATE board_columns SET ${assignments.join(", ")} WHERE id = ?`,
        [...params, id],
      );
    }
    if (patch.position !== undefined) {
      await this.persistColumnOrder(
        moveColumn(await this.listColumns(), id, patch.position),
      );
    }
    return this.getColumn(id);
  }

  async deleteColumn(id: string): Promise<DeleteColumnResult> {
    const columns = await this.listColumns();
    if (!columns.some((column) => column.id === id)) {
      return { deleted: false, movedTasks: 0, movedTo: null };
    }
    const remaining = columns.filter((column) => column.id !== id);
    const movedTo = remaining[0]?.id ?? null;
    const connection = await this.pool.getConnection();
    try {
      await connection.beginTransaction();
      let movedTasks = 0;
      if (movedTo) {
        const [result] = await connection.query<ResultSetHeader>(
          "UPDATE tasks SET status = ? WHERE status = ?",
          [movedTo, id],
        );
        movedTasks = result.affectedRows;
      }
      await connection.query("DELETE FROM board_columns WHERE id = ?", [id]);
      for (const column of orderColumns(remaining)) {
        await connection.query(
          "UPDATE board_columns SET position = ? WHERE id = ?",
          [column.position, column.id],
        );
      }
      await connection.commit();
      return { deleted: true, movedTasks, movedTo };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async listSystems(): Promise<System[]> {
    const [rows] = await this.pool.query<SystemRow[]>(
      "SELECT * FROM systems ORDER BY id",
    );
    return rows.map(mapSystem);
  }

  async getSystem(id: number): Promise<System | null> {
    const [rows] = await this.pool.query<SystemRow[]>(
      "SELECT * FROM systems WHERE id = ?",
      [id],
    );
    return rows[0] ? mapSystem(rows[0]) : null;
  }

  async createSystem(input: SystemInput): Promise<System> {
    const [result] = await this.pool.query<ResultSetHeader>(
      `INSERT INTO systems (name, dev_url, staging_url, production_url)
       VALUES (?, ?, ?, ?)`,
      [
        input.name,
        input.devUrl ?? "",
        input.stagingUrl ?? "",
        input.productionUrl ?? "",
      ],
    );
    return (await this.getSystem(result.insertId)) as System;
  }

  async updateSystem(
    id: number,
    patch: SystemPatch,
  ): Promise<System | null> {
    const columns: Record<keyof SystemPatch, string> = {
      name: "name",
      devUrl: "dev_url",
      stagingUrl: "staging_url",
      productionUrl: "production_url",
    };
    const entries = Object.entries(patch).filter(
      ([, value]) => value !== undefined,
    );
    if (entries.length > 0) {
      const assignments = entries
        .map(([key]) => `${columns[key as keyof SystemPatch]} = ?`)
        .join(", ");
      await this.pool.query(`UPDATE systems SET ${assignments} WHERE id = ?`, [
        ...entries.map(([, value]) => value),
        id,
      ]);
    }
    return this.getSystem(id);
  }

  async deleteSystem(id: number): Promise<boolean> {
    const [result] = await this.pool.query<ResultSetHeader>(
      "DELETE FROM systems WHERE id = ?",
      [id],
    );
    return result.affectedRows > 0;
  }

  private async attachChecklists(rows: TaskRow[]): Promise<Task[]> {
    if (rows.length === 0) return [];
    const ids = rows.map((row) => row.id);
    const [items] = await this.pool.query<ChecklistRow[]>(
      `SELECT * FROM checklist_items
        WHERE task_id IN (${ids.map(() => "?").join(", ")})
        ORDER BY position, id`,
      ids,
    );
    const byTask = new Map<number, ChecklistItem[]>();
    for (const item of items) {
      const list = byTask.get(item.task_id) ?? [];
      list.push(mapChecklistItem(item));
      byTask.set(item.task_id, list);
    }
    return rows.map((row) => mapTask(row, byTask.get(row.id) ?? []));
  }

  async listTasks(filters: TaskFilters): Promise<Task[]> {
    const where: string[] = [];
    const params: unknown[] = [];
    if (filters.status) {
      where.push("status = ?");
      params.push(filters.status);
    }
    if (filters.priority) {
      where.push("priority = ?");
      params.push(filters.priority);
    }
    if (filters.taskType) {
      where.push("task_type = ?");
      params.push(filters.taskType);
    }
    if (filters.systemId !== undefined) {
      where.push("system_id = ?");
      params.push(filters.systemId);
    }
    if (filters.q) {
      const like = `%${filters.q.replace(/[\\%_]/g, "\\$&")}%`;
      where.push(
        "(title LIKE ? OR description LIKE ? OR assignee_dev LIKE ? OR steps_to_reproduce LIKE ?)",
      );
      params.push(like, like, like, like);
    }
    const sql = `SELECT * FROM tasks${
      where.length ? ` WHERE ${where.join(" AND ")}` : ""
    } ORDER BY id`;
    const [rows] = await this.pool.query<TaskRow[]>(sql, params);
    return this.attachChecklists(rows);
  }

  async getTask(id: number): Promise<Task | null> {
    const [rows] = await this.pool.query<TaskRow[]>(
      "SELECT * FROM tasks WHERE id = ?",
      [id],
    );
    if (!rows[0]) return null;
    const [task] = await this.attachChecklists(rows);
    return task;
  }

  async createTask(input: TaskInput): Promise<Task> {
    const connection = await this.pool.getConnection();
    try {
      await connection.beginTransaction();
      const [result] = await connection.query<ResultSetHeader>(
        `INSERT INTO tasks
           (title, task_type, test_type, system_id, priority, status,
            description, external_link, due_date, steps_to_reproduce,
            expected_result, actual_result, severity, evidence_url, assignee_dev,
            environment, reproducibility, build_version, device_info)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          input.title,
          input.taskType ?? "feature",
          input.testType ?? "functional",
          input.systemId ?? null,
          input.priority ?? "medium",
          input.status ??
            (await this.listColumns())[0]?.id ??
            "todo",
          input.description ?? "",
          input.externalLink ?? "",
          input.dueDate ?? null,
          input.stepsToReproduce ?? "",
          input.expectedResult ?? "",
          input.actualResult ?? "",
          input.severity ?? null,
          input.evidenceUrl ?? "",
          input.assigneeDev ?? "",
          input.environment ?? null,
          input.reproducibility ?? null,
          input.buildVersion ?? "",
          input.deviceInfo ?? "",
        ],
      );
      const taskId = result.insertId;
      const checklist = input.checklist ?? [];
      for (const [index, item] of checklist.entries()) {
        await connection.query(
          `INSERT INTO checklist_items (task_id, text, done, origin, position)
           VALUES (?, ?, ?, ?, ?)`,
          [taskId, item.text, item.done ? 1 : 0, item.origin ?? "manual", index],
        );
      }
      await connection.commit();
      return (await this.getTask(taskId)) as Task;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async updateTask(id: number, patch: TaskPatch): Promise<Task | null> {
    const entries = Object.entries(patch).filter(
      ([, value]) => value !== undefined,
    );
    if (entries.length > 0) {
      const assignments = entries
        .map(([key]) => `${TASK_COLUMNS[key as keyof TaskPatch]} = ?`)
        .join(", ");
      await this.pool.query(`UPDATE tasks SET ${assignments} WHERE id = ?`, [
        ...entries.map(([, value]) => value),
        id,
      ]);
    }
    return this.getTask(id);
  }

  async deleteTask(id: number): Promise<boolean> {
    const [result] = await this.pool.query<ResultSetHeader>(
      "DELETE FROM tasks WHERE id = ?",
      [id],
    );
    return result.affectedRows > 0;
  }

  async addChecklistItem(
    taskId: number,
    input: ChecklistItemInput,
  ): Promise<ChecklistItem | null> {
    const task = await this.getTask(taskId);
    if (!task) return null;
    const [rows] = await this.pool.query<RowDataPacket[]>(
      "SELECT COALESCE(MAX(position), -1) + 1 AS next_position FROM checklist_items WHERE task_id = ?",
      [taskId],
    );
    const position = Number(rows[0].next_position);
    const [result] = await this.pool.query<ResultSetHeader>(
      `INSERT INTO checklist_items (task_id, text, done, origin, position)
       VALUES (?, ?, ?, ?, ?)`,
      [taskId, input.text, input.done ? 1 : 0, input.origin ?? "manual", position],
    );
    await this.pool.query("UPDATE tasks SET updated_at = NOW() WHERE id = ?", [
      taskId,
    ]);
    const [items] = await this.pool.query<ChecklistRow[]>(
      "SELECT * FROM checklist_items WHERE id = ?",
      [result.insertId],
    );
    return mapChecklistItem(items[0]);
  }

  async updateChecklistItem(
    taskId: number,
    itemId: number,
    patch: { text?: string; done?: boolean },
  ): Promise<ChecklistItem | null> {
    const assignments: string[] = [];
    const params: unknown[] = [];
    if (patch.text !== undefined) {
      assignments.push("text = ?");
      params.push(patch.text);
    }
    if (patch.done !== undefined) {
      assignments.push("done = ?");
      params.push(patch.done ? 1 : 0);
    }
    if (assignments.length > 0) {
      await this.pool.query(
        `UPDATE checklist_items SET ${assignments.join(", ")}
          WHERE id = ? AND task_id = ?`,
        [...params, itemId, taskId],
      );
      await this.pool.query(
        "UPDATE tasks SET updated_at = NOW() WHERE id = ?",
        [taskId],
      );
    }
    const [items] = await this.pool.query<ChecklistRow[]>(
      "SELECT * FROM checklist_items WHERE id = ? AND task_id = ?",
      [itemId, taskId],
    );
    return items[0] ? mapChecklistItem(items[0]) : null;
  }

  async deleteChecklistItem(
    taskId: number,
    itemId: number,
  ): Promise<boolean> {
    const [result] = await this.pool.query<ResultSetHeader>(
      "DELETE FROM checklist_items WHERE id = ? AND task_id = ?",
      [itemId, taskId],
    );
    if (result.affectedRows === 0) return false;
    await this.pool.query("UPDATE tasks SET updated_at = NOW() WHERE id = ?", [
      taskId,
    ]);
    return true;
  }
}
