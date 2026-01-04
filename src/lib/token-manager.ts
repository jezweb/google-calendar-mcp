/**
 * TokenManager Helper
 *
 * Creates a TokenManager instance for encrypted token storage.
 * Uses Cloudflare KV with AES-256-GCM encryption at rest.
 */

import { TokenManager, KVStorage } from '@jezweb/oauth-token-manager';
import type { Env } from '../types';

/**
 * Create a TokenManager instance for encrypted token storage.
 *
 * Usage:
 * ```typescript
 * const tokens = createTokenManager(env);
 *
 * // Store token after OAuth callback
 * await tokens.store({
 *   userId: user.id,
 *   provider: 'google',
 *   accessToken,
 *   refreshToken,
 *   expiresAt,
 *   scopes: ['calendar'],
 * });
 *
 * // Get valid token (auto-refreshes if expired)
 * const { accessToken } = await tokens.get({
 *   userId: user.id,
 *   provider: 'google',
 * });
 * ```
 */
export function createTokenManager(env: Env): TokenManager {
  const storage = new KVStorage({
    namespace: env.TOKEN_KV,
    encryptionKey: env.TOKEN_ENCRYPTION_KEY,
  });

  return new TokenManager({
    storage,
    providers: {
      google: {
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
      },
      microsoft: env.MICROSOFT_CLIENT_ID && env.MICROSOFT_CLIENT_SECRET
        ? {
            clientId: env.MICROSOFT_CLIENT_ID,
            clientSecret: env.MICROSOFT_CLIENT_SECRET,
            tenantId: env.MICROSOFT_TENANT_ID,
          }
        : undefined,
      github: env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET
        ? {
            clientId: env.GITHUB_CLIENT_ID,
            clientSecret: env.GITHUB_CLIENT_SECRET,
          }
        : undefined,
    },
    // Refresh 5 minutes before expiry (default)
    defaultRefreshBuffer: 5 * 60 * 1000,
  });
}

/**
 * Re-export error types for error handling in consumers.
 */
export {
  TokenNotFoundError,
  TokenExpiredError,
  InsufficientScopesError,
  ProviderNotConfiguredError,
} from '@jezweb/oauth-token-manager';
