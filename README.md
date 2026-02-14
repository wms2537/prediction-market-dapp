# ETH Prediction Market

A full-stack prediction market dApp on Arbitrum where users bet on ETH price movements (UP/DOWN). Markets are resolved via Chainlink oracle, and winners split the losing side's pool proportionally.

## Architecture

```
dapp/
├── packages/
│   ├── contracts/     # Stylus (Rust) smart contract
│   ├── frontend/      # Next.js + DaisyUI interface
│   ├── indexer/        # The Graph subgraph for leaderboard
│   └── oracle/         # Chainlink price feed helper (Solidity)
├── setup.sh           # Install all dependencies
├── deploy.sh          # Build and deploy contract
└── start.sh           # Launch frontend dev server
```

## How It Works

1. **Create Market** - Anyone can create a market with a target ETH price and expiry time
2. **Place Bets** - Users bet ETH on whether the price will be above (UP) or below (DOWN) the target at expiry
3. **Resolution** - After expiry, anyone calls `resolve_market()` which reads Chainlink ETH/USD to determine the outcome
4. **Claim Winnings** - Winners claim their proportional share of the total pool (minus a 2% protocol fee)

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Smart Contract | Stylus SDK 0.10.0 (Rust → WASM) |
| Oracle | Chainlink ETH/USD Price Feed |
| Frontend | Next.js 14, wagmi, RainbowKit, DaisyUI |
| Indexer | The Graph (AssemblyScript) |
| Network | Arbitrum Sepolia (testnet) |

## Quick Start

### Prerequisites

- Rust toolchain with `wasm32-unknown-unknown` target
- `cargo-stylus` CLI
- Node.js 18+
- A wallet with Arbitrum Sepolia ETH ([faucet](https://faucet.arbitrum.io/))

### Setup

```bash
cd dapp
./setup.sh
```

This installs Rust targets, builds the contract, and installs JS dependencies.

### Configure

Edit `.env` with your keys:

```bash
PRIVATE_KEY=0x...                    # Deployer wallet private key
NEXT_PUBLIC_WALLET_CONNECT_ID=...    # From cloud.walletconnect.com
```

### Deploy

```bash
./deploy.sh
```

After deploy, initialize the contract:

```bash
cast send <CONTRACT_ADDRESS> 'initialize(address,uint256)' \
  0xd30e2101a97dcbAeBCBC04F14C3f624E67A35165 200 \
  --private-key $PRIVATE_KEY \
  --rpc-url https://sepolia-rollup.arbitrum.io/rpc
```

### Run

```bash
./start.sh
```

Open http://localhost:3000

## Contract API

### Write Functions

| Function | Description |
|----------|------------|
| `initialize(oracle, fee_bps)` | Set oracle address and fee (one-time) |
| `create_market(target_price, expiry)` | Create new prediction market |
| `place_bet(market_id, is_up)` | Place ETH bet (payable) |
| `resolve_market(market_id)` | Resolve expired market via Chainlink |
| `claim_winnings(market_id, bet_id)` | Claim winnings from resolved market |

### Read Functions

| Function | Returns |
|----------|---------|
| `get_market_info(id)` | target_price, expiry, pools, resolution |
| `get_bet_info(market_id, bet_id)` | bettor, amount, is_up, claimed |
| `get_user_stats(address)` | total_winnings, total_bets, markets_won |
| `get_current_price()` | Current ETH/USD from Chainlink |
| `market_count()` | Total number of markets |

### Events

- `MarketCreated(market_id, target_price, expiry)`
- `BetPlaced(market_id, bettor, is_up, amount)`
- `MarketResolved(market_id, outcome_is_up, final_price)`
- `WinningsClaimed(market_id, bettor, amount)`

## Indexer (Leaderboard)

The subgraph indexes all contract events to power the leaderboard. To deploy:

1. Create a subgraph at [The Graph Studio](https://thegraph.com/studio/)
2. Update `subgraph.yaml` with your contract address and start block
3. Set `GRAPH_DEPLOY_KEY` in `.env`
4. Run:

```bash
cd packages/indexer
npm run codegen
npm run build
npm run deploy
```

## Deployed Contracts & Transactions (Arbitrum Sepolia)

### Contracts

| Contract | Address |
|----------|---------|
| Prediction Market | [`0x9a2488ee298d6686f3631b995bac31c176c24636`](https://sepolia.arbiscan.io/address/0x9a2488ee298d6686f3631b995bac31c176c24636) |
| Chainlink ETH/USD Feed | [`0xd30e2101a97dcbAeBCBC04F14C3f624E67A35165`](https://sepolia.arbiscan.io/address/0xd30e2101a97dcbAeBCBC04F14C3f624E67A35165) |

### Subgraph (The Graph)

| | |
|---|---|
| Studio | https://thegraph.com/studio/subgraph/arbuilder-test |
| Query Endpoint | `https://api.studio.thegraph.com/query/1741914/arbuilder-test/v0.0.1` |

### Contract Setup Transactions

| Action | Tx Hash | Block |
|--------|---------|-------|
| Initialize (oracle + 2% fee) | [`0xf42a7dc8...`](https://sepolia.arbiscan.io/tx/0xf42a7dc86bd98e44938f1b6e8d6b0a2c76856deeca4b8ce478468371aa7a76aa) | 242496031 |

### Market Creation Transactions

| Market | Target | Expiry | Tx Hash |
|--------|--------|--------|---------|
| #0 | ETH > $2,200 | 24h | [`0x77fc966f...`](https://sepolia.arbiscan.io/tx/0x77fc966f44145ac625834d09915a68b9b06762f6c463d78d6a02d5a578777ed8) |
| #1 | ETH > $2,000 | 4h | [`0xc4cd7f88...`](https://sepolia.arbiscan.io/tx/0xc4cd7f88640f74af2722d56bd7f8e4de60d86aeb03f1aa1c109d9b118413a2d1) |
| #2 | ETH > $2,500 | 7d | [`0x8f2f76f3...`](https://sepolia.arbiscan.io/tx/0x8f2f76f318dd0652859e1f0b1154c7f4fa41cd93e7575002034d2f8f8ea88b9c) |

### Bet Transactions

| Bet | Market | Direction | Amount | Bettor | Tx Hash |
|-----|--------|-----------|--------|--------|---------|
| #1 | #0 | UP | 0.001 ETH | `0x6ba4...f593` (deployer) | [`0xacde8cd4...`](https://sepolia.arbiscan.io/tx/0xacde8cd4981a2d5ff8edc8b4a1e729218e0a032d3650906d40edc0f2b1807263) |
| #2 | #2 | UP | 0.001 ETH | `0x40e4...Bf8E` (frontend) | [`0x60adc4de...`](https://sepolia.arbiscan.io/tx/0x60adc4dea3bcfd370a3de391f53105829e13b4b0b5e5dc8aa6ba5f36142b7167) |
| #3 | #2 | UP | 0.001 ETH | `0x40e4...Bf8E` (frontend) | [`0x381c0133...`](https://sepolia.arbiscan.io/tx/0x381c013341a147d16ff2959d69d9743c24da3daffe4bdf0a37982ca66ad550a0) |

## Chainlink Oracle

The contract reads Chainlink ETH/USD directly on-chain:
- **Arbitrum Sepolia**: `0xd30e2101a97dcbAeBCBC04F14C3f624E67A35165`
- Price has 8 decimal places (e.g., $3000.00 = `300000000000`)

## Development

### Export ABI

```bash
cd packages/contracts
cargo run --target aarch64-apple-darwin --features export-abi
```

### Build Contract Only

```bash
cd packages/contracts
cargo build --release --target wasm32-unknown-unknown
```

### Frontend Dev

```bash
cd packages/frontend
npm run dev
```
