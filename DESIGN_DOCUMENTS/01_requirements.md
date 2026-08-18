# Requirements Document — Japanese Flashcards

## Functional Requirements

### FR-1: Deck Management
- FR-1.1: Create a new deck with a name and optional description.
- FR-1.2: Edit a deck's name and description.
- FR-1.3: Delete a deck (with confirmation; cascades to cards).
- FR-1.4: Select multiple decks for bulk operations (delete, export).
- FR-1.5: Rearrange decks via drag-and-drop (desktop) or up/down buttons (mobile).
- FR-1.6: Display card count per deck.

### FR-2: Card Management
- FR-2.1: Create a card with:
  - Japanese text (Kanji)
  - Furigana (Hiragana reading overlaid on Kanji)
  - Hiragana-only form
  - Katakana form
  - Romaji transliteration
  - English meaning/translation
  - Optional: additional notes, example sentences
- FR-2.2: Edit an existing card.
- FR-2.3: Delete a single or multiple cards.
- FR-2.4: Cards belong to exactly one deck.
- FR-2.5: Search cards by any language field.

### FR-3: Study Session
- FR-3.1: Start a study session for a selected deck.
- FR-3.2: Display cards in due-order (spaced repetition).
- FR-3.3: Flip card to reveal answer.
- FR-3.4: Grade card: Again / Hard / Good / Easy.
- FR-3.5: Update scheduling metadata based on grade.
- FR-3.6: End session when all due cards reviewed or user stops.
- FR-3.7: Display session stats (cards reviewed, accuracy).

### FR-4: Text-to-Speech
- FR-4.1: Speak Japanese text using browser TTS (ja-JP voice).
- FR-4.2: Trigger on card flip or explicit button press.
- FR-4.3: Handle gracefully if no Japanese voice available.

### FR-5: Import/Export
- FR-5.1: Export deck(s) as JSON file.
- FR-5.2: Import cards from JSON file into a deck.

## Non-Functional Requirements

### NFR-1: Performance
- NFR-1.1: API response time < 200ms for CRUD operations.
- NFR-1.2: Page initial load < 2s on 4G connection.
- NFR-1.3: Drag-and-drop reordering at 60fps.

### NFR-2: Mobile Compatibility
- NFR-2.1: Responsive layout (min-width: 320px).
- NFR-2.2: Touch-friendly tap targets (min 44px).
- NFR-2.3: No hover-dependent interactions without touch fallback.

### NFR-3: Accessibility
- NFR-3.1: ARIA labels on interactive elements.
- NFR-3.2: Sufficient color contrast (WCAG AA).
- NFR-3.3: Keyboard navigable.

### NFR-4: Deployment
- NFR-4.1: Runs on shared hosting (Python 3.9+, PostgreSQL 12+).
- NFR-4.2: No Docker, no containers.
- NFR-4.3: WSGI-compatible for Passenger or Gunicorn.
- NFR-4.4: Configurable via environment variables.

### NFR-5: Security
- NFR-5.1: Input validation on all endpoints.
- NFR-5.2: Parameterized queries (SQLAlchemy).
- NFR-5.3: No hardcoded secrets.
- NFR-5.4: CSRF protection on state-changing endpoints.

### NFR-6: Aesthetics
- NFR-6.1: Dark color scheme (not blinding white).
- NFR-6.2: Smooth animations (CSS transitions, no jank).
- NFR-6.3: Clean typography with Japanese font support.
