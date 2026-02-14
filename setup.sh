#!/usr/bin/env bash
set -euo pipefail

echo "=== ETH Prediction Market - Setup ==="

# Create .env from template if not exists
if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created .env from template. Edit it with your keys before deploying."
fi

# Rust toolchain
echo ""
echo "[1/4] Setting up Rust toolchain..."
rustup target add wasm32-unknown-unknown 2>/dev/null || true
cargo install cargo-stylus 2>/dev/null || echo "cargo-stylus already installed"

# Build contract
echo ""
echo "[2/4] Building Stylus contract..."
cd packages/contracts
cargo build --release --target wasm32-unknown-unknown
cd ../..

# Frontend deps
echo ""
echo "[3/4] Installing frontend dependencies..."
cd packages/frontend
npm install
cd ../..

# Indexer deps
echo ""
echo "[4/4] Installing indexer dependencies..."
cd packages/indexer
npm install
cd ../..

echo ""
echo "=== Setup complete! ==="
echo ""
echo "Next steps:"
echo "  1. Edit .env with your PRIVATE_KEY and WALLET_CONNECT_ID"
echo "  2. Run ./deploy.sh to deploy the contract"
echo "  3. Run ./start.sh to launch the frontend"
