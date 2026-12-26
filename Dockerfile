FROM python:3.12-slim
WORKDIR /app
COPY backend/requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r /app/requirements.txt
COPY backend/ /app/backend/
COPY frontend/dist/ /app/frontend/dist/
ENV PYTHONUNBUFFERED=1 DATA_DIR=/data HTTPS=1 PORT=10000 SAIKO_DB_MODE=turso
RUN mkdir -p /data && test -f /app/frontend/dist/index.html
EXPOSE 10000
WORKDIR /app/backend
CMD ["sh", "-c", "exec gunicorn --workers 1 --threads 4 --timeout 120 --bind 0.0.0.0:${PORT:-10000} app:app"]
