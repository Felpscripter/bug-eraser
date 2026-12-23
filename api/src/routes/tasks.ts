import { Router } from "express";
import {
  notFound,
  parseChecklistItemInput,
  parseChecklistPatch,
  parseId,
  parseTaskFilters,
  parseTaskInput,
  parseTaskPatch,
} from "../domain/validation";
import type { Store } from "../store";
import { assertColumnExists, assertSystemExists, asyncHandler } from "./helpers";

export function createTasksRouter(store: Store): Router {
  const router = Router();

  router.get(
    "/",
    asyncHandler(async (req, res) => {
      const filters = parseTaskFilters(req.query as Record<string, unknown>);
      await assertColumnExists(store, filters.status);
      res.json(await store.listTasks(filters));
    }),
  );

  router.post(
    "/",
    asyncHandler(async (req, res) => {
      const input = parseTaskInput(req.body);
      await assertSystemExists(store, input.systemId);
      await assertColumnExists(store, input.status);
      res.status(201).json(await store.createTask(input));
    }),
  );

  router.get(
    "/:id",
    asyncHandler(async (req, res) => {
      const task = await store.getTask(parseId(req.params.id, "Task"));
      if (!task) throw notFound("Task");
      res.json(task);
    }),
  );

  router.patch(
    "/:id",
    asyncHandler(async (req, res) => {
      const id = parseId(req.params.id, "Task");
      const patch = parseTaskPatch(req.body);
      await assertSystemExists(store, patch.systemId);
      await assertColumnExists(store, patch.status);
      const task = await store.updateTask(id, patch);
      if (!task) throw notFound("Task");
      res.json(task);
    }),
  );

  router.delete(
    "/:id",
    asyncHandler(async (req, res) => {
      const deleted = await store.deleteTask(parseId(req.params.id, "Task"));
      if (!deleted) throw notFound("Task");
      res.status(204).send();
    }),
  );

  router.post(
    "/:id/checklist",
    asyncHandler(async (req, res) => {
      const taskId = parseId(req.params.id, "Task");
      const item = await store.addChecklistItem(
        taskId,
        parseChecklistItemInput(req.body),
      );
      if (!item) throw notFound("Task");
      res.status(201).json(item);
    }),
  );

  router.patch(
    "/:id/checklist/:itemId",
    asyncHandler(async (req, res) => {
      const taskId = parseId(req.params.id, "Task");
      const itemId = parseId(req.params.itemId, "Checklist item");
      const item = await store.updateChecklistItem(
        taskId,
        itemId,
        parseChecklistPatch(req.body),
      );
      if (!item) throw notFound("Checklist item");
      res.json(item);
    }),
  );

  router.delete(
    "/:id/checklist/:itemId",
    asyncHandler(async (req, res) => {
      const taskId = parseId(req.params.id, "Task");
      const itemId = parseId(req.params.itemId, "Checklist item");
      const deleted = await store.deleteChecklistItem(taskId, itemId);
      if (!deleted) throw notFound("Checklist item");
      res.status(204).send();
    }),
  );

  return router;
}
