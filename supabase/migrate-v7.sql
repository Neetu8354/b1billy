-- Migration v7 — document attachments on messages.
-- Run in the Supabase SQL editor after migrate-v6.sql.
-- The app omits these columns when absent, so it's safe to apply anytime.

alter table sg_messages add column if not exists doc_file text;
alter table sg_messages add column if not exists doc_name text;
