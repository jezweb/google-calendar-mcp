/**
 * Admin Module
 *
 * Provides admin dashboard and session handling.
 * API key management is handled by better-auth apiKey plugin.
 */

export { adminApp, getServerInfo } from './routes';
export { createAdminSession, getAdminSession, deleteAdminSession } from './session';
export { requireAdmin, isAdmin, parseAdminEmails } from './middleware';
