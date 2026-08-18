# UI/UX Design — Japanese Flashcards

## Color Palette (Dark Theme)

| Token | Value | Usage |
|-------|-------|-------|
| `--bg-primary` | `#0f0f1a` | Page background |
| `--bg-surface` | `#1a1a2e` | Card/panel backgrounds |
| `--bg-elevated` | `#16213e` | Hover states, modals |
| `--accent` | `#ff6b6b` | Primary actions, highlights |
| `--accent-secondary` | `#4ecdc4` | Success, secondary actions |
| `--text-primary` | `#e8e8f0` | Main text |
| `--text-secondary` | `#9898b0` | Labels, metadata |
| `--border` | `#2a2a4a` | Subtle borders |
| `--danger` | `#ff4757` | Delete, error states |
| `--warning` | `#feca58` | Warnings, pending |

## Typography

| Element | Font | Size | Weight |
|---------|------|------|--------|
| Japanese (Kanji/Hiragana/Katakana) | "Noto Sans JP", system-ui | 1.5rem–3rem | 400–700 |
| English / UI text | system-ui, -apple-system | 0.875rem–1.25rem | 400–600 |
| Headings | system-ui | 1.25rem–2rem | 600 |
| Code/Romaji | "JetBrains Mono", monospace | 0.9rem | 400 |

## Layout (Desktop)

┌─────────────────────────────────────────────────────────┐
│  Header: Logo + Deck Name + Session Controls           │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │              Main Content Area                  │   │
│  │                                                 │   │
│  │  [Deck Grid View] / [Card Study View]          │   │
│  │  [Card Editor Form]                             │   │
│  │                                                 │   │
│  └─────────────────────────────────────────────────┘   │
│                                                         │
├─────────────────────────────────────────────────────────┤
│  Footer: Navigation / Quick Stats                      │
└─────────────────────────────────────────────────────────┘


## Layout (Mobile)

Single column, full-width cards, bottom navigation bar.

## Views

### 1. Deck List View
- Grid of deck cards (2-col desktop, 1-col mobile)
- Each card shows: name, description, card count, due count
- Drag handle for reordering (desktop) / up-down arrows (mobile)
- Multi-select checkboxes appear on long-press or explicit toggle
- FAB (floating action button) for "New Deck"

### 2. Card Study View
- Centered flashcard with flip animation (3D transform)
- Front: Japanese (large), Romaji (small below)
- Back: English, example sentences, notes
- Grade buttons: Again / Hard / Good / Easy (bottom bar)
- Progress bar showing session completion
- TTS button to hear Japanese pronunciation

### 3. Card Editor View
- Form with labeled fields for each representation
- Preview panel showing how card will look
- Save / Cancel / Delete actions
- Example sentence input (optional)

## Interactions

| Action | Animation |
|--------|-----------|
| Card flip | 3D rotateY, 400ms ease |
| Deck drag | Transform + shadow, snap to grid |
| Button press | Scale(0.97), 150ms |
| List item appear | Fade-in + translateY(10px), 200ms |
| Delete confirm | Slide-up modal, backdrop blur |

## Accessibility
- All interactive elements have `aria-label`
- Focus trap in modals
- Color contrast ≥ 4.5:1 for body text
- Keyboard: Tab navigation, Enter to activate, Escape to close