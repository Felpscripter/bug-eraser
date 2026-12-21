import cors from "cors";
import express, {
  type NextFunction,
  type Request,
  type RequestHandler,
  type Response,
} from "express";
import type { Store } from "./store";
import {
  HttpError,
  notFound,
  parseChecklistItemInput,
  parseChecklistPatch,
  parseId,
  parseSystemInput,
  parseSystemPatch,
  parseTaskFilters,
  parseTaskInput,
  parseTaskPatch,
  validationError,
} from "./validation";

function asyncHandler(
  handler: (req: Request, res: Response) => Promise<void>,
): RequestHandler {
  return (req, res, next) => {
    handler(req, res).catch(next);
  };
}

async function assertSystemExists(
  store: Store,
  systemId: number | null | undefined,
): Promise<void> {
  if (systemId === undefined || systemId === null) return;
  if (!(await store.getSystem(systemId))) {
    throw validationError(`systemId ${systemId} does not exist`, {
      systemId: "does not exist",
    });
  }
}

export function createApp(store: Store): express.Express {
  const app = express();
  app.disable("x-powered-by");
  app.use(cors());
  app.use(express.json({ limit: "1mb" }));

  app.get("/health", (_req, res) => {
    res.json({
      status: "ok",
      store: store.kind,
      timestamp: new Date().toISOString(),
    });
  });

  // --- Systems -----------------------------------------------------------
  app.get(
    "/systems",
    asyncHandler(async (_req, res) => {
      res.json(await store.listSystems());
    }),
  );

  app.post(
    "/systems",
    asyncHandler(async (req, res) => {
      const system = await store.createSystem(parseSystemInput(req.body));
      res.status(201).json(system);
    }),
  );

  app.get(
    "/systems/:id",
    asyncHandler(async (req, res) => {
      const system = await store.getSystem(parseId(req.params.id, "System"));
      if (!system) throw notFound("System");
      res.json(system);
    }),
  );

  app.patch(
    "/systems/:id",
    asyncHandler(async (req, res) => {
      const id = parseId(req.params.id, "System");
      const system = await store.updateSystem(id, parseSystemPatch(req.body));
      if (!system) throw notFound("System");
      res.json(system);
    }),
  );

  app.delete(
    "/systems/:id",
    asyncHandler(async (req, res) => {
      const deleted = await store.deleteSystem(parseId(req.params.id, "System"));
      if (!deleted) throw notFound("System");
      res.status(204).send();
    }),
  );

  // --- Tasks -------------------------------------------------------------
  app.get(
    "/tasks",
    asyncHandler(async (req, res) => {
      const filters = parseTaskFilters(req.query as Record<string, unknown>);
      res.json(await store.listTasks(filters));
    }),
  );

  app.post(
    "/tasks",
    asyncHandler(async (req, res) => {
      const input = parseTaskInput(req.body);
      await assertSystemExists(store, input.systemId);
      res.status(201).json(await store.createTask(input));
    }),
  );

  app.get(
    "/tasks/:id",
    asyncHandler(async (req, res) => {
      const task = await store.getTask(parseId(req.params.id, "Task"));
      if (!task) throw notFound("Task");
      res.json(task);
    }),
  );

  app.patch(
    "/tasks/:id",
    asyncHandler(async (req, res) => {
      const id = parseId(req.params.id, "Task");
      const patch = parseTaskPatch(req.body);
      await assertSystemExists(store, patch.systemId);
      const task = await store.updateTask(id, patch);
      if (!task) throw notFound("Task");
      res.json(task);
    }),
  );

  app.delete(
    "/tasks/:id",
    asyncHandler(async (req, res) => {
      const deleted = await store.deleteTask(parseId(req.params.id, "Task"));
      if (!deleted) throw notFound("Task");
      res.status(204).send();
    }),
  );

  // --- Checklist ---------------------------------------------------------
  app.post(
    "/tasks/:id/checklist",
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

  app.patch(
    "/tasks/:id/checklist/:itemId",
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

  app.delete(
    "/tasks/:id/checklist/:itemId",
    asyncHandler(async (req, res) => {
      const taskId = parseId(req.params.id, "Task");
      const itemId = parseId(req.params.itemId, "Checklist item");
      const deleted = await store.deleteChecklistItem(taskId, itemId);
      if (!deleted) throw notFound("Checklist item");
      res.status(204).send();
    }),
  );

  app.use((_req, _res, next) => next(notFound("Route")));

  app.use(
    (error: unknown, _req: Request, res: Response, _next: NextFunction) => {
      if (error instanceof HttpError) {
        res.status(error.status).json({
          error: {
            code: error.code,
            message: error.message,
            ...(error.details ? { details: error.details } : {}),
          },
        });
        return;
      }
      // Malformed JSON body from express.json().
      if (
        error instanceof SyntaxError &&
        (error as { status?: number }).status === 400
      ) {
        res.status(400).json({
          error: { code: "invalid_json", message: "Request body is not valid JSON" },
        });
        return;
      }
      console.error(error);
      res.status(500).json({
        error: { code: "internal_error", message: "Internal server error" },
      });
    },
  );

  return app;
}
