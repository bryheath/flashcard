markdown
# UML Diagrams — Japanese Flashcards

## Class Diagram (Backend)

┌─────────────────────────────────────────────────────────────┐
│                        FlaskApp                             │
├─────────────────────────────────────────────────────────────┤
│ + create_app() → App                                        │
│ + register_routes(app)                                      │
│ + register_models(app)                                      │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                        Deck (Model)                         │
├─────────────────────────────────────────────────────────────┤
│ - id: int (PK)                                              │
│ - name: str(100)                                            │
│ - description: str(500)                                     │
│ - sort_order: int                                           │
│ - created_at: datetime                                      │
│ - updated_at: datetime                                      │
├─────────────────────────────────────────────────────────────┤
│ + to_dict() → dict                                          │
│ + rename(name, desc)                                        │
└─────────────────────────────────────────────────────────────┘
│
│ 1
│
│ *
┌────────▼────────────────────────────────────────────────────┐
│                        Card (Model)                         │
├─────────────────────────────────────────────────────────────┤
│ - id: int (PK)                                              │
│ - deck_id: int (FK → Deck.id)                               │
│ - kanji: str(50)                                             │
│ - furigana: str(50)                                          │
│ - hiragana: str(50)                                          │
│ - katakana: str(50)                                          │
│ - romaji: str(100)                                           │
│ - english: str(200)                                          │
│ - notes: text (nullable)                                     │
│ - example_jp: str(300) (nullable)                            │
│ - example_en: str(300) (nullable)                            │
│ - ease_factor: float (default 2.5)                          │
│ - interval_days: float (default 0)                           │
│ - repetitions: int (default 0)                               │
│ - due_at: datetime                                           │
│ - created_at: datetime                                       │
│ - updated_at: datetime                                       │
├─────────────────────────────────────────────────────────────┤
│ + to_dict() → dict                                          │
│ + grade(rating) → void  [updates SRS fields]                │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                   StudySession (Model)                      │
├─────────────────────────────────────────────────────────────┤
│ - id: int (PK)                                              │
│ - deck_id: int (FK → Deck.id)                               │
│ - started_at: datetime                                      │
│ - ended_at: datetime (nullable)                              │
│ - cards_reviewed: int (default 0)                            │
│ - correct_count: int (default 0)                             │
├─────────────────────────────────────────────────────────────┤
│ + get_due_cards(limit) → [Card]                             │
│ + record_grade(card_id, rating)                             │
│ + finish() → dict (stats)                                    │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                    SchedulingService                        │
├─────────────────────────────────────────────────────────────┤
│ - BASE_INTERVAL: float = 1.0                                │
├─────────────────────────────────────────────────────────────┤
│ + calculate(card, rating) → (new_interval, new_ease)        │
│ + get_due_cards(query) → [Card]                             │
└─────────────────────────────────────────────────────────────┘


## Sequence Diagram: Study Session

User          Browser         Flask API        Scheduling      PostgreSQL
│               │                │                │              │
│──click Start──▶│               │                │              │
│               │──GET /api/study/session/:deck_id──▶│           │
│               │                │──get_due_cards()──▶│          │
│               │                │                │──SELECT...──▶│
│               │                │                │◀──rows──────│
│               │                │◀──[Card]────────│           │
│               │◀──JSON cards───│                │              │
│◀──render card─│               │                │              │
│               │                │                │              │
│──click Flip──▶│               │                │              │
│◀──show answer─│               │                │              │
│               │                │                │              │
│──grade (Good)─▶│               │                │              │
│               │──POST /api/study/grade──────────▶│           │
│               │                │──calculate()────▶│           │
│               │                │◀──(interval,ease)│           │
│               │                │──UPDATE card───▶│──UPDATE───▶│
│               │◀──next card───│                │              │
│◀──render──────│               │                │              │
│               │                │                │              │
│──click Stop──▶│               │                │              │
│               │──POST /api/study/finish────────▶│           │
│               │                │──UPDATE session▶│──UPDATE───▶│
│               │◀──stats────────│                │              │
│◀──show stats──│               │                │              │


## State Diagram: Card SRS

     ┌──────────────────────────────────────┐
     │          NEW (interval=0)            │
     └──────────────┬───────────────────────┘
                    │ grade: Any
                    ▼
     ┌──────────────────────────────────────┐
     │      LEARNING (interval < 1 day)     │
     └──────────────┬───────────────────────┘
                    │ interval >= 1 day
                    ▼
     ┌──────────────────────────────────────┐
     │      REVIEWING (interval >= 1 day)   │
     │   ease_factor adjusts per grade      │
     └──────────────────────────────────────┘
Grades:
Again → interval resets to 0, repetitions reset
Hard  → interval × 1.3, ease -0.15
Good  → interval × ease_factor (standard)
Easy  → interval × ease_factor × 1.5, ease +0.25