from flask import Flask, send_from_directory, request

from config import Config
from extensions import init_db
from models.super_admin import seed_default_super_admin

from routes.auth_routes import auth_bp
from routes.campaign_routes import campaign_bp
from routes.payment_routes import payment_bp
from routes.admin_routes import admin_bp
from routes.individual_routes import individual_bp


def _apply_cors(app):
    """Minimal same-effect replacement for flask-cors so the backend has zero
    third-party runtime dependencies beyond Flask itself."""
    @app.after_request
    def add_cors_headers(response):
        origin = request.headers.get('Origin')
        if origin in Config.CORS_ORIGINS:
            response.headers['Access-Control-Allow-Origin'] = origin
            response.headers['Access-Control-Allow-Credentials'] = 'true'
            response.headers['Access-Control-Allow-Headers'] = 'Content-Type'
            response.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS'
        return response

    @app.before_request
    def handle_preflight():
        if request.method == 'OPTIONS':
            return '', 204


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    app.secret_key = Config.SECRET_KEY

    _apply_cors(app)

    app.register_blueprint(auth_bp)
    app.register_blueprint(campaign_bp)
    app.register_blueprint(payment_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(individual_bp)

    # Serve uploaded campaign photos & registration certificates
    @app.route('/uploads/<path:subpath>')
    def uploaded_file(subpath):
        return send_from_directory(Config.UPLOAD_ROOT, subpath)

    @app.route('/api/health')
    def health():
        return {'status': 'ok'}

    return app


app = create_app()

if __name__ == '__main__':
    init_db(app)
    seed_default_super_admin()
    print('\n✅ E-Raise Flask backend running at http://localhost:5000\n')
    app.run(debug=True, port=5000)
