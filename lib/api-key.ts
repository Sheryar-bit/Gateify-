import crypto from 'crypto';

/**
 * Generates a raw API key with the format: sk_live_{64 random hex chars}
 * and its SHA-256 hash for secure storage.
 */
export function generateApiKey(): { rawKey: string; keyHash: string } {
  const rawKey = `sk_live_${crypto.randomBytes(32).toString('hex')}`;
  const keyHash = hashApiKey(rawKey);
  return { rawKey, keyHash };
}

/**
 * Hashes an API key using SHA-256 before storing it in the database.
 */
export function hashApiKey(key: string): string {
  return crypto.createHash('sha256').update(key).digest('hex');
}
