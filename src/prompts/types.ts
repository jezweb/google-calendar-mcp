/**
 * Prompt Definition Types
 *
 * Shared types for defining MCP prompts in a modular way.
 */

import { z, ZodTypeAny } from 'zod';

/**
 * Prompt message content
 */
export interface PromptMessage {
  role: 'user' | 'assistant';
  content: {
    type: 'text';
    text: string;
  };
}

/**
 * Prompt result with rendered messages
 */
export interface PromptResult {
  messages: PromptMessage[];
}

/**
 * Prompt definition that can be registered with the MCP server
 */
export interface PromptDefinition<T extends Record<string, ZodTypeAny> = Record<string, ZodTypeAny>> {
  name: string;
  description: string;
  schema: T;
  /**
   * Handler function that renders the prompt template.
   * @param args Parsed and validated arguments
   */
  handler: (args: z.infer<z.ZodObject<T>>) => Promise<PromptResult>;
}

/**
 * Prompt metadata for admin dashboard
 */
export interface PromptMetadata {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}
