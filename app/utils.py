import json
from datetime import datetime


def validate_card_data(data: dict) -> dict:
    """
    Validate and sanitize card creation/update data.

    Ensures at least one representation is present.
    Truncates fields to max length.
    """
    required_fields = ["kanji", "furigana", "hiragana", "katakana", "romaji", "english"]

    sanitized = {}
    for field in required_fields:
        value = data.get(field, "")
        if not isinstance(value, str):
            value = str(value)
        max_len = 100 if field == "romaji" else 200 if field == "english" else 50
        sanitized[field] = value.strip()[:max_len]

    # At least one representation must be non-empty
    jp_fields = [sanitized[f] for f in ["kanji", "furigana", "hiragana", "katakana", "romaji"]]
    if not any(jp_fields) and not sanitized["english"]:
        raise ValueError("Card must have at least one representation (Japanese or English).")

    # Optional fields
    notes = data.get("notes")
    sanitized["notes"] = notes.strip()[:1000] if notes else None

    example_jp = data.get("example_jp")
    sanitized["example_jp"] = example_jp.strip()[:300] if example_jp else None

    example_en = data.get("example_en")
    sanitized["example_en"] = example_en.strip()[:300] if example_en else None

    return sanitized


def validate_deck_data(data: dict) -> dict:
    """Validate deck name and description."""
    name = data.get("name", "")
    if not isinstance(name, str) or not name.strip():
        raise ValueError("Deck name is required.")
    if len(name) > 100:
        raise ValueError("Deck name must be 100 characters or fewer.")

    description = data.get("description", "")
    if not isinstance(description, str):
        description = ""
    if len(description) > 500:
        description = description[:500]

    return {
        "name": name.strip(),
        "description": description.strip(),
    }


def export_deck_to_json(deck, cards: list) -> str:
    """Serialize a deck and its cards to a JSON string for export."""
    data = {
        "version": 1,
        "exported_at": datetime.utcnow().isoformat(),
        "deck": {
            "name": deck.name,
            "description": deck.description,
        },
        "cards": [card.to_dict(include_srs=False) for card in cards],
    }
    return json.dumps(data, indent=2, ensure_ascii=False)


def import_data_from_json(file_content: str) -> dict:
    """Parse and validate imported JSON data."""
    try:
        data = json.loads(file_content)
    except json.JSONDecodeError:
        raise ValueError("Invalid JSON format.")

    if "version" not in data or "cards" not in data:
        raise ValueError("Invalid import file: missing required fields.")

    cards = []
    for card_data in data["cards"]:
        validated = validate_card_data(card_data)
        cards.append(validated)

    return {
        "deck_name": data.get("deck", {}).get("name", "Imported Deck"),
        "description": data.get("deck", {}).get("description", ""),
        "cards": cards,
    }
