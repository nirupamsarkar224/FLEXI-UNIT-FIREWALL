
import type { RequestHandler, Response } from "express";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const EMAIL_PATTERN =
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type RequestBody = Record<string, unknown>;

function isObject(value: unknown): value is RequestBody {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function badRequest(
  res: Response,
  message: string
): void {
  res.status(400).json({
    success: false,
    error: {
      code: "VALIDATION_ERROR",
      message
    }
  });
}

function validateOrganizationId(
  value: unknown
): value is string {
  return (
    typeof value === "string" &&
    UUID_PATTERN.test(value)
  );
}

function validateEmail(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= 254 &&
    EMAIL_PATTERN.test(value.trim())
  );
}

function validatePassword(
  value: unknown,
  allowEmpty = false
): value is string {
  if (typeof value !== "string" || value.length > 128) {
    return false;
  }

  if (allowEmpty) {
    return value.length > 0;
  }

  return value.length >= 12;
}

export const validateRegistration: RequestHandler = (
  req,
  res,
  next
) => {
  const body: unknown = req.body;

  if (!isObject(body)) {
    badRequest(res, "A valid JSON request body is required.");
    return;
  }

  if (!validateOrganizationId(body.organizationId)) {
    badRequest(res, "A valid organization ID is required.");
    return;
  }

  if (!validateEmail(body.email)) {
    badRequest(res, "A valid email address is required.");
    return;
  }

  if (!validatePassword(body.password)) {
    badRequest(
      res,
      "Password must contain between 12 and 128 characters."
    );
    return;
  }

  if (
    typeof body.fullName !== "string" ||
    body.fullName.trim().length === 0 ||
    body.fullName.trim().length > 120
  ) {
    badRequest(res, "Full name must contain 1–120 characters.");
    return;
  }

  // Prevent clients from supplying privileged account roles.
  if ("role" in body) {
    badRequest(res, "Role assignment is not allowed during registration.");
    return;
  }

  next();
};

export const validateLogin: RequestHandler = (
  req,
  res,
  next
) => {
  const body: unknown = req.body;

  if (!isObject(body)) {
    badRequest(res, "A valid JSON request body is required.");
    return;
  }

  if (!validateOrganizationId(body.organizationId)) {
    badRequest(res, "A valid organization ID is required.");
    return;
  }

  if (!validateEmail(body.email)) {
    badRequest(res, "A valid email address is required.");
    return;
  }

  if (!validatePassword(body.password, true)) {
    badRequest(res, "A valid password is required.");
    return;
  }

  next();
};
