-- Google closes Jules on 31 December 2026, and it has been read-only since
-- 11 November (jules.google/docs/changelog). Removed rather than left as a
-- listing that sends readers to a dead product, as Mocha was. Nothing
-- bookmarked, linked or compared it. Does nothing on a fresh database, where
-- seed.sql makes the same change.
delete from tools where slug = 'jules';
