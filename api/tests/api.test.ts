import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import { createApp } from "../src/app";
import { shouldUseMemory } from "../src/store";
import { MemoryStore } from "../src/store/memory";

let baseUrl: string;
let server: ReturnType<ReturnType<typeof createApp>["listen"]>;

async function request(
  method: string,
  path: string,
  body?: unknown,
): Promise<{ status: number; json: any }> {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, json: text ? JSON.parse(text) : null };
}

before(async () => {
  const store = new MemoryStore();
  await store.init();
  server = createApp(store).listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(async () => {
  await new Promise<void>((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
});

describe("store selection", () => {
  it("uses memory without DB_HOST or in tests, MySQL otherwise", () => {
    assert.equal(shouldUseMemory({}), true);
    assert.equal(
      shouldUseMemory({ DB_HOST: "db", NODE_ENV: "test" }),
      true,
    );
    assert.equal(
      shouldUseMemory({ DB_HOST: "db", NODE_ENV: "production" }),
      false,
    );
  });
});

describe("Bug Eraser API (in-memory store)", () => {
  let createdTaskId: number;
  let checklistItemId: number;

  it("GET /health reports ok and the memory store", async () => {
    const { status, json } = await request("GET", "/health");
    assert.equal(status, 200);
    assert.equal(json.status, "ok");
    assert.equal(json.store, "memory");
  });

  it("serves the seeded board across the four columns", async () => {
    const { status, json } = await request("GET", "/tasks");
    assert.equal(status, 200);
    assert.equal(json.length, 8);
    const statuses = new Set(json.map((task: any) => task.status));
    assert.deepEqual(
      [...statuses].sort(),
      ["done", "in_progress", "in_review", "todo"],
    );

    const reference = json.find(
      (task: any) => task.title === "Add filter to the listing screen",
    );
    assert.ok(reference);
    assert.equal(reference.status, "in_progress");
    assert.equal(reference.checklist.length, 8);
    assert.ok(reference.checklist.some((item: any) => item.done));
    assert.ok(reference.checklist.some((item: any) => !item.done));
  });

  it("filters tasks by status, system, priority, type and search", async () => {
    const byStatus = await request("GET", "/tasks?status=in_progress");
    assert.ok(byStatus.json.every((task: any) => task.status === "in_progress"));

    const bugs = await request("GET", "/tasks?taskType=bug&priority=high");
    assert.equal(bugs.json.length, 1);
    assert.equal(bugs.json[0].severity, "high");
    assert.ok(bugs.json[0].stepsToReproduce.length > 0);
    assert.ok(bugs.json[0].evidenceUrl.length > 0);
    assert.ok(bugs.json[0].assigneeDev.length > 0);

    const search = await request("GET", "/tasks?q=coupon");
    assert.equal(search.json.length, 1);

    const invalid = await request("GET", "/tasks?status=doing");
    assert.equal(invalid.status, 400);
    assert.equal(invalid.json.error.code, "validation_error");
  });

  it("creates a task with defaults and a nested checklist", async () => {
    const { status, json } = await request("POST", "/tasks", {
      title: "Verify the new export button",
      systemId: 3,
      checklist: [{ text: "Button is visible", done: true }, { text: "File downloads" }],
    });
    assert.equal(status, 201);
    assert.equal(json.status, "todo");
    assert.equal(json.taskType, "feature");
    assert.equal(json.priority, "medium");
    assert.equal(json.checklist.length, 2);
    assert.equal(json.checklist[0].done, true);
    createdTaskId = json.id;
  });

  it("rejects a missing title and an invalid enum", async () => {
    const missing = await request("POST", "/tasks", { taskType: "bug" });
    assert.equal(missing.status, 400);
    assert.equal(missing.json.error.code, "validation_error");

    const invalidEnum = await request("POST", "/tasks", {
      title: "Bad enum",
      status: "doing",
    });
    assert.equal(invalidEnum.status, 400);
    assert.match(invalidEnum.json.error.message, /status doing does not exist/);

    const unknownSystem = await request("POST", "/tasks", {
      title: "Ghost system",
      systemId: 9999,
    });
    assert.equal(unknownSystem.status, 400);
  });

  it("moves a task between columns via PATCH status", async () => {
    const { status, json } = await request("PATCH", `/tasks/${createdTaskId}`, {
      status: "in_progress",
    });
    assert.equal(status, 200);
    assert.equal(json.status, "in_progress");

    const invalid = await request("PATCH", `/tasks/${createdTaskId}`, {
      priority: "urgent",
    });
    assert.equal(invalid.status, 400);
  });

  it("adds, toggles and deletes checklist items", async () => {
    const added = await request("POST", `/tasks/${createdTaskId}/checklist`, {
      text: "Check the empty export case",
      origin: "ai",
    });
    assert.equal(added.status, 201);
    assert.equal(added.json.done, false);
    assert.equal(added.json.origin, "ai");
    assert.equal(added.json.position, 2);
    checklistItemId = added.json.id;

    const toggled = await request(
      "PATCH",
      `/tasks/${createdTaskId}/checklist/${checklistItemId}`,
      { done: true },
    );
    assert.equal(toggled.status, 200);
    assert.equal(toggled.json.done, true);

    const renamed = await request(
      "PATCH",
      `/tasks/${createdTaskId}/checklist/${checklistItemId}`,
      { text: "Check the empty export message" },
    );
    assert.equal(renamed.json.text, "Check the empty export message");

    const removed = await request(
      "DELETE",
      `/tasks/${createdTaskId}/checklist/${checklistItemId}`,
    );
    assert.equal(removed.status, 204);

    const task = await request("GET", `/tasks/${createdTaskId}`);
    assert.equal(task.json.checklist.length, 2);
  });

  it("does full CRUD on systems and unlinks tasks on delete", async () => {
    const created = await request("POST", "/systems", {
      name: "Payments API",
      stagingUrl: "https://staging.payments.example.com",
    });
    assert.equal(created.status, 201);
    assert.equal(created.json.devUrl, "");

    const updated = await request("PATCH", `/systems/${created.json.id}`, {
      productionUrl: "https://payments.example.com",
    });
    assert.equal(updated.json.productionUrl, "https://payments.example.com");

    const task = await request("POST", "/tasks", {
      title: "Temporary task",
      systemId: created.json.id,
    });
    const removed = await request("DELETE", `/systems/${created.json.id}`);
    assert.equal(removed.status, 204);

    const orphan = await request("GET", `/tasks/${task.json.id}`);
    assert.equal(orphan.json.systemId, null);
    await request("DELETE", `/tasks/${task.json.id}`);
  });

  it("returns a consistent 404 for missing resources and routes", async () => {
    for (const path of ["/tasks/9999", "/systems/9999", "/nope"]) {
      const { status, json } = await request("GET", path);
      assert.equal(status, 404, path);
      assert.equal(json.error.code, "not_found");
    }
    const missingItem = await request(
      "PATCH",
      `/tasks/${createdTaskId}/checklist/9999`,
      { done: true },
    );
    assert.equal(missingItem.status, 404);
  });

  it("lists the default columns in board order", async () => {
    const { status, json } = await request("GET", "/columns");
    assert.equal(status, 200);
    assert.deepEqual(
      json.map((column: any) => [column.id, column.name, column.position]),
      [
        ["todo", "To do", 0],
        ["in_progress", "In progress", 1],
        ["in_review", "In review", 2],
        ["done", "Done", 3],
      ],
    );
  });

  it("creates, renames and reorders a custom column", async () => {
    const created = await request("POST", "/columns", {
      name: "Blocked",
      color: "red",
    });
    assert.equal(created.status, 201);
    assert.equal(created.json.id, "blocked");
    assert.equal(created.json.position, 4);

    const duplicate = await request("POST", "/columns", { name: "Blocked" });
    assert.equal(duplicate.status, 201);
    assert.equal(duplicate.json.id, "blocked_2");
    await request("DELETE", "/columns/blocked_2");

    const renamed = await request("PATCH", "/columns/blocked", {
      name: "Waiting on dev",
      color: "orange",
    });
    assert.equal(renamed.status, 200);
    assert.equal(renamed.json.id, "blocked");
    assert.equal(renamed.json.name, "Waiting on dev");

    const moved = await request("PATCH", "/columns/blocked", { position: 1 });
    assert.equal(moved.json.position, 1);
    const columns = await request("GET", "/columns");
    assert.deepEqual(
      columns.json.map((column: any) => column.id),
      ["todo", "blocked", "in_progress", "in_review", "done"],
    );
    assert.deepEqual(
      columns.json.map((column: any) => column.position),
      [0, 1, 2, 3, 4],
    );

    const invalidColor = await request("POST", "/columns", {
      name: "Neon",
      color: "neon",
    });
    assert.equal(invalidColor.status, 400);
    const missingName = await request("POST", "/columns", { color: "blue" });
    assert.equal(missingName.status, 400);
  });

  it("creates a task in a custom column and moves its tasks on delete", async () => {
    const task = await request("POST", "/tasks", {
      title: "Waiting for the API contract",
      status: "blocked",
    });
    assert.equal(task.status, 201);
    assert.equal(task.json.status, "blocked");

    const filtered = await request("GET", "/tasks?status=blocked");
    assert.equal(filtered.status, 200);
    assert.ok(filtered.json.some((entry: any) => entry.id === task.json.id));

    const removed = await request("DELETE", "/columns/blocked");
    assert.equal(removed.status, 200);
    assert.equal(removed.json.deleted, true);
    assert.equal(removed.json.movedTo, "todo");
    assert.ok(removed.json.movedTasks >= 1);

    const movedTask = await request("GET", `/tasks/${task.json.id}`);
    assert.equal(movedTask.json.status, "todo");
    await request("DELETE", `/tasks/${task.json.id}`);

    const gone = await request("GET", "/columns/blocked");
    assert.equal(gone.status, 404);
  });

  it("creates and edits a bug with the bug report fields", async () => {
    const created = await request("POST", "/tasks", {
      title: "Crash on save",
      taskType: "bug",
      severity: "critical",
      environment: "staging",
      reproducibility: "sometimes",
      buildVersion: "v1.2.3 (build 42)",
      deviceInfo: "iPhone 16e, iOS 18",
      stepsToReproduce: "1. Open the form.\n2. Tap Save.",
      expectedResult: "The record is saved.",
      actualResult: "The app crashes.",
    });
    assert.equal(created.status, 201);
    assert.equal(created.json.environment, "staging");
    assert.equal(created.json.reproducibility, "sometimes");
    assert.equal(created.json.buildVersion, "v1.2.3 (build 42)");
    assert.equal(created.json.deviceInfo, "iPhone 16e, iOS 18");

    const edited = await request("PATCH", `/tasks/${created.json.id}`, {
      environment: "production",
      reproducibility: null,
      buildVersion: "v1.2.4",
    });
    assert.equal(edited.status, 200);
    assert.equal(edited.json.environment, "production");
    assert.equal(edited.json.reproducibility, null);
    assert.equal(edited.json.buildVersion, "v1.2.4");
    assert.equal(edited.json.deviceInfo, "iPhone 16e, iOS 18");

    const invalidEnvironment = await request("POST", "/tasks", {
      title: "Bad environment",
      taskType: "bug",
      environment: "qa",
    });
    assert.equal(invalidEnvironment.status, 400);
    assert.match(invalidEnvironment.json.error.message, /environment must be one of/);

    const invalidReproducibility = await request("PATCH", `/tasks/${created.json.id}`, {
      reproducibility: "often",
    });
    assert.equal(invalidReproducibility.status, 400);

    const tooLong = await request("PATCH", `/tasks/${created.json.id}`, {
      deviceInfo: "x".repeat(256),
    });
    assert.equal(tooLong.status, 400);

    await request("DELETE", `/tasks/${created.json.id}`);
  });

  it("deletes a task", async () => {
    const removed = await request("DELETE", `/tasks/${createdTaskId}`);
    assert.equal(removed.status, 204);
    const gone = await request("GET", `/tasks/${createdTaskId}`);
    assert.equal(gone.status, 404);
  });

  it("refuses to delete the last remaining column", async () => {
    for (const id of ["in_progress", "in_review", "done"]) {
      const removed = await request("DELETE", `/columns/${id}`);
      assert.equal(removed.status, 200, id);
      assert.equal(removed.json.movedTo, "todo");
    }
    const last = await request("DELETE", "/columns/todo");
    assert.equal(last.status, 400);
    assert.equal(last.json.error.code, "validation_error");

    const columns = await request("GET", "/columns");
    assert.deepEqual(
      columns.json.map((column: any) => column.id),
      ["todo"],
    );
    const tasks = await request("GET", "/tasks");
    assert.ok(tasks.json.every((task: any) => task.status === "todo"));

    const created = await request("POST", "/tasks", { title: "First column task" });
    assert.equal(created.json.status, "todo");
  });
});
