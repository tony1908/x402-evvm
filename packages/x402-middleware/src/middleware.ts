import { Request, Response, NextFunction } from "express";
import {
  EVVMRouteConfigs,
  EVVMRouteConfig,
  EVVMMiddlewareOptions,
} from "./types";
import { send402Response } from "./response-generator";
import {
  extractPaymentFromHeader,
  validatePaymentAmount,
} from "./payment-validator";
import { executePay } from "./executor";

export function evvmPaymentMiddleware(
  receivingAddress: string,
  routeConfigs: EVVMRouteConfigs,
  options?: EVVMMiddlewareOptions
) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Build route key (e.g., "GET /premium-data")
      const routeKey = `${req.method} ${req.path}`;

      // Find matching route config
      const routeConfig = routeConfigs[routeKey];

      // If route is not configured for payment, skip middleware
      if (!routeConfig) {
        return next();
      }

      // Check for payment header
      const paymentData = extractPaymentFromHeader(req);

      // If no payment, return 402
      if (!paymentData) {
        return send402Response(res, routeConfig, req.path, receivingAddress);
      }

      // Validate payment amount
      if (!validatePaymentAmount(paymentData, routeConfig.price)) {
        return res.status(400).json({
          error: "Payment amount is insufficient",
          required: routeConfig.price,
          provided: paymentData.amount.toString(),
        });
      }

      // Get EVVM address
      const evvmAddress =
        routeConfig.evvmAddress ||
        options?.defaultEvvmAddress ||
        getDefaultEvvmAddress(routeConfig.network);

      // Execute payment transaction
      try {
        const txHash = await executePay(
          paymentData,
          evvmAddress as `0x${string}`,
          routeConfig.network,
          options?.relayerPrivateKey,
          options?.rpcUrl,
          routeConfig.evvmID
        );

        // Add payment response header
        res.setHeader(
          "X-Payment-Response",
          JSON.stringify({
            transactionHash: txHash,
            from: paymentData.from,
            to: receivingAddress,
            amount: paymentData.amount.toString(),
            status: "success",
          })
        );

        // Payment successful, proceed to route
        return next();
      } catch (executionError) {
        console.error("Payment execution failed:", executionError);
        return res.status(402).json({
          error: "Payment execution failed",
          details: executionError instanceof Error ? executionError.message : "Unknown error",
        });
      }
    } catch (error) {
      console.error("Middleware error:", error);
      return res.status(500).json({
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      });
    }
  };
}

function getDefaultEvvmAddress(network: string): string {
  const defaults: Record<string, string> = {
    sepolia: "0x9902984d86059234c3B6e11D5eAEC55f9627dD0f",
    mainnet: "0x0000000000000000000000000000000000000000", // TODO: Add mainnet address
  };

  return defaults[network] || defaults.sepolia;
}
