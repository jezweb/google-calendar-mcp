/**
 * Tool Definition Types
 *
 * Shared types for defining MCP tools in a modular way.
 */

import { z, ZodTypeAny } from 'zod';

/**
 * Tool category for filtering and organization
 */
export type ToolCategory = 'utility' | 'query' | 'mutation' | 'integration';

/**
 * Standard MCP tool result format
 */
export interface ToolResult {
  content: Array<{ type: 'text'; text: string }>;
  isError?: boolean;
}

/**
 * Tool metadata for admin dashboard, introspection, and Tool Search
 *
 * Tool Search (Anthropic standard): When clients have many tools (100+),
 * only `alwaysVisible` tools are exposed initially. Others are discovered
 * via searchTools() using category/tags/query matching.
 *
 * @see https://www.anthropic.com/engineering/advanced-tool-use
 */
export interface ToolMetadata {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  defer_loading?: boolean;
  category?: ToolCategory;
  tags?: string[];
  /**
   * If true, tool is always exposed to the LLM.
   * If false, tool is only found via Tool Search.
   * Default: false (searchable only)
   */
  alwaysVisible?: boolean;
  requiresAuth?: string;
  authScopes?: string[];
}

/**
 * Context passed to tools that need agent access
 * (for OAuth tools that need authorizedFetch, props, env, etc.)
 *
 * Note: props and authorizedFetch may be undefined for:
 * - Admin chat without user authentication
 * - Layer 2 (shared service) tools that only need env.DB
 */
export interface ToolContext {
  props?: {
    id: string;
    email: string;
    name: string;
    picture?: string;
    accessToken?: string;
    refreshToken?: string;
    tokenExpiresAt?: number;
  };
  /** Authorized fetch for user's OAuth tokens (Layer 1). Undefined if no user context. */
  authorizedFetch?: (url: string, options?: RequestInit) => Promise<Response>;
  /** Environment bindings (D1, KV, etc.) - for tools that need database access */
  env?: {
    DB?: D1Database;
    ENABLE_CONVERSATION_MEMORY?: string;
    [key: string]: unknown;
  };
}

/**
 * Tool definition that can be registered with the MCP server
 */
export interface ToolDefinition<T extends Record<string, ZodTypeAny> = Record<string, ZodTypeAny>> {
  name: string;
  description: string;
  schema: T;
  /**
   * Handler function for the tool.
   * - args: Parsed and validated arguments
   * - context: Optional agent context for OAuth tools (undefined for standalone tools)
   */
  handler: (
    args: z.infer<z.ZodObject<T>>,
    context?: ToolContext
  ) => Promise<ToolResult>;
  metadata?: {
    defer_loading?: boolean;
    category?: ToolCategory;
    tags?: string[];
    /**
     * If true, tool is always exposed to the LLM.
     * If false/undefined, tool is only found via Tool Search.
     */
    alwaysVisible?: boolean;
    requiresAuth?: string;
    authScopes?: string[];
  };
}
