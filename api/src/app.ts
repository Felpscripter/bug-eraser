import cors from "cors";
import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { HttpError, notFound } from "./domain/validation";
import { createColumnsRouter } from "./routes/columns";
import { createHealthRouter } from "./routes/health";
import { createSystemsRouter } from "./routes/systems";
import { createTasksRouter } from "./routes/tasks";
import type { Store } from "./store";

export function createApp(store: Store): express.Express {
  const app = express();
  app.disable("x-powered-by");
  app.use(cors());
  app.use(express.json({ limit: "1mb" }));

  app.use(createHealthRouter(store));
  app.use("/columns", createColumnsRouter(store));
  app.use("/systems", createSystemsRouter(store));
  app.use("/tasks", createTasksRouter(store));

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
