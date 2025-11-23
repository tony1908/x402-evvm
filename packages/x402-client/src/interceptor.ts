import type { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from "axios";
import { EVVM402Response } from "./types";
import { createWalletFromPrivateKey } from "./wallet";
import { createPaymentSignature } from "./signature";

export function withEVVMPaymentInterceptor(
  axiosInstance: AxiosInstance,
  privateKey: `0x${string}`
): AxiosInstance {
  let walletClient: any = null;
  let account: any = null;

  // Response interceptor to handle 402 responses
  axiosInstance.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      // Only handle 402 Payment Required errors
      if (error.response?.status !== 402) {
        return Promise.reject(error);
      }

      const payment402 = error.response.data as EVVM402Response;

      console.log("Received 402 response:", JSON.stringify(payment402, null, 2));

      // If this is an error response (not a proper 402), reject it
      if (!payment402.maxAmountRequired || !payment402.payTo) {
        console.error("Invalid 402 response - missing payment fields");
        return Promise.reject(error);
      }

      // Initialize wallet if not already done
      if (!walletClient || !account) {
        const wallet = createWalletFromPrivateKey(
          privateKey,
          payment402.network
        );
        walletClient = wallet.walletClient;
        account = wallet.account;
      }

      try {
        // Create payment signature
        const payInputData = await createPaymentSignature(
          payment402,
          walletClient,
          account
        );

        // Retry the original request with payment header
        const originalRequest = error.config as InternalAxiosRequestConfig;

        if (!originalRequest.headers) {
          originalRequest.headers = {} as any;
        }

        // Convert BigInt values to strings for JSON serialization
        const paymentDataForJson = {
          ...payInputData,
          amount: payInputData.amount.toString(),
          priorityFee: payInputData.priorityFee.toString(),
          nonce: payInputData.nonce.toString(),
        };

        // Attach payment data as JSON in header
        originalRequest.headers["X-EVVM-Payment"] = JSON.stringify(paymentDataForJson);

        // Retry the request
        return axiosInstance.request(originalRequest);
      } catch (paymentError) {
        console.error("Failed to create payment signature:", paymentError);
        return Promise.reject(paymentError);
      }
    }
  );

  return axiosInstance;
}
