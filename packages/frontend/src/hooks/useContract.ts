'use client';

import {
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
} from 'wagmi';
import { parseEther, parseGwei } from 'viem';
import { arbitrumSepolia } from 'wagmi/chains';
import {
  CONTRACT_ADDRESS,
  PREDICTION_MARKET_ABI,
  CHAINLINK_ETH_USD,
  CHAINLINK_ABI,
} from '@/config/contract';

const CHAIN_ID = arbitrumSepolia.id;

// Arbitrum Sepolia gas overrides - MetaMask underestimates L2 gas
const GAS_OVERRIDES = {
  maxFeePerGas: parseGwei('0.1'),
  maxPriorityFeePerGas: parseGwei('0.01'),
} as const;

// ========== Chainlink Direct Read ==========

export function useCurrentPrice() {
  const { data, ...rest } = useReadContract({
    address: CHAINLINK_ETH_USD,
    abi: CHAINLINK_ABI,
    functionName: 'latestRoundData',
    chainId: CHAIN_ID,
    query: { refetchInterval: 30000 },
  });

  const price = data ? data[1] : undefined;
  return { data: price ? BigInt(price.toString()) : undefined, ...rest };
}

// ========== Contract Read Hooks ==========

export function useMarketCount() {
  return useReadContract({
    address: CONTRACT_ADDRESS,
    abi: PREDICTION_MARKET_ABI,
    functionName: 'marketCount',
    chainId: CHAIN_ID,
  });
}

export function useMarketInfo(marketId: bigint) {
  return useReadContract({
    address: CONTRACT_ADDRESS,
    abi: PREDICTION_MARKET_ABI,
    functionName: 'getMarketInfo',
    args: [marketId],
    chainId: CHAIN_ID,
  });
}

export function useBetInfo(marketId: bigint, betId: bigint) {
  return useReadContract({
    address: CONTRACT_ADDRESS,
    abi: PREDICTION_MARKET_ABI,
    functionName: 'getBetInfo',
    args: [marketId, betId],
    chainId: CHAIN_ID,
  });
}

export function useUserStats(address: `0x${string}` | undefined) {
  return useReadContract({
    address: CONTRACT_ADDRESS,
    abi: PREDICTION_MARKET_ABI,
    functionName: 'getUserStats',
    args: address ? [address] : undefined,
    chainId: CHAIN_ID,
    query: { enabled: !!address },
  });
}

// ========== Contract Write Hooks ==========

export function useCreateMarket() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } =
    useWaitForTransactionReceipt({ hash });

  const execute = (targetPrice: bigint, expiry: bigint) => {
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: PREDICTION_MARKET_ABI,
      functionName: 'createMarket',
      args: [targetPrice, expiry],
      chainId: CHAIN_ID,
      ...GAS_OVERRIDES,
    });
  };

  return { execute, hash, isPending, isConfirming, isSuccess, error };
}

export function usePlaceBet() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } =
    useWaitForTransactionReceipt({ hash });

  const execute = (marketId: bigint, isUp: boolean, ethAmount: string) => {
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: PREDICTION_MARKET_ABI,
      functionName: 'placeBet',
      args: [marketId, isUp],
      value: parseEther(ethAmount),
      chainId: CHAIN_ID,
      ...GAS_OVERRIDES,
    });
  };

  return { execute, hash, isPending, isConfirming, isSuccess, error };
}

export function useResolveMarket() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } =
    useWaitForTransactionReceipt({ hash });

  const execute = (marketId: bigint) => {
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: PREDICTION_MARKET_ABI,
      functionName: 'resolveMarket',
      args: [marketId],
      chainId: CHAIN_ID,
      ...GAS_OVERRIDES,
    });
  };

  return { execute, hash, isPending, isConfirming, isSuccess, error };
}

export function useClaimWinnings() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } =
    useWaitForTransactionReceipt({ hash });

  const execute = (marketId: bigint, betId: bigint) => {
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: PREDICTION_MARKET_ABI,
      functionName: 'claimWinnings',
      args: [marketId, betId],
      chainId: CHAIN_ID,
      ...GAS_OVERRIDES,
    });
  };

  return { execute, hash, isPending, isConfirming, isSuccess, error };
}
