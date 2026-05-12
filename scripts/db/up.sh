#!/usr/bin/env bash
set -euo pipefail

if ! command -v docker >/dev/null 2>&1; then
  echo "docker not found"
  exit 1
fi

if ! docker compose version >/dev/null 2>&1; then
  echo "docker compose plugin not found"
  exit 1
fi

docker compose up -d postgres redis

echo "waiting for postgres health..."
for i in {1..60}; do
  status="$(docker inspect --format='{{json .State.Health.Status}}' dart-scorer-postgres 2>/dev/null || true)"
  if [[ "$status" == '"healthy"' ]]; then
    echo "postgres healthy"
    break
  fi
  sleep 1
done

if [[ "${status:-}" != '"healthy"' ]]; then
  echo "postgres did not become healthy in time"
  exit 1
fi

echo "waiting for redis health..."
for i in {1..60}; do
  redis_status="$(docker inspect --format='{{json .State.Health.Status}}' dart-scorer-redis 2>/dev/null || true)"
  if [[ "$redis_status" == '"healthy"' ]]; then
    echo "redis healthy"
    exit 0
  fi
  sleep 1
done

echo "redis did not become healthy in time"
exit 1
