import type {
  Request,
  Response,
  NextFunction
} from "express";

import { verifyAccessToken } from "./token";

export interface AuthenticatedUser {
  id: string;
  organizationId: string;
  role: string;
  tokenId: string;
}

declare global {
  namespace Express {
    interface Request {
      authenticatedUser?: AuthenticatedUser;
    }
  }
}

export function requireAuthentication(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith("Bearer ")) {
    res.status(401).json({
      error: "AUTHENTICATION_REQUIRED",
      message: "A valid access token is required."
    });
    return;
  }

  const token = authorization.slice(7).trim();

  if (!token || token.includes(" ")) {
    res.status(401).json({
      error: "INVALID_TOKEN",
      message: "The access token is invalid."
    });
    return;
  }

  const payload = verifyAccessToken(token);

  if (!payload) {
    res.status(401).json({
      error: "INVALID_TOKEN",
      message: "The access token is invalid or expired."
    });
    return;
  }

  req.authenticatedUser = {
    id: payload.sub,
    organizationId: payload.organizationId,
    role: payload.role,
    tokenId: payload.jti
  };

  next();
}
