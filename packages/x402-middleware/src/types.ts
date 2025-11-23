import { Request, Response, NextFunction } from "express";

export interface EVVMRouteConfig {
  price: string; // "$0.01" format like Coinbase
  tokenAddress: string;
  evvmID: string;
  evvmAddress?: string; // optional, uses default
  network: "sepolia" | "mainnet";
  config?: {
    description?: string;
    inputSchema?: object;
    outputSchema?: object;
  };
}

export interface EVVMMiddlewareOptions {
  defaultEvvmAddress?: string;
  relayerPrivateKey?: `0x${string}`;
  rpcUrl?: string; // Custom RPC URL to avoid rate limiting
}

export type EVVMRouteConfigs = Record<string, EVVMRouteConfig>;

export interface EVVM402Response {
  maxAmountRequired: string;
  resource: string;
  description?: string;
  payTo: string;
  asset: string;
  network: string;
  evvmAddress: string;
  evvmID: string;
  nonce: string;
  expiresAt?: number;
}

export type EVVMMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<void>;
