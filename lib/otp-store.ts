
import { createHmac, randomInt } from "node:crypto";
import { getRedisClient } from "@/lib/redis";
import { getSessionSecret } from "@/lib/session-secret";

const OTP_TTL_SECONDS = 300;
const OTP_RESEND_SECONDS = 60;
const MAX_ATTEMPTS = 5;

function challengeKey(phone: string) {
  return `otp:challenge:${phone}`;
}

function cooldownKey(phone: string) {
  return `otp:cooldown:${phone}`;
}

function hashOtp(phone: string, code: string) {
  return createHmac("sha256", getSessionSecret())
    .update(`${phone}:${code}`)
    .digest("hex");
}

export function normalizeIranianMobile(value: string) {
  let digits = value.replace(/\D/g, "");

  if (/^9\d{9}$/.test(digits)) {
    digits = `0${digits}`;
  } else if (/^98\d{10}$/.test(digits)) {
    digits = `0${digits.slice(2)}`;
  }

  return /^09\d{9}$/.test(digits) ? digits : null;
}

const CREATE_OTP_SCRIPT = `
local cooldown = redis.call("TTL", KEYS[2])

if cooldown > 0 then
  return {0, cooldown}
end

redis.call("SET", KEYS[2], "1", "EX", ARGV[1])
redis.call(
  "HSET",
  KEYS[1],
  "codeHash", ARGV[2],
  "attempts", "0",
  "expiresAt", ARGV[3]
)
redis.call("EXPIRE", KEYS[1], ARGV[4])

return {1, 0}
`;

export async function createOtp(phone: string) {
  const now = Date.now();
  const code = String(randomInt(100000, 1000000));
  const codeHash = hashOtp(phone, code);

  const redis = await getRedisClient();

  const result = (await redis.eval(CREATE_OTP_SCRIPT, {
    keys: [challengeKey(phone), cooldownKey(phone)],
    arguments: [
      String(OTP_RESEND_SECONDS),
      codeHash,
      String(now + OTP_TTL_SECONDS * 1000),
      String(OTP_TTL_SECONDS + 60),
    ],
  })) as [number, number];

  if (Number(result[0]) === 0) {
    return {
      ok: false as const,
      retryAfter: Math.max(1, Number(result[1])),
    };
  }

  return { ok: true as const, code };
}

const VERIFY_OTP_SCRIPT = `
local codeHash = redis.call("HGET", KEYS[1], "codeHash")

if not codeHash then
  return {"code_not_found", 0}
end

local expiresAt = tonumber(redis.call("HGET", KEYS[1], "expiresAt"))

if expiresAt <= tonumber(ARGV[2]) then
  redis.call("DEL", KEYS[1])
  return {"expired", 0}
end

local attempts = tonumber(redis.call("HGET", KEYS[1], "attempts"))

if attempts >= tonumber(ARGV[3]) then
  redis.call("DEL", KEYS[1])
  return {"attempts", 0}
end

if codeHash == ARGV[1] then
  redis.call("DEL", KEYS[1])
  redis.call("DEL", KEYS[2])
  return {"success", 0}
end

attempts = redis.call("HINCRBY", KEYS[1], "attempts", 1)

local remaining = tonumber(ARGV[3]) - attempts

return {"invalid", remaining}
`;

export async function verifyOtp(phone: string, code: string) {
  const redis = await getRedisClient();

  const result = (await redis.eval(VERIFY_OTP_SCRIPT, {
    keys: [challengeKey(phone), cooldownKey(phone)],
    arguments: [
      hashOtp(phone, code),
      String(Date.now()),
      String(MAX_ATTEMPTS),
    ],
  })) as [string, number];

  const reason = result[0];

  if (reason === "success") {
    return { ok: true as const };
  }

  if (reason === "invalid") {
    return {
      ok: false as const,
      reason: "invalid" as const,
      remaining: Number(result[1]),
    };
  }

  return {
    ok: false as const,
    reason: reason as "code_not_found" | "expired" | "attempts",
  };
}

export async function clearOtp(phone: string) {
  const redis = await getRedisClient();

  await redis.del([challengeKey(phone), cooldownKey(phone)]);
}
