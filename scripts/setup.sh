#!/bin/bash
# MCP Server Setup Script
# Run after cloning/forking the template to customize for your server
#
# Usage: ./scripts/setup.sh [server-name]
#
# Example: ./scripts/setup.sh google-tasks-mcp

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}MCP Server Template Setup${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Get server name
if [ -n "$1" ]; then
  SERVER_NAME="$1"
else
  read -p "Enter server name (e.g., google-tasks-mcp): " SERVER_NAME
fi

if [ -z "$SERVER_NAME" ]; then
  echo -e "${RED}Error: Server name is required${NC}"
  exit 1
fi

# Derive class name from server name (e.g., google-tasks-mcp -> GoogleTasksMCP)
CLASS_NAME=$(echo "$SERVER_NAME" | sed -E 's/(^|-)([a-z])/\U\2/g')

echo ""
echo -e "Server name: ${GREEN}$SERVER_NAME${NC}"
echo -e "Class name:  ${GREEN}$CLASS_NAME${NC}"
echo ""

# Confirm
read -p "Continue? (y/n): " CONFIRM
if [ "$CONFIRM" != "y" ]; then
  echo "Aborted."
  exit 0
fi

echo ""
echo -e "${YELLOW}Step 1: Creating KV namespace...${NC}"
KV_OUTPUT=$(npx wrangler kv:namespace create OAUTH_KV 2>&1)
KV_ID=$(echo "$KV_OUTPUT" | grep -oP 'id = "\K[^"]+' || echo "")

if [ -z "$KV_ID" ]; then
  echo -e "${RED}Failed to create KV namespace. Output:${NC}"
  echo "$KV_OUTPUT"
  echo ""
  echo "You may need to create it manually:"
  echo "  npx wrangler kv:namespace create OAUTH_KV"
  exit 1
fi

echo -e "  KV ID: ${GREEN}$KV_ID${NC}"

echo ""
echo -e "${YELLOW}Step 2: Updating wrangler.jsonc...${NC}"

# Update wrangler.jsonc
sed -i "s/\"name\": \"my-mcp-server\"/\"name\": \"$SERVER_NAME\"/" wrangler.jsonc
sed -i "s/\"class_name\": \"MyMCP\"/\"class_name\": \"$CLASS_NAME\"/" wrangler.jsonc
sed -i "s/\"new_sqlite_classes\": \[\"MyMCP\"\]/\"new_sqlite_classes\": [\"$CLASS_NAME\"]/" wrangler.jsonc
sed -i "s/\"id\": \"ec95affde8144d3aa4462a85a17bdae2\"/\"id\": \"$KV_ID\"/" wrangler.jsonc

# Remove custom domain line (template-specific)
sed -i '/my\.mcp\.jezweb\.ai/d' wrangler.jsonc
sed -i '/\"routes\":/,/\]/d' wrangler.jsonc

echo -e "  ${GREEN}Done${NC}"

echo ""
echo -e "${YELLOW}Step 3: Updating package.json...${NC}"
sed -i "s/\"name\": \"my-mcp-server\"/\"name\": \"$SERVER_NAME\"/" package.json
echo -e "  ${GREEN}Done${NC}"

echo ""
echo -e "${YELLOW}Step 4: Updating src/index.ts...${NC}"
sed -i "s/class MyMCP/class $CLASS_NAME/" src/index.ts
sed -i "s/MyMCP\.serveSSE/$CLASS_NAME.serveSSE/" src/index.ts
sed -i "s/MyMCP\.serve/$CLASS_NAME.serve/" src/index.ts
sed -i "s/name: 'my-mcp-server'/name: '$SERVER_NAME'/" src/index.ts
echo -e "  ${GREEN}Done${NC}"

echo ""
echo -e "${YELLOW}Step 5: Updating src/admin/routes.ts...${NC}"
sed -i "s/name: 'my-mcp-server'/name: '$SERVER_NAME'/" src/admin/routes.ts
echo -e "  ${GREEN}Done${NC}"

echo ""
echo -e "${YELLOW}Step 6: Installing dependencies...${NC}"
npm install
echo -e "  ${GREEN}Done${NC}"

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}Setup Complete!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo -e "${YELLOW}Next steps:${NC}"
echo ""
echo "1. Set required secrets:"
echo "   echo 'YOUR_CLIENT_ID' | npx wrangler secret put GOOGLE_CLIENT_ID"
echo "   echo 'YOUR_CLIENT_SECRET' | npx wrangler secret put GOOGLE_CLIENT_SECRET"
echo "   python3 -c \"import secrets; print(secrets.token_hex(32))\" | npx wrangler secret put COOKIE_ENCRYPTION_KEY"
echo ""
echo "2. Optional: Set AUTH_TOKEN for programmatic access:"
echo "   python3 -c \"import secrets; print(secrets.token_urlsafe(32))\" | npx wrangler secret put AUTH_TOKEN"
echo ""
echo "3. Optional: Set ADMIN_EMAILS for admin dashboard:"
echo "   echo 'admin@example.com' | npx wrangler secret put ADMIN_EMAILS"
echo ""
echo "4. Update Google OAuth scopes in src/oauth/google-handler.ts"
echo ""
echo "5. Customize homepage content in src/oauth/google-handler.ts"
echo ""
echo "6. Add your tools in src/index.ts init() method"
echo ""
echo "7. Deploy:"
echo "   npx wrangler deploy"
echo ""
echo "8. Add redirect URI to Google Cloud Console:"
echo "   https://$SERVER_NAME.webfonts.workers.dev/callback"
echo ""
