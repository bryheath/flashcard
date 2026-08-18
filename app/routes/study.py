from datetime import datetime
from flask import Blueprint, request, jsonify
from app.models import db, Deck, Card, StudySession
from app.services.scheduling import SchedulingService

bp = Blueprint("study", __name__, url_prefix="/api/v1")


@bp.route("/study/<int:deck_id>/start", methods=["POST"])
def start_session(deck_id):
    """
    Start a study session for a deck.
    
    Returns the list of cards due for review (up to 50).
    """
    deck = Deck.query.get_or_404(deck_id)

    now = datetime.utcnow()
    due_cards = Card.query.filter(
        db.and_(
            Card.deck_id == deck_id,
            db.or_(
                Card.due_at <= now,
                Card.interval_days == 0  # new cards always shown
            )
        )
    ).order_by(Card.due_at).limit(50).all()

    session = StudySession(deck_id=deck_id)
    db.session.add(session)
    db.session.commit()

    return jsonify({
        "session_id": session.id,
        "deck_id": deck_id,
        "cards": [card.to_dict(include_srs=False) for card in due_cards],
        "total_due": len(due_cards),
    })


@bp.route("/study/<int:session_id>/grade", methods=["POST"])
def grade_card(session_id):
    """
    Grade a card during a study session.
    
    Body: { "card_id": int, "rating": "again"|"hard"|"good"|"easy" }
    Returns the next due card or None if session is complete.
    """
    session = StudySession.query.get_or_404(session_id)
    data = request.get_json() or {}

    card_id = data.get("card_id")
    rating = data.get("rating", "good")

    if not card_id:
        return jsonify({"error": "card_id is required."}), 400

    card = Card.query.get_or_404(card_id)

    # Validate rating
    if rating not in SchedulingService.RATINGS:
        return jsonify({"error": f"Invalid rating. Must be one of: {list(SchedulingService.RATINGS.keys())}"}), 400

    # Apply scheduling update
    new_values = SchedulingService.calculate(card, rating)
    card.ease_factor = new_values["ease_factor"]
    card.interval_days = new_values["interval_days"]
    card.repetitions = new_values["repetitions"]
    card.due_at = new_values["due_at"]

    # Update session stats
    session.cards_reviewed += 1
    if rating != "again":
        session.correct_count += 1

    db.session.commit()

    # Find next due card in the same deck
    now = datetime.utcnow()
    next_card = Card.query.filter(
        db.and_(
            Card.deck_id == session.deck_id,
            db.or_(
                Card.due_at <= now,
                Card.interval_days == 0
            ),
            Card.id != card_id
        )
    ).order_by(Card.due_at).first()

    return jsonify({
        "next_card": next_card.to_dict(include_srs=False) if next_card else None,
        "session_progress": {
            "reviewed": session.cards_reviewed,
            "correct": session.correct_count,
        },
    })


@bp.route("/study/<int:session_id>/finish", methods=["POST"])
def finish_session(session_id):
    """End a study session and return final statistics."""
    session = StudySession.query.get_or_404(session_id)

    if session.ended_at:
        return jsonify({"error": "Session already ended."}), 400

    session.ended_at = datetime.utcnow()
    db.session.commit()

    return jsonify({
        "session_id": session.id,
        "stats": {
            "cards_reviewed": session.cards_reviewed,
            "correct": session.correct_count,
            "accuracy": (session.correct_count / session.cards_reviewed) if session.cards_reviewed > 0 else 0.0,
            "duration_seconds": (session.ended_at - session.started_at).total_seconds(),
        },
    })
