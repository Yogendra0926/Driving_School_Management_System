FROM python:3.11-slim-bookworm
WORKDIR /app
COPY requirements.lock .
RUN pip install --no-cache-dir -r requirements.lock && useradd -m drivora
COPY . .
USER drivora
CMD ["sh","-c","alembic upgrade head && python seed.py && uvicorn main:app --host 0.0.0.0 --port 8000"]

