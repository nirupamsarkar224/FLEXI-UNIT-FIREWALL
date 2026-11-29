
import type { Pool } from "pg";

export interface TokenRevocationServiceDependencies {
  database: Pool;
}

export class TokenRevocationService {
  constructor(
    private readonly dependencies: TokenRevocationServiceDependencies
  ) {}

  async isRevoked(
    tokenId: string,
    userId: string
  ): Promise<boolean> {
    if (!tokenId || !userId) {
      throw new Error("Token ID and user ID are required.");
    }

    const result = await this.dependencies.database.query(
      `SELECT 1
       FROM revoked_access_tokens
       WHERE token_id = $1
         AND user_id = $2
         AND expires_at > NOW()
       LIMIT 1`,
      [tokenId, userId]
    );

    return result.rowCount === 1;
  }

  async revoke(input: {
    tokenId: string;
    userId: string;
    expiresAt: Date;
  }): Promise<void> {
    if (
      !input.tokenId ||
      !input.userId ||
      !(input.expiresAt instanceof Date) ||
      !Number.isFinite(input.expiresAt.getTime()) ||
      input.expiresAt.getTime() <= Date.now()
    ) {
      throw new Error("Invalid token revocation request.");
    }

    await this.dependencies.database.query(
      `INSERT INTO revoked_access_tokens (
         token_id,
         user_id,
         expires_at
       )
       VALUES ($1, $2, $3)
       ON CONFLICT (token_id)
       DO UPDATE SET
         user_id = EXCLUDED.user_id,
         expires_at = EXCLUDED.expires_at,
         revoked_at = NOW()
       WHERE revoked_access_tokens.user_id = EXCLUDED.user_id`,
      [
        input.tokenId,
        input.userId,
        input.expiresAt
      ]
    );
  }

  async cleanupExpiredTokens(): Promise<number> {
    const result = await this.dependencies.database.query(
      `DELETE FROM revoked_access_tokens
       WHERE expires_at <= NOW()`
    );

    return result.rowCount ?? 0;
  }
}
