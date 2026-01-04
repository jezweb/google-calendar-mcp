/**
 * Shared auth types for multi-layer authentication
 *
 * MCP servers have TWO distinct authentication concerns:
 *
 * LAYER 1: MCP Client Authentication
 *   "Who is connecting to this MCP server?"
 *   - Claude.ai, ElevenLabs, CLI tools connecting to YOUR server
 *   - Handled by @cloudflare/workers-oauth-provider
 *   - Identity comes from: Google, Microsoft, GitHub (as OIDC provider)
 *
 * LAYER 2: Backend API Authentication
 *   "How does the MCP server access upstream APIs?"
 *   - Your server calling Google, Microsoft, Xero, Rocket.net APIs
 *   - INDEPENDENT of Layer 1 - can use different providers
 *
 * See docs/MULTI_LAYER_AUTH_ARCHITECTURE.md for full documentation.
 */

// Re-export identity and backend types
export * from './identity/types';
export * from './backend/types';

// =============================================================================
// Supported Providers
// =============================================================================

/** Identity providers for Layer 1 (MCP client auth) */
export type IdentityProviderType = 'google' | 'microsoft' | 'github' | 'none';

/** Backend auth patterns for Layer 2 (upstream API access) */
export type BackendAuthType =
  | 'user-oauth-same'      // User OAuth, same provider as identity (e.g., Google identity + Google Tasks)
  | 'user-oauth-cross'     // User OAuth, different provider (e.g., Google identity + Xero API)
  | 'user-credentials'     // User provides credentials (encrypted in D1)
  | 'server-oauth'         // Admin connects shared account (e.g., company Xero)
  | 'server-key'           // Server-level API key (reseller model)
  | 'none';                // No backend auth needed

// =============================================================================
// Environment Configuration
// =============================================================================

/**
 * Auth-related environment variables
 * These extend the main Env interface in src/types.ts
 */
export interface AuthEnvVars {
  // Layer 1: Identity Provider
  IDENTITY_PROVIDER?: IdentityProviderType;

  // Layer 2: Backend Auth
  BACKEND_AUTH_TYPE?: BackendAuthType;
  BACKEND_OAUTH_PROVIDER?: string;  // For cross-provider OAuth

  // OAuth scopes
  OAUTH_SCOPES?: string;  // Identity scopes (e.g., "openid email profile")
  API_SCOPES?: string;    // API scopes (e.g., "https://www.googleapis.com/auth/tasks")

  // Credential encryption (for user-credentials pattern)
  CREDENTIAL_ENCRYPTION_KEY?: string;
}

// =============================================================================
// Combined Props (user session data)
// =============================================================================

/**
 * Props stored in the MCP session after authentication.
 *
 * This is what gets passed to tools and stored in the Durable Object.
 * It combines Layer 1 identity with optional Layer 2 tokens.
 */
export interface AuthProps {
  // Layer 1: Identity (always present after auth)
  id: string;                       // Provider-specific user ID
  email: string;                    // User's email
  name?: string;                    // Display name
  picture?: string;                 // Profile picture URL
  identityProvider?: IdentityProviderType;  // Which provider authenticated them

  // Layer 2: Backend tokens (optional, depends on BACKEND_AUTH_TYPE)
  // Only populated if BACKEND_AUTH_TYPE = "user-oauth-same"
  accessToken?: string;
  refreshToken?: string;
  tokenExpiresAt?: number;

  // For cross-provider OAuth and user-credentials patterns,
  // credentials are stored in D1 separately (keyed by user ID)
  // For server-oauth and server-key, no per-user tokens needed
}
