
import {
  createHmac,
  randomUUID,
  timingSafeEqual
} from "node:crypto";

import { config } from "../config";

const TOKEN_ISSUER = "FLEXI-UNIT-FIREWALL";
const TOKEN_AUDIENCE = "FLEXI-UNIT-FIREWALL-API";
const TOKEN_LIFETIME_SECONDS = 15 * 60;
const MAX_TOKEN_LENGTH = 4096;

const secret = process.env.JWT_SECRET;

if (
  config.environment === "production" &&
  (!secret || Buffer.byteLength(secret, "utf8") < 32)
) {
  throw new Error(
    "JWT_SECRET must contain at least 32 bytes in production."
  );
}

if (
  secret &&
  Buffer.byteLength(secret, "utf8") < 32
) {
  throw new Error("JWT_SECRET must contain at least 32 bytes.");
}

const signingKey =
  secret ?? "development-only-secret-not-for-production";

interface AccessTokenPayload {
  sub: string;
  organizationId: string;
  role: string;
  iss: string;
  aud: string;
  iat: number;
  exp: number;
  jti: string;
}

function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function decodeBase64Url(
  value: string
): Buffer | null {
  if (!value || !/^[A-Za-z0-9_-]+$/.test(value)) {
    return null;
  }

  try {
    const decoded = Buffer.from(value, "base64url");

    if (decoded.toString("base64url") !== value) {
      return null;
    }

    return decoded;
  } catch {
    return null;
  }
}

function encode(value: object): string {
  return Buffer
    .from(JSON.stringify(value), "utf8")
    .toString("base64url");
}

function sign(input: string): Buffer {
  return createHmac("sha256", signingKey)
    .update(input, "utf8")
    .digest();
}

export function createAccessToken(
  userId: string,
  organizationId: string,
  role: string
): string {
  if (
    typeof userId !== "string" ||
    typeof organizationId !== "string" ||
    typeof role !== "string" ||
    !userId ||
    !organizationId ||
    !role ||
    userId.length > 128 ||
    organizationId.length > 128 ||
    role.length > 64
  ) {
    throw new Error("Invalid token identity.");
  }

  const now = Math.floor(Date.now() / 1000);

  const header = encode({
    alg: "HS256",
    typ: "JWT"
  });

  const payload: AccessTokenPayload = {
    sub: userId,
    organizationId,
    role,
    iss: TOKEN_ISSUER,
    aud: TOKEN_AUDIENCE,
    iat: now,
    exp: now + TOKEN_LIFETIME_SECONDS,
    jti: randomUUID()
  };

  const body = `${header}.${encode(payload)}`;
  const signature = sign(body).toString("base64url");

  return `${body}.${signature}`;
}

export function verifyAccessToken(
  token: string
): AccessTokenPayload | null {
  if (
    typeof token !== "string" ||
    token.length === 0 ||
    token.length > MAX_TOKEN_LENGTH
  ) {
    return null;
  }

  const parts = token.split(".");

  if (parts.length !== 3) {
    return null;
  }

  const headerPart = parts[0];
  const payloadPart = parts[1];
  const signaturePart = parts[2];

  if (
    !headerPart ||
    !payloadPart ||
    !signaturePart
  ) {
    return null;
  }

  try {
    const headerBuffer = decodeBase64Url(headerPart);
    const payloadBuffer = decodeBase64Url(payloadPart);
    const received = decodeBase64Url(signaturePart);

    if (!headerBuffer || !payloadBuffer || !received) {
      return null;
    }

    const headerValue: unknown = JSON.parse(
      headerBuffer.toString("utf8")
    );

    if (!isRecord(headerValue)) {
      return null;
    }

    if (
      headerValue.alg !== "HS256" ||
      headerValue.typ !== "JWT"
    ) {
      return null;
    }

    const expected = sign(
      `${headerPart}.${payloadPart}`
    );

    if (
      received.length !== expected.length ||
      !timingSafeEqual(expected, received)
    ) {
      return null;
    }

    const payloadValue: unknown = JSON.parse(
      payloadBuffer.toString("utf8")
    );

    if (!isRecord(payloadValue)) {
      return null;
    }

    const payload = payloadValue;
    const now = Math.floor(Date.now() / 1000);

    if (
      typeof payload.sub !== "string" ||
      !payload.sub ||
      payload.sub.length > 128 ||

      typeof payload.organizationId !== "string" ||
      !payload.organizationId ||
      payload.organizationId.length > 128 ||

      typeof payload.role !== "string" ||
      !payload.role ||
      payload.role.length > 64 ||

      typeof payload.jti !== "string" ||
      !payload.jti ||
      payload.jti.length > 128 ||

      payload.iss !== TOKEN_ISSUER ||
      payload.aud !== TOKEN_AUDIENCE ||

      typeof payload.iat !== "number" ||
      !Number.isSafeInteger(payload.iat) ||

      typeof payload.exp !== "number" ||
      !Number.isSafeInteger(payload.exp) ||

      payload.iat > now + 30 ||
      payload.exp <= now ||
      payload.exp - payload.iat !== TOKEN_LIFETIME_SECONDS
    ) {
      return null;
    }

    return {
      sub: payload.sub,
      organizationId: payload.organizationId,
      role: payload.role,
      iss: TOKEN_ISSUER,
      aud: TOKEN_AUDIENCE,
      iat: payload.iat,
      exp: payload.exp,
      jti: payload.jti
    };
  } catch {
    return null;
  }
}
