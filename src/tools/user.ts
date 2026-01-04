/**
 * User Tools
 *
 * Tools that access user information (require OAuth context).
 */

import { z } from 'zod';
import type { ToolDefinition } from './types';
import { listConversations } from '../lib/memory';

/**
 * Get authenticated user's Google account information
 */
export const getUserInfoTool: ToolDefinition<Record<string, never>> = {
  name: 'get_user_info',
  description: 'Get the authenticated user\'s Google account information.',
  schema: {},
  handler: async (_args, context) => {
    try {
      if (!context?.props) {
        return {
          content: [{ type: 'text', text: 'Not authenticated. Please connect your Google account.' }],
          isError: true,
        };
      }

      const { email, name, picture } = context.props;

      return {
        content: [{
          type: 'text',
          text: `**User Info**\n\n- Name: ${name}\n- Email: ${email}\n- Picture: ${picture || 'Not available'}`,
        }],
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      return {
        content: [{ type: 'text', text: `Error: ${message}` }],
        isError: true,
      };
    }
  },
  metadata: {
    category: 'query',
    tags: ['google-api', 'user'],
    defer_loading: true,
    requiresAuth: 'google',
    authScopes: ['openid', 'email', 'profile'],
  },
};

/**
 * List the authenticated user's conversation history
 */
export const listMyConversationsTool: ToolDefinition<{
  limit: z.ZodOptional<z.ZodNumber>;
}> = {
  name: 'list_my_conversations',
  description: 'List your conversation history. Returns recent conversations you can resume with ask_agent.',
  schema: {
    limit: z.number().min(1).max(50).optional().describe('Max conversations to return (1-50, default: 10)'),
  },
  handler: async ({ limit }, context) => {
    try {
      // Check for database access
      if (!context?.env?.DB || context.env.ENABLE_CONVERSATION_MEMORY !== 'true') {
        return {
          content: [{ type: 'text', text: 'Conversation memory is not enabled on this server.' }],
          isError: true,
        };
      }

      // Require OAuth authentication
      const userEmail = context.props?.email;
      if (!userEmail) {
        return {
          content: [{ type: 'text', text: 'OAuth authentication required to list conversations.' }],
          isError: true,
        };
      }

      const conversations = await listConversations(
        context.env.DB as D1Database,
        userEmail,
        limit ?? 10
      );

      if (conversations.length === 0) {
        return {
          content: [{ type: 'text', text: 'No conversations found. Start a new conversation with ask_agent.' }],
        };
      }

      const result = {
        count: conversations.length,
        conversations: conversations.map(c => ({
          id: c.id,
          messageCount: c.messageCount,
          updatedAt: new Date(c.updatedAt * 1000).toISOString(),
        })),
      };

      return {
        content: [{
          type: 'text',
          text: `**Your Conversations** (${conversations.length})\n\n${conversations.map(c =>
            `- **${c.id.slice(0, 8)}...** - ${c.messageCount} messages, updated ${new Date(c.updatedAt * 1000).toLocaleDateString()}`
          ).join('\n')}\n\n_Use the conversation_id with ask_agent to resume._`,
        }],
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      return {
        content: [{ type: 'text', text: `Error: ${message}` }],
        isError: true,
      };
    }
  },
  metadata: {
    category: 'query',
    tags: ['conversation', 'memory', 'history'],
    requiresAuth: 'google',
  },
};

/**
 * All user tools
 */
export const userTools: ToolDefinition[] = [
  getUserInfoTool,
  listMyConversationsTool,
];
