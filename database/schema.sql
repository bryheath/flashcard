-- ============================================================
-- Japanese Flashcards — Database Schema
-- Target: PostgreSQL 12+
-- ============================================================

-- Enable extensions (optional but useful)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─────────────────────────────────────────────────────────────
-- Table: decks
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS decks (
    id            SERIAL PRIMARY KEY,
    name          VARCHAR(100)  NOT NULL UNIQUE,
    description   VARCHAR(500)  DEFAULT '',
    sort_order    INTEGER       NOT NULL DEFAULT 0,
    created_at    TIMESTAMP     NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMP     NOT NULL DEFAULT NOW()
);

-- Index for ordered listing
CREATE INDEX IF NOT EXISTS idx_decks_sort_order ON decks (sort_order);

-- ─────────────────────────────────────────────────────────────
-- Table: cards
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS cards (
    id              SERIAL PRIMARY KEY,
    deck_id         INTEGER       NOT NULL REFERENCES decks(id) ON DELETE CASCADE,
    
    -- Japanese representations
    kanji           VARCHAR(50)   NOT NULL DEFAULT '',
    furigana        VARCHAR(50)   NOT NULL DEFAULT '',
    hiragana        VARCHAR(50)   NOT NULL DEFAULT '',
    katakana        VARCHAR(50)   NOT NULL DEFAULT '',
    romaji          VARCHAR(100)  NOT NULL DEFAULT '',
    
    -- English representation
    english         VARCHAR(200)  NOT NULL DEFAULT '',
    
    -- Additional context
    notes           TEXT,
    example_jp      VARCHAR(300),
    example_en      VARCHAR(300),
    
    -- Spaced repetition fields (SM-2)
    ease_factor     FLOAT         NOT NULL DEFAULT 2.5,
    interval_days   FLOAT         NOT NULL DEFAULT 0.0,
    repetitions     INTEGER       NOT NULL DEFAULT 0,
    due_at          TIMESTAMP     NOT NULL DEFAULT NOW(),
    
    created_at      TIMESTAMP     NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP     NOT NULL DEFAULT NOW()
);

-- Indexes for card queries
CREATE INDEX IF NOT EXISTS idx_cards_deck_id ON cards (deck_id);
CREATE INDEX IF NOT EXISTS idx_cards_due_at ON cards (due_at) WHERE interval_days >= 0;
CREATE INDEX IF NOT EXISTS idx_cards_english ON cards USING gin (to_tsvector('english', english));

-- Check constraint: at least one representation must be filled
ALTER TABLE cards ADD CONSTRAINT chk_card_has_content
    CHECK (
        kanji <> '' OR furigana <> '' OR hiragana <> ''
        OR katakana <> '' OR romaji <> '' OR english <> ''
    );

-- ─────────────────────────────────────────────────────────────
-- Table: study_sessions
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS study_sessions (
    id              SERIAL PRIMARY KEY,
    deck_id         INTEGER       NOT NULL REFERENCES decks(id) ON DELETE CASCADE,
    started_at      TIMESTAMP     NOT NULL DEFAULT NOW(),
    ended_at        TIMESTAMP,
    cards_reviewed  INTEGER       NOT NULL DEFAULT 0,
    correct_count   INTEGER       NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_sessions_deck_id ON study_sessions (deck_id);
CREATE INDEX IF NOT EXISTS idx_sessions_started ON study_sessions (started_at DESC);

-- ─────────────────────────────────────────────────────────────
-- Trigger: auto-update updated_at timestamp
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_decks_updated
    BEFORE UPDATE ON decks
    FOR EACH ROW
    EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER trg_cards_updated
    BEFORE UPDATE ON cards
    FOR EACH ROW
    EXECUTE FUNCTION update_timestamp();

-- ─────────────────────────────────────────────────────────────
-- Views: convenience queries
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE VIEW v_deck_stats AS
SELECT
    d.id,
    d.name,
    COUNT(c.id) AS card_count,
    COUNT(c.id) FILTER (WHERE c.due_at <= NOW() OR c.interval_days = 0) AS due_count
FROM decks d
LEFT JOIN cards c ON c.deck_id = d.id
GROUP BY d.id, d.name;

-- ============================================================
-- End of schema
-- ============================================================
