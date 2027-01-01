-- What sort of post an announcement is (/admin/announcements).
--
-- Additive: the code live before this does not read it. Null on everything
-- that is not an announcement, and read as a blog post on one that has none.
-- The same list is ANNOUNCEMENT_KINDS in lib/announcement-kind.ts.
alter table content
  add column announcement_kind text
    check (announcement_kind in ('release_note', 'blog_post', 'changelog', 'community'));
