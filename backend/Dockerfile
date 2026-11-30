# Backend API only.
#   docker build -t smartpc-api backend
#   docker run -p 8000:8000 -v smartpc-data:/data -e JWT_SECRET="$(openssl rand -hex 32)" smartpc-api
# For the demo catalog add: -e DEMO_MODE=true -e ALLOW_UNVERIFIED=true
FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 \
    DATABASE_URL=sqlite:////data/smartpc.db UPLOAD_DIR=/data/uploads
WORKDIR /srv
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY alembic.ini ./
COPY migrations ./migrations
COPY app ./app
RUN useradd --system --uid 10001 app && mkdir /data && chown app /data
USER app
VOLUME /data
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/api/health', timeout=4)"
# refuse to start with the built-in development secret
CMD ["sh", "-c", "test -n \"$JWT_SECRET\" || { echo 'Set JWT_SECRET' >&2; exit 1; }; exec uvicorn app.main:app --host 0.0.0.0 --port 8000"]
