#!/usr/bin/env bash
set -euo pipefail

if [ -f .env ]; then set -a; source .env; set +a; fi

echo "=== ETH Prediction Market - Start ==="

PIDS=()
cleanup() { for pid in "${PIDS[@]}"; do kill $pid 2>/dev/null || true; done; exit 0; }
trap cleanup SIGINT SIGTERM

echo "Starting frontend on http://localhost:3000..."
cd packages/frontend && npm run dev & PIDS+=($!); cd ../..

echo ""
echo "Press Ctrl+C to stop."
wait
