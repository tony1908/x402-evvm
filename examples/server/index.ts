import express from "express";
import { evvmPaymentMiddleware } from "@evvm/x402-middleware";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

const app = express();

// Server's relayer private key (used to execute transactions on behalf of users)
const relayerPrivateKey = process.env.RELAYER_PRIVATE_KEY as `0x${string}`;

if (!relayerPrivateKey) {
  console.error("RELAYER_PRIVATE_KEY environment variable is required");
  process.exit(1);
}

// Optional: Custom RPC URL to avoid rate limiting
// Get a free API key from: https://www.alchemy.com or https://www.infura.io
const rpcUrl = process.env.RPC_URL; // e.g., "https://eth-sepolia.g.alchemy.com/v2/YOUR_API_KEY"

// Your wallet address that will receive payments
const receivingAddress = "0x171550d64ed48a3767138149baac989f03890fd9";

// USDC token address on Sepolia (example)
const usdcSepoliaAddress = "0x2FE943eE9bD346aF46d46BD36c9ccb86201Da21A";

// Apply EVVM payment middleware
app.use(
  evvmPaymentMiddleware(
    receivingAddress,
    {
      // Configure protected routes
      "GET /premium-data": {
        price: "1", // 1 token unit
        tokenAddress: usdcSepoliaAddress,
        evvmID: "2",
        network: "sepolia",
        config: {
          description: "Access to premium market data",
          inputSchema: {
            type: "object",
            properties: {},
          },
          outputSchema: {
            type: "object",
            properties: {
              data: { type: "string" },
              timestamp: { type: "number" },
            },
          },
        },
      },
      "GET /weather": {
        price: "1", // 1 token unit
        tokenAddress: usdcSepoliaAddress,
        evvmID: "2",
        network: "sepolia",
        config: {
          description: "Get current weather data for any location",
          inputSchema: {
            type: "object",
            properties: {
              location: { type: "string", description: "City name" },
            },
          },
          outputSchema: {
            type: "object",
            properties: {
              weather: { type: "string" },
              temperature: { type: "number" },
            },
          },
        },
      },
    },
    {
      // Optional: set default EVVM address
      defaultEvvmAddress: "0x9902984d86059234c3B6e11D5eAEC55f9627dD0f",
      // Relayer private key for executing transactions
      relayerPrivateKey,
      // Optional: Custom RPC URL to avoid rate limiting
      rpcUrl,
    }
  )
);

// Protected route - only accessible after payment
app.get("/premium-data", (req, res) => {
  res.json({
    data: "This is premium content that requires payment",
    timestamp: Date.now(),
    marketData: {
      btc: 45000,
      eth: 3000,
      trend: "up",
    },
  });
});

// Another protected route
app.get("/weather", (req, res) => {
  const location = req.query.location || "San Francisco";
  res.json({
    location,
    weather: "sunny",
    temperature: 72,
    humidity: 65,
  });
});

// Public route - no payment required
app.get("/", (req, res) => {
  res.json({
    message: "Welcome to EVVM x402 API",
    endpoints: {
      "/premium-data": "Premium market data (requires payment)",
      "/weather": "Weather data (requires payment)",
    },
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server listening at http://localhost:${PORT}`);
  console.log("\nProtected endpoints:");
  console.log("  GET /premium-data - $0.01");
  console.log("  GET /weather - $0.001");
});
