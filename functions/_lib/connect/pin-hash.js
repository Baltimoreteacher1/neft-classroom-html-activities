import { base64url } from "./core.js";

// The secret key in front of this step is what protects a PIN (credentials.js); the rounds only slow a search by
// someone who has that secret too. Kept low enough for the Workers CPU limit.
const ROUNDS = 5_000;

export async function deriveBits(secret, salt) {
  const text = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", text.encode(secret), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: text.encode(salt), iterations: ROUNDS },
    key,
    256,
  );
  return base64url(new Uint8Array(bits));
}
