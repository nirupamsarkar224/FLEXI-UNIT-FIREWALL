import type {
  Request,
  Response,
  NextFunction,
  RequestHandler
} from "express";

import { z } from "zod";

type RequestSchemas = {
  body?: z.ZodType;
  params?: z.ZodType;
  query?: z.ZodType;
};

export function validateRequest(
  schemas: RequestSchemas
): RequestHandler {
  return (
    req: Request,
    _res: Response,
    next: NextFunction
  ): void => {
    try {
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }

      if (schemas.params) {
        schemas.params.parse(req.params);
      }

      if (schemas.query) {
        schemas.query.parse(req.query);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}
