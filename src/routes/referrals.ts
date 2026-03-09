import { Router } from "express";
import { prisma } from "../prisma";
import { auth, AuthRequest } from "../middleware/auth";

const router = Router();

// POST /api/launches/:id/referrals - Create referral code (auth, creator only)
router.post("/:id/referrals", auth, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { code, discountPercent, maxUses } = req.body;

    // Check if launch exists and user is creator
    const launch = await prisma.launch.findUnique({
      where: { id },
    });

    if (!launch) {
      return res.status(404).json({ error: "Launch not found" });
    }

    if (launch.creatorId !== req.userId) {
      return res.status(403).json({ error: "Forbidden" });
    }

    // Check if code already exists for this launch
    const existing = await prisma.referral.findFirst({
      where: {
        launchId: id,
        code,
      },
    });

    if (existing) {
      return res.status(409).json({ error: "Duplicate referral code" });
    }

    // Create referral code
    const referral = await prisma.referral.create({
      data: {
        launchId: id,
        code,
        discountPercent,
        maxUses,
        usedCount: 0,
      },
    });

    res.status(201).json(referral);
  } catch (error) {
    res.status(500).json({ error: "Failed to create referral code" });
  }
});

// GET /api/launches/:id/referrals - List referral codes (auth, creator only)
router.get("/:id/referrals", auth, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    // Check if launch exists and user is creator
    const launch = await prisma.launch.findUnique({
      where: { id },
    });

    if (!launch) {
      return res.status(404).json({ error: "Launch not found" });
    }

    if (launch.creatorId !== req.userId) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const referrals = await prisma.referral.findMany({
      where: { launchId: id },
    });

    res.json(referrals);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch referral codes" });
  }
});

export default router;
