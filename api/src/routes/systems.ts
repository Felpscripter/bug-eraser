import { Router } from "express";
import {
  notFound,
  parseId,
  parseSystemInput,
  parseSystemPatch,
} from "../domain/validation";
import type { Store } from "../store";
import { asyncHandler } from "./helpers";

export function createSystemsRouter(store: Store): Router {
  const router = Router();

  router.get(
    "/",
    asyncHandler(async (_req, res) => {
      res.json(await store.listSystems());
    }),
  );

  router.post(
    "/",
    asyncHandler(async (req, res) => {
      const system = await store.createSystem(parseSystemInput(req.body));
      res.status(201).json(system);
    }),
  );

  router.get(
    "/:id",
    asyncHandler(async (req, res) => {
      const system = await store.getSystem(parseId(req.params.id, "System"));
      if (!system) throw notFound("System");
      res.json(system);
    }),
  );

  router.patch(
    "/:id",
    asyncHandler(async (req, res) => {
      const id = parseId(req.params.id, "System");
      const system = await store.updateSystem(id, parseSystemPatch(req.body));
      if (!system) throw notFound("System");
      res.json(system);
    }),
  );

  router.delete(
    "/:id",
    asyncHandler(async (req, res) => {
      const deleted = await store.deleteSystem(parseId(req.params.id, "System"));
      if (!deleted) throw notFound("System");
      res.status(204).send();
    }),
  );

  return router;
}
