# Scope Document — Japanese Flashcards

## In Scope (MVP)

| Feature | Priority | Notes |
|---------|----------|-------|
| Deck CRUD + reordering | P0 | Core feature |
| Card CRUD with JP fields | P0 | Core feature |
| Study session with SRS | P0 | Core feature |
| Responsive dark UI | P0 | Required |
| TTS for Japanese | P1 | Nice-to-have, zero cost |
| UI sound effects | P2 | Subtle, optional toggle |
| JSON export/import | P1 | Portability |
| Search/filter cards | P1 | Quality of life |
| Session statistics | P2 | Motivational |

## Out of Scope (v1)

| Feature | Reason |
|---------|--------|
| User accounts / auth | Single-user local deployment; can add later |
| Image/audio on cards | Complexity; Japanese text is the focus |
| Kanji stroke order display | Requires SVG assets; future iteration |
| Offline mode (PWA) | Shared hosting constraints; revisit |
| Multi-language support beyond JP/EN | Scope creep |
| Gamification / leaderboards | Out of MVP scope |
| Collaborative decks | Requires auth + real-time |

## Assumptions
- Single user (no authentication in v1).
- PostgreSQL accessible via standard connection string.
- Python 3.9+ available on host.
- Browser supports Web Speech API (all modern browsers do).
