from flask import Blueprint, request, jsonify
from app.models import db, Deck
from app.utils import validate_deck_data

bp = Blueprint("decks", __name__, url_prefix="/api/v1")


@bp.route("/decks", methods=["GET"])
def list_decks():
    """List all decks ordered by sort_order with card counts."""
    decks = Deck.query.order_by(Deck.sort_order).all()
    return jsonify([deck.to_dict() for deck in decks])


@bp.route("/decks", methods=["POST"])
def create_deck():
    """Create a new deck."""
    data = request.get_json() or {}

    try:
        validated = validate_deck_data(data)
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    # Check for duplicate name
    existing = Deck.query.filter_by(name=validated["name"]).first()
    if existing:
        return jsonify({"error": f"Deck named '{validated['name']}' already exists."}), 409

    deck = Deck(
        name=validated["name"],
        description=validated["description"],
        sort_order=Deck.query.count(),  # append to end
    )
    db.session.add(deck)
    db.session.commit()

    return jsonify(deck.to_dict()), 201


@bp.route("/decks/<int:deck_id>", methods=["PUT"])
def update_deck(deck_id):
    """Update a deck's name and/or description."""
    deck = Deck.query.get_or_404(deck_id)
    data = request.get_json() or {}

    try:
        validated = validate_deck_data(data)
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    # Check name uniqueness if changing
    if validated["name"] != deck.name:
        existing = Deck.query.filter_by(name=validated["name"]).first()
        if existing and existing.id != deck_id:
            return jsonify({"error": f"Deck named '{validated['name']}' already exists."}), 409

    deck.name = validated["name"]
    deck.description = validated["description"]
    db.session.commit()

    return jsonify(deck.to_dict())


@bp.route("/decks/<int:deck_id>", methods=["DELETE"])
def delete_deck(deck_id):
    """Delete a deck and cascade-delete all its cards."""
    deck = Deck.query.get_or_404(deck_id)
    db.session.delete(deck)
    db.session.commit()

    return jsonify({"message": "Deck deleted."})


@bp.route("/decks/reorder", methods=["PUT"])
def reorder_decks():
    """
    Reorder decks by providing a list of deck IDs in desired order.
    
    Body: { "ids": [3, 1, 2] }
    """
    data = request.get_json() or {}
    ids = data.get("ids", [])

    if not isinstance(ids, list) or len(ids) == 0:
        return jsonify({"error": "Provide a non-empty list of deck IDs."}), 400

    # Validate all IDs exist
    for deck_id in ids:
        if not isinstance(deck_id, int):
            return jsonify({"error": "All IDs must be integers."}), 400

    decks = Deck.query.filter(Deck.id.in_(ids)).all()
    if len(decks) != len(ids):
        return jsonify({"error": "One or more deck IDs not found."}), 404

    # Update sort_order
    for index, deck_id in enumerate(ids):
        deck = Deck.query.get(deck_id)
        deck.sort_order = index

    db.session.commit()

    all_decks = Deck.query.order_by(Deck.sort_order).all()
    return jsonify([deck.to_dict() for deck in all_decks])
