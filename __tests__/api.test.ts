import request from "supertest";
import express from "express";
import health from "../src/routes/health";
import auth from "../src/routes/auth";
import launches from "../src/routes/launches";
import whitelist from "../src/routes/whitelist";
import referrals from "../src/routes/referrals";
import purchase from "../src/routes/purchase";
import vesting from "../src/routes/vesting";

// Create test app
const app = express();
app.use(express.json());
app.use("/api/health", health);
app.use("/api/auth", auth);
app.use("/api/launches", launches);
app.use("/api/launches", whitelist);
app.use("/api/launches", referrals);
app.use("/api/launches", purchase);
app.use("/api/launches", vesting);

describe("Solana Token Launchpad API Tests", () => {
  let authToken: string;
  let userId: string;
  let launchId: string;
  const testEmail = `test${Date.now()}@example.com`;

  // ==================== HEALTH CHECK ====================
  describe("1. Health Check", () => {
    it("GET /api/health - should return status ok", async () => {
      const response = await request(app).get("/api/health");

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty("status", "ok");
    });
  });

  // ==================== AUTHENTICATION ====================
  describe("2. Authentication", () => {
    it("POST /api/auth/register - should register a new user", async () => {
      const response = await request(app).post("/api/auth/register").send({
        email: testEmail,
        password: "testPassword123",
        name: "Test User",
      });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty("token");
      expect(response.body.user).toHaveProperty("id");
      expect(response.body.user).toHaveProperty("email", testEmail);
      expect(response.body.user).toHaveProperty("name", "Test User");

      authToken = response.body.token;
      userId = response.body.user.id;
    });

    it("POST /api/auth/register - should reject duplicate email", async () => {
      const response = await request(app).post("/api/auth/register").send({
        email: testEmail,
        password: "testPassword123",
        name: "Test User 2",
      });

      expect(response.status).toBe(409);
    });

    it("POST /api/auth/register - should reject missing fields", async () => {
      const response = await request(app).post("/api/auth/register").send({
        email: testEmail,
      });

      expect(response.status).toBe(400);
    });

    it("POST /api/auth/login - should login successfully", async () => {
      const response = await request(app).post("/api/auth/login").send({
        email: testEmail,
        password: "testPassword123",
      });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty("token");
      expect(response.body.user).toHaveProperty("email", testEmail);
    });

    it("POST /api/auth/login - should reject invalid credentials", async () => {
      const response = await request(app).post("/api/auth/login").send({
        email: testEmail,
        password: "wrongPassword",
      });

      expect(response.status).toBe(401);
    });
  });

  // ==================== TOKEN LAUNCHES ====================
  describe("3. Token Launches", () => {
    it("POST /api/launches - should create a new launch", async () => {
      const launchData = {
        name: "TestToken",
        symbol: "TST",
        totalSupply: 1000000,
        pricePerToken: 0.1,
        startsAt: new Date(Date.now() - 1000).toISOString(),
        endsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        maxPerWallet: 10000,
        description: "A test token launch",
        tiers: [
          { minAmount: 0, maxAmount: 100000, pricePerToken: 0.08 },
          { minAmount: 100000, maxAmount: 500000, pricePerToken: 0.09 },
        ],
        vesting: {
          cliffDays: 30,
          vestingDays: 180,
          tgePercent: 10,
        },
      };

      const response = await request(app)
        .post("/api/launches")
        .set("Authorization", `Bearer ${authToken}`)
        .send(launchData);

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty("id");
      expect(response.body).toHaveProperty("status", "ACTIVE");
      expect(response.body).toHaveProperty("name", "TestToken");
      expect(response.body).toHaveProperty("symbol", "TST");
      expect(response.body.tiers).toHaveLength(2);
      expect(response.body.vesting).toBeDefined();

      launchId = response.body.id;
    });

    it("POST /api/launches - should reject missing fields", async () => {
      const response = await request(app)
        .post("/api/launches")
        .set("Authorization", `Bearer ${authToken}`)
        .send({ name: "Incomplete" });

      expect(response.status).toBe(400);
    });

    it("POST /api/launches - should reject without authentication", async () => {
      const response = await request(app)
        .post("/api/launches")
        .send({
          name: "TestToken",
          symbol: "TST",
          totalSupply: 1000000,
          pricePerToken: 0.1,
          startsAt: new Date().toISOString(),
          endsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          maxPerWallet: 10000,
          description: "A test token launch",
        });

      expect(response.status).toBe(401);
    });

    it("GET /api/launches - should list all launches", async () => {
      const response = await request(app).get("/api/launches");

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty("launches");
      expect(response.body).toHaveProperty("total");
      expect(response.body).toHaveProperty("page");
      expect(response.body).toHaveProperty("limit");
      expect(Array.isArray(response.body.launches)).toBe(true);
    });

    it("GET /api/launches?status=ACTIVE - should filter by status", async () => {
      const response = await request(app).get("/api/launches?status=ACTIVE");

      expect(response.status).toBe(200);
      expect(
        response.body.launches.every((l: any) => l.status === "ACTIVE"),
      ).toBe(true);
    });

    it("GET /api/launches/:id - should get specific launch", async () => {
      const response = await request(app).get(`/api/launches/${launchId}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty("id", launchId);
      expect(response.body).toHaveProperty("status");
    });

    it("PUT /api/launches/:id - should update launch", async () => {
      const response = await request(app)
        .put(`/api/launches/${launchId}`)
        .set("Authorization", `Bearer ${authToken}`)
        .send({ description: "Updated description" });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty(
        "description",
        "Updated description",
      );
    });
  });

  // ==================== WHITELIST MANAGEMENT ====================
  describe("4. Whitelist Management", () => {
    it("POST /api/launches/:id/whitelist - should add addresses", async () => {
      const response = await request(app)
        .post(`/api/launches/${launchId}/whitelist`)
        .set("Authorization", `Bearer ${authToken}`)
        .send({ addresses: ["wallet1", "wallet2", "wallet3"] });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty("added", 3);
      expect(response.body).toHaveProperty("total");
    });

    it("POST /api/launches/:id/whitelist - should skip duplicates", async () => {
      const response = await request(app)
        .post(`/api/launches/${launchId}/whitelist`)
        .set("Authorization", `Bearer ${authToken}`)
        .send({ addresses: ["wallet1", "wallet4"] });

      expect(response.status).toBe(200);
      expect(response.body.added).toBe(1); // Only wallet4 is new
    });

    it("GET /api/launches/:id/whitelist - should get whitelist", async () => {
      const response = await request(app)
        .get(`/api/launches/${launchId}/whitelist`)
        .set("Authorization", `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty("addresses");
      expect(response.body).toHaveProperty("total");
      expect(response.body.addresses).toContain("wallet1");
    });

    it("DELETE /api/launches/:id/whitelist/:address - should remove address", async () => {
      const response = await request(app)
        .delete(`/api/launches/${launchId}/whitelist/wallet4`)
        .set("Authorization", `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty("removed", true);
    });
  });

  // ==================== REFERRAL CODES ====================
  describe("5. Referral Codes", () => {
    it("POST /api/launches/:id/referrals - should create referral code", async () => {
      const response = await request(app)
        .post(`/api/launches/${launchId}/referrals`)
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          code: "TESTCODE20",
          discountPercent: 20,
          maxUses: 100,
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty("code", "TESTCODE20");
      expect(response.body).toHaveProperty("discountPercent", 20);
      expect(response.body).toHaveProperty("usedCount", 0);
    });

    it("POST /api/launches/:id/referrals - should reject duplicate code", async () => {
      const response = await request(app)
        .post(`/api/launches/${launchId}/referrals`)
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          code: "TESTCODE20",
          discountPercent: 15,
          maxUses: 50,
        });

      expect(response.status).toBe(409);
    });

    it("GET /api/launches/:id/referrals - should list referral codes", async () => {
      const response = await request(app)
        .get(`/api/launches/${launchId}/referrals`)
        .set("Authorization", `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.some((r: any) => r.code === "TESTCODE20")).toBe(
        true,
      );
    });
  });

  // ==================== PURCHASES ====================
  describe("6. Token Purchases", () => {
    it("POST /api/launches/:id/purchase - should purchase with tier pricing", async () => {
      const response = await request(app)
        .post(`/api/launches/${launchId}/purchase`)
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          walletAddress: "wallet1",
          amount: 5000,
          txSignature: `tx_${Date.now()}_1`,
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty("amount", 5000);
      expect(response.body).toHaveProperty("totalCost");
      // 5000 tokens at 0.08 = 400
      expect(response.body.totalCost).toBe(400);
    });

    it("POST /api/launches/:id/purchase - should apply referral discount", async () => {
      const response = await request(app)
        .post(`/api/launches/${launchId}/purchase`)
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          walletAddress: "wallet2",
          amount: 3000,
          txSignature: `tx_${Date.now()}_2`,
          referralCode: "TESTCODE20",
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty("amount", 3000);
      // 3000 * 0.08 = 240, with 20% discount = 192
      expect(response.body.totalCost).toBe(192);
    });

    it("POST /api/launches/:id/purchase - should reject duplicate txSignature", async () => {
      const txSig = `tx_${Date.now()}_dup`;

      await request(app)
        .post(`/api/launches/${launchId}/purchase`)
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          walletAddress: "wallet1",
          amount: 1000,
          txSignature: txSig,
        });

      const response = await request(app)
        .post(`/api/launches/${launchId}/purchase`)
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          walletAddress: "wallet1",
          amount: 1000,
          txSignature: txSig,
        });

      expect(response.status).toBe(400);
    });

    it("GET /api/launches/:id/purchases - should get user purchases", async () => {
      const response = await request(app)
        .get(`/api/launches/${launchId}/purchases`)
        .set("Authorization", `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty("purchases");
      expect(response.body).toHaveProperty("total");
      expect(response.body.purchases.length).toBeGreaterThan(0);
    });
  });

  // ==================== VESTING SCHEDULE ====================
  describe("7. Vesting Schedule", () => {
    it("GET /api/launches/:id/vesting - should calculate vesting", async () => {
      const response = await request(app).get(
        `/api/launches/${launchId}/vesting?walletAddress=wallet1`,
      );

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty("totalPurchased");
      expect(response.body).toHaveProperty("tgeAmount");
      expect(response.body).toHaveProperty("cliffEndsAt");
      expect(response.body).toHaveProperty("vestedAmount");
      expect(response.body).toHaveProperty("lockedAmount");
      expect(response.body).toHaveProperty("claimableAmount");
    });

    it("GET /api/launches/:id/vesting - should reject missing walletAddress", async () => {
      const response = await request(app).get(
        `/api/launches/${launchId}/vesting`,
      );

      expect(response.status).toBe(400);
    });
  });

  // ==================== COMPUTED STATUS ====================
  describe("8. Computed Launch Status", () => {
    it("should return ACTIVE status for ongoing launch", async () => {
      const response = await request(app).get(`/api/launches/${launchId}`);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe("ACTIVE");
    });

    it("should return UPCOMING status for future launch", async () => {
      const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
      const createResponse = await request(app)
        .post("/api/launches")
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          name: "Future Token",
          symbol: "FUT",
          totalSupply: 1000000,
          pricePerToken: 0.1,
          startsAt: futureDate.toISOString(),
          endsAt: new Date(
            futureDate.getTime() + 7 * 24 * 60 * 60 * 1000,
          ).toISOString(),
          maxPerWallet: 10000,
          description: "Future launch",
        });

      expect(createResponse.body.status).toBe("UPCOMING");
    });
  });

  // ==================== ERROR HANDLING ====================
  describe("9. Error Handling", () => {
    it("should return 401 for missing token", async () => {
      const response = await request(app).post("/api/launches").send({
        name: "Test",
        symbol: "TST",
        totalSupply: 1000,
        pricePerToken: 0.1,
        startsAt: new Date().toISOString(),
        endsAt: new Date().toISOString(),
        maxPerWallet: 100,
        description: "Test",
      });

      expect(response.status).toBe(401);
    });

    it("should return 401 for invalid token", async () => {
      const response = await request(app)
        .post("/api/launches")
        .set("Authorization", "Bearer invalid_token")
        .send({
          name: "Test",
        });

      expect(response.status).toBe(401);
    });

    it("should return 404 for non-existent launch", async () => {
      const response = await request(app).get(
        "/api/launches/00000000-0000-0000-0000-000000000000",
      );

      expect(response.status).toBe(404);
    });
  });
});
