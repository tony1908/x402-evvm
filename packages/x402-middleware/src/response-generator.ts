import { Response } from "express";
import { EVVM402Response, EVVMRouteConfig } from "./types";

export function send402Response(
  res: Response,
  routeConfig: EVVMRouteConfig,
  resource: string,
  payTo: string
): void {
  const evvmAddress =
    routeConfig.evvmAddress || getDefaultEvvmAddress(routeConfig.network);

  const response402: EVVM402Response = {
    maxAmountRequired: routeConfig.price,
    resource,
    description:
      routeConfig.config?.description || "Payment required to access this resource",
    payTo,
    asset: routeConfig.tokenAddress,
    network: routeConfig.network,
    evvmAddress,
    evvmID: routeConfig.evvmID,
    nonce: generateNonce(),
    expiresAt: Date.now() + 5 * 60 * 1000, // 5 minutes from now
  };

  res.status(402).json(response402);
}

function getDefaultEvvmAddress(network: string): string {
  const defaults: Record<string, string> = {
    sepolia: "0x9902984d86059234c3B6e11D5eAEC55f9627dD0f",
    mainnet: "0x0000000000000000000000000000000000000000", // TODO: Add mainnet address
  };

  return defaults[network] || defaults.sepolia;
}

function generateNonce(): string {
  // Generate a unique nonce for this payment request
  return `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
}
