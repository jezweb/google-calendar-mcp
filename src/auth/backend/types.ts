/**
 * Layer 2: Backend API Authentication Types
 *
 * Backend auth answers: "How does the MCP server access upstream APIs?"
 *
 * This is INDEPENDENT of Layer 1 (identity). You can authenticate users
 * via Google (Layer 1) but call Rocket.net APIs with user-stored credentials (Layer 2).
 *
 * Patterns:
 * A. User OAuth (same provider) - Single OAuth flow for identity + API
 * B. User OAuth (cross-provider) - Identity from one provider, API from another
 * C. User Credentials - User provides API key/password, stored encrypted
 * D. Server OAuth - Admin connects shared account for all users
 * E. Server API Key - Single credential for all users (reseller model)
 * F. None - No backend auth needed (public APIs, local data)
 */

// =============================================================================
// Credential Types
// =============================================================================

/**
 * Backend credentials for API calls.
 * Shape depends on the authentication method.
 */
export interface BackendCredentials {
  type: 'oauth' | 'api-key' | 'username-password' | 'bearer-token' | 'none';

  // For OAuth patterns
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: number;

  // For API key patterns
  apiKey?: string;
  apiSecret?: string;  // Some APIs need key + secret

  // For username/password patterns
  username?: string;
  password?: string;

  // Provider-specific extras
  tenantId?: string;    // Xero, QuickBooks
  realmId?: string;     // QuickBooks
  accountId?: string;   // Various providers

  // Metadata
  label?: string;       // Human-readable label
  createdAt?: number;   // When stored
  updatedAt?: number;   // Last updated
}

/**
 * Types of credentials that can be stored
 */
export type CredentialType =
  | 'api-key'           // Single API key
  | 'api-key-secret'    // API key + secret pair
  | 'username-password' // Login credentials
  | 'bearer-token'      // Personal access token
  | 'oauth-tokens';     // OAuth access + refresh tokens

// =============================================================================
// User Credential Storage (Pattern C)
// =============================================================================

/**
 * Encrypted credential stored in D1.
 * Used for Pattern C: User Credentials.
 */
export interface StoredCredential {
  id: string;                     // UUID
  userId: string;                 // Owner (from Layer 1 identity)
  provider: string;               // Service name (e.g., 'rocketnet', 'servicem8')
  credentialType: CredentialType;
  encryptedValue: string;         // AES-GCM encrypted JSON
  iv: string;                     // Initialization vector (Base64)
  label?: string;                 // User-provided label
  createdAt: number;              // Unix timestamp (seconds)
  updatedAt: number;              // Unix timestamp (seconds)
}

/**
 * Input for storing new credentials
 */
export interface StoreCredentialInput {
  provider: string;
  credentialType: CredentialType;
  label?: string;

  // Credential values (depends on type)
  apiKey?: string;
  apiSecret?: string;
  username?: string;
  password?: string;
  token?: string;
}

// =============================================================================
// Server OAuth Storage (Pattern D)
// =============================================================================

/**
 * Server-level OAuth tokens stored in KV.
 * Used for Pattern D: Server OAuth (admin-connected shared accounts).
 */
export interface ServerOAuthTokens {
  provider: string;               // Service name (e.g., 'xero', 'google-calendar')
  accessToken: string;
  refreshToken?: string;
  expiresAt?: number;

  // Audit trail
  connectedBy: string;            // Admin email who connected
  connectedAt: number;            // Unix timestamp (ms)

  // Provider-specific
  tenantId?: string;              // Xero tenant ID
  realmId?: string;               // QuickBooks realm ID
  scope?: string;                 // Granted scopes
}

/**
 * Connection status for admin dashboard UI
 */
export interface ServerConnectionStatus {
  provider: string;
  connected: boolean;
  connectedBy?: string;
  connectedAt?: number;
  expiresAt?: number;
  healthy: boolean;               // Can we still use the token?
  error?: string;                 // Last error if unhealthy
}

// =============================================================================
// Backend Auth Interface
// =============================================================================

/**
 * Abstract interface for backend authentication handlers.
 *
 * Each implementation handles getting credentials for API calls,
 * storing new credentials, and refreshing tokens.
 */
export interface BackendAuth {
  /** Authentication type */
  readonly authType: string;

  /**
   * Get credentials for making API calls.
   *
   * @param userId - User ID from Layer 1 (for per-user credentials)
   * @returns Credentials or null if not configured
   */
  getCredentials(userId?: string): Promise<BackendCredentials | null>;

  /**
   * Check if valid credentials exist.
   *
   * @param userId - User ID from Layer 1 (for per-user credentials)
   * @returns True if credentials exist and are not expired
   */
  hasValidCredentials(userId?: string): Promise<boolean>;

  /**
   * Store new credentials (for user-provided patterns).
   * Not all implementations support this.
   *
   * @param userId - User ID from Layer 1
   * @param input - Credential data to store
   */
  storeCredentials?(userId: string, input: StoreCredentialInput): Promise<void>;

  /**
   * Delete stored credentials.
   *
   * @param userId - User ID from Layer 1
   * @param provider - Optional: specific provider to delete
   */
  deleteCredentials?(userId: string, provider?: string): Promise<void>;

  /**
   * Refresh OAuth credentials (for OAuth patterns).
   * Returns new credentials or null if refresh failed.
   *
   * @param userId - User ID from Layer 1 (for per-user tokens)
   */
  refreshCredentials?(userId?: string): Promise<BackendCredentials | null>;
}

// =============================================================================
// Backend Auth Configuration
// =============================================================================

/**
 * Configuration for backend auth patterns.
 * Determines which pattern to use and how to configure it.
 */
export interface BackendAuthConfig {
  type: 'user-oauth-same' | 'user-oauth-cross' | 'user-credentials' | 'server-oauth' | 'server-key' | 'none';

  // For cross-provider OAuth
  oauthProvider?: string;         // e.g., 'xero', 'hubspot'

  // For server-key pattern
  serverKeyEnvVar?: string;       // e.g., 'SYNERGY_API_KEY'

  // For user-credentials pattern
  supportedCredentialTypes?: CredentialType[];
  encryptionKeyEnvVar?: string;   // Default: 'CREDENTIAL_ENCRYPTION_KEY'
}

// =============================================================================
// Factory Function Type
// =============================================================================

/**
 * Factory function to create backend auth instances.
 * Used by src/auth/backend/index.ts
 */
export type BackendAuthFactory = (
  config: BackendAuthConfig,
  env: Record<string, unknown>,
  db?: D1Database,
  kv?: KVNamespace
) => BackendAuth;

// =============================================================================
// D1 Schema Types
// =============================================================================

/**
 * D1 row for user credentials table.
 * Used with Pattern C: User Credentials.
 *
 * SQL:
 * ```sql
 * CREATE TABLE user_credentials (
 *   id TEXT PRIMARY KEY,
 *   user_id TEXT NOT NULL,
 *   provider TEXT NOT NULL,
 *   credential_type TEXT NOT NULL,
 *   encrypted_value TEXT NOT NULL,
 *   iv TEXT NOT NULL,
 *   label TEXT,
 *   created_at INTEGER NOT NULL,
 *   updated_at INTEGER NOT NULL,
 *   UNIQUE(user_id, provider)
 * );
 * CREATE INDEX idx_user_credentials_user ON user_credentials(user_id);
 * ```
 */
export interface UserCredentialRow {
  id: string;
  user_id: string;
  provider: string;
  credential_type: string;
  encrypted_value: string;
  iv: string;
  label: string | null;
  created_at: number;
  updated_at: number;
}
