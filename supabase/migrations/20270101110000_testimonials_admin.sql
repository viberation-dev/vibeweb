-- Testimonials editor (/admin/testimonials): formatted quotes and who is speaking.
--
-- Additive: the code live before this reads none of it.

alter table testimonials
  -- Sanitised HTML from the visual editor. `quote` keeps the same words as
  -- plain text, which is what the staff list, search and review queue read.
  add column quote_html  text check (char_length(quote_html) <= 50000),
  -- "Indie hacker", from the list in lib/testimonials.ts. Null is "not tied to
  -- a level". Replaces role_level, which stays until no live code writes it.
  add column speaking_as text check (char_length(speaking_as) between 1 and 60),
  -- Three letters, for names like "Ana de Sousa" (ADS).
  drop constraint testimonials_initials_check,
  add constraint testimonials_initials_check
    check (initials is null or char_length(initials) between 1 and 3);

comment on column testimonials.quote_html is
  'Sanitised HTML quote. Written together with `quote`, its plain-text twin.';
