'use client';

import { useState } from 'react';
import { formatEther } from 'viem';
import { useMarketInfo, usePlaceBet, useResolveMarket } from '@/hooks/useContract';

function formatPrice(price8dec: bigint): string {
  return (Number(price8dec) / 1e8).toFixed(2);
}

function formatCountdown(expiryTimestamp: bigint): string {
  const now = Math.floor(Date.now() / 1000);
  const expiry = Number(expiryTimestamp);
  const diff = expiry - now;
  if (diff <= 0) return 'Expired';
  const hours = Math.floor(diff / 3600);
  const minutes = Math.floor((diff % 3600) / 60);
  if (hours > 24) return `${Math.floor(hours / 24)}d ${hours % 24}h`;
  return `${hours}h ${minutes}m`;
}

export function MarketCard({ marketId }: { marketId: bigint }) {
  const { data, isLoading, refetch } = useMarketInfo(marketId);
  const [betAmount, setBetAmount] = useState('0.001');
  const placeBet = usePlaceBet();
  const resolveMarket = useResolveMarket();

  if (isLoading || !data) {
    return (
      <div className="card bg-base-100 shadow-xl animate-pulse">
        <div className="card-body h-48" />
      </div>
    );
  }

  const [targetPrice, expiry, upPool, downPool, betCount, resolved, outcomeIsUp, finalPrice] =
    data;

  const isExpired = BigInt(Math.floor(Date.now() / 1000)) >= expiry;
  const totalPool = upPool + downPool;
  const upPercent = totalPool > 0n ? Number((upPool * 100n) / totalPool) : 50;
  const downPercent = 100 - upPercent;

  const handleBet = (isUp: boolean) => {
    placeBet.execute(marketId, isUp, betAmount);
  };

  const handleResolve = () => {
    resolveMarket.execute(marketId);
  };

  return (
    <div className="card bg-base-100 shadow-xl">
      <div className="card-body">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="card-title text-lg">
              ETH {resolved ? (outcomeIsUp ? '>=' : '<') : 'vs'} $
              {formatPrice(targetPrice)}
            </h3>
            <p className="text-sm opacity-70">Market #{marketId.toString()}</p>
          </div>
          <div className="text-right">
            {resolved ? (
              <div className={`badge ${outcomeIsUp ? 'badge-success' : 'badge-error'} badge-lg`}>
                {outcomeIsUp ? 'UP Won' : 'DOWN Won'}
              </div>
            ) : isExpired ? (
              <div className="badge badge-warning badge-lg">Awaiting Resolution</div>
            ) : (
              <div className="badge badge-info badge-lg">{formatCountdown(expiry)}</div>
            )}
          </div>
        </div>

        {/* Pool visualization */}
        <div className="mt-4">
          <div className="flex justify-between text-sm mb-1">
            <span className="text-success font-bold">
              UP {upPercent}% ({formatEther(upPool)} ETH)
            </span>
            <span className="text-error font-bold">
              DOWN {downPercent}% ({formatEther(downPool)} ETH)
            </span>
          </div>
          <div className="w-full bg-error rounded-full h-3">
            <div
              className="bg-success h-3 rounded-full transition-all"
              style={{ width: `${upPercent}%` }}
            />
          </div>
          <p className="text-xs opacity-60 mt-1">
            Total Pool: {formatEther(totalPool)} ETH | {betCount.toString()} bets
          </p>
        </div>

        {resolved && (
          <div className="mt-2 text-sm">
            Final Price: <span className="font-bold">${formatPrice(finalPrice)}</span>
          </div>
        )}

        {/* Betting UI */}
        {!resolved && !isExpired && (
          <div className="mt-4 space-y-3">
            <div className="form-control">
              <label className="label py-1">
                <span className="label-text text-sm">Bet Amount (ETH)</span>
              </label>
              <input
                type="number"
                step="0.001"
                min="0.001"
                className="input input-bordered input-sm"
                value={betAmount}
                onChange={(e) => setBetAmount(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                className="btn btn-success btn-sm"
                onClick={() => handleBet(true)}
                disabled={placeBet.isPending || placeBet.isConfirming}
              >
                {placeBet.isPending ? '...' : 'Bet UP'}
              </button>
              <button
                className="btn btn-error btn-sm"
                onClick={() => handleBet(false)}
                disabled={placeBet.isPending || placeBet.isConfirming}
              >
                {placeBet.isPending ? '...' : 'Bet DOWN'}
              </button>
            </div>
            {placeBet.isSuccess && (
              <div className="alert alert-success text-sm py-2">Bet placed!</div>
            )}
            {placeBet.error && (
              <div className="alert alert-error text-sm py-2">
                {placeBet.error.message.includes('User rejected')
                  ? 'Transaction rejected'
                  : placeBet.error.message.includes('MetaMask')
                  ? 'Wallet connection failed. Try reconnecting.'
                  : placeBet.error.message.slice(0, 80)}
              </div>
            )}
          </div>
        )}

        {/* Resolve button */}
        {!resolved && isExpired && (
          <div className="mt-4">
            <button
              className="btn btn-warning w-full btn-sm"
              onClick={handleResolve}
              disabled={resolveMarket.isPending || resolveMarket.isConfirming}
            >
              {resolveMarket.isPending
                ? 'Confirm...'
                : resolveMarket.isConfirming
                ? 'Resolving...'
                : 'Resolve Market'}
            </button>
            {resolveMarket.isSuccess && (
              <div className="alert alert-success text-sm py-2 mt-2">
                Resolved! Refresh to see results.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
