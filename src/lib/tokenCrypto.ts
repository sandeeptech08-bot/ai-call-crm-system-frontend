/**
 * Client-side AES-GCM encryption/decryption for the Bolna API token.
 * The key is derived from the user's email using PBKDF2 so it never leaves the browser.
 * The encrypted value is stored in localStorage — not in any network request.
 */

const STORAGE_KEY = "bolna_enc_token";
const SALT = new TextEncoder().encode("bolna-ai-salt-v1");

async function deriveKey(passphrase: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: SALT, iterations: 100_000, hash: "SHA-256" },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

/** Encrypts a plaintext token and stores it in localStorage. */
export async function storeEncryptedToken(token: string, passphrase: string): Promise<void> {
  const key = await deriveKey(passphrase);
  const enc = new TextEncoder();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(token));
  const combined = new Uint8Array(iv.byteLength + encrypted.byteLength);
  combined.set(iv);
  combined.set(new Uint8Array(encrypted), iv.byteLength);
  localStorage.setItem(STORAGE_KEY, btoa(String.fromCharCode(...combined)));
}

/** Reads and decrypts the token from localStorage. Returns null if not found or decryption fails. */
export async function loadDecryptedToken(passphrase: string): Promise<string | null> {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return null;
  try {
    const key = await deriveKey(passphrase);
    const combined = Uint8Array.from(atob(stored), (c) => c.charCodeAt(0));
    const iv = combined.slice(0, 12);
    const data = combined.slice(12);
    const decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, data);
    return new TextDecoder().decode(decrypted);
  } catch {
    return null;
  }
}

/** Returns true if an encrypted token exists in localStorage. */
export function hasEncryptedToken(): boolean {
  return !!localStorage.getItem(STORAGE_KEY);
}
