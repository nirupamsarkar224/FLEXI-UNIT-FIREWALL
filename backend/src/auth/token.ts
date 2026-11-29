import {
  createHmac,
  randomUUID,
  timingSafeEqual
} from "node:crypto";

import { config } from "../config";

const TOKEN_ISSUER = "FLEXI-UNIT-FIREWALL";
const TOKEN_AUDIENCE = "FLEXI-UNIT-FIREWALL-API";
const TOKEN_LIFETIME_SECONDS = 15 * 60;

const secret = process.env.JWT_SECRET;

if (
  config.environment === "production" &&
  (!secret || Buffer.byteLength(secret, "utf8") < 32)
) {
  throw new Error("JWT_SECRET must contain at least 32 bytes in production.");
}

if (secret && Buffer.byteLength(secret, "utf8") < 32) {
  throw new Error("JWT_SECRET must contain at least 32 bytes.");
}

const signingKey = secret ?? "development-only-secret-not-for-production";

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

function encode(value: object): string {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

function sign(input: string): Buffer {
  return createHmac("sha256", signingKey)
    .update(input)
    .digest();
}

export function createAccessToken(
  userId: string,
  organizationId: string,
  role: string
): string {
  if (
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
    token.length > 4096
  ) {
    return null;
  }

  const parts = token.split(".");

  if (parts.length !== 3) {
    return null;
  }

  const [headerPart, payloadPart, signaturePart] = parts;

  try {
    const header = JSON.parse(
      Buffer.from(headerPart, "base64url").toString("utf8")
    );

    if (header.alg !== "HS256" || header.typ !== "JWT") {
      return null;
    }

    const expected = sign(`${headerPart}.${payloadPart}`);
    const received = Buffer.from(signaturePart, "base64url");

    if (
      received.toString("base64url") !== signaturePart ||
      received.length !== expected.length ||
      !timingSafeEqual(expected, received)
    ) {
      return null;
    }

    const payload = JSON.parse(
      Buffer.from(payloadPart, "base64url").toString("utf8")
    ) as AccessTokenPayload;

    const now = Math.floor(Date.now() / 1000);

    if (
      payload.iss !== TOKEN_ISSUER ||
      payload.aud !== TOKEN_AUDIENCE ||
      typeof payload.sub !== "string" ||
      typeof payload.organizationId !== "string" ||
      typeof payload.role !== "string" ||
      typeof payload.jti !== "string" ||
      !Number.isInteger(payload.iat) ||
      !Number.isInteger(payload.exp) ||
      payload.iat > now + 30 ||
      payload.exp <= now ||
      payload.exp - payload.iat !== TOKEN_LIFETIME_SECONDS
    ) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}
