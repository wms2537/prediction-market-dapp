#![cfg_attr(not(any(test, feature = "export-abi")), no_main)]
#![cfg_attr(not(any(test, feature = "export-abi")), no_std)]
#[macro_use]
extern crate alloc;

use alloc::vec::Vec;
use stylus_sdk::{
    alloy_primitives::{Address, U256},
    call::transfer::transfer_eth,
    prelude::*,
};
use alloy_sol_types::sol;

// Chainlink AggregatorV3Interface
sol_interface! {
    interface IAggregatorV3 {
        function latestRoundData() external view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound);
        function decimals() external view returns (uint8);
    }
}

// Events
sol! {
    event MarketCreated(uint256 indexed market_id, uint256 target_price, uint256 expiry);
    event BetPlaced(uint256 indexed market_id, address indexed bettor, bool is_up, uint256 amount);
    event MarketResolved(uint256 indexed market_id, bool outcome_is_up, uint256 final_price);
    event WinningsClaimed(uint256 indexed market_id, address indexed bettor, uint256 amount);
}

// Per-bet record stored in contract
sol_storage! {
    pub struct Bet {
        address bettor;
        uint256 amount;
        bool is_up;
        bool claimed;
    }

    pub struct Market {
        uint256 target_price;       // Target price in 8 decimals (Chainlink format)
        uint256 expiry;             // Unix timestamp when market expires
        uint256 up_pool;            // Total ETH bet on UP
        uint256 down_pool;          // Total ETH bet on DOWN
        uint256 bet_count;          // Number of bets placed
        bool resolved;              // Whether market has been resolved
        bool outcome_is_up;         // True if final price >= target
        uint256 final_price;        // Resolved price
        mapping(uint256 => Bet) bets;               // bet_id => Bet
        mapping(address => uint256) user_bet_count;  // user => number of bets
    }

    #[entrypoint]
    pub struct PredictionMarket {
        address owner;
        address oracle;             // Chainlink ETH/USD price feed
        uint256 market_count;
        uint256 protocol_fee_bps;   // Fee in basis points (e.g., 200 = 2%)
        uint256 accumulated_fees;
        mapping(uint256 => Market) markets;
        // Leaderboard tracking
        mapping(address => uint256) total_winnings;
        mapping(address => uint256) total_bets_placed;
        mapping(address => uint256) markets_won;
    }
}

#[public]
impl PredictionMarket {
    // ========== Initialization ==========

    pub fn initialize(&mut self, oracle: Address, fee_bps: U256) {
        let sender = self.vm().msg_sender();
        // Only allow init once
        if self.owner.get() != Address::ZERO {
            return;
        }
        self.owner.set(sender);
        self.oracle.set(oracle);
        self.protocol_fee_bps.set(fee_bps);
    }

    // ========== Market Creation ==========

    /// Create a new market. target_price is in 8 decimals (Chainlink format).
    /// expiry is a Unix timestamp.
    pub fn create_market(&mut self, target_price: U256, expiry: U256) -> U256 {
        let now = U256::from(self.vm().block_timestamp());
        assert!(expiry > now, "Expiry must be in the future");
        assert!(target_price > U256::ZERO, "Target price must be > 0");

        let market_id = self.market_count.get();
        self.market_count.set(market_id + U256::from(1));

        let mut market = self.markets.setter(market_id);
        market.target_price.set(target_price);
        market.expiry.set(expiry);

        self.vm().log(MarketCreated {
            market_id,
            target_price,
            expiry,
        });

        market_id
    }

    // ========== Betting ==========

    /// Place a bet on a market. is_up=true means betting price >= target.
    #[payable]
    pub fn place_bet(&mut self, market_id: U256, is_up: bool) {
        let amount = self.vm().msg_value();
        assert!(amount > U256::ZERO, "Must send ETH to bet");

        let now = U256::from(self.vm().block_timestamp());
        let expiry = self.markets.get(market_id).expiry.get();
        assert!(expiry > U256::ZERO, "Market does not exist");
        assert!(now < expiry, "Market has expired");
        assert!(
            !self.markets.get(market_id).resolved.get(),
            "Market already resolved"
        );

        let sender = self.vm().msg_sender();
        let bet_id = self.markets.get(market_id).bet_count.get();

        // Store bet
        let mut market = self.markets.setter(market_id);
        let mut bet = market.bets.setter(bet_id);
        bet.bettor.set(sender);
        bet.amount.set(amount);
        bet.is_up.set(is_up);

        // Update pools
        if is_up {
            let current = market.up_pool.get();
            market.up_pool.set(current + amount);
        } else {
            let current = market.down_pool.get();
            market.down_pool.set(current + amount);
        }

        let new_count = bet_id + U256::from(1);
        market.bet_count.set(new_count);

        // Update user bet count on this market
        let user_bets = market.user_bet_count.get(sender);
        market.user_bet_count.setter(sender).set(user_bets + U256::from(1));

        // Update global stats
        let total = self.total_bets_placed.get(sender);
        self.total_bets_placed.setter(sender).set(total + U256::from(1));

        self.vm().log(BetPlaced {
            market_id,
            bettor: sender,
            is_up,
            amount,
        });
    }

    // ========== Resolution ==========

    /// Resolve a market by reading the Chainlink oracle price.
    /// Anyone can call this after expiry.
    pub fn resolve_market(&mut self, market_id: U256) {
        let now = U256::from(self.vm().block_timestamp());
        let expiry = self.markets.get(market_id).expiry.get();
        assert!(expiry > U256::ZERO, "Market does not exist");
        assert!(now >= expiry, "Market has not expired yet");
        assert!(
            !self.markets.get(market_id).resolved.get(),
            "Already resolved"
        );

        // Read Chainlink price
        let oracle_addr = self.oracle.get();
        let oracle = IAggregatorV3::new(oracle_addr);
        let config = Call::new();
        let (_round_id, answer, _started_at, _updated_at, _answered_in_round) =
            oracle.latest_round_data(self.vm(), config).expect("Oracle call failed");

        let price = answer.into_raw(); // Convert I256 to U256
        let target = self.markets.get(market_id).target_price.get();
        let outcome_is_up = price >= target;

        let mut market = self.markets.setter(market_id);
        market.resolved.set(true);
        market.outcome_is_up.set(outcome_is_up);
        market.final_price.set(price);

        self.vm().log(MarketResolved {
            market_id,
            outcome_is_up,
            final_price: price,
        });
    }

    // ========== Claiming ==========

    /// Claim winnings for a specific bet in a resolved market.
    pub fn claim_winnings(&mut self, market_id: U256, bet_id: U256) {
        // Read all needed values from storage first
        let market_ref = self.markets.get(market_id);
        let resolved = market_ref.resolved.get();
        assert!(resolved, "Market not resolved");
        let outcome = market_ref.outcome_is_up.get();
        let up_pool = market_ref.up_pool.get();
        let down_pool = market_ref.down_pool.get();

        let bet_ref = market_ref.bets.get(bet_id);
        let bet_is_up = bet_ref.is_up.get();
        assert!(bet_is_up == outcome, "Bet did not win");

        let claimed = bet_ref.claimed.get();
        assert!(!claimed, "Already claimed");

        let bettor = bet_ref.bettor.get();
        let sender = self.vm().msg_sender();
        assert!(sender == bettor, "Not the bettor");

        let bet_amount = bet_ref.amount.get();
        let total_pool = up_pool + down_pool;

        let winning_pool = if outcome { up_pool } else { down_pool };

        // Calculate proportional winnings: (bet_amount / winning_pool) * total_pool
        // Using: winnings = bet_amount * total_pool / winning_pool
        let fee_bps = self.protocol_fee_bps.get();
        let gross_winnings = bet_amount * total_pool / winning_pool;
        let fee = gross_winnings * fee_bps / U256::from(10000);
        let net_winnings = gross_winnings - fee;

        // Mark as claimed
        self.markets
            .setter(market_id)
            .bets
            .setter(bet_id)
            .claimed
            .set(true);

        // Accumulate fees
        let current_fees = self.accumulated_fees.get();
        self.accumulated_fees.set(current_fees + fee);

        // Update leaderboard
        let total_won = self.total_winnings.get(bettor);
        self.total_winnings.setter(bettor).set(total_won + net_winnings);
        let wins = self.markets_won.get(bettor);
        self.markets_won.setter(bettor).set(wins + U256::from(1));

        // Transfer winnings
        transfer_eth(self.vm(), bettor, net_winnings).expect("Transfer failed");

        self.vm().log(WinningsClaimed {
            market_id,
            bettor,
            amount: net_winnings,
        });
    }

    // ========== Views ==========

    pub fn get_market_info(
        &self,
        market_id: U256,
    ) -> (U256, U256, U256, U256, U256, bool, bool, U256) {
        let m = self.markets.get(market_id);
        (
            m.target_price.get(),
            m.expiry.get(),
            m.up_pool.get(),
            m.down_pool.get(),
            m.bet_count.get(),
            m.resolved.get(),
            m.outcome_is_up.get(),
            m.final_price.get(),
        )
    }

    pub fn get_bet_info(&self, market_id: U256, bet_id: U256) -> (Address, U256, bool, bool) {
        let market = self.markets.get(market_id);
        let bet = market.bets.get(bet_id);
        (
            bet.bettor.get(),
            bet.amount.get(),
            bet.is_up.get(),
            bet.claimed.get(),
        )
    }

    pub fn get_user_stats(&self, user: Address) -> (U256, U256, U256) {
        (
            self.total_winnings.get(user),
            self.total_bets_placed.get(user),
            self.markets_won.get(user),
        )
    }

    pub fn market_count(&self) -> U256 {
        self.market_count.get()
    }

    pub fn oracle(&self) -> Address {
        self.oracle.get()
    }

    pub fn owner(&self) -> Address {
        self.owner.get()
    }

    pub fn get_current_price(&self) -> U256 {
        let oracle_addr = self.oracle.get();
        let oracle = IAggregatorV3::new(oracle_addr);
        let config = Call::new();
        let (_round_id, answer, _started_at, _updated_at, _answered_in_round) =
            oracle.latest_round_data(self.vm(), config).expect("Oracle call failed");
        answer.into_raw()
    }

    // ========== Admin ==========

    pub fn withdraw_fees(&mut self) {
        let sender = self.vm().msg_sender();
        assert!(sender == self.owner.get(), "Not owner");
        let fees = self.accumulated_fees.get();
        assert!(fees > U256::ZERO, "No fees to withdraw");
        self.accumulated_fees.set(U256::ZERO);
        transfer_eth(self.vm(), sender, fees).expect("Transfer failed");
    }

    pub fn set_oracle(&mut self, new_oracle: Address) {
        let sender = self.vm().msg_sender();
        assert!(sender == self.owner.get(), "Not owner");
        self.oracle.set(new_oracle);
    }
}
