-- APPLY AFTER THE RELEASE that ships the redirects in next.config.ts, not before:
-- until then these two addresses would be 404s. Their content now lives in
-- skills-explained and writing-skills. Kept as drafts rather than deleted.
update content set status = 'draft', updated_at = now()
where slug in ('what-an-agent-skill-is', 'writing-your-first-skill');
