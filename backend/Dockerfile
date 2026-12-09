FROM python:3.11-slim
WORKDIR /srv/resync/backend
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/resync ./resync
COPY samples /srv/resync/samples
EXPOSE 8000
CMD ["python", "-m", "resync", "--host", "0.0.0.0", "--port", "8000"]
