import { PayInputData } from "@evvm/viem-signature-library";

export interface EVVM402Response {
  // x402 standard fields
  maxAmountRequired: string;
  resource: string;
  description?: string;
  payTo: string;
  asset: string;
  network: string;

  // EVVM-specific fields
  evvmAddress: string;
  evvmID: string;
  nonce: string;
  expiresAt?: number;
}

export interface EVVMPaymentResponse {
  transactionHash: string;
  from: string;
  to: string;
  amount: string;
  status: "success" | "pending";
}

export interface EVVMClientConfig {
  privateKey: `0x${string}`;
}
