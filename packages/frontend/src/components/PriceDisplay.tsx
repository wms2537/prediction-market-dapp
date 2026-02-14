'use client';

import { useCurrentPrice } from '@/hooks/useContract';

export function PriceDisplay() {
  const { data: price, isLoading, error } = useCurrentPrice();

  // Chainlink ETH/USD has 8 decimals
  const formattedPrice = price
    ? (Number(price) / 1e8).toFixed(2)
    : '---';

  return (
    <div className="stat bg-base-100 rounded-box shadow">
      <div className="stat-title">ETH/USD (Chainlink)</div>
      <div className="stat-value text-primary">
        {isLoading ? (
          <span className="loading loading-dots loading-sm" />
        ) : error ? (
          <span className="text-error text-lg">Unavailable</span>
        ) : (
          `$${formattedPrice}`
        )}
      </div>
      <div className="stat-desc">Live price, updates every 30s</div>
    </div>
  );
}
