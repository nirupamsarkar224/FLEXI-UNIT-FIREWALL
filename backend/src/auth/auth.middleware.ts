
import type {
  Request,
  Response,
  NextFunction,
  RequestHandler
} from "express";

import { verifyAccessToken } from "./token";
import { TokenRevocationService } from "./token-revocation.service";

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

export interface AuthenticationMiddlewareDependencies {
  revocations: TokenRevocationService;
}

function unauthorized(
  res: Response,
  code: string,
  message: string
): void {
  res.status(401).json({
    success: false,
    error: code,
    message
  });
}

export function createRequireAuthentication(
  dependencies: AuthenticationMiddlewareDependencies
): RequestHandler {
  return (
    req: Request,
    res: Response,
    next: NextFunction
  ): void => {
    const authorization = req.headers.authorization;

    if (
      !authorization ||
      !authorization.startsWith("Bearer ")
    ) {
      unauthorized(
        res,
        "AUTHENTICATION_REQUIRED",
        "A valid access token is required."
      );
      return;
    }

    const token = authorization.slice(7).trim();

    if (!token || token.includes(" ")) {
      unauthorized(
        res,
        "INVALID_TOKEN",
        "The access token is invalid."
      );
      return;
    }

    const payload = verifyAccessToken(token);

    if (
      !payload ||
      typeof payload.sub !== "string" ||
      typeof payload.organizationId !== "string" ||
      typeof payload.role !== "string" ||
      typeof payload.jti !== "string"
    ) {
      unauthorized(
        res,
        "INVALID_TOKEN",
        "The access token is invalid or expired."
      );
      return;
    }

    void dependencies.revocations
      .isRevoked(payload.jti, payload.sub)
      .then((revoked) => {
        if (revoked) {
          unauthorized(
            res,
            "TOKEN_REVOKED",
            "This access token has been revoked."
          );
          return;
        }

        req.authenticatedUser = {
          id: payload.sub,
          organizationId: payload.organizationId,
          role: payload.role,
          tokenId: payload.jti
        };

        next();
      })
      .catch(() => {
        // Fail closed when the revocation database is unavailable.
        res.status(503).json({
          success: false,
          error: "AUTHENTICATION_SERVICE_UNAVAILABLE",
          message: "Authentication cannot currently be verified."
        });
      });
  };
}
