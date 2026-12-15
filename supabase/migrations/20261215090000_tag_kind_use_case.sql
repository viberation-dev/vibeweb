-- Use cases: a second way to browse tools, by what they are for (Marketing,
-- Design & UX, Agent Workflows…) rather than what they are (Skill, MCP server).
-- Stored as tags of their own kind so they stay out of the facet chip row.
-- Its own migration: a new enum value cannot be used in the transaction that adds it.
alter type tag_kind add value if not exists 'use_case';
