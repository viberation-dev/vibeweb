-- Per-model "best for" lines on a model family page (2026-12 tool page
-- redesign). OpenRouter has no such field, so staff write one per model:
-- {"anthropic/claude-sonnet-5": "Daily full-stack coding and agent loops"}.
-- A model without a line falls back to its tier's line in the app.
-- Additive with a default, so the code that is live today ignores it and it
-- can be applied at merge.
alter table tools add column model_best_for jsonb not null default '{}';

alter table tools add constraint tools_model_best_for_is_object
  check (jsonb_typeof(model_best_for) = 'object');

comment on column tools.model_best_for is
  'OpenRouter model id -> one-line "best for", shown on the family page model cards and inspector.';
