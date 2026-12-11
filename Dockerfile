# syntax=docker/dockerfile:1
#
# Portfolyo — tek imaj, iki süreç:
#   web   : uvicorn --factory app.public:create_app  (rorcun.com, 127.0.0.1:8070)
#   inbox : uvicorn --factory app.inbox:create_app   (msg.rorcun.com, 127.0.0.1:8071)
# Hangisinin çalışacağı docker-compose.yml'deki "command" ile seçilir.

# ---------------------------------------------------------------- 1) Site derlemesi
FROM node:22-alpine AS site
WORKDIR /build
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY index.html vite.config.js ./
COPY public ./public
COPY src ./src
RUN npm run build

# ---------------------------------------------------------------- 2) Testler
# `docker build --target test .` ile çalıştırılır; üretim imajına girmez.
FROM python:3.12-slim AS test
WORKDIR /srv
COPY server/requirements.txt server/requirements-dev.txt ./
RUN pip install --no-cache-dir -r requirements-dev.txt
COPY server/app ./app
COPY server/tests ./tests
RUN python -m pytest -q -p no:cacheprovider

# ---------------------------------------------------------------- 3) Çalışma imajı
FROM python:3.12-slim AS runtime
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    DATA_DIR=/data \
    SITE_DIR=/app/site \
    CV_DIR=/app/docs
WORKDIR /app

COPY server/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt \
 && useradd --system --uid 10001 --home-dir /app --shell /usr/sbin/nologin portfolyo \
 && mkdir -p /data && chown portfolyo:portfolyo /data

COPY server/app ./app
COPY docs/Rusen_Orcun_Kocer_CV_TR.pdf docs/Rusen_Orcun_Kocer_CV_EN.pdf ./docs/
COPY --from=site /build/dist ./site

USER portfolyo
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=4s --start-period=10s --retries=3 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/health', timeout=3)"
CMD ["uvicorn", "--factory", "app.public:create_app", "--host", "0.0.0.0", "--port", "8000", \
     "--proxy-headers", "--forwarded-allow-ips", "*", "--no-server-header"]
