
import {
  createHash,
  randomBytes,
  randomUUID
} from "node:crypto";

import type { Pool } from "pg";
import type { AccessTokenService } from "./auth.service";

const REFRESH_TOKEN_DAYS = 30;
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

export interface RefreshTokenServiceDependencies {
  database: Pool;
  accessTokens: AccessTokenService;
}

export interface RefreshResult {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: Date;
  refreshTokenExpiresAt: Date;
}

interface StoredToken {
  id: string;
  user_id: string;
  organization_id: string;
  expires_at: Date;
  revoked_at: Date | null;
  user_status: string;
  membership_status: string;
  email_verified: boolean;
  role: string;
}

function hashToken(token: string): Buffer {
  return createHash("sha256")
    .update(token, "utf8")
    .digest();
}

function createRefreshToken(): string {
  return randomBytes(32).toString("base64url");
}

export class RefreshTokenService {
  constructor(
    private readonly dependencies: RefreshTokenServiceDependencies
  ) {}

  async rotate(rawToken: string): Promise<RefreshResult> {
    if (
      typeof rawToken !== "string" ||
      rawToken.length < 40 ||
      rawToken.length > 256 ||
      !/^[A-Za-z0-9_-]+$/.test(rawToken)
    ) {
      throw new Error("Invalid refresh token.");
    }

    const database = this.dependencies.database;
    const client = await database.connect();

    try {
      await client.query("BEGIN");

      const tokenHash = hashToken(rawToken);

      const result = await client.query<StoredToken>(
        `SELECT
           rt.id,
           rt.user_id,
           rt.organization_id,
           rt.expires_at,
           rt.revoked_at,
           u.status AS user_status,
           u.email_verified,
           m.status AS membership_status,
           m.role
         FROM refresh_tokens rt
         INNER JOIN users u
           ON u.id = rt.user_id
         INNER JOIN organization_memberships m
           ON m.user_id = rt.user_id
          AND m.organization_id = rt.organization_id
         WHERE rt.token_hash = $1
         FOR UPDATE OF rt`,
        [tokenHash]
      );

      if (
        result.rowCount !== 1 ||
        result.rows.length !== 1
      ) {
        throw new Error("Invalid refresh token.");
      }

      const stored = result.rows[0];

      if (!stored) {
        throw new Error("Invalid refresh token.");
      }

      const expiresAt = new Date(stored.expires_at);

      if (
        stored.revoked_at !== null ||
        !Number.isFinite(expiresAt.getTime()) ||
        expiresAt.getTime() <= Date.now() ||
        stored.user_status !== "active" ||
        stored.membership_status !== "active" ||
        stored.email_verified !== true
      ) {
        throw new Error("Refresh token is no longer valid.");
      }

      const newRefreshToken = createRefreshToken();
      const newRefreshTokenHash = hashToken(newRefreshToken);

      const refreshExpiresAt = new Date(
        Date.now() +
          REFRESH_TOKEN_DAYS * MILLISECONDS_PER_DAY
      );

      const revoked = await client.query(
        `UPDATE refresh_tokens
         SET revoked_at = NOW()
         WHERE id = $1
           AND revoked_at IS NULL`,
        [stored.id]
      );

      if (revoked.rowCount !== 1) {
        throw new Error("Refresh token rotation failed.");
      }

      await client.query(
        `INSERT INTO refresh_tokens (
           id,
           user_id,
           organization_id,
           token_hash,
           expires_at
         )
         VALUES ($1, $2, $3, $4, $5)`,
        [
          randomUUID(),
          stored.user_id,
          stored.organization_id,
          newRefreshTokenHash,
          refreshExpiresAt
        ]
      );

      const access = await this.dependencies.accessTokens.issue({
        userId: stored.user_id,
        organizationId: stored.organization_id,
        role: stored.role,
        tokenId: randomUUID()
      });

      await client.query("COMMIT");

      return {
        accessToken: access.token,
        refreshToken: newRefreshToken,
        accessTokenExpiresAt: access.expiresAt,
        refreshTokenExpiresAt: refreshExpiresAt
      };
    } catch (error) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // Preserve the original error.
      }

      throw error;
    } finally {
      client.release();
    }
  }
}
