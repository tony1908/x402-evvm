# EVVM x402 SDK

An open-source TypeScript SDK implementing the x402 payment protocol for EVVM (Ethereum Virtual Virtual Machine). This SDK enables AI agents and web services to autonomously pay for API access using cryptocurrency micropayments.

## 📦 Packages

### [@evvm/x402-client](./packages/x402-client)
Axios interceptor that automatically handles HTTP 402 Payment Required responses by creating and attaching EVVM payment signatures.

### [@evvm/x402-middleware](./packages/x402-middleware)
Express middleware that validates EVVM payment signatures and executes blockchain transactions before granting access to protected routes.

## 🚀 Quick Start

### Server Setup

```typescript
import express from "express";
import { evvmPaymentMiddleware } from "@evvm/x402-middleware";

const app = express();

app.use(evvmPaymentMiddleware(
  "0xYourReceivingAddress", // Your wallet for receiving payments
  {
    "GET /premium-data": {
      price: "1", // Raw token amount (not dollar amount)
      tokenAddress: "0x2FE943eE9bD346aF46d46BD36c9ccb86201Da21A", // USDC on Sepolia
      evvmID: "2", // EVVM ID (must match contract configuration)
      network: "sepolia",
      config: {
        description: "Access to premium market data"
      }
    }
  },
  {
    relayerPrivateKey: process.env.RELAYER_PRIVATE_KEY as `0x${string}`,
    defaultEvvmAddress: "0x9902984d86059234c3B6e11D5eAEC55f9627dD0f",
    rpcUrl: process.env.RPC_URL // Optional: custom RPC to avoid rate limiting
  }
));

app.get("/premium-data", (req, res) => {
  res.json({ data: "premium content" });
});

app.listen(3000);
```

### Client Setup

```typescript
import { withEVVMPaymentInterceptor, decodeEVVMPaymentResponse } from "@evvm/x402-client";
import axios from "axios";

const api = withEVVMPaymentInterceptor(
  axios.create({ baseURL: "http://localhost:3000" }),
  process.env.PRIVATE_KEY as `0x${string}`
);

// Automatically handles 402 and payment
const response = await api.get("/premium-data");
console.log(response.data);

// Get payment details
const payment = decodeEVVMPaymentResponse(response.headers["x-payment-response"]);
console.log("Transaction:", payment.transactionHash);
```

## 🔄 Payment Flow

1. **Client Request** → Makes API request without payment
2. **402 Response** → Server responds with payment requirements
3. **Automatic Payment** → Client creates EVVM signature and retries
4. **Transaction Execution** → Server validates and executes payment
5. **Access Granted** → Server returns requested data

```
┌─────────┐                ┌─────────┐                ┌──────────┐
│ Client  │                │ Server  │                │ Blockchain│
└────┬────┘                └────┬────┘                └─────┬────┘
     │ GET /premium-data       │                            │
     │────────────────────────>│                            │
     │                         │                            │
     │ 402 Payment Required    │                            │
     │<────────────────────────│                            │
     │ (payment details)       │                            │
     │                         │                            │
     │ GET /premium-data       │                            │
     │ + X-EVVM-Payment        │                            │
     │────────────────────────>│                            │
     │                         │ executePay()               │
     │                         │───────────────────────────>│
     │                         │                            │
     │                         │ transaction hash           │
     │                         │<───────────────────────────│
     │ 200 OK + data           │                            │
     │ + X-Payment-Response    │                            │
     │<────────────────────────│                            │
     │                         │                            │
```

## 📋 Installation

### Install Packages

```bash
# Install client SDK
cd packages/x402-client
npm install
npm run build

# Install middleware
cd ../x402-middleware
npm install
npm run build
```

### Run Examples

```bash
# Terminal 1: Start server
cd examples/server
npm install
npm start

# Terminal 2: Run client
cd examples/client
cp .env.example .env
# Edit .env with your private key
npm install
npm start
```

## 🔧 Configuration

### Middleware Options

```typescript
interface EVVMRouteConfig {
  price: string;              // Raw token amount (e.g., "1", "10000")
  tokenAddress: string;       // ERC20 token contract address
  evvmID: string;            // EVVM ID (must match contract: "2" for Sepolia)
  evvmAddress?: string;      // Optional EVVM contract address
  network: "sepolia" | "mainnet";
  config?: {
    description?: string;
    inputSchema?: object;
    outputSchema?: object;
  };
}

interface EVVMMiddlewareOptions {
  defaultEvvmAddress?: string;           // Default EVVM contract address
  relayerPrivateKey?: `0x${string}`;     // Required: Private key for executing transactions
  rpcUrl?: string;                       // Optional: Custom RPC URL to avoid rate limiting
}
```

### Default EVVM Addresses

- **Sepolia**: `0x9902984d86059234c3B6e11D5eAEC55f9627dD0f`
- **Mainnet**: TBD

## 🔐 Security

- Client private keys are only used for signing messages (not on-chain transactions)
- Signatures follow EIP-191 standard via EVVM signature library
- High priority async nonces prevent replay attacks
- Server uses relayer private key to execute transactions on behalf of users
- All transactions are on-chain and verifiable

## ⚙️ Important Configuration Notes

### Price Configuration
Prices must be specified as **raw token amounts**, not dollar values:
- ✅ Correct: `price: "1"` (1 token unit)
- ✅ Correct: `price: "10000"` (10000 token units)
- ❌ Incorrect: `price: "$0.01"` (dollar amounts not supported in server config)

The client SDK can handle dollar-prefixed amounts in 402 responses, but server configuration should use raw token amounts.

### EVVM ID
The `evvmID` must match your EVVM contract configuration:
- Sepolia testnet typically uses `evvmID: "2"`
- Check your EVVM contract for the correct ID
- Client and server must use the same evvmID

### Token Address
Use the correct USDC token address for your network:
- **Sepolia**: `0x2FE943eE9bD346aF46d46BD36c9ccb86201Da21A`
- Verify the token address matches your EVVM contract's approved tokens

### Relayer Configuration
The server requires a relayer private key to execute transactions:
```bash
# .env file
RELAYER_PRIVATE_KEY=0x...
RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_API_KEY  # Optional but recommended
```

## 📚 API Reference

### Client

#### `withEVVMPaymentInterceptor(axiosInstance, privateKey)`
Wraps an Axios instance with automatic 402 payment handling.

**Parameters:**
- `axiosInstance`: Axios instance to wrap
- `privateKey`: Private key for signing payments

**Returns:** Enhanced Axios instance

#### `decodeEVVMPaymentResponse(header)`
Decodes payment confirmation from response header.

**Parameters:**
- `header`: Value of `x-payment-response` header

**Returns:** `EVVMPaymentResponse` object or `null`

### Middleware

#### `evvmPaymentMiddleware(receivingAddress, routeConfigs, options?)`
Creates Express middleware for payment validation.

**Parameters:**
- `receivingAddress`: Wallet address to receive payments
- `routeConfigs`: Object mapping routes to payment configs
- `options`: Optional global configuration

**Returns:** Express middleware function

## 🛠 Development

### Build Packages

```bash
# Build client
cd packages/x402-client
npm run build

# Build middleware
cd packages/x402-middleware
npm run build
```

### Project Structure

```
.
├── packages/
│   ├── x402-client/          # Client SDK
│   │   ├── src/
│   │   │   ├── interceptor.ts
│   │   │   ├── signature.ts
│   │   │   ├── wallet.ts
│   │   │   ├── decoder.ts
│   │   │   └── types.ts
│   │   └── package.json
│   └── x402-middleware/      # Server middleware
│       ├── src/
│       │   ├── middleware.ts
│       │   ├── executor.ts
│       │   ├── payment-validator.ts
│       │   ├── response-generator.ts
│       │   └── types.ts
│       └── package.json
└── examples/
    ├── client/               # Client example
    └── server/               # Server example
```

## 🌐 Use Cases

- **AI Agent API Access**: Autonomous agents paying for data and services
- **Pay-Per-Use APIs**: Micropayments for individual API calls
- **Content Monetization**: Pay-per-article or pay-per-view content
- **Cloud Resources**: On-demand compute and storage payments
- **Real-Time Data**: Financial data, weather, analytics

## 📄 License

MIT

## 🤝 Contributing

Contributions welcome! Please read our contributing guidelines and submit PRs.

## 📖 Resources

- [x402 Protocol Specification](./x402.md)
- [EVVM Documentation](https://www.evvm.info/docs)
- [Coinbase x402](https://x402.org)

## ⚠️ Prerequisites

- Node.js 18+
- TypeScript 5+
- Client wallet with private key for signing messages
- Server relayer wallet with private key for executing transactions
- USDC deposited in EVVM contract (for actual payments to succeed)
- Basic understanding of Ethereum and ERC20 tokens
- Optional: Alchemy or Infura RPC API key (to avoid rate limiting)

## 🐛 Troubleshooting

### `InvalidSignature()` Error
- Verify `evvmID` matches contract configuration (use "2" for Sepolia)
- Check that addresses are correctly formatted (checksum format)
- Ensure nonce is timestamp-based, not huge random BigInt

### `UpdateBalanceFailed()` Error
- User needs to deposit USDC into the EVVM contract first
- Check token approvals are set correctly
- Verify the token address matches the EVVM contract's approved tokens

### RPC Rate Limiting (HTTP 429)
- Add custom RPC URL in middleware options
- Get free API key from [Alchemy](https://www.alchemy.com) or [Infura](https://www.infura.io)

### Signature Verification
The SDK includes built-in off-chain signature verification with debug logging. Check server console for:
- Reconstructed message format
- Recovered signer address
- Address matching confirmation
