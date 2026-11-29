
import type { RequestHandler } from "express";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const EMAIL_PATTERN =
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function reject(res: Parameters<RequestHandler>[1], message: string) {
  res.status(400).json({
    success: false,
    error: message
  });
}

export const validateRegistration: RequestHandler = (
  req,
  res,
  next
) => {
  const body: unknown = req.body;

  if (!isPlainObject(body)) {
    reject(res, "Invalid request body.");
    return;
  }

  const { organizationId, email, password, fullName } = body;

  if (
    typeof organizationId !== "string" ||
    !UUID_PATTERN.test(organizationId)
  ) {
    reject(res, "Invalid organization ID.");
    return;
  }

  if (
    typeof email !== "string" ||
    email.length > 254 ||
    !EMAIL_PATTERN.test(email.trim())
  ) {
    reject(res, "Invalid email address.");
    return;
  }

  if (
    typeof password !== "string" ||
    password.length < 12 ||
    password.length > 128
  ) {
    reject(res, "Password must contain 12–128 characters.");
    return;
  }

  if (
    typeof fullName !== "string" ||
    !fullName.trim() ||
    fullName.trim().length > 120
  ) {
    reject(res, "Invalid full name.");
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

  if (!isPlainObject(body)) {
    reject(res, "Invalid request body.");
    return;
  }

  const { organizationId, email, password } = body;

  if (
    typeof organizationId !== "string" ||
    !UUID_PATTERN.test(organizationId)
  ) {
    reject(res, "Invalid organization ID.");
    return;
  }

  if (
    typeof email !== "string" ||
    email.length > 254 ||
    !EMAIL_PATTERN.test(email.trim())
  ) {
    reject(res, "Invalid email address.");
    return;
  }

  if (
    typeof password !== "string" ||
    password.length < 1 ||
    password.length > 128
  ) {
    reject(res, "Invalid password.");
    return;
  }

  next();
};
