import { BigInt, Bytes, Address } from "@graphprotocol/graph-ts";
import {
  MarketCreated as MarketCreatedEvent,
  BetPlaced as BetPlacedEvent,
  MarketResolved as MarketResolvedEvent,
  WinningsClaimed as WinningsClaimedEvent,
} from "../generated/PredictionMarket/PredictionMarket";
import { Market, Bet, User, Claim, Resolution } from "../generated/schema";

function getOrCreateUser(address: Address): User {
  let user = User.load(address);
  if (user == null) {
    user = new User(address);
    user.totalWinnings = BigInt.zero();
    user.totalBets = BigInt.zero();
    user.marketsWon = BigInt.zero();
    user.save();
  }
  return user;
}

export function handleMarketCreated(event: MarketCreatedEvent): void {
  let marketId = event.params.market_id.toString();
  let market = new Market(marketId);
  market.targetPrice = event.params.target_price;
  market.expiry = event.params.expiry;
  market.upPool = BigInt.zero();
  market.downPool = BigInt.zero();
  market.betCount = BigInt.zero();
  market.resolved = false;
  market.createdAt = event.block.timestamp;
  market.createdTx = event.transaction.hash;
  market.save();
}

export function handleBetPlaced(event: BetPlacedEvent): void {
  let id = event.transaction.hash.concatI32(event.logIndex.toI32());
  let marketId = event.params.market_id.toString();

  // Update user
  let user = getOrCreateUser(event.params.bettor);
  user.totalBets = user.totalBets.plus(BigInt.fromI32(1));
  user.save();

  // Create bet entity
  let bet = new Bet(id);
  bet.market = marketId;
  bet.bettor = user.id;
  bet.isUp = event.params.is_up;
  bet.amount = event.params.amount;
  bet.blockNumber = event.block.number;
  bet.blockTimestamp = event.block.timestamp;
  bet.transactionHash = event.transaction.hash;
  bet.save();

  // Update market pools
  let market = Market.load(marketId);
  if (market != null) {
    if (event.params.is_up) {
      market.upPool = market.upPool.plus(event.params.amount);
    } else {
      market.downPool = market.downPool.plus(event.params.amount);
    }
    market.betCount = market.betCount.plus(BigInt.fromI32(1));
    market.save();
  }
}

export function handleMarketResolved(event: MarketResolvedEvent): void {
  let marketId = event.params.market_id.toString();
  let market = Market.load(marketId);
  if (market != null) {
    market.resolved = true;
    market.outcomeIsUp = event.params.outcome_is_up;
    market.finalPrice = event.params.final_price;
    market.save();
  }

  // Create resolution entity
  let id = event.transaction.hash.concatI32(event.logIndex.toI32());
  let resolution = new Resolution(id);
  resolution.market = marketId;
  resolution.outcomeIsUp = event.params.outcome_is_up;
  resolution.finalPrice = event.params.final_price;
  resolution.blockNumber = event.block.number;
  resolution.blockTimestamp = event.block.timestamp;
  resolution.transactionHash = event.transaction.hash;
  resolution.save();
}

export function handleWinningsClaimed(event: WinningsClaimedEvent): void {
  let id = event.transaction.hash.concatI32(event.logIndex.toI32());
  let marketId = event.params.market_id.toString();

  // Update user leaderboard stats
  let user = getOrCreateUser(event.params.bettor);
  user.totalWinnings = user.totalWinnings.plus(event.params.amount);
  user.marketsWon = user.marketsWon.plus(BigInt.fromI32(1));
  user.save();

  // Create claim entity
  let claim = new Claim(id);
  claim.market = marketId;
  claim.user = user.id;
  claim.amount = event.params.amount;
  claim.blockNumber = event.block.number;
  claim.blockTimestamp = event.block.timestamp;
  claim.transactionHash = event.transaction.hash;
  claim.save();
}
