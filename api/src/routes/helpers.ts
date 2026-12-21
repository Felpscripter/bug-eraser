import type { Request, RequestHandler, Response } from "express";
import { validationError } from "../domain/validation";
import type { Store } from "../store";

export function asyncHandler(
  handler: (req: Request, res: Response) => Promise<void>,
): RequestHandler {
  return (req, res, next) => {
    handler(req, res).catch(next);
  };
}

export async function assertSystemExists(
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
