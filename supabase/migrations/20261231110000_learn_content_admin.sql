-- Learn content editor (/admin/content): rich bodies, covers and per-page SEO.
--
-- Additive: the code live before this reads none of it.

alter table content
  -- Sanitised HTML from the visual editor. `body` keeps the same words as
  -- plain text, which is what search, previews and reading time read. Null on
  -- pieces last saved as plain text, and on guides built from `blocks`.
  add column body_html       text check (char_length(body_html) <= 500000),
  -- A file in public/ or a URL from the media library.
  add column cover_image     text check (cover_image ~ '^(/[^/]|https://)'),
  add column cover_alt       text not null default '' check (char_length(cover_alt) <= 500),
  -- Null means the article's own title and opening paragraph.
  add column seo_title       text check (char_length(seo_title) between 1 and 200),
  add column seo_description text check (char_length(seo_description) between 1 and 400),
  add column noindex         boolean not null default false;

comment on column content.body_html is
  'Sanitised HTML body. Written together with `body`, its plain-text twin; never one without the other.';
