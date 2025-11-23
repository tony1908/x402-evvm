import { EVVMPaymentResponse } from "./types";

export function decodeEVVMPaymentResponse(
  headerValue: string | undefined
): EVVMPaymentResponse | null {
  if (!headerValue) {
    return null;
  }

  try {
    const response = JSON.parse(headerValue) as EVVMPaymentResponse;
    return response;
  } catch (error) {
    console.error("Failed to decode EVVM payment response:", error);
    return null;
  }
}
