import {
  DispersePayInputData,
  PayInputData,
  EvvmABI,
} from "@evvm/viem-signature-library";
import { createPublicClient, createWalletClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { sepolia, mainnet } from "viem/chains";

const executePay = async (
  InputData: PayInputData,
  evvmAddress: `0x${string}`,
  network: string = "sepolia",
  relayerPrivateKey?: `0x${string}`,
  rpcUrl?: string,
  evvmID?: string
) => {
  if (!InputData) {
    return Promise.reject("No data to execute payment");
  }

  if (!relayerPrivateKey) {
    return Promise.reject("Relayer private key is required to execute transactions");
  }

  const chain = network === "mainnet" ? mainnet : sepolia;

  // Create account from private key
  const account = privateKeyToAccount(relayerPrivateKey);

  // Create transport with custom RPC URL if provided
  const transport = rpcUrl ? http(rpcUrl) : http();

  // Create wallet client
  const walletClient = createWalletClient({
    account,
    chain,
    transport,
  });

  // Create public client for reading
  const publicClient = createPublicClient({
    chain,
    transport,
  });

  // Debug logging
  console.log("\n=== EVVM PAY EXECUTION DEBUG ===");
  console.log("Contract Address:", evvmAddress);
  console.log("Network:", network);
  console.log("Relayer Account:", account.address);
  console.log("\nPayment Parameters:");
  console.log("  from:", InputData.from);
  console.log("  to_address:", InputData.to_address);
  console.log("  to_identity:", InputData.to_identity);
  console.log("  token:", InputData.token);
  console.log("  amount:", InputData.amount.toString());
  console.log("  priorityFee:", InputData.priorityFee.toString());
  console.log("  nonce:", InputData.nonce.toString());
  console.log("  priority:", InputData.priority);
  console.log("  executor:", InputData.executor);
  console.log("  signature:", InputData.signature);

  // Reconstruct the message to verify
  // IMPORTANT: The EVVM library lowercases addresses when building the message
  const evvmIDForMessage = evvmID || "1";
  const reconstructedMessage = `${evvmIDForMessage},pay,${InputData.to_address.toLowerCase()},${InputData.token.toLowerCase()},${InputData.amount.toString()},${InputData.priorityFee.toString()},${InputData.nonce.toString()},${InputData.priority ? "true" : "false"},${InputData.executor.toLowerCase()}`;
  console.log("\nReconstructed message:", reconstructedMessage);

  // Try to recover the signer address
  try {
    const { recoverMessageAddress } = await import("viem");
    const recoveredAddress = await recoverMessageAddress({
      message: reconstructedMessage,
      signature: InputData.signature as `0x${string}`,
    });
    console.log("Recovered signer address:", recoveredAddress);
    console.log("Expected signer address:", InputData.from);
    console.log("Addresses match:", recoveredAddress.toLowerCase() === InputData.from.toLowerCase());
  } catch (err) {
    console.error("Failed to recover signer:", err);
  }

  console.log("================================\n");

  try {
    // Execute the transaction
    const hash = await walletClient.writeContract({
      address: evvmAddress,
      abi: EvvmABI,
      functionName: "pay",
      args: [
        InputData.from,
        InputData.to_address,
        InputData.to_identity,
        InputData.token,
        InputData.amount,
        InputData.priorityFee,
        InputData.nonce,
        InputData.priority,
        InputData.executor,
        InputData.signature,
      ],
    });

    // Wait for transaction receipt
    await publicClient.waitForTransactionReceipt({ hash });

    return hash;
  } catch (error) {
    console.error("Transaction execution failed:", error);
    throw error;
  }
};

const executeDispersePay = async (
  InputData: DispersePayInputData,
  evvmAddress: `0x${string}`,
  network: string = "sepolia",
  relayerPrivateKey?: `0x${string}`
) => {
  if (!InputData) {
    return Promise.reject("No data to execute payment");
  }

  if (!relayerPrivateKey) {
    return Promise.reject("Relayer private key is required to execute transactions");
  }

  const chain = network === "mainnet" ? mainnet : sepolia;
  const account = privateKeyToAccount(relayerPrivateKey);

  const walletClient = createWalletClient({
    account,
    chain,
    transport: http(),
  });

  const publicClient = createPublicClient({
    chain,
    transport: http(),
  });

  try {
    const hash = await walletClient.writeContract({
      address: evvmAddress,
      abi: EvvmABI,
      functionName: "dispersePay",
      args: [
        InputData.from,
        InputData.toData,
        InputData.token,
        InputData.amount,
        InputData.priorityFee,
        InputData.nonce,
        InputData.priority,
        InputData.executor,
        InputData.signature,
      ],
    });

    await publicClient.waitForTransactionReceipt({ hash });
    return hash;
  } catch (error) {
    console.error("Transaction execution failed:", error);
    throw error;
  }
};

const executePayMultiple = async (
  InputData: PayInputData[],
  evvmAddress: `0x${string}`,
  network: string = "sepolia",
  relayerPrivateKey?: `0x${string}`
) => {
  if (!InputData || InputData.length === 0) {
    return Promise.reject("No data to execute multiple payments");
  }

  if (!relayerPrivateKey) {
    return Promise.reject("Relayer private key is required to execute transactions");
  }

  const chain = network === "mainnet" ? mainnet : sepolia;
  const account = privateKeyToAccount(relayerPrivateKey);

  const walletClient = createWalletClient({
    account,
    chain,
    transport: http(),
  });

  const publicClient = createPublicClient({
    chain,
    transport: http(),
  });

  try {
    const hash = await walletClient.writeContract({
      address: evvmAddress,
      abi: EvvmABI,
      functionName: "payMultiple",
      args: InputData.map((data) => [
        data.from,
        data.to_address,
        data.to_identity,
        data.token,
        data.amount,
        data.priorityFee,
        data.nonce,
        data.executor,
        data.signature,
      ]),
    });

    await publicClient.waitForTransactionReceipt({ hash });
    return hash;
  } catch (error) {
    console.error("Transaction execution failed:", error);
    throw error;
  }
};

export { executePay, executeDispersePay, executePayMultiple };
