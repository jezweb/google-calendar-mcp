/**
 * OAuth utility functions - Re-exports from auth/identity/google
 *
 * @deprecated Import directly from '../auth/identity/google' instead
 *
 * This file is kept for backward compatibility. New code should import from:
 *   import { fetchGoogleUserInfo, ... } from '../auth/identity/google';
 */

export {
  // Types
  type GoogleTokenResponse,

  // Functions
  getUpstreamAuthorizeUrl,
  fetchUpstreamAuthToken,
  refreshAccessToken,
  fetchGoogleUserInfo,
} from '../auth/identity/google';
