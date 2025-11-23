import { EVVMSignatureBuilder, PayInputData } from "@evvm/viem-signature-library";
import { EVVM402Response } from "./types";
import { generateRandomNonce } from "./wallet";

export async function createPaymentSignature(
  payment402: EVVM402Response,
  walletClient: any,
  account: any
): Promise<PayInputData> {
  // Initialize signature builder
  const signatureBuilder = new (EVVMSignatureBuilder as any)(
    walletClient,
    account
  );

  // Generate random nonce for high priority async transaction
  const nonce = generateRandomNonce();

  // Parse amount from string (supports "$0.01" format)
  const amount = parsePaymentAmount(payment402.maxAmountRequired);

  console.log("Signing payment with params:", {
    evvmID: payment402.evvmID,
    payTo: payment402.payTo,
    asset: payment402.asset,
    amount,
    nonce: nonce.toString(),
    account: account.address
  });

  // Sign the payment using the library
  const signature = await signatureBuilder.signPay(
    BigInt(payment402.evvmID),
    payment402.payTo,
    payment402.asset as `0x${string}`,
    BigInt(amount),
    BigInt(0), // priorityFee
    nonce,
    true, // high priority
    "0x0000000000000000000000000000000000000000" as `0x${string}` // executor
  );

  console.log("Signature created:", signature);

  // Build PayInputData object
  // IMPORTANT: Keep addresses in their original checksum format
  // The signature library already handles lowercasing for the signed message
  const payInputData: PayInputData = {
    from: account.address as `0x${string}`,
    to_address: payment402.payTo.startsWith("0x")
      ? (payment402.payTo as `0x${string}`)
      : ("0x0000000000000000000000000000000000000000" as `0x${string}`),
    to_identity: payment402.payTo.startsWith("0x") ? "" : payment402.payTo,
    token: payment402.asset as `0x${string}`,
    amount: BigInt(amount),
    priorityFee: BigInt(0),
    nonce: nonce,
    priority: true,
    executor: "0x0000000000000000000000000000000000000000",
    signature,
  };

  return payInputData;
}

function parsePaymentAmount(amountStr: string): string {
  // If it starts with "$", remove it and convert to token units
  // Assuming 6 decimals for USDC (1 USDC = 1000000 units)
  if (amountStr.startsWith("$")) {
    const dollarAmount = parseFloat(amountStr.substring(1));
    return Math.floor(dollarAmount * 1_000_000).toString();
  }
  // Otherwise assume it's already in token units
  return amountStr;
}
