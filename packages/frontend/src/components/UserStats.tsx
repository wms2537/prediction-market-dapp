'use client';

import { useAccount } from 'wagmi';
import { formatEther } from 'viem';
import { useUserStats } from '@/hooks/useContract';

export function UserStats() {
  const { address } = useAccount();
  const { data, isLoading } = useUserStats(address);

  if (!address) return null;

  const [totalWinnings, totalBets, marketsWon] = data || [0n, 0n, 0n];

  return (
    <div className="stats stats-vertical lg:stats-horizontal shadow w-full bg-base-100">
      <div className="stat">
        <div className="stat-title">Your Winnings</div>
        <div className="stat-value text-success text-lg">
          {isLoading ? '...' : `${parseFloat(formatEther(totalWinnings)).toFixed(4)} ETH`}
        </div>
      </div>
      <div className="stat">
        <div className="stat-title">Bets Placed</div>
        <div className="stat-value text-lg">
          {isLoading ? '...' : totalBets.toString()}
        </div>
      </div>
      <div className="stat">
        <div className="stat-title">Markets Won</div>
        <div className="stat-value text-lg">
          {isLoading ? '...' : marketsWon.toString()}
        </div>
      </div>
    </div>
  );
}
