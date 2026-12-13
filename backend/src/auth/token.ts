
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

interface TokenHeader {
  alg: string;
  typ: string;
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
  if (
    !value ||
    !/^[A-Za-z0-9_-]+$/.test(value)
  ) {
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

function decodeJson(
  value: string
): unknown {
  const decoded = decodeBase64Url(value);

  if (!decoded) {
    throw new Error("Invalid token encoding.");
  }

  return JSON.parse(decoded.toString("utf8")) as unknown;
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
    userId.length === 0 ||
    organizationId.length === 0 ||
    role.length === 0 ||
    userId.length > 128 ||
    organizationId.length > 128 ||
    role.length > 64
  ) {
    throw new Error("Invalid token identity.");
  }

  const now = Math.floor(Date.now() / 1000);

  const header: TokenHeader = {
    alg: "HS256",
    typ: "JWT"
  };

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

  const headerPart = encode(header);
  const payloadPart = encode(payload);

  const body = `${headerPart}.${payloadPart}`;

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
    const headerValue = decodeJson(headerPart);

    if (!isRecord(headerValue)) {
      return null;
    }

    const header = headerValue as unknown as TokenHeader;

    if (
      header.alg !== "HS256" ||
      header.typ !== "JWT"
    ) {
      return null;
    }

    const expected = sign(
      `${headerPart}.${payloadPart}`
    );

    const received = decodeBase64Url(signaturePart);

    if (
      !received ||
      received.length !== expected.length ||
      !timingSafeEqual(expected, received)
    ) {
      return null;
    }

    const payloadValue = decodeJson(payloadPart);

    if (!isRecord(payloadValue)) {
      return null;
    }

    const payload = payloadValue;

    const now = Math.floor(Date.now() / 1000);

    if (
      typeof payload.sub !== "string" ||
      payload.sub.length === 0 ||
      payload.sub.length > 128 ||

      typeof payload.organizationId !== "string" ||
      payload.organizationId.length === 0 ||
      payload.organizationId.length > 128 ||

      typeof payload.role !== "string" ||
      payload.role.length === 0 ||
      payload.role.length > 64 ||

      typeof payload.jti !== "string" ||
      payload.jti.length === 0 ||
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
