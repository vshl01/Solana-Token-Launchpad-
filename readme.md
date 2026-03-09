# Solana Token Launchpad API Documentation

## Overview

A complete REST API for a Solana token launchpad platform with authentication, launches, whitelist management, referral codes, purchases with tiered pricing, and vesting schedules.

## Base URL

```
http://localhost:3000/api
```

## Authentication

Most endpoints require JWT authentication. Include the token in the Authorization header:

```
Authorization: Bearer <your_jwt_token>
```

---

## Health Check

### GET /health

Returns the health status of the API.

**cURL Example:**

```bash
curl http://localhost:3000/api/health
```

**Response 200:**

```json
{
  "status": "ok"
}
```

---

## Authentication

### POST /auth/register

Register a new user.

**cURL Example:**

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "securepassword",
    "name": "John Doe"
  }'
```

**Request Body:**

```json
{
  "email": "user@example.com",
  "password": "securepassword",
  "name": "John Doe"
}
```

**Response 201:**

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "John Doe"
  }
}
```

**Response 400:** Missing fields
**Response 409:** Email already registered

### POST /auth/login

Login with existing credentials.

**cURL Example:**

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "securepassword"
  }'
```

**Request Body:**

```json
{
  "email": "user@example.com",
  "password": "securepassword"
}
```

**Response 200:**

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "John Doe"
  }
}
```

**Response 401:** Invalid credentials

---

## Token Launches

### POST /launches

Create a new token launch (requires authentication).

**cURL Example:**

```bash
export TOKEN="your-jwt-token-here"

curl -X POST http://localhost:3000/api/launches \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "MyToken",
    "symbol": "MTK",
    "totalSupply": 1000000,
    "pricePerToken": 0.1,
    "startsAt": "2026-03-09T00:00:00Z",
    "endsAt": "2026-03-20T23:59:59Z",
    "maxPerWallet": 10000,
    "description": "An awesome token launch",
    "tiers": [{"minAmount": 0, "maxAmount": 100000, "pricePerToken": 0.08}],
    "vesting": {"cliffDays": 30, "vestingDays": 180, "tgePercent": 10}
  }'
```

**Request Body:**

```json
{
  "name": "My Token",
  "symbol": "MTK",
  "totalSupply": 1000000,
  "pricePerToken": 0.1,
  "startsAt": "2026-03-15T00:00:00.000Z",
  "endsAt": "2026-03-20T00:00:00.000Z",
  "maxPerWallet": 10000,
  "description": "An amazing token launch",
  "tiers": [
    {
      "minAmount": 0,
      "maxAmount": 100000,
      "pricePerToken": 0.08
    },
    {
      "minAmount": 100000,
      "maxAmount": 500000,
      "pricePerToken": 0.09
    }
  ],
  "vesting": {
    "cliffDays": 30,
    "vestingDays": 180,
    "tgePercent": 10
  }
}
```

**Response 201:**

```json
{
  "id": "uuid",
  "name": "My Token",
  "symbol": "MTK",
  "totalSupply": 1000000,
  "pricePerToken": 0.1,
  "startsAt": "2026-03-15T00:00:00.000Z",
  "endsAt": "2026-03-20T00:00:00.000Z",
  "maxPerWallet": 10000,
  "description": "An amazing token launch",
  "creatorId": "uuid",
  "status": "UPCOMING",
  "tiers": [...],
  "vesting": {...}
}
```

**Response 400:** Missing required fields

### GET /launches

List all token launches (public).

**cURL Examples:**

```bash
# Basic listing
curl http://localhost:3000/api/launches

# With pagination
curl "http://localhost:3000/api/launches?page=1&limit=10"

# Filter by status
curl "http://localhost:3000/api/launches?status=ACTIVE"
```

**Query Parameters:**

- `page` (default: 1)
- `limit` (default: 10)
- `status` (optional): Filter by status (UPCOMING, ACTIVE, ENDED, SOLD_OUT)

**Response 200:**

```json
{
  "launches": [
    {
      "id": "uuid",
      "name": "My Token",
      "status": "ACTIVE",
      ...
    }
  ],
  "total": 25,
  "page": 1,
  "limit": 10
}
```

### GET /launches/:id

Get a specific token launch with computed status (public).

**cURL Example:**

```bash
export LAUNCH_ID="your-launch-id"
curl http://localhost:3000/api/launches/$LAUNCH_ID
```

**Response 200:**

```json
{
  "id": "uuid",
  "name": "My Token",
  "status": "ACTIVE",
  "totalSupply": 1000000,
  "pricePerToken": 0.1,
  ...
}
```

**Response 404:** Launch not found

### PUT /launches/:id

Update a token launch (requires authentication, creator only).

**cURL Example:**

```bash
curl -X PUT http://localhost:3000/api/launches/$LAUNCH_ID \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"description": "Updated description"}'
```

**Request Body:** Any launch fields to update

**Response 200:** Updated launch object
**Response 403:** Forbidden (not the creator)
**Response 404:** Launch not found

---

## Computed Status

Every launch includes a computed `status` field:

- **SOLD_OUT**: Total purchased >= totalSupply
- **UPCOMING**: Current time < startsAt
- **ENDED**: Current time > endsAt
- **ACTIVE**: Between startsAt and endsAt, not sold out

---

## Whitelist Management

### POST /launches/:id/whitelist

Add wallet addresses to the whitelist (requires authentication, creator only).

**cURL Example:**

```bash
curl -X POST http://localhost:3000/api/launches/$LAUNCH_ID/whitelist \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"addresses": ["wallet123", "wallet456", "wallet789"]}'
```

**Request Body:**

```json
{
  "addresses": ["wallet1address", "wallet2address", "wallet3address"]
}
```

**Response 200:**

```json
{
  "added": 3,
  "total": 15
}
```

**Response 403:** Forbidden (not the creator)
**Response 404:** Launch not found

### GET /launches/:id/whitelist

Get all whitelisted addresses (requires authentication, creator only).

**cURL Example:**

```bash
curl http://localhost:3000/api/launches/$LAUNCH_ID/whitelist \
  -H "Authorization: Bearer $TOKEN"
```

**Response 200:**

```json
{
  "addresses": ["wallet1", "wallet2", "wallet3"],
  "total": 3
}
```

**Response 403:** Forbidden (not the creator)

### DELETE /launches/:id/whitelist/:address

Remove an address from the whitelist (requires authentication, creator only).

**cURL Example:**

```bash
curl -X DELETE http://localhost:3000/api/launches/$LAUNCH_ID/whitelist/wallet123 \
  -H "Authorization: Bearer $TOKEN"
```

**Response 200:**

```json
{
  "removed": true
}
```

**Response 404:** Address not found in whitelist

---

## Referral Codes

### POST /launches/:id/referrals

Create a referral code (requires authentication, creator only).

**cURL Example:**

```bash
curl -X POST http://localhost:3000/api/launches/$LAUNCH_ID/referrals \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"code": "EARLY20", "discountPercent": 20, "maxUses": 100}'
```

**Request Body:**

```json
{
  "code": "EARLY50",
  "discountPercent": 10,
  "maxUses": 100
}
```

**Response 201:**

```json
{
  "id": "uuid",
  "code": "EARLY50",
  "discountPercent": 10,
  "maxUses": 100,
  "usedCount": 0
}
```

**Response 409:** Duplicate referral code for this launch

### GET /launches/:id/referrals

List all referral codes with usage count (requires authentication, creator only).

**cURL Example:**

```bash
curl http://localhost:3000/api/launches/$LAUNCH_ID/referrals \
  -H "Authorization: Bearer $TOKEN"
```

**Response 200:**

```json
[
  {
    "id": "uuid",
    "code": "EARLY50",
    "discountPercent": 10,
    "maxUses": 100,
    "usedCount": 35
  }
]
```

---

## Token Purchases

### POST /launches/:id/purchase

Record a token purchase (requires authentication).

**cURL Examples:**

```bash
# Purchase without referral code
curl -X POST http://localhost:3000/api/launches/$LAUNCH_ID/purchase \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"walletAddress": "wallet123", "amount": 5000, "txSignature": "tx001"}'

# Purchase with referral code (20% discount)
curl -X POST http://localhost:3000/api/launches/$LAUNCH_ID/purchase \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"walletAddress": "wallet456", "amount": 3000, "txSignature": "tx002", "referralCode": "EARLY20"}'
```

**Request Body:**

```json
{
  "walletAddress": "solana_wallet_address",
  "amount": 5000,
  "txSignature": "unique_transaction_signature",
  "referralCode": "EARLY50"
}
```

**Response 201:**

```json
{
  "id": "uuid",
  "launchId": "uuid",
  "userId": "uuid",
  "walletAddress": "solana_wallet_address",
  "amount": 5000,
  "totalCost": 450.0,
  "txSignature": "unique_transaction_signature",
  "createdAt": "2026-03-09T10:30:00.000Z"
}
```

**Pricing Logic:**

- If launch has tiers, cost is calculated by filling tiers in order
- Each tier has capacity: maxAmount - minAmount
- Overflow beyond all tiers uses flat pricePerToken
- Without tiers: totalCost = amount \* pricePerToken

**Referral Discount:**

- If referralCode provided, applies discountPercent to totalCost
- Increments usedCount
- Returns 400 if code invalid or exhausted

**Sybil Protection:**

- maxPerWallet is enforced per user (across ALL wallets), not per wallet address
- Sum of all purchases by the same userId for the launch

**Response 400:**

- Launch not ACTIVE (rejected if UPCOMING, ENDED, SOLD_OUT)
- Not whitelisted (when whitelist exists)
- Exceeds maxPerWallet per user
- Exceeds totalSupply
- Duplicate txSignature
- Invalid referral code

### GET /launches/:id/purchases

Get purchases for a launch (requires authentication).

**cURL Example:**

```bash
curl http://localhost:3000/api/launches/$LAUNCH_ID/purchases \
  -H "Authorization: Bearer $TOKEN"
```

**Behavior:**

- Creator sees all purchases
- Other users see only their own purchases

**Response 200:**

```json
{
  "purchases": [
    {
      "id": "uuid",
      "userId": "uuid",
      "walletAddress": "wallet",
      "amount": 5000,
      "totalCost": 450.0,
      "txSignature": "tx_sig",
      "createdAt": "2026-03-09T10:30:00.000Z"
    }
  ],
  "total": 1
}
```

---

## Vesting Schedule

### GET /launches/:id/vesting?walletAddress=ADDR

Calculate vesting schedule for a wallet address.

**cURL Example:**

```bash
curl "http://localhost:3000/api/launches/$LAUNCH_ID/vesting?walletAddress=wallet123"
```

**Query Parameters:**

- `walletAddress` (required): The wallet address to check

**Response 200:**

```json
{
  "totalPurchased": 10000,
  "tgeAmount": 1000,
  "cliffEndsAt": "2026-04-19T00:00:00.000Z",
  "vestedAmount": 3500,
  "lockedAmount": 6500,
  "claimableAmount": 3500
}
```

**Vesting Logic:**

- `tgeAmount`: floor(totalPurchased \* tgePercent / 100) - available immediately
- After cliff period: linear vesting over vestingDays
- Without vesting config: all tokens claimable immediately

**Response 400:** Missing walletAddress
**Response 404:** Launch not found

---

## Environment Variables

Create a `.env` file:

```
DATABASE_URL="postgresql://user:password@host/database"
JWT_SECRET="your-secret-key-change-in-production"
PORT=3000
```

---

## Running the Server

```bash
# Install dependencies
npm install

# Generate Prisma client
npx prisma generate

# Push schema to database
npx prisma db push

# Start server
npm start
```

Server runs on `http://localhost:3000`
