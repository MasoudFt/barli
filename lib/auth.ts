import {
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { getSessionSecret } from "./session-secret";
import { connection } from "next/server";

export const USER_COOKIE = "spatial_user";

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const actual = Buffer.from(hash, "hex");
  return (
    candidate.length === actual.length && timingSafeEqual(candidate, actual)
  );
}

export function createUserToken(userId: string) {
  const payload = Buffer.from(
    JSON.stringify({ userId, expires: Date.now() + 7 * 24 * 60 * 60 * 1000 }),
  ).toString("base64url");
  const signature = createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyUserToken(token?: string) {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;
  if (!payload || !signature) return null;

  try {
    const expected = createHmac("sha256", getSessionSecret())
      .update(payload)
      .digest("base64url");
    const a = Buffer.from(signature);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

    const session = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as { userId?: unknown; expires?: unknown };
    return typeof session.userId === "string" &&
      typeof session.expires === "number" &&
      session.expires > Date.now()
      ? session.userId
      : null;
  } catch {
    return null;
  }
}
