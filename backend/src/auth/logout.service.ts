
import { createHash } from "node:crypto";
import type { Pool } from "pg";

export interface LogoutInput {
  userId: string;
  accessTokenId: string;
  accessTokenExpiresAt: Date;
  refreshToken?: string;
}

export class LogoutService {
  constructor(private readonly database: Pool) {}

  async logout(input: LogoutInput): Promise<void> {
    if (
      !input.userId ||
      !input.accessTokenId ||
      !(input.accessTokenExpiresAt instanceof Date) ||
      !Number.isFinite(input.accessTokenExpiresAt.getTime())
    ) {
      throw new Error("Invalid logout session.");
    }

    if (input.accessTokenExpiresAt.getTime() <= Date.now()) {
      throw new Error("Access token has already expired.");
    }

    const client = await this.database.connect();

    try {
      await client.query("BEGIN");

      await client.query(
        `INSERT INTO revoked_access_tokens (
          token_id,
          user_id,
          expires_at
        )
        VALUES ($1, $2, $3)
        ON CONFLICT (token_id) DO NOTHING`,
        [
          input.accessTokenId,
          input.userId,
          input.accessTokenExpiresAt
        ]
      );

      if (input.refreshToken) {
        if (
          input.refreshToken.length < 40 ||
          input.refreshToken.length > 256
        ) {
          throw new Error("Invalid refresh token.");
        }

        const tokenHash = createHash("sha256")
          .update(input.refreshToken, "utf8")
          .digest();

        await client.query(
          `UPDATE refresh_tokens
           SET revoked_at = NOW()
           WHERE user_id = $1
             AND token_hash = $2
             AND revoked_at IS NULL`,
          [input.userId, tokenHash]
        );
      }

      await client.query("COMMIT");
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

  async logoutAll(userId: string): Promise<void> {
    if (!userId) {
      throw new Error("User ID is required.");
    }

    await this.database.query(
      `UPDATE refresh_tokens
       SET revoked_at = NOW()
       WHERE user_id = $1
         AND revoked_at IS NULL`,
      [userId]
    );
  }
}
