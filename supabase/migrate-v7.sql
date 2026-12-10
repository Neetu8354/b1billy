-- Migration v7 — document messages.
-- Run in the Supabase SQL editor after migrate-v6.sql.
-- Lets chats carry PDFs, CSVs, ZIPs, Office files, any file type.
-- Until this runs, the app omits these columns — every other message type
-- keeps working, doc sends just don't persist.

alter table sg_messages add column if not exists doc_file text;
alter table sg_messages add column if not exists doc_name text;
