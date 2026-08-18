# Object Graphs — Japanese Flashcards

## Domain Object Graph

┌──────────────┐         ┌──────────────┐
│   Deck       │ 1     * │   Card       │
│              │─────────│              │
│ • name       │         │ • kanji      │
│ • desc       │         │ • furigana   │
│ • sort_order │         │ • hiragana   │
│              │         │ • katakana   │
└──────┬───────┘         │ • romaji     │
│                 │ • english    │
│ 1               │ • notes      │
│                 │ • example_jp │
│ *               │ • example_en │
┌──────▼───────┐         │ ─────────────│
│StudySession  │         │ SRS Fields:  │
│              │         │ • ease_factor│
│ • started_at │         │ • interval   │
│ • ended_at   │         │ • repetitions│
│ • reviewed   │         │ • due_at     │
│ • correct    │         └──────────────┘
└──────────────┘


## API Object Graph (JSON)

### Deck JSON
```json
{
  "id": 1,
  "name": "N5 Kanji",
  "description": "Basic N5 level kanji characters",
  "sort_order": 0,
  "card_count": 45,
  "due_count": 12,
  "created_at": "2024-01-01T00:00:00Z",
  "updated_at": "2024-06-15T10:30:00Z"
}
Card JSON
json
{
  "id": 1,
  "deck_id": 1,
  "kanji": "山",
  "furigana": "やま",
  "hiragana": "やま",
  "katakana": "ヤマ",
  "romaji": "yama",
  "english": "mountain",
  "notes": "Also used in compounds like 富士山 (Fujisan)",
  "example_jp": "富士山は日本にあります。",
  "example_en": "Mount Fuji is in Japan.",
  "ease_factor": 2.5,
  "interval_days": 3.0,
  "repetitions": 4,
  "due_at": "2024-06-18T10:00:00Z",
  "created_at": "2024-01-01T00:00:00Z",
  "updated_at": "2024-06-15T10:30:00Z"
}
Study Session JSON (response)
json
{
  "session_id": 1,
  "deck_id": 1,
  "cards": [ /* array of card objects */ ],
  "stats": {
    "reviewed": 25,
    "correct": 22,
    "accuracy": 0.88
  }
}
Request/Response Graph
Client ──POST /api/decks──▶ Server
Body: { name, description }
Response: 201 + Deck JSON

Client ──PUT /api/decks/reorder──▶ Server
Body: { ids: [3, 1, 2] }  // new sort order
Response: 200 + updated Deck list

Client ──POST /api/cards──▶ Server
Body: { deck_id, kanji, furigana, hiragana, katakana, romaji, english, ... }
Response: 201 + Card JSON

Client ──POST /api/study/:deck_id/grade──▶ Server
Body: { card_id, rating: "good" }
Response: 200 + next Card JSON or session summary