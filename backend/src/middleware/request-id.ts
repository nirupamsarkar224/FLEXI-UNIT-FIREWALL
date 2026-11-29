import { randomUUID } from "node:crypto";
import type {
  Request,
  Response,
  NextFunction
} from "express";

const REQUEST_ID_HEADER = "x-request-id";

export function requestIdMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  // Generate IDs internally; never trust client-supplied IDs.
  const requestId = randomUUID();

  res.setHeader(REQUEST_ID_HEADER, requestId);

  res.locals.requestId = requestId;

  next();
}
