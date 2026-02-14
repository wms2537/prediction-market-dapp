'use client';

import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useAccount } from 'wagmi';
import { useMarketCount } from '@/hooks/useContract';
import { PriceDisplay } from '@/components/PriceDisplay';
import { UserStats } from '@/components/UserStats';
import { MarketCard } from '@/components/MarketCard';
import { Leaderboard } from '@/components/Leaderboard';

export default function Home() {
  const { isConnected } = useAccount();
  const { data: marketCount, isLoading: countLoading } = useMarketCount();

  const count = marketCount ? Number(marketCount) : 0;
  const marketIds = Array.from({ length: count }, (_, i) => BigInt(count - 1 - i));

  return (
    <main className="min-h-screen bg-base-200" data-theme="dark">
      <div className="navbar bg-base-100 shadow-lg px-4">
        <div className="flex-1">
          <span className="text-xl font-bold">ETH Prediction Market</span>
        </div>
        <div className="flex-none">
          <ConnectButton />
        </div>
      </div>

      <div className="container mx-auto p-4 md:p-6 max-w-6xl">
        {isConnected ? (
          <div className="space-y-6">
            {/* Stats row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <PriceDisplay />
              <div className="stat bg-base-100 rounded-box shadow">
                <div className="stat-title">Active Markets</div>
                <div className="stat-value">
                  {countLoading ? (
                    <span className="loading loading-dots loading-sm" />
                  ) : (
                    count
                  )}
                </div>
              </div>
              <div className="stat bg-base-100 rounded-box shadow">
                <div className="stat-title">Network</div>
                <div className="stat-value text-sm">Arbitrum Sepolia</div>
                <div className="stat-desc">Testnet</div>
              </div>
            </div>

            <UserStats />

            {/* Markets + Leaderboard */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <h2 className="text-2xl font-bold">Markets</h2>
                <p className="text-sm opacity-60">
                  Pick a market and bet UP or DOWN on the ETH price at expiry.
                </p>
                {countLoading ? (
                  <div className="flex justify-center py-12">
                    <span className="loading loading-spinner loading-lg" />
                  </div>
                ) : count === 0 ? (
                  <div className="card bg-base-100 shadow-xl">
                    <div className="card-body text-center py-12">
                      <p className="text-lg opacity-60">No markets available yet.</p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {marketIds.map((id) => (
                      <MarketCard key={id.toString()} marketId={id} />
                    ))}
                  </div>
                )}
              </div>

              <div>
                <Leaderboard />
              </div>
            </div>
          </div>
        ) : (
          <div className="hero min-h-[70vh]">
            <div className="hero-content text-center">
              <div className="max-w-lg">
                <h1 className="text-5xl font-bold">ETH Prediction Market</h1>
                <p className="py-6 text-lg opacity-80">
                  Bet on whether ETH price will go UP or DOWN.
                  Markets resolve via Chainlink oracle. Winners split the pool.
                </p>
                <ConnectButton />
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
