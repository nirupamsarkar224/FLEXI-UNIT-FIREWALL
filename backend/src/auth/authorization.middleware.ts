import type {
  Request,
  Response,
  NextFunction
} from "express";

export const ROLES = {
  PLATFORM_ADMIN: "platform_admin",
  ORGANIZATION_ADMIN: "organization_admin",
  SECURITY_ADMIN: "security_admin",
  OPERATOR: "operator",
  VIEWER: "viewer"
} as const;

export type UserRole = typeof ROLES[keyof typeof ROLES];

const ROLE_PERMISSIONS: Record<UserRole, readonly string[]> = {
  platform_admin: [
    "organizations:read",
    "organizations:manage",
    "devices:read",
    "devices:manage",
    "policies:read",
    "policies:manage",
    "licenses:read",
    "licenses:manage",
    "audit:read"
  ],
  organization_admin: [
    "organizations:read",
    "organizations:manage",
    "devices:read",
    "devices:manage",
    "policies:read",
    "policies:manage",
    "licenses:read",
    "audit:read"
  ],
  security_admin: [
    "devices:read",
    "devices:manage",
    "policies:read",
    "policies:manage",
    "audit:read"
  ],
  operator: [
    "devices:read",
    "policies:read"
  ],
  viewer: [
    "organizations:read",
    "devices:read",
    "policies:read",
    "licenses:read",
    "audit:read"
  ]
};

export function requireRole(
  ...allowedRoles: UserRole[]
) {
  return (
    req: Request,
    res: Response,
    next: NextFunction
  ): void => {
    const user = req.authenticatedUser;

    if (!user) {
      res.status(401).json({
        error: "AUTHENTICATION_REQUIRED",
        message: "Authentication is required."
      });
      return;
    }

    if (!allowedRoles.includes(user.role as UserRole)) {
      res.status(403).json({
        error: "ACCESS_DENIED",
        message: "Your role cannot access this resource."
      });
      return;
    }

    next();
  };
}

export function requirePermission(permission: string) {
  return (
    req: Request,
    res: Response,
    next: NextFunction
  ): void => {
    const user = req.authenticatedUser;

    if (!user) {
      res.status(401).json({
        error: "AUTHENTICATION_REQUIRED",
        message: "Authentication is required."
      });
      return;
    }

    const permissions =
      ROLE_PERMISSIONS[user.role as UserRole];

    if (!permissions || !permissions.includes(permission)) {
      res.status(403).json({
        error: "ACCESS_DENIED",
        message: "Required permission is not granted."
      });
      return;
    }

    next();
  };
}
