import { withEVVMPaymentInterceptor, decodeEVVMPaymentResponse } from "@evvm/x402-client";
import axios from "axios";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

// Get private key from environment
const privateKey = process.env.PRIVATE_KEY as `0x${string}`;

if (!privateKey) {
  console.error("PRIVATE_KEY environment variable is required");
  process.exit(1);
}

// Create an Axios instance with EVVM payment handling
const api = withEVVMPaymentInterceptor(
  axios.create({
    baseURL: "http://localhost:3000",
  }),
  privateKey
);

// Make a request to a paid endpoint
async function main() {
  try {
    console.log("Requesting premium data...");

    const response = await api.get("/premium-data");

    console.log("Response data:", response.data);

    // Decode payment response from headers
    const paymentResponse = decodeEVVMPaymentResponse(
      response.headers["x-payment-response"]
    );

    if (paymentResponse) {
      console.log("\nPayment details:");
      console.log("Transaction hash:", paymentResponse.transactionHash);
      console.log("From:", paymentResponse.from);
      console.log("To:", paymentResponse.to);
      console.log("Amount:", paymentResponse.amount);
      console.log("Status:", paymentResponse.status);
    }
  } catch (error) {
    if (axios.isAxiosError(error)) {
      console.error("Request failed:", error.response?.data);
    } else {
      console.error("Error:", error);
    }
  }
}

main();
