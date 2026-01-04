/**
 * Layer 1: Identity Provider Types
 *
 * Identity providers answer: "Who is connecting to this MCP server?"
 *
 * The identity provider authenticates users and provides basic profile info
 * (email, name, picture). This is separate from API access tokens.
 *
 * Supported providers:
 * - Google (current implementation)
 * - Microsoft Entra (planned)
 * - GitHub (planned)
 * - None (Bearer token only)
 */

// =============================================================================
// User Identity
// =============================================================================

/**
 * Normalized user identity from any provider.
 * All providers must return data in this format.
 */
export interface UserIdentity {
  id: string;           // Provider-specific user ID (stable identifier)
  email: string;        // User's email address
  name?: string;        // Display name
  picture?: string;     // Profile picture URL
  provider: string;     // "google" | "microsoft" | "github"
  emailVerified?: boolean;  // Whether email is verified
  raw?: unknown;        // Full provider response (for debugging)
}

// =============================================================================
// OAuth Tokens
// =============================================================================

/**
 * Tokens returned from identity provider OAuth flow.
 *
 * Note: These tokens may also be used for Layer 2 API access
 * if BACKEND_AUTH_TYPE = "user-oauth-same".
 */
export interface IdentityTokens {
  accessToken: string;          // Short-lived access token
  refreshToken?: string;        // Long-lived refresh token (if offline access)
  expiresAt?: number;           // Token expiry timestamp (ms)
  idToken?: string;             // OIDC ID token (for identity verification)
  scope?: string;               // Granted scopes
}

// =============================================================================
// Provider Configuration
// =============================================================================

/**
 * Configuration for an identity provider.
 * Used to construct authorization URLs and exchange codes.
 */
export interface IdentityProviderConfig {
  providerName: string;         // "google" | "microsoft" | "github"
  authorizationEndpoint: string;  // URL to start OAuth flow
  tokenEndpoint: string;          // URL to exchange code for tokens
  userInfoEndpoint: string;       // URL to fetch user profile
  revokeEndpoint?: string;        // URL to revoke tokens (optional)

  // Default scopes for identity-only auth
  defaultScopes: string[];

  // Provider-specific options
  supportsOfflineAccess: boolean;   // Can get refresh tokens
  supportsPKCE: boolean;            // Supports PKCE extension
  requiresClientSecret: boolean;    // Needs secret for token exchange
}

/**
 * Google OAuth configuration constants
 */
export const GOOGLE_CONFIG: IdentityProviderConfig = {
  providerName: 'google',
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenEndpoint: 'https://oauth2.googleapis.com/token',
  userInfoEndpoint: 'https://www.googleapis.com/oauth2/v2/userinfo',
  revokeEndpoint: 'https://oauth2.googleapis.com/revoke',
  defaultScopes: ['openid', 'email', 'profile'],
  supportsOfflineAccess: true,
  supportsPKCE: true,
  requiresClientSecret: true,
};

/**
 * Microsoft Entra (Azure AD) configuration constants
 * Tenant can be 'common', 'organizations', 'consumers', or a specific tenant ID
 */
export const MICROSOFT_CONFIG: IdentityProviderConfig = {
  providerName: 'microsoft',
  authorizationEndpoint: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
  tokenEndpoint: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
  userInfoEndpoint: 'https://graph.microsoft.com/v1.0/me',
  revokeEndpoint: undefined,  // Microsoft doesn't have a standard revoke endpoint
  defaultScopes: ['openid', 'email', 'profile', 'User.Read'],
  supportsOfflineAccess: true,
  supportsPKCE: true,
  requiresClientSecret: true,
};

/**
 * GitHub OAuth configuration constants
 */
export const GITHUB_CONFIG: IdentityProviderConfig = {
  providerName: 'github',
  authorizationEndpoint: 'https://github.com/login/oauth/authorize',
  tokenEndpoint: 'https://github.com/login/oauth/access_token',
  userInfoEndpoint: 'https://api.github.com/user',
  revokeEndpoint: undefined,
  defaultScopes: ['user:email', 'read:user'],
  supportsOfflineAccess: false,  // GitHub doesn't use refresh tokens
  supportsPKCE: false,
  requiresClientSecret: true,
};

// =============================================================================
// Identity Provider Interface
// =============================================================================

/**
 * Abstract interface for identity providers.
 *
 * Each provider implementation must:
 * 1. Build authorization URLs with correct parameters
 * 2. Exchange authorization codes for tokens
 * 3. Fetch user info and normalize to UserIdentity format
 * 4. Optionally refresh tokens
 *
 * Implementations will be in:
 * - src/auth/identity/google.ts
 * - src/auth/identity/microsoft.ts (future)
 * - src/auth/identity/github.ts (future)
 */
export interface IdentityProvider {
  /** Provider configuration */
  readonly config: IdentityProviderConfig;

  /**
   * Build the authorization URL to redirect users to.
   *
   * @param params - OAuth parameters
   * @returns Full authorization URL
   */
  buildAuthUrl(params: {
    clientId: string;
    redirectUri: string;
    scope: string;
    state: string;
    additionalScopes?: string[];  // Extra scopes for API access (Layer 2)
  }): string;

  /**
   * Exchange authorization code for tokens.
   *
   * @param params - Token exchange parameters
   * @returns Tokens or error response
   */
  exchangeCode(params: {
    clientId: string;
    clientSecret: string;
    code: string;
    redirectUri: string;
  }): Promise<[IdentityTokens, null] | [null, Response]>;

  /**
   * Fetch user info from provider.
   *
   * @param accessToken - Valid access token
   * @returns Normalized user identity or null on error
   */
  getUserInfo(accessToken: string): Promise<UserIdentity | null>;

  /**
   * Refresh an access token using a refresh token.
   * Only applicable for providers that support offline access.
   *
   * @param params - Refresh parameters
   * @returns New tokens or null on error
   */
  refreshTokens?(params: {
    clientId: string;
    clientSecret: string;
    refreshToken: string;
  }): Promise<IdentityTokens | null>;
}

// =============================================================================
// Factory Function Type
// =============================================================================

/**
 * Factory function to create identity provider instances.
 * Used by src/auth/identity/index.ts
 */
export type IdentityProviderFactory = (
  providerType: string,
  env: Record<string, unknown>
) => IdentityProvider | null;
