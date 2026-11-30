"""Configuración principal del backend de ACOMSE (Seguridad RNF-01 a RNF-08)."""
import os
from pathlib import Path
from django.core.management.utils import get_random_secret_key

BASE_DIR = Path(__file__).resolve().parent.parent

# Cargar variables desde backend/.env si existe
_env_file = BASE_DIR / ".env"
if _env_file.exists():
    for _linea in _env_file.read_text(encoding="utf-8").splitlines():
        _linea = _linea.strip()
        if _linea and not _linea.startswith("#") and "=" in _linea:
            _k, _v = _linea.split("=", 1)
            os.environ.setdefault(_k.strip(), _v.strip().strip('"').strip("'"))

# RNF-02: En producción reside en variables de entorno; en local usa un respaldo fijo predecible.
SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY") or "django-insecure-acomse-dev-key-segura-2026-valida"
DEBUG = os.environ.get("DJANGO_DEBUG", "0") == "1"
ALLOWED_HOSTS = ["localhost", "127.0.0.1", "testserver"]

INSTALLED_APPS = [
    "django.contrib.auth",
    "django.contrib.admin",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "rest_framework",
    "corsheaders",  # Soporte para peticiones cruzadas desde el frontend
    # Aplicaciones locales de ACOMSE (M1 a M8)
    "catalogo",
    "usuarios",
    "cotizaciones",
    "asistente_ia",
    "utils",
]

# M1 (HU-01, HU-03): Modelo de usuario corporativo con control de acceso por roles.
AUTH_USER_MODEL = "usuarios.Usuario"

# Django gestiona sesiones, autenticación y protección CSRF (RNF-03, Tabla 43).
MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",  # Debe ir lo más arriba posible para interceptar solicitudes CORS
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
]

ROOT_URLCONF = "configuracion.urls"
WSGI_APPLICATION = "configuracion.wsgi.application"

# SQLite permite desarrollar y ejecutar pruebas en local; en producción usa PostgreSQL.
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": BASE_DIR / "db.sqlite3",
    }
}

# RNF-01 y RF-05: Almacenamiento de contraseñas mediante derivación de clave con sal (PBKDF2).
PASSWORD_HASHERS = [
    "django.contrib.auth.hashers.PBKDF2PasswordHasher",
    "django.contrib.auth.hashers.PBKDF2SHA1PasswordHasher",
]

# Tabla 43: Protección de cookies de sesión y CSRF.
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = "Lax"
CSRF_COOKIE_SAMESITE = "Lax"
CSRF_COOKIE_HTTPONLY = False  # Permite que el frontend lea la cookie CSRF para enviarla en las cabeceras

# Configuración de CORS y dominios de confianza para el desarrollo local (Vite en puerto 5173)
CORS_ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
CORS_ALLOW_CREDENTIALS = True

CSRF_TRUSTED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

LANGUAGE_CODE = "es-cl"
TIME_ZONE = "America/Santiago"
USE_TZ = True
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# Cada API debe declarar su acceso público; las demás requieren autenticación.
REST_FRAMEWORK = {
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework.authentication.SessionAuthentication",
        "rest_framework.authentication.BasicAuthentication",
    ],
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 24,  # HU-15: tamaño de página definido en sus criterios de aceptación.
}

# Fotos de productos (RF 010). Carpeta distinta de "media" a propósito: así los PDF de
# cotizaciones y órdenes de compra (que llevan costos) nunca quedan accesibles por URL.
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media_publica"
TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

STATIC_URL = "/static/"