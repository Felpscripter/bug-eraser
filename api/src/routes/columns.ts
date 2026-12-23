import { Router } from "express";
import {
  notFound,
  parseColumnId,
  parseColumnInput,
  parseColumnPatch,
  validationError,
} from "../domain/validation";
import type { Store } from "../store";
import { asyncHandler } from "./helpers";

export function createColumnsRouter(store: Store): Router {
  const router = Router();

  router.get(
    "/",
    asyncHandler(async (_req, res) => {
      res.json(await store.listColumns());
    }),
  );

  router.post(
    "/",
    asyncHandler(async (req, res) => {
      const column = await store.createColumn(parseColumnInput(req.body));
      res.status(201).json(column);
    }),
  );

  router.get(
    "/:id",
    asyncHandler(async (req, res) => {
      const column = await store.getColumn(parseColumnId(req.params.id));
      if (!column) throw notFound("Column");
      res.json(column);
    }),
  );

  router.patch(
    "/:id",
    asyncHandler(async (req, res) => {
      const id = parseColumnId(req.params.id);
      const column = await store.updateColumn(id, parseColumnPatch(req.body));
      if (!column) throw notFound("Column");
      res.json(column);
    }),
  );

  router.delete(
    "/:id",
    asyncHandler(async (req, res) => {
      const id = parseColumnId(req.params.id);
      const columns = await store.listColumns();
      if (!columns.some((column) => column.id === id)) {
        throw notFound("Column");
      }
      if (columns.length <= 1) {
        throw validationError("The board needs at least one column", {
          column: "cannot delete the last column",
        });
      }
      const result = await store.deleteColumn(id);
      res.json(result);
    }),
  );

  return router;
}
