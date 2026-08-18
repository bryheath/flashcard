from flask import Blueprint, request, jsonify
from app.models import db, Deck, Card
from app.utils import validate_card_data

bp = Blueprint("cards", __name__, url_prefix="/api/v1")


@bp.route("/decks/<int:deck_id>/cards", methods=["GET"])
def list_cards(deck_id):
    """List all cards in a deck."""
    deck = Deck.query.get_or_404(deck_id)
    cards = Card.query.filter_by(deck_id=deck_id).order_by(Card.created_at).all()
    return jsonify([card.to_dict() for card in cards])


@bp.route("/decks/<int:deck_id>/cards", methods=["POST"])
def create_card(deck_id):
    """Create a new card in the specified deck."""
    deck = Deck.query.get_or_404(deck_id)
    data = request.get_json() or {}

    try:
        validated = validate_card_data(data)
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    card = Card(
        deck_id=deck_id,
        **validated
    )
    db.session.add(card)
    db.session.commit()

    return jsonify(card.to_dict()), 201


@bp.route("/cards/<int:card_id>", methods=["PUT"])
def update_card(card_id):
    """Update an existing card."""
    card = Card.query.get_or_404(card_id)
    data = request.get_json() or {}

    try:
        validated = validate_card_data(data)
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    for key, value in validated.items():
        setattr(card, key, value)

    db.session.commit()
    return jsonify(card.to_dict())


@bp.route("/cards/<int:card_id>", methods=["DELETE"])
def delete_card(card_id):
    """Delete a single card."""
    card = Card.query.get_or_404(card_id)
    db.session.delete(card)
    db.session.commit()

    return jsonify({"message": "Card deleted."})


@bp.route("/search", methods=["GET"])
def search_cards():
    """
    Search cards across all decks by any text field.
    
    Query params: ?q=search_term&deck_id=optional_filter
    """
    query = request.args.get("q", "").strip()
    deck_id = request.args.get("deck_id", type=int)

    if not query:
        return jsonify([])

    search_pattern = f"%{query}%"
    query_obj = Card.query

    if deck_id:
        query_obj = query_obj.filter(Card.deck_id == deck_id)

    results = query_obj.filter(
        db.or_(
            Card.kanji.ilike(search_pattern),
            Card.furigana.ilike(search_pattern),
            Card.hiragana.ilike(search_pattern),
            Card.katakana.ilike(search_pattern),
            Card.romaji.ilike(search_pattern),
            Card.english.ilike(search_pattern),
        )
    ).limit(50).all()

    return jsonify([card.to_dict() for card in results])
