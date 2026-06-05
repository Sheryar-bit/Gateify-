import crypto from 'crypto';

/**
 * Generates a raw API key with the format: sk_live_{32 random hex chars}
 * Uses crypto.randomBytes to ensure high entropy.
 */
export function generateApiKey(): string {
  // 16 bytes = 32 hex characters
  const randomHex = crypto.randomBytes(16).toString('hex');
  return `sk_live_${randomHex}`;
}

/**
 * Hashes an API key using SHA-256 before storing it in the database.
 * @param key The raw API key to hash
 */
export function hashApiKey(key: string): string {
  return crypto.createHash('sha256').update(key).digest('hex');
}
