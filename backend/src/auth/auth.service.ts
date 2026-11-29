
import { randomBytes, randomUUID, createHash } from "node:crypto";
import type { Pool, PoolClient } from "pg";

export interface PasswordService {
  hash(password: string): Promise<string>;
  verify(password: string, hash: string): Promise<boolean>;
}

export interface AccessTokenService {
  issue(input: {
    userId: string;
    organizationId: string;
    role: string;
    tokenId: string;
  }): Promise<{
    token: string;
    expiresAt: Date;
  }>;
}

export interface AuthServiceDependencies {
  database: Pool;
  passwords: PasswordService;
  accessTokens: AccessTokenService;
}

export interface RegisterInput {
  organizationId: string;
  email: string;
  password: string;
  fullName: string;
  role?: "organization_admin" | "security_admin" | "operator" | "viewer";
}

export interface LoginInput {
  organizationId: string;
  email: string;
  password: string;
}

export interface AuthenticationResult {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: Date;
  refreshTokenExpiresAt: Date;
  user: {
    id: string;
    email: string;
    fullName: string;
    organizationId: string;
    role: string;
  };
}

const REFRESH_TOKEN_DAYS = 30;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function hashRefreshToken(token: string): Buffer {
  return createHash("sha256").update(token).digest();
}

function validatePassword(password: string): void {
  if (password.length < 12 || password.length > 128) {
    throw new Error("Password must contain 12–128 characters.");
  }
}

async function rollback(client: PoolClient): Promise<void> {
  try {
    await client.query("ROLLBACK");
  } catch {
    // Preserve the original transaction error.
  }
}

export class AuthService {
  constructor(
    private readonly dependencies: AuthServiceDependencies
  ) {}

  async register(
    input: RegisterInput
  ): Promise<{ userId: string; status: "pending" }> {
    const email = normalizeEmail(input.email);
    const fullName = input.fullName.trim();

    if (!EMAIL_PATTERN.test(email) || email.length > 254) {
      throw new Error("Invalid email address.");
    }

    if (!fullName || fullName.length > 120) {
      throw new Error("Invalid full name.");
    }

    validatePassword(input.password);

    const role = input.role ?? "viewer";
    const passwordHash = await this.dependencies.passwords.hash(
      input.password
    );

    if (passwordHash.length < 50 || passwordHash.length > 500) {
      throw new Error("Password hashing configuration is invalid.");
    }

    const client = await this.dependencies.database.connect();

    try {
      await client.query("BEGIN");

      const userId = randomUUID();
      const membershipId = randomUUID();

      await client.query(
        `INSERT INTO users (
          id, email, password_hash, full_name, status
        ) VALUES ($1, $2, $3, $4, 'pending')`,
        [userId, email, passwordHash, fullName]
      );

      await client.query(
        `INSERT INTO organization_memberships (
          id, organization_id, user_id, role, status
        ) VALUES ($1, $2, $3, $4, 'pending')`,
        [membershipId, input.organizationId, userId, role]
      );

      await client.query("COMMIT");

      return {
        userId,
        status: "pending"
      };
    } catch (error) {
      await rollback(client);
      throw error;
    } finally {
      client.release();
    }
  }

  async login(
    input: LoginInput
  ): Promise<AuthenticationResult> {
    const email = normalizeEmail(input.email);

    if (!EMAIL_PATTERN.test(email) || email.length > 254) {
      throw new Error("Invalid credentials.");
    }

    const result = await this.dependencies.database.query(
      `SELECT
        u.id,
        u.email,
        u.full_name,
        u.password_hash,
        u.status AS user_status,
        u.email_verified,
        m.organization_id,
        m.role,
        m.status AS membership_status
      FROM users u
      INNER JOIN organization_memberships m
        ON m.user_id = u.id
      WHERE u.email = $1
        AND m.organization_id = $2
      LIMIT 1`,
      [email, input.organizationId]
    );

    if (result.rowCount !== 1) {
      throw new Error("Invalid credentials.");
    }

    const user = result.rows[0];

    const passwordValid =
      await this.dependencies.passwords.verify(
        input.password,
        user.password_hash
      );

    if (!passwordValid) {
      throw new Error("Invalid credentials.");
    }

    if (
      user.user_status !== "active" ||
      user.membership_status !== "active" ||
      user.email_verified !== true
    ) {
      throw new Error("Account or organization membership is not active.");
    }

    const tokenId = randomUUID();

    const access = await this.dependencies.accessTokens.issue({
      userId: user.id,
      organizationId: user.organization_id,
      role: user.role,
      tokenId
    });

    const refreshToken = randomBytes(32).toString("base64url");
    const refreshTokenHash = hashRefreshToken(refreshToken);
    const refreshExpiresAt = new Date(
      Date.now() + REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000
    );

    await this.dependencies.database.query(
      `INSERT INTO refresh_tokens (
        id,
        user_id,
        organization_id,
        token_hash,
        expires_at
      ) VALUES ($1, $2, $3, $4, $5)`,
      [
        randomUUID(),
        user.id,
        user.organization_id,
        refreshTokenHash,
        refreshExpiresAt
      ]
    );

    return {
      accessToken: access.token,
      refreshToken,
      accessTokenExpiresAt: access.expiresAt,
      refreshTokenExpiresAt: refreshExpiresAt,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        organizationId: user.organization_id,
        role: user.role
      }
    };
  }

  async revokeRefreshToken(
    refreshToken: string,
    userId: string
  ): Promise<void> {
    if (!refreshToken || refreshToken.length > 256) {
      throw new Error("Invalid refresh token.");
    }

    const tokenHash = hashRefreshToken(refreshToken);

    await this.dependencies.database.query(
      `UPDATE refresh_tokens
       SET revoked_at = NOW()
       WHERE token_hash = $1
         AND user_id = $2
         AND revoked_at IS NULL`,
      [tokenHash, userId]
    );
  }
}
