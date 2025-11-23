import { privateKeyToAccount } from "viem/accounts";
import { createWalletClient, http } from "viem";
import { sepolia, mainnet } from "viem/chains";

export function createWalletFromPrivateKey(
  privateKey: `0x${string}`,
  network: string = "sepolia"
) {
  const account = privateKeyToAccount(privateKey);

  const chain = network === "mainnet" ? mainnet : sepolia;

  const walletClient = createWalletClient({
    account,
    chain,
    transport: http(),
  });

  return { account, walletClient };
}

export function generateRandomNonce(): bigint {
  // Generate random nonce for high priority async transactions
  // Use timestamp + random number to create a unique but reasonable-sized nonce
  const timestamp = Math.floor(Date.now() / 1000); // Unix timestamp in seconds
  const random = Math.floor(Math.random() * 1000000); // Random 6-digit number
  return BigInt(timestamp * 1000000 + random);
}
