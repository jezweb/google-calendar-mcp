-- Migration: Update api_key table for better-auth v1.4+
-- Adds new fields required by the apiKey plugin

-- Add new columns (SQLite requires individual statements)
ALTER TABLE api_key ADD COLUMN start TEXT;
ALTER TABLE api_key ADD COLUMN rate_limit_enabled INTEGER;
ALTER TABLE api_key ADD COLUMN rate_limit_time_window INTEGER;
ALTER TABLE api_key ADD COLUMN request_count INTEGER DEFAULT 0;
ALTER TABLE api_key ADD COLUMN last_request INTEGER;
ALTER TABLE api_key ADD COLUMN remaining INTEGER;
ALTER TABLE api_key ADD COLUMN refill_interval INTEGER;
ALTER TABLE api_key ADD COLUMN refill_amount INTEGER;
ALTER TABLE api_key ADD COLUMN last_refill_at INTEGER;
ALTER TABLE api_key ADD COLUMN permissions TEXT;

-- Drop old columns that were renamed (SQLite doesn't support DROP COLUMN directly,
-- but these columns will just be ignored if they exist with old names)
-- rate_limit_window -> rate_limit_time_window
-- last_used_at -> last_request
-- scopes -> permissions
