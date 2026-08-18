# API Design — Japanese Flashcards

## Base URL
`/api/v1`

## Conventions
- All responses are JSON.
- Errors return appropriate HTTP codes with `{ "error": "message" }`.
- List endpoints support `?page=` and `?per_page=` (default 20).
- Timestamps are ISO 8601 UTC.

## Endpoints

### Decks

| Method | Path | Description |
|--------|------|-------------|
| GET | `/decks` | List all decks with card counts |
| POST | `/decks` | Create a new deck |
| PUT | `/decks/:id` | Update deck name/description |
| DELETE | `/decks/:id` | Delete deck and all its cards |
| PUT | `/decks/reorder` | Reorder decks (bulk) |
| GET | `/decks/:id/export` | Export deck as JSON file |

### Cards

| Method | Path | Description |
|--------|------|-------------|
| GET | `/decks/:deck_id/cards` | List cards in a deck |
| POST | `/decks/:deck_id/cards` | Create a card in a deck |
| PUT | `/cards/:id` | Update a card |
| DELETE | `/cards/:id` | Delete a card |
| GET | `/search?q=` | Search cards across all decks |

### Study

| Method | Path | Description |
|--------|------|-------------|
| POST | `/study/:deck_id/start` | Begin study session, returns due cards |
| POST | `/study/:session_id/grade` | Grade a card, returns next card |
| POST | `/study/:session_id/finish` | End session, returns stats |

## Request/Response Examples

### Create Deck
POST /api/v1/decks
Content-Type: application/json

{
"name": "N5 Kanji",
"description": "Basic N5 level kanji"
}

→ 201 Created
{
"id": 1,
"name": "N5 Kanji",
"description": "Basic N5 level kanji",
"sort_order": 0,
"card_count": 0,
"created_at": "2024-06-15T10:30:00Z"
}


### Reorder Decks
PUT /api/v1/decks/reorder
Content-Type: application/json

{
"ids": [3, 1, 2]
}

→ 200 OK
[
{ "id": 3, "sort_order": 0, ... },
{ "id": 1, "sort_order": 1, ... },
{ "id": 2, "sort_order": 2, ... }
]


### Grade Card
POST /api/v1/study/5/grade
Content-Type: application/json

{
"card_id": 42,
"rating": "good"
}

→ 200 OK
{
"next_card": { ... },
"session_progress": { "reviewed": 12, "total": 35 }
}