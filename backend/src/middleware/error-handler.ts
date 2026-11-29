import type {
  ErrorRequestHandler,
  Request,
  Response,
  NextFunction
} from "express";

import { ZodError } from "zod";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(
    message: string,
    statusCode = 500,
    code = "INTERNAL_SERVER_ERROR"
  ) {
    super(message);

    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;

    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export const notFoundHandler = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  next(
    new AppError(
      `Route ${req.method} ${req.path} was not found.`,
      404,
      "ROUTE_NOT_FOUND"
    )
  );
};

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _req,
  res,
  _next
): void => {
  if (res.headersSent) {
    return;
  }

  if (error instanceof ZodError) {
    res.status(400).json({
      error: "VALIDATION_ERROR",
      message: "Request validation failed.",
      details: error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message
      }))
    });

    return;
  }

  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      error: error.code,
      message:
        error.statusCode >= 500
          ? "An internal server error occurred."
          : error.message
    });

    return;
  }

  console.error("Unhandled application error.");

  res.status(500).json({
    error: "INTERNAL_SERVER_ERROR",
    message: "An unexpected server error occurred."
  });
};
