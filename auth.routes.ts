
import { Router } from "express";

import { AuthService } from "./auth.service";
import { createAuthController } from "./auth.controller";

import {
  validateRegistration,
  validateLogin
} from "./auth.validation";

export function createAuthRouter(
  authService: AuthService
): Router {
  const router = Router();

  const controller = createAuthController(authService);

  // User registration
  router.post(
    "/register",
    validateRegistration,
    controller.register
  );

  // User login
  router.post(
    "/login",
    validateLogin,
    controller.login
  );

  return router;
}
