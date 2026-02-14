#!/usr/bin/env bash
set -euo pipefail

if [ -f .env ]; then set -a; source .env; set +a; fi

echo "=== ETH Prediction Market - Deploy ==="

# Build contract
echo ""
echo "[1/3] Building Stylus contract..."
cd packages/contracts
cargo build --target wasm32-unknown-unknown --release

# Deploy contract
echo ""
echo "[2/3] Deploying to ${NETWORK:-arbitrum-sepolia}..."
DEPLOY_OUTPUT=$(cargo stylus deploy \
  --private-key "$PRIVATE_KEY" \
  --endpoint "${RPC_URL:-https://sepolia-rollup.arbitrum.io/rpc}" 2>&1) || {
  echo "Deploy failed:"
  echo "$DEPLOY_OUTPUT"
  exit 1
}

DEPLOYED_ADDRESS=$(echo "$DEPLOY_OUTPUT" | grep -oE '0x[a-fA-F0-9]{40}' | head -1)
cd ../..

if [ -n "$DEPLOYED_ADDRESS" ]; then
  echo ""
  echo "Contract deployed at: $DEPLOYED_ADDRESS"

  # Update .env
  sed -i.bak "s|CONTRACT_ADDRESS=.*|CONTRACT_ADDRESS=$DEPLOYED_ADDRESS|" .env
  sed -i.bak "s|NEXT_PUBLIC_CONTRACT_ADDRESS=.*|NEXT_PUBLIC_CONTRACT_ADDRESS=$DEPLOYED_ADDRESS|" .env
  rm -f .env.bak

  echo "Updated .env with contract address."
  echo ""
  echo "[3/3] Initialize the contract..."
  echo ""
  echo "Call initialize() on the contract with:"
  echo "  oracle: ${ORACLE_ADDRESS:-0xd30e2101a97dcbAeBCBC04F14C3f624E67A35165}"
  echo "  fee_bps: 200 (2% fee)"
  echo ""
  echo "Example using cast:"
  echo "  cast send $DEPLOYED_ADDRESS 'initialize(address,uint256)' \\"
  echo "    ${ORACLE_ADDRESS:-0xd30e2101a97dcbAeBCBC04F14C3f624E67A35165} 200 \\"
  echo "    --private-key \$PRIVATE_KEY \\"
  echo "    --rpc-url ${RPC_URL:-https://sepolia-rollup.arbitrum.io/rpc}"
else
  echo "Could not extract address from deploy output."
  echo "Update .env manually with CONTRACT_ADDRESS."
fi

echo ""
echo "Deploy complete! Run ./start.sh to launch the frontend."
