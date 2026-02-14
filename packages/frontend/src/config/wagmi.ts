import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { arbitrumSepolia } from 'wagmi/chains';

export const CHAIN = arbitrumSepolia;

export const config = getDefaultConfig({
  appName: 'ETH Prediction Market',
  projectId: process.env.NEXT_PUBLIC_WALLET_CONNECT_ID || 'demo',
  chains: [arbitrumSepolia],
  ssr: true,
});
