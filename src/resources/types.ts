/**
 * Resource Definition Types
 *
 * Shared types for defining MCP resources in a modular way.
 */

/**
 * Resource content returned by handlers
 */
export interface ResourceContent {
  uri: string;
  mimeType: string;
  text: string;
}

/**
 * Context passed to resources that need agent access
 */
export interface ResourceContext {
  props?: {
    id: string;
    email: string;
    name: string;
    picture?: string;
  };
  serverName: string;
  serverVersion: string;
  toolsCount: number;
}

/**
 * Resource definition that can be registered with the MCP server
 */
export interface ResourceDefinition {
  name: string;
  uri: string;
  description: string;
  mimeType: string;
  /**
   * Handler function for the resource.
   * @param uri The resource URI
   * @param context Agent context (props, server info)
   */
  handler: (uri: URL, context?: ResourceContext) => Promise<{
    contents: ResourceContent[];
  }>;
}

/**
 * Resource metadata for admin dashboard
 */
export interface ResourceMetadata {
  name: string;
  uri: string;
  description: string;
  mimeType: string;
}
