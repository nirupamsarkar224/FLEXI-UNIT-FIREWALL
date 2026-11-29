
import type {
  Request,
  Response,
  NextFunction,
  RequestHandler
} from "express";

import {
  AuthService,
  type RegisterInput,
  type LoginInput
} from "./auth.service";

type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function getString(
  body: JsonObject,
  key: string
): string | undefined {
  const value = body[key];
  return typeof value === "string" ? value : undefined;
}

function requireFields(
  body: JsonObject,
  fields: string[]
): void {
  for (const field of fields) {
    const value = getString(body, field);

    if (!value || !value.trim()) {
      throw new Error(`Missing required field: ${field}`);
    }
  }
}

function asyncHandler(
  handler: (
    req: Request,
    res: Response
  ) => Promise<void>
): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    void handler(req, res).catch(next);
  };
}

export function createAuthController(
  authService: AuthService
) {
  const register: RequestHandler = asyncHandler(
    async (req, res) => {
      if (!isObject(req.body)) {
        res.status(400).json({
          error: "Invalid request body."
        });
        return;
      }

      const body = req.body;

      requireFields(body, [
        "organizationId",
        "email",
        "password",
        "fullName"
      ]);

      const input: RegisterInput = {
        organizationId: getString(body, "organizationId")!,
        email: getString(body, "email")!,
        password: getString(body, "password")!,
        fullName: getString(body, "fullName")!,
        role: "viewer"
      };

      const result = await authService.register(input);

      res.status(201).json({
        success: true,
        message: "Registration submitted for approval.",
        data: result
      });
    }
  );

  const login: RequestHandler = asyncHandler(
    async (req, res) => {
      if (!isObject(req.body)) {
        res.status(400).json({
          error: "Invalid request body."
        });
        return;
      }

      const body = req.body;

      requireFields(body, [
        "organizationId",
        "email",
        "password"
      ]);

      const input: LoginInput = {
        organizationId: getString(body, "organizationId")!,
        email: getString(body, "email")!,
        password: getString(body, "password")!
      };

      const result = await authService.login(input);

      res.status(200).json({
        success: true,
        data: result
      });
    }
  );

  return {
    register,
    login
  };
}
