import { Router } from "express";
import { prisma } from "../prisma";
import { auth, AuthRequest } from "../middleware/auth";

const router = Router();

// Helper function to compute launch status
function computeStatus(launch: any) {
  const now = new Date();
  const totalPurchased =
    launch.purchases?.reduce((sum: number, p: any) => sum + p.amount, 0) || 0;

  if (totalPurchased >= launch.totalSupply) {
    return "SOLD_OUT";
  }
  if (now < new Date(launch.startsAt)) {
    return "UPCOMING";
  }
  if (now > new Date(launch.endsAt)) {
    return "ENDED";
  }
  return "ACTIVE";
}

// Helper function to calculate cost with tiered pricing
function calculateTieredCost(amount: number, tiers: any[], flatPrice: number) {
  if (!tiers || tiers.length === 0) {
    return amount * flatPrice;
  }

  let remaining = amount;
  let totalCost = 0;

  // Sort tiers by minAmount
  const sortedTiers = [...tiers].sort((a, b) => a.minAmount - b.minAmount);

  for (const tier of sortedTiers) {
    const tierCapacity = tier.maxAmount - tier.minAmount;
    const tokensInThisTier = Math.min(remaining, tierCapacity);

    totalCost += tokensInThisTier * tier.pricePerToken;
    remaining -= tokensInThisTier;

    if (remaining <= 0) break;
  }

  // Any overflow beyond all tiers uses flat price
  if (remaining > 0) {
    totalCost += remaining * flatPrice;
  }

  return totalCost;
}

// POST /api/launches/:id/purchase - Record purchase (auth required)
router.post("/:id/purchase", auth, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { walletAddress, amount, txSignature, referralCode } = req.body;

    // Fetch launch with all related data
    const launch = await prisma.launch.findUnique({
      where: { id },
      include: {
        purchases: true,
        tiers: true,
        whitelist: true,
        referrals: true,
      },
    });

    if (!launch) {
      return res.status(404).json({ error: "Launch not found" });
    }

    // Check launch status
    const status = computeStatus(launch);
    if (status !== "ACTIVE") {
      return res.status(400).json({ error: `Launch is ${status}` });
    }

    // Check if whitelist exists and user is whitelisted
    if (launch.whitelist.length > 0) {
      const isWhitelisted = launch.whitelist.some(
        (w: any) => w.address === walletAddress,
      );
      if (!isWhitelisted) {
        return res.status(400).json({ error: "Wallet not whitelisted" });
      }
    }

    // Check for duplicate transaction signature
    const existingTx = await prisma.purchase.findUnique({
      where: { txSignature },
    });

    if (existingTx) {
      return res.status(400).json({ error: "Duplicate transaction" });
    }

    // Calculate total purchased by this user (sybil protection - per userId, not per wallet)
    const userPurchases = launch.purchases.filter(
      (p: any) => p.userId === req.userId,
    );
    const userTotalPurchased = userPurchases.reduce(
      (sum: number, p: any) => sum + p.amount,
      0,
    );

    if (userTotalPurchased + amount > launch.maxPerWallet) {
      return res.status(400).json({ error: "Exceeds maxPerWallet limit" });
    }

    // Check if exceeds total supply
    const totalPurchased = launch.purchases.reduce(
      (sum: number, p: any) => sum + p.amount,
      0,
    );
    if (totalPurchased + amount > launch.totalSupply) {
      return res.status(400).json({ error: "Exceeds totalSupply" });
    }

    // Calculate cost with tiered pricing
    let totalCost = calculateTieredCost(
      amount,
      launch.tiers,
      launch.pricePerToken,
    );

    // Apply referral discount if provided
    let referralId = null;
    if (referralCode) {
      const referral = launch.referrals.find(
        (r: any) => r.code === referralCode,
      );

      if (!referral) {
        return res.status(400).json({ error: "Invalid referral code" });
      }

      if (referral.usedCount >= referral.maxUses) {
        return res.status(400).json({ error: "Referral code exhausted" });
      }

      // Apply discount
      totalCost = totalCost * (1 - referral.discountPercent / 100);
      referralId = referral.id;

      // Increment usedCount
      await prisma.referral.update({
        where: { id: referral.id },
        data: { usedCount: referral.usedCount + 1 },
      });
    }

    // Create purchase
    const purchase = await prisma.purchase.create({
      data: {
        launchId: id,
        userId: req.userId!,
        walletAddress,
        amount,
        totalCost,
        txSignature,
      },
    });

    res.status(201).json(purchase);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Purchase failed" });
  }
});

// GET /api/launches/:id/purchases - Get purchases (auth required)
router.get("/:id/purchases", auth, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    // Check if launch exists
    const launch = await prisma.launch.findUnique({
      where: { id },
    });

    if (!launch) {
      return res.status(404).json({ error: "Launch not found" });
    }

    // If user is creator, show all purchases; otherwise, show only their own
    const isCreator = launch.creatorId === req.userId;

    const purchases = await prisma.purchase.findMany({
      where: {
        launchId: id,
        ...(isCreator ? {} : { userId: req.userId }),
      },
    });

    res.json({ purchases, total: purchases.length });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch purchases" });
  }
});

export default router;
