import os
import re
import time
import traceback
import urllib.parse
from datetime import datetime
from collections import defaultdict
from flask import Flask, render_template, request, send_from_directory, jsonify
from flask_mail import Mail, Message

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

app = Flask(
    __name__,
    static_folder=os.path.join(BASE_DIR, 'static'),
    template_folder=os.path.join(BASE_DIR, 'templates')
)

@app.context_processor
def inject_globals():
    return {'current_year': datetime.now().year}

# ===== SECURITY CONFIGURATION =====
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY') or os.urandom(32).hex()
app.config['MAX_CONTENT_LENGTH'] = 500 * 1024  # Max 500 KB payload to prevent memory exhaustion / DoS
app.config['SESSION_COOKIE_HTTPONLY'] = True
app.config['SESSION_COOKIE_SAMESITE'] = 'Lax'
app.config['SESSION_COOKIE_SECURE'] = (
    os.environ.get('SESSION_COOKIE_SECURE', '').lower() in ('true', '1')
    or os.environ.get('VERCEL') == '1'
)

# ===== VERCEL SERVERLESS WSGI PATH REWRITE MIDDLEWARE =====
class VercelPathMiddleware:
    def __init__(self, wsgi_app):
        self.wsgi_app = wsgi_app

    def __call__(self, environ, start_response):
        qs = environ.get('QUERY_STRING', '')
        if '__vercel_route__' in qs:
            params = urllib.parse.parse_qs(qs, keep_blank_values=True)
            routes = params.pop('__vercel_route__', ['/'])
            target_route = routes[0] if routes else '/'

            while target_route.startswith('//'):
                target_route = target_route[1:]
            if not target_route.startswith('/'):
                target_route = '/' + target_route
            if len(target_route) > 1 and target_route.endswith('/'):
                target_route = target_route.rstrip('/')

            environ['PATH_INFO'] = target_route

            # Reconstruct clean query string without __vercel_route__
            pairs = []
            for k, vs in params.items():
                for v in vs:
                    pairs.append((k, v))
            environ['QUERY_STRING'] = urllib.parse.urlencode(pairs)
        elif environ.get('PATH_INFO') in ('/api', '/api/', '/api/index', '/api/index.py'):
            environ['PATH_INFO'] = '/'

        return self.wsgi_app(environ, start_response)

app.wsgi_app = VercelPathMiddleware(app.wsgi_app)

# ===== LOAD .ENV FILE IF PRESENT =====
env_path = os.path.join(BASE_DIR, '.env')
if os.path.exists(env_path):
    with open(env_path, 'r', encoding='utf-8') as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith('#') and '=' in line:
                key, val = line.split('=', 1)
                os.environ.setdefault(key.strip(), val.strip().strip('"').strip("'"))

# ===== FLASK-MAIL CONFIGURATION =====
app.config['MAIL_SERVER'] = os.environ.get('MAIL_SERVER', 'smtp.gmail.com')
app.config['MAIL_PORT'] = int(os.environ.get('MAIL_PORT', 587))
app.config['MAIL_USE_TLS'] = os.environ.get('MAIL_USE_TLS', 'true').lower() in ['true', '1', 'yes']
app.config['MAIL_USERNAME'] = os.environ.get('MAIL_USERNAME', 'poojaryp379@gmail.com')
app.config['MAIL_PASSWORD'] = os.environ.get('MAIL_PASSWORD', '')
app.config['MAIL_DEFAULT_SENDER'] = (
    os.environ.get('MAIL_SENDER_NAME', 'Portfolio Contact'),
    app.config['MAIL_USERNAME']
)

mail = Mail(app)

# ===== SECURITY RESPONSE HEADERS =====
@app.after_request
def add_security_headers(response):
    response.headers['X-Content-Type-Options'] = 'nosniff'
    response.headers['X-Frame-Options'] = 'SAMEORIGIN'
    response.headers['X-XSS-Protection'] = '1; mode=block'
    response.headers['Referrer-Policy'] = 'strict-origin-when-cross-origin'
    response.headers['Permissions-Policy'] = 'camera=(), microphone=(), geolocation=(), payment=()'
    response.headers['Content-Security-Policy'] = (
        "default-src 'self'; "
        "script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://cdn.jsdelivr.net https://unpkg.com https://api.emailjs.com; "
        "style-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://fonts.googleapis.com; "
        "font-src 'self' https://cdnjs.cloudflare.com https://fonts.gstatic.com; "
        "img-src 'self' data: https:; "
        "connect-src 'self' https://api.emailjs.com; "
        "frame-src 'self' blob:; "
        "object-src 'self' blob:; "
        "frame-ancestors 'self';"
    )
    if request.is_secure or request.headers.get('X-Forwarded-Proto', '').lower() == 'https':
        response.headers['Strict-Transport-Security'] = 'max-age=63072000; includeSubDomains; preload'
    response.headers['Server'] = 'Web'
    return response

# ===== ANTI-SPAM & RATE LIMITING =====
_contact_rate_limit = defaultdict(list)
RATE_LIMIT_WINDOW_SECS = 600  # 10 minutes
RATE_LIMIT_MAX_ATTEMPTS = 5
EMAIL_REGEX = re.compile(r'^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$')

def get_client_ip():
    forwarded = request.headers.get('X-Forwarded-For')
    if forwarded:
        return forwarded.split(',')[0].strip()
    return request.remote_addr or '127.0.0.1'

def is_rate_limited(ip):
    now = time.time()
    # Memory leak guard: periodically evict expired IP buckets if the tracker grows large
    if len(_contact_rate_limit) > 500:
        stale_ips = [k for k, v in list(_contact_rate_limit.items()) if not v or (now - v[-1] >= RATE_LIMIT_WINDOW_SECS)]
        for k in stale_ips:
            _contact_rate_limit.pop(k, None)

    recent = [t for t in _contact_rate_limit[ip] if now - t < RATE_LIMIT_WINDOW_SECS]
    _contact_rate_limit[ip] = recent
    if len(recent) >= RATE_LIMIT_MAX_ATTEMPTS:
        return True
    _contact_rate_limit[ip].append(now)
    return False

# ===== ROUTES =====
@app.route('/')
def home():
    return render_template('index.html')

@app.route('/api')
@app.route('/api/')
@app.route('/api/index')
@app.route('/api/index.py')
def api_index():
    return home()

@app.route('/favicon.ico')
def favicon_ico():
    return send_from_directory(os.path.join(BASE_DIR, 'public'), 'favicon.ico', mimetype='image/x-icon')

@app.route('/favicon.svg')
def favicon_svg():
    return send_from_directory(os.path.join(BASE_DIR, 'public'), 'favicon.svg', mimetype='image/svg+xml')

@app.route('/robots.txt')
def robots_txt():
    return send_from_directory(os.path.join(BASE_DIR, 'public'), 'robots.txt', mimetype='text/plain')

@app.route('/sitemap.xml')
def sitemap_xml():
    return send_from_directory(os.path.join(BASE_DIR, 'public'), 'sitemap.xml', mimetype='application/xml')

@app.route('/about')
def about():
    return render_template('about.html')

@app.route('/projects')
def projects():
    return render_template('projects.html')

@app.route('/skills')
def skills():
    return render_template('skills.html')

@app.route('/certificates')
def certificates():
    return render_template('certificates.html')

@app.route('/contact', methods=['GET', 'POST'])
def contact():
    if request.method == 'POST':
        client_ip = get_client_ip()
        is_ajax = (
            request.is_json
            or request.headers.get('Accept') == 'application/json'
            or request.headers.get('X-Requested-With') == 'XMLHttpRequest'
        )

        # 1. Rate limiting check (prevents email spam flooding / bot attacks)
        if is_rate_limited(client_ip):
            msg = 'Too many requests. Please wait a few minutes before trying again.'
            if is_ajax:
                return jsonify({'success': False, 'message': msg}), 429
            return render_template('contact.html', error_message=msg), 429

        # 2. Input extraction from both Form data and JSON payloads
        json_data = request.get_json(silent=True) or {}
        bot_trap = (
            request.form.get('honeypot')
            or request.form.get('website')
            or request.form.get('phone_number')
            or json_data.get('honeypot')
            or json_data.get('website')
        )
        if bot_trap:
            # Silently discard spam submission while acknowledging
            ack = 'Message sent successfully! Pavan will get back to you soon!'
            if is_ajax:
                return jsonify({'success': True, 'message': ack})
            return render_template('contact.html', success_message=ack)

        raw_name = request.form.get('name') or json_data.get('name', '')
        raw_email = request.form.get('email') or json_data.get('email', '')
        raw_message = request.form.get('message') or json_data.get('message', '')

        # Strip newline characters to prevent SMTP / HTTP header injection attacks
        name = ''.join(c for c in str(raw_name) if c not in '\r\n').strip()
        email = ''.join(c for c in str(raw_email) if c not in '\r\n').strip()
        message = str(raw_message).strip()

        # 3. Strict input length & validation checks
        if not name or len(name) > 100:
            err = 'Invalid name provided. Please enter 1-100 characters.'
            if is_ajax:
                return jsonify({'success': False, 'message': err}), 400
            return render_template('contact.html', error_message=err), 400

        if not email or len(email) > 120 or not EMAIL_REGEX.match(email):
            err = 'Invalid email address. Please provide a valid email.'
            if is_ajax:
                return jsonify({'success': False, 'message': err}), 400
            return render_template('contact.html', error_message=err), 400

        if not message or len(message) > 3000:
            err = 'Invalid message length (1-3000 characters).'
            if is_ajax:
                return jsonify({'success': False, 'message': err}), 400
            return render_template('contact.html', error_message=err), 400

        try:
            # Graceful fallback when mail password is not configured
            success_ack = 'Message sent successfully! Pavan will get back to you soon!'
            if not app.config.get('MAIL_PASSWORD'):
                print(f"[Contact Form] Demo submission from {name} ({email}) [IP: {client_ip}]: {message[:80]}...")
                if is_ajax:
                    return jsonify({'success': True, 'message': success_ack})
                return render_template('contact.html', success_message=success_ack)

            msg = Message(
                subject=f'New Message from {name}',
                recipients=[app.config.get('MAIL_USERNAME', 'poojaryp379@gmail.com')],
                body=f'''New Contact Form Submission

Name: {name}
Email: {email}
IP: {client_ip}

Message:
{message}''',
                reply_to=email
            )
            mail.send(msg)
            if is_ajax:
                return jsonify({'success': True, 'message': success_ack})
            return render_template('contact.html', success_message=success_ack)
        except Exception as e:
            traceback.print_exc()
            err = 'Message not sent. Please try again later.'
            if is_ajax:
                return jsonify({'success': False, 'message': err}), 500
            return render_template('contact.html', error_message=err), 500

    return render_template('contact.html')

# ===== ERROR HANDLERS =====
@app.errorhandler(404)
def page_not_found(e):
    return render_template('404.html'), 404

@app.errorhandler(413)
def request_too_large(e):
    is_ajax = (
        request.is_json
        or request.headers.get('Accept') == 'application/json'
        or request.headers.get('X-Requested-With') == 'XMLHttpRequest'
    )
    if is_ajax:
        return jsonify({'success': False, 'message': 'Request payload is too large (max 500 KB).'}), 413
    return render_template(
        '500.html',
        error_title='413: Payload Too Large | Pavan Poojary',
        error_code='413',
        error_subtitle='> PayloadTooLarge: The submitted request exceeds the 500 KB limit.',
        error_desc='The data payload sent to the server was too large to process. Please reduce your file or message size and try again.'
    ), 413

@app.errorhandler(500)
def internal_server_error(e):
    return render_template('500.html'), 500

if __name__ == '__main__':
    is_debug = os.environ.get('FLASK_DEBUG', 'False').lower() in ('true', '1')
    print(f'Flask Portfolio Server Starting (debug={is_debug})...')
    app.run(debug=is_debug)
