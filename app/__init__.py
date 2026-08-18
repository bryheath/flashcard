from flask import Flask, jsonify, render_template, request
from flask_cors import CORS
from app.config import config_by_name
from app.models import db


def create_app(config_name="development"):
    """Create and configure the Flask application."""
    app = Flask(__name__, static_folder="../static", template_folder="../templates")

    cfg = config_by_name[config_name]
    app.config["SQLALCHEMY_DATABASE_URI"] = cfg.SQLALCHEMY_DATABASE_URI
    app.config["SECRET_KEY"] = cfg.SECRET_KEY
    app.config["MAX_CONTENT_LENGTH"] = cfg.MAX_CONTENT_LENGTH

    # Initialize extensions
    db.init_app(app)
    CORS(app, origins=cfg.CORS_ORIGINS)

    # Register blueprints
    from app.routes.decks import bp as decks_bp
    from app.routes.cards import bp as cards_bp
    from app.routes.study import bp as study_bp

    app.register_blueprint(decks_bp)
    app.register_blueprint(cards_bp)
    app.register_blueprint(study_bp)

    # SPA shell for all non-API routes
    @app.route("/")
    def index():
        return render_template("index.html")

    @app.errorhandler(404)
    def not_found(e):
        if request.path.startswith("/api/"):
            return jsonify({"error": "Resource not found."}), 404
        return render_template("index.html")

    @app.errorhandler(500)
    def internal_error(e):
        db.session.rollback()
        if request.path.startswith("/api/"):
            return jsonify({"error": "Internal server error."}), 500
        return render_template("index.html"), 500

    return app
