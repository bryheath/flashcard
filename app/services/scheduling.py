from datetime import datetime, timedelta


class SchedulingService:
    """
    Implements SM-2 spaced repetition scheduling.

    Ratings:
        "again"  → card forgotten, reset to learning state
        "hard"   → barely remembered, short interval
        "good"   → standard recall, normal interval
        "easy"   → easily recalled, extended interval
    """

    RATINGS = {
        "again": {"interval_mult": 0.0, "ease_delta": -0.25, "reps_reset": True},
        "hard": {"interval_mult": 1.3, "ease_delta": -0.15, "reps_reset": False},
        "good": {"interval_mult": 1.0, "ease_delta": 0.0, "reps_reset": False},
        "easy": {"interval_mult": 1.5, "ease_delta": 0.25, "reps_reset": False},
    }

    MIN_EASE = 1.3
    MAX_EASE = 2.8
    MAX_INTERVAL = 365.0  # days

    @classmethod
    def calculate(cls, card, rating: str) -> dict:
        """
        Calculate new SRS values based on current state and rating.

        Args:
            card: A Card model instance with ease_factor, interval_days, repetitions.
            rating: One of "again", "hard", "good", "easy".

        Returns:
            Dict with updated ease_factor, interval_days, repetitions, due_at.
        """
        if rating not in cls.RATINGS:
            raise ValueError(f"Invalid rating: {rating}")

        config = cls.RATINGS[rating]
        current_ease = card.ease_factor
        current_interval = card.interval_days
        current_reps = card.repetitions

        # Update ease factor (bounded)
        new_ease = max(cls.MIN_EASE, min(cls.MAX_EASE, current_ease + config["ease_delta"]))

        # Update repetitions
        if config["reps_reset"]:
            new_reps = 0
        else:
            new_reps = current_reps + 1

        # Calculate new interval
        if rating == "again":
            # Reset to learning: show again in 10 minutes
            new_interval = 0.0
            due_at = datetime.utcnow() + timedelta(minutes=10)
        elif current_reps == 0 and rating != "easy":
            # First successful review: interval = 1 day (or fraction for hard)
            new_interval = cls.RATINGS[rating]["interval_mult"] * 1.0
            due_at = datetime.utcnow() + timedelta(hours=new_interval * 24)
        else:
            # Subsequent reviews: multiply by ease factor
            base_interval = current_interval if current_interval > 0 else 1.0
            new_interval = base_interval * new_ease * cls.RATINGS[rating]["interval_mult"]
            new_interval = min(new_interval, cls.MAX_INTERVAL)
            due_at = datetime.utcnow() + timedelta(days=new_interval)

        return {
            "ease_factor": round(new_ease, 2),
            "interval_days": round(new_interval, 2),
            "repetitions": new_reps,
            "due_at": due_at,
        }
