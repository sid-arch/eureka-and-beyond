-- Eureka and Beyond — Migration 0033: group formulas by topic.
-- Adds a topic id (see content/formula-topics.ts). Existing rows get '' and
-- are filled in by the next generated content batch. Additive only.
ALTER TABLE formulas ADD COLUMN topic TEXT NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS idx_formulas_topic ON formulas (topic);
