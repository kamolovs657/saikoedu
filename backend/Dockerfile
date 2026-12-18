FROM node:22 AS build
WORKDIR /app/frontend
COPY frontend/ ./
RUN npm install && npm run build
FROM python:3.12-slim
WORKDIR /app
COPY backend/ backend/
COPY --from=build /app/frontend/dist frontend/dist
RUN pip install --no-cache-dir -r backend/requirements.txt gunicorn
ENV DATA_DIR=/data HTTPS=1
EXPOSE 8000
WORKDIR /app/backend
CMD ["gunicorn","--workers","1","--threads","4","--bind","0.0.0.0:8000","app:app"]
