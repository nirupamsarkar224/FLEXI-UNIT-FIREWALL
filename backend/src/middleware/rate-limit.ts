import rateLimit from "express-rate-limit";
import type { RequestHandler } from "express";

export const globalRateLimit: RequestHandler = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: "RATE_LIMIT_EXCEEDED",
    message: "Too many requests. Please try again later."
  },
  handler: (_req, res) => {
    res.status(429).json({
      error: "RATE_LIMIT_EXCEEDED",
      message: "Too many requests. Please try again later."
    });
  }
});

export const authenticationRateLimit: RequestHandler = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: "AUTH_RATE_LIMIT_EXCEEDED",
    message: "Too many authentication attempts."
  },
  handler: (_req, res) => {
    res.status(429).json({
      error: "AUTH_RATE_LIMIT_EXCEEDED",
      message: "Too many authentication attempts."
    });
  }
});
