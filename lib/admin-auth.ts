import { createHmac, timingSafeEqual } from "node:crypto";
import { getSessionSecret } from "./session-secret";

export const ADMIN_COOKIE = "spatial_admin";

export function createAdminToken(email: string) {
  const payload = Buffer.from(
    JSON.stringify({ email, expires: Date.now() + 8 * 60 * 60 * 1000 }),
  ).toString("base64url");
  const signature = createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyAdminToken(token?: string) {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, signature] = parts;
  if (!payload || !signature) return false;

  try {
    const expected = createHmac("sha256", getSessionSecret())
      .update(payload)
      .digest("base64url");
    const a = Buffer.from(signature);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return false;

    const session = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as { email?: unknown; expires?: unknown };
    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    return (
      typeof session.email === "string" &&
      typeof session.expires === "number" &&
      session.email.toLowerCase() === adminEmail &&
      session.expires > Date.now()
    );
  } catch {
    return false;
  }
}
