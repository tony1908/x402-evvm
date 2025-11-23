import { Request } from "express";
import { PayInputData } from "@evvm/viem-signature-library";

export function extractPaymentFromHeader(
  req: Request
): PayInputData | null {
  const paymentHeader = req.headers["x-evvm-payment"] as string | undefined;

  if (!paymentHeader) {
    return null;
  }

  try {
    const parsed = JSON.parse(paymentHeader);

    // Convert string values back to BigInt
    const paymentData: PayInputData = {
      ...parsed,
      amount: BigInt(parsed.amount),
      priorityFee: BigInt(parsed.priorityFee),
      nonce: BigInt(parsed.nonce),
    };

    return paymentData;
  } catch (error) {
    console.error("Failed to parse payment header:", error);
    return null;
  }
}

export function validatePaymentAmount(
  paymentData: PayInputData,
  requiredAmount: string
): boolean {
  // Parse required amount (handle "$0.01" format)
  const required = parsePaymentAmount(requiredAmount);

  // Check if payment amount is sufficient
  return paymentData.amount >= BigInt(required);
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
