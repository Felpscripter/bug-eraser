import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import { createApp } from "../src/app";
import { shouldUseMemory } from "../src/store";
import { MemoryStore } from "../src/store-memory";

// Tests always run against the in-memory store: no MySQL or Docker needed.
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
    assert.match(invalidEnum.json.error.message, /status must be one of/);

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

  it("deletes a task", async () => {
    const removed = await request("DELETE", `/tasks/${createdTaskId}`);
    assert.equal(removed.status, 204);
    const gone = await request("GET", `/tasks/${createdTaskId}`);
    assert.equal(gone.status, 404);
  });
});
