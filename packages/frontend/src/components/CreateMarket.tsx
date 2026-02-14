'use client';

import { useState } from 'react';
import { useCreateMarket } from '@/hooks/useContract';

export function CreateMarket() {
  const [targetPrice, setTargetPrice] = useState('');
  const [expiryHours, setExpiryHours] = useState('1');
  const { execute, isPending, isConfirming, isSuccess, error } = useCreateMarket();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Chainlink ETH/USD has 8 decimals, so $3000 = 300000000000
    const priceIn8Decimals = BigInt(Math.round(parseFloat(targetPrice) * 1e8));
    const expiryTimestamp = BigInt(
      Math.floor(Date.now() / 1000) + parseInt(expiryHours) * 3600
    );
    execute(priceIn8Decimals, expiryTimestamp);
  };

  return (
    <div className="card bg-base-100 shadow-xl">
      <div className="card-body">
        <h2 className="card-title">Create New Market</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="form-control">
            <label className="label">
              <span className="label-text">Target ETH Price (USD)</span>
            </label>
            <input
              type="number"
              step="0.01"
              placeholder="e.g. 3000"
              className="input input-bordered"
              value={targetPrice}
              onChange={(e) => setTargetPrice(e.target.value)}
              required
            />
            <label className="label">
              <span className="label-text-alt">
                Will ETH be above or below this price at expiry?
              </span>
            </label>
          </div>
          <div className="form-control">
            <label className="label">
              <span className="label-text">Expires in (hours)</span>
            </label>
            <select
              className="select select-bordered"
              value={expiryHours}
              onChange={(e) => setExpiryHours(e.target.value)}
            >
              <option value="1">1 hour</option>
              <option value="4">4 hours</option>
              <option value="12">12 hours</option>
              <option value="24">24 hours</option>
              <option value="72">3 days</option>
              <option value="168">7 days</option>
            </select>
          </div>
          <button
            type="submit"
            className="btn btn-primary w-full"
            disabled={isPending || isConfirming}
          >
            {isPending
              ? 'Confirm in wallet...'
              : isConfirming
              ? 'Creating...'
              : 'Create Market'}
          </button>
          {isSuccess && (
            <div className="alert alert-success">Market created!</div>
          )}
          {error && (
            <div className="alert alert-error text-sm">
              {error.message.slice(0, 100)}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
