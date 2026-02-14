import { ethers } from "hardhat";

async function main() {
  // Chainlink ETH/USD on Arbitrum Sepolia
  const ETH_USD_FEED = "0xd30e2101a97dcbAeBCBC04F14C3f624E67A35165";

  const PriceConsumer = await ethers.getContractFactory("PriceConsumer");
  const consumer = await PriceConsumer.deploy(ETH_USD_FEED);
  await consumer.waitForDeployment();

  const address = await consumer.getAddress();
  console.log(`PriceConsumer for ETH/USD deployed to: ${address}`);

  // Read current price
  const [price, isStale] = await consumer.getLatestPrice();
  console.log(`Current ETH/USD: $${(Number(price) / 1e8).toFixed(2)} (stale: ${isStale})`);
}

main().catch(console.error);
