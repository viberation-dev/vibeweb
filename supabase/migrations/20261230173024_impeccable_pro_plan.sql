-- Impeccable now sells an optional Pro plan ($20 a month); the skill itself stays free.
-- Checked on impeccable.style/pro on 30 December 2026.
-- Data only, so it is safe to apply before the next release. seed.sql holds the same text.

update tools set
  description = 'Paul Bakaus''s design skill. Your agent can design or redesign a UI, then critique, audit, polish, simplify or animate it, working through the craft steps that make an interface feel finished. The skill, its commands and its built-in checker are free and open source. An optional Pro plan at $20 a month adds ready-made design directions, extra checks and simulated visitors who test your site.',
  key_facts = '[{"label":"Made by","value":"Paul Bakaus (community)"},{"label":"Free version","value":"Every design command and the checker, open source"},{"label":"Paid plan","value":"Optional: Pro, $20 a month, with a 14-day trial that needs a card"},{"label":"Use it when","value":"You want your agent to design, critique and refine an interface in one pass"}]'::jsonb,
  updated_at = now()
where slug = 'impeccable';
