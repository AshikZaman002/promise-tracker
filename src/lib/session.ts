import { createHash, randomBytes } from "crypto";

function getSecret(): string {
  const secret = process.env.ADMIN_SECRET;
  if (!secret) throw new Error("ADMIN_SECRET is not configured");
  return secret;
}

/**
 * Creates a signed session token using HMAC-SHA256.
 * The token is: base64(random_bytes).base64(hmac)
 * This prevents tampering and avoids storing the admin password
 * in the cookie.
 */
export function createSessionToken(): string {
  const sessionId = randomBytes(32).toString("base64url");
  const hmac = createHash("sha256")
    .update(sessionId + getSecret())
    .digest("base64url");
  return `${sessionId}.${hmac}`;
}

/**
 * Verifies a session token. Returns true if the token is valid
 * (i.e., the HMAC matches and the token hasn't been tampered with).
 */
export function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [sessionId, signature] = parts;

  const expectedSignature = createHash("sha256")
    .update(sessionId + getSecret())
    .digest("base64url");

  // Constant-time comparison to prevent timing attacks
  if (signature.length !== expectedSignature.length) return false;

  let valid = true;
  for (let i = 0; i < expectedSignature.length; i++) {
    valid &&= signature.charCodeAt(i) === expectedSignature.charCodeAt(i);
  }

  return valid;
}
