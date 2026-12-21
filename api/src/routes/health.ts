import { Router } from "express";
import type { Store } from "../store";

export function createHealthRouter(store: Store): Router {
  const router = Router();

  router.get("/health", (_req, res) => {
    res.json({
      status: "ok",
      store: store.kind,
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}
