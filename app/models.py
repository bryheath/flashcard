from datetime import datetime, timedelta
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()


class Deck(db.Model):
    """A collection of flashcards for a specific topic or level."""

    __tablename__ = "decks"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False, unique=True)
    description = db.Column(db.String(500), nullable=True, default="")
    sort_order = db.Column(db.Integer, nullable=False, default=0)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    cards = db.relationship("Card", backref="deck", lazy="dynamic", cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "sort_order": self.sort_order,
            "card_count": len(self.cards),
            "due_count": self.get_due_count(),
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }

    def get_due_count(self):
        """Count cards currently due for review."""
        now = datetime.utcnow()
        return self.cards.filter(
            db.or_(
                Card.due_at <= now,
                Card.interval_days == 0
            )
        ).count()


class Card(db.Model):
    """A single flashcard with Japanese and English representations."""

    __tablename__ = "cards"

    id = db.Column(db.Integer, primary_key=True)
    deck_id = db.Column(db.Integer, db.ForeignKey("decks.id", ondelete="CASCADE"), nullable=False, index=True)

    # Japanese representations
    kanji = db.Column(db.String(50), nullable=False, default="")
    furigana = db.Column(db.String(50), nullable=False, default="")
    hiragana = db.Column(db.String(50), nullable=False, default="")
    katakana = db.Column(db.String(50), nullable=False, default="")
    romaji = db.Column(db.String(100), nullable=False, default="")

    # English representation
    english = db.Column(db.String(200), nullable=False, default="")

    # Additional context
    notes = db.Column(db.Text, nullable=True)
    example_jp = db.Column(db.String(300), nullable=True)
    example_en = db.Column(db.String(300), nullable=True)

    # Spaced repetition fields
    ease_factor = db.Column(db.Float, nullable=False, default=2.5)
    interval_days = db.Column(db.Float, nullable=False, default=0.0)
    repetitions = db.Column(db.Integer, nullable=False, default=0)
    due_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)

    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self, include_srs=True):
        data = {
            "id": self.id,
            "deck_id": self.deck_id,
            "kanji": self.kanji,
            "furigana": self.furigana,
            "hiragana": self.hiragana,
            "katakana": self.katakana,
            "romaji": self.romaji,
            "english": self.english,
            "notes": self.notes,
            "example_jp": self.example_jp,
            "example_en": self.example_en,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
        if include_srs:
            data.update({
                "ease_factor": self.ease_factor,
                "interval_days": self.interval_days,
                "repetitions": self.repetitions,
                "due_at": self.due_at.isoformat() if self.due_at else None,
            })
        return data

    def is_due(self):
        """Check if this card is due for review."""
        now = datetime.utcnow()
        return self.interval_days == 0 or self.due_at <= now


class StudySession(db.Model):
    """Tracks a single study session for analytics."""

    __tablename__ = "study_sessions"

    id = db.Column(db.Integer, primary_key=True)
    deck_id = db.Column(db.Integer, db.ForeignKey("decks.id", ondelete="CASCADE"), nullable=False, index=True)
    started_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    ended_at = db.Column(db.DateTime, nullable=True)
    cards_reviewed = db.Column(db.Integer, nullable=False, default=0)
    correct_count = db.Column(db.Integer, nullable=False, default=0)

    def to_dict(self):
        return {
            "id": self.id,
            "deck_id": self.deck_id,
            "started_at": self.started_at.isoformat() if self.started_at else None,
            "ended_at": self.ended_at.isoformat() if self.ended_at else None,
            "cards_reviewed": self.cards_reviewed,
            "correct_count": self.correct_count,
            "accuracy": (self.correct_count / self.cards_reviewed) if self.cards_reviewed > 0 else 0.0,
        }
