# Database Schema — Japanese Flashcards

## Tables

### decks
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | SERIAL | PK | Auto-increment primary key |
| name | VARCHAR(100) | NOT NULL, UNIQUE | Deck display name |
| description | VARCHAR(500) | NULLABLE | Optional description |
| sort_order | INTEGER | NOT NULL, DEFAULT 0 | Display order |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | Creation timestamp |
| updated_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | Last modification |

### cards
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | SERIAL | PK | Auto-increment primary key |
| deck_id | INTEGER | FK → decks.id, ON DELETE CASCADE | Parent deck |
| kanji | VARCHAR(50) | NOT NULL, DEFAULT '' | Kanji characters |
| furigana | VARCHAR(50) | NOT NULL, DEFAULT '' | Hiragana reading for kanji |
| hiragana | VARCHAR(50) | NOT NULL, DEFAULT '' | Hiragana form |
| katakana | VARCHAR(50) | NOT NULL, DEFAULT '' | Katakana form |
| romaji | VARCHAR(100) | NOT NULL, DEFAULT '' | Romaji transliteration |
| english | VARCHAR(200) | NOT NULL, DEFAULT '' | English translation |
| notes | TEXT | NULLABLE | Additional notes |
| example_jp | VARCHAR(300) | NULLABLE | Japanese example sentence |
| example_en | VARCHAR(300) | NULLABLE | English example sentence |
| ease_factor | FLOAT | NOT NULL, DEFAULT 2.5 | SRS ease factor |
| interval_days | FLOAT | NOT NULL, DEFAULT 0 | Current review interval (days) |
| repetitions | INTEGER | NOT NULL, DEFAULT 0 | Times seen in session |
| due_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | Next review time |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | Creation timestamp |
| updated_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | Last modification |

### study_sessions
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | SERIAL | PK | Auto-increment primary key |
| deck_id | INTEGER | FK → decks.id, ON DELETE CASCADE | Deck being studied |
| started_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | Session start |
| ended_at | TIMESTAMP | NULLABLE | Session end |
| cards_reviewed | INTEGER | NOT NULL, DEFAULT 0 | Total cards reviewed |
| correct_count | INTEGER | NOT NULL, DEFAULT 0 | Cards answered correctly |

## Indexes
- `idx_cards_deck_id` ON cards(deck_id)
- `idx_cards_due_at` ON cards(due_at) WHERE interval_days >= 0
- `idx_cards_english` ON cards(english) USING gin (for LIKE searches)
- `idx_sessions_deck_id` ON study_sessions(deck_id)

## Constraints
- Card fields are all VARCHAR with DEFAULT '' to allow "empty" representations
- A card must have at least one of: kanji, hiragana, katakana, romaji, english (CHECK constraint)
- deck name is UNIQUE to prevent duplicates
