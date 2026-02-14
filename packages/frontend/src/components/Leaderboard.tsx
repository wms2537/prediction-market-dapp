'use client';

import { useEffect, useState } from 'react';
import { formatEther } from 'viem';
import { SUBGRAPH_URL } from '@/config/contract';

interface LeaderboardEntry {
  id: string;
  totalWinnings: string;
  totalBets: string;
  marketsWon: string;
}

const LEADERBOARD_QUERY = `
  query Leaderboard {
    users(first: 20, orderBy: totalWinnings, orderDirection: desc, where: { totalWinnings_gt: "0" }) {
      id
      totalWinnings
      totalBets
      marketsWon
    }
  }
`;

export function Leaderboard() {
  const [leaders, setLeaders] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!SUBGRAPH_URL) {
      setLoading(false);
      setError('Subgraph URL not configured');
      return;
    }

    fetch(SUBGRAPH_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: LEADERBOARD_QUERY }),
    })
      .then((res) => res.json())
      .then((data) => {
        setLeaders(data.data?.users || []);
        setLoading(false);
      })
      .catch((err) => {
        setError('Failed to fetch leaderboard');
        setLoading(false);
      });
  }, []);

  return (
    <div className="card bg-base-100 shadow-xl">
      <div className="card-body">
        <h2 className="card-title">Leaderboard</h2>
        {loading ? (
          <div className="flex justify-center py-8">
            <span className="loading loading-spinner loading-md" />
          </div>
        ) : error ? (
          <div className="text-center py-8">
            <p className="text-sm opacity-60">{error}</p>
            <p className="text-xs opacity-40 mt-1">
              Configure NEXT_PUBLIC_SUBGRAPH_URL to enable the leaderboard
            </p>
          </div>
        ) : leaders.length === 0 ? (
          <p className="text-center py-8 opacity-60">No winners yet. Be the first!</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table table-sm">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Address</th>
                  <th>Winnings</th>
                  <th>Bets</th>
                  <th>Wins</th>
                </tr>
              </thead>
              <tbody>
                {leaders.map((user, idx) => (
                  <tr key={user.id} className={idx < 3 ? 'font-bold' : ''}>
                    <td>
                      {idx === 0
                        ? '1st'
                        : idx === 1
                        ? '2nd'
                        : idx === 2
                        ? '3rd'
                        : `${idx + 1}th`}
                    </td>
                    <td className="font-mono text-xs">
                      {user.id.slice(0, 6)}...{user.id.slice(-4)}
                    </td>
                    <td>{parseFloat(formatEther(BigInt(user.totalWinnings))).toFixed(4)} ETH</td>
                    <td>{user.totalBets}</td>
                    <td>{user.marketsWon}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
