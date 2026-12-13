
import {
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual
} from "node:crypto";

import type { ScryptOptions } from "node:crypto";

const KEY_LENGTH = 64;
const SALT_LENGTH = 32;

const COST = 16384;
const BLOCK_SIZE = 8;
const PARALLELIZATION = 1;

const MAX_PASSWORD_LENGTH = 1024;

const SCRYPT_OPTIONS: ScryptOptions = {
  N: COST,
  r: BLOCK_SIZE,
  p: PARALLELIZATION,
  maxmem: 64 * 1024 * 1024
};

function deriveKey(
  password: string,
  salt: Buffer
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(
      password,
      salt,
      KEY_LENGTH,
      SCRYPT_OPTIONS,
      (error, derivedKey) => {
        if (error) {
          reject(error);
          return;
        }

        resolve(derivedKey);
      }
    );
  });
}

export async function hashPassword(
  password: string
): Promise<string> {
  validatePassword(password);

  const salt = randomBytes(SALT_LENGTH);
  const derivedKey = await deriveKey(password, salt);

  return [
    "scrypt",
    COST,
    BLOCK_SIZE,
    PARALLELIZATION,
    salt.toString("base64"),
    derivedKey.toString("base64")
  ].join("$");
}

export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  if (
    typeof password !== "string" ||
    password.length === 0 ||
    password.length > MAX_PASSWORD_LENGTH ||
    typeof storedHash !== "string"
  ) {
    return false;
  }

  const parts = storedHash.split("$");

  if (parts.length !== 6 || parts[0] !== "scrypt") {
    return false;
  }

  const [, n, r, p, saltEncoded, keyEncoded] = parts;

  if (
    n !== String(COST) ||
    r !== String(BLOCK_SIZE) ||
    p !== String(PARALLELIZATION) ||
    !saltEncoded ||
    !keyEncoded
  ) {
    return false;
  }

  try {
    const salt = Buffer.from(saltEncoded, "base64");
    const expectedKey = Buffer.from(keyEncoded, "base64");

    if (
      salt.length !== SALT_LENGTH ||
      expectedKey.length !== KEY_LENGTH ||
      salt.toString("base64") !== saltEncoded ||
      expectedKey.toString("base64") !== keyEncoded
    ) {
      return false;
    }

    const actualKey = await deriveKey(password, salt);

    return timingSafeEqual(actualKey, expectedKey);
  } catch {
    return false;
  }
}

function validatePassword(password: string): void {
  if (typeof password !== "string") {
    throw new TypeError("Password must be a string.");
  }

  if (password.length < 12) {
    throw new Error(
      "Password must contain at least 12 characters."
    );
  }

  if (password.length > MAX_PASSWORD_LENGTH) {
    throw new Error(
      "Password exceeds the maximum length."
    );
  }
}
