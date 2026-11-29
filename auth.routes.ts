
import { Router } from "express";
import { AuthService } from "./auth.service";
import { createAuthController } from "./auth.controller";

export function createAuthRouter(
  authService: AuthService
): Router {
  const router = Router();
  const controller = createAuthController(authService);

  router.post("/register", controller.register);
  router.post("/login", controller.login);

  return router;
}
