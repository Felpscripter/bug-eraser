import {
  CHECKLIST_ORIGINS,
  COLUMN_COLORS,
  ENVIRONMENTS,
  PRIORITIES,
  REPRODUCIBILITIES,
  SEVERITIES,
  TASK_TYPES,
  TEST_TYPES,
  type ChecklistItemInput,
  type ColumnInput,
  type ColumnPatch,
  type SystemInput,
  type SystemPatch,
  type TaskFilters,
  type TaskInput,
  type TaskPatch,
} from "./types";

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: Record<string, string>,
  ) {
    super(message);
  }
}

export function validationError(
  message: string,
  details?: Record<string, string>,
): HttpError {
  return new HttpError(400, "validation_error", message, details);
}

export function notFound(resource: string): HttpError {
  return new HttpError(404, "not_found", `${resource} not found`);
}

type Body = Record<string, unknown>;

function asBody(value: unknown): Body {
  if (value === undefined || value === null) return {};
  if (typeof value !== "object" || Array.isArray(value)) {
    throw validationError("Request body must be a JSON object");
  }
  return value as Body;
}

function requiredString(body: Body, field: string): string {
  const value = body[field];
  if (typeof value !== "string" || value.trim() === "") {
    throw validationError(`${field} is required`, {
      [field]: "must be a non-empty string",
    });
  }
  return value.trim();
}

function optionalString(
  body: Body,
  field: string,
  target: Record<string, unknown>,
): void {
  if (body[field] === undefined) return;
  if (typeof body[field] !== "string") {
    throw validationError(`${field} must be a string`, {
      [field]: "must be a string",
    });
  }
  target[field] = body[field];
}

function optionalShortString(
  body: Body,
  field: string,
  maxLength: number,
  target: Record<string, unknown>,
): void {
  if (body[field] === undefined) return;
  if (typeof body[field] !== "string" || body[field].length > maxLength) {
    throw validationError(
      `${field} must be a string of at most ${maxLength} characters`,
      { [field]: `must be at most ${maxLength} characters` },
    );
  }
  target[field] = body[field];
}

function optionalEnum<T extends readonly string[]>(
  body: Body,
  field: string,
  allowed: T,
  target: Record<string, unknown>,
  nullable = false,
): void {
  const value = body[field];
  if (value === undefined) return;
  if (value === null && nullable) {
    target[field] = null;
    return;
  }
  if (typeof value !== "string" || !allowed.includes(value)) {
    throw validationError(
      `${field} must be one of: ${allowed.join(", ")}${nullable ? ", or null" : ""}`,
      { [field]: `must be one of: ${allowed.join(", ")}` },
    );
  }
  target[field] = value;
}

function optionalSystemId(body: Body, target: Record<string, unknown>): void {
  const value = body.systemId;
  if (value === undefined) return;
  if (value === null) {
    target.systemId = null;
    return;
  }
  if (typeof value !== "number" || !Number.isInteger(value) || value <= 0) {
    throw validationError("systemId must be a positive integer or null", {
      systemId: "must be a positive integer or null",
    });
  }
  target.systemId = value;
}

function optionalDueDate(body: Body, target: Record<string, unknown>): void {
  const value = body.dueDate;
  if (value === undefined) return;
  if (value === null) {
    target.dueDate = null;
    return;
  }
  const match =
    typeof value === "string"
      ? value.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ].*)?$/)
      : null;
  if (!match) {
    throw validationError("dueDate must be a date (YYYY-MM-DD) or null", {
      dueDate: "must be YYYY-MM-DD or null",
    });
  }
  const [, year, month, day] = match;
  const date = new Date(Date.UTC(+year, +month - 1, +day));
  if (
    date.getUTCFullYear() !== +year ||
    date.getUTCMonth() !== +month - 1 ||
    date.getUTCDate() !== +day
  ) {
    throw validationError("dueDate is not a valid calendar date", {
      dueDate: "must be a valid calendar date",
    });
  }
  target.dueDate = `${year}-${month}-${day}`;
}

export function parseId(
  raw: string | string[] | undefined,
  resource: string,
): number {
  const id = typeof raw === "string" ? Number(raw) : NaN;
  if (!Number.isInteger(id) || id <= 0) throw notFound(resource);
  return id;
}

export function parseSystemInput(value: unknown): SystemInput {
  const body = asBody(value);
  const input: Record<string, unknown> = { name: requiredString(body, "name") };
  for (const field of ["devUrl", "stagingUrl", "productionUrl"]) {
    optionalString(body, field, input);
  }
  return input as unknown as SystemInput;
}

export function parseSystemPatch(value: unknown): SystemPatch {
  const body = asBody(value);
  const patch: Record<string, unknown> = {};
  if (body.name !== undefined) patch.name = requiredString(body, "name");
  for (const field of ["devUrl", "stagingUrl", "productionUrl"]) {
    optionalString(body, field, patch);
  }
  return patch as SystemPatch;
}

export const COLUMN_ID_PATTERN = /^[a-z0-9][a-z0-9_-]{0,63}$/;

function optionalStatus(body: Body, target: Record<string, unknown>): void {
  const value = body.status;
  if (value === undefined) return;
  if (typeof value !== "string" || !COLUMN_ID_PATTERN.test(value)) {
    throw validationError("status must be a column id", {
      status: "must be a column id",
    });
  }
  target.status = value;
}

function parseTaskFields(body: Body, target: Record<string, unknown>): void {
  optionalEnum(body, "taskType", TASK_TYPES, target);
  optionalEnum(body, "testType", TEST_TYPES, target);
  optionalEnum(body, "priority", PRIORITIES, target);
  optionalStatus(body, target);
  optionalEnum(body, "severity", SEVERITIES, target, true);
  optionalEnum(body, "environment", ENVIRONMENTS, target, true);
  optionalEnum(body, "reproducibility", REPRODUCIBILITIES, target, true);
  optionalShortString(body, "buildVersion", 255, target);
  optionalShortString(body, "deviceInfo", 255, target);
  optionalSystemId(body, target);
  optionalDueDate(body, target);
  for (const field of [
    "description",
    "externalLink",
    "stepsToReproduce",
    "expectedResult",
    "actualResult",
    "evidenceUrl",
    "assigneeDev",
  ]) {
    optionalString(body, field, target);
  }
}

export function parseChecklistItemInput(value: unknown): ChecklistItemInput {
  const body = asBody(value);
  const input: Record<string, unknown> = {
    text: requiredString(body, "text"),
  };
  if (body.done !== undefined) {
    if (typeof body.done !== "boolean") {
      throw validationError("done must be a boolean", {
        done: "must be a boolean",
      });
    }
    input.done = body.done;
  }
  optionalEnum(body, "origin", CHECKLIST_ORIGINS, input);
  return input as unknown as ChecklistItemInput;
}

export function parseTaskInput(value: unknown): TaskInput {
  const body = asBody(value);
  const input: Record<string, unknown> = {
    title: requiredString(body, "title"),
  };
  parseTaskFields(body, input);
  if (body.checklist !== undefined) {
    if (!Array.isArray(body.checklist)) {
      throw validationError("checklist must be an array", {
        checklist: "must be an array",
      });
    }
    input.checklist = body.checklist.map(parseChecklistItemInput);
  }
  return input as unknown as TaskInput;
}

export function parseTaskPatch(value: unknown): TaskPatch {
  const body = asBody(value);
  const patch: Record<string, unknown> = {};
  if (body.title !== undefined) patch.title = requiredString(body, "title");
  parseTaskFields(body, patch);
  return patch as TaskPatch;
}

export function parseChecklistPatch(value: unknown): {
  text?: string;
  done?: boolean;
} {
  const body = asBody(value);
  const patch: { text?: string; done?: boolean } = {};
  if (body.text !== undefined) patch.text = requiredString(body, "text");
  if (body.done !== undefined) {
    if (typeof body.done !== "boolean") {
      throw validationError("done must be a boolean", {
        done: "must be a boolean",
      });
    }
    patch.done = body.done;
  }
  if (patch.text === undefined && patch.done === undefined) {
    throw validationError("Provide text and/or done to update");
  }
  return patch;
}

function queryEnum<T extends readonly string[]>(
  query: Record<string, unknown>,
  field: string,
  allowed: T,
  target: Record<string, unknown>,
): void {
  const value = query[field];
  if (value === undefined || value === "") return;
  if (typeof value !== "string" || !allowed.includes(value)) {
    throw validationError(
      `${field} must be one of: ${allowed.join(", ")}`,
      { [field]: `must be one of: ${allowed.join(", ")}` },
    );
  }
  target[field] = value;
}

export function parseTaskFilters(
  query: Record<string, unknown>,
): TaskFilters {
  const filters: Record<string, unknown> = {};
  if (typeof query.q === "string" && query.q.trim() !== "") {
    filters.q = query.q.trim();
  }
  if (query.status !== undefined && query.status !== "") {
    if (typeof query.status !== "string" || !COLUMN_ID_PATTERN.test(query.status)) {
      throw validationError("status must be a column id", {
        status: "must be a column id",
      });
    }
    filters.status = query.status;
  }
  queryEnum(query, "priority", PRIORITIES, filters);
  queryEnum(query, "taskType", TASK_TYPES, filters);
  if (query.systemId !== undefined && query.systemId !== "") {
    const systemId = Number(query.systemId);
    if (!Number.isInteger(systemId) || systemId <= 0) {
      throw validationError("systemId must be a positive integer", {
        systemId: "must be a positive integer",
      });
    }
    filters.systemId = systemId;
  }
  return filters as TaskFilters;
}

function parseColumnFields(body: Body, target: Record<string, unknown>): void {
  if (body.name !== undefined) {
    const name = requiredString(body, "name");
    if (name.length > 60) {
      throw validationError("name must be at most 60 characters", {
        name: "must be at most 60 characters",
      });
    }
    target.name = name;
  }
  optionalEnum(body, "color", COLUMN_COLORS, target);
  if (body.position !== undefined) {
    if (
      typeof body.position !== "number" ||
      !Number.isInteger(body.position) ||
      body.position < 0 ||
      body.position > 1000
    ) {
      throw validationError("position must be an integer >= 0", {
        position: "must be an integer >= 0",
      });
    }
    target.position = body.position;
  }
}

export function parseColumnInput(value: unknown): ColumnInput {
  const body = asBody(value);
  const input: Record<string, unknown> = {};
  parseColumnFields(body, input);
  if (input.name === undefined) {
    throw validationError("name is required", {
      name: "must be a non-empty string",
    });
  }
  return input as unknown as ColumnInput;
}

export function parseColumnPatch(value: unknown): ColumnPatch {
  const body = asBody(value);
  const patch: Record<string, unknown> = {};
  parseColumnFields(body, patch);
  if (Object.keys(patch).length === 0) {
    throw validationError("Provide name, color and/or position to update");
  }
  return patch as ColumnPatch;
}

export function parseColumnId(
  raw: string | string[] | undefined,
): string {
  if (typeof raw !== "string" || !COLUMN_ID_PATTERN.test(raw)) {
    throw notFound("Column");
  }
  return raw;
}
