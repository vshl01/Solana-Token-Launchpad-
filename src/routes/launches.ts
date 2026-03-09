import { Router } from "express";
import { prisma } from "../prisma";
import { auth, AuthRequest } from "../middleware/auth";

const router = Router();

// Compute launch status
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

// Add computed status to launch
function addStatus(launch: any) {
  return {
    ...launch,
    status: computeStatus(launch),
  };
}

// POST /api/launches - Create launch (auth required)
router.post("/", auth, async (req: AuthRequest, res) => {
  try {
    const {
      name,
      symbol,
      totalSupply,
      pricePerToken,
      startsAt,
      endsAt,
      maxPerWallet,
      description,
      tiers,
      vesting,
    } = req.body;

    if (
      !name ||
      !symbol ||
      totalSupply == null ||
      pricePerToken == null ||
      !startsAt ||
      !endsAt ||
      maxPerWallet == null ||
      !description
    ) {
      return res.status(400).json({ error: "missing fields" });
    }

    const launch = await prisma.launch.create({
      data: {
        name,
        symbol,
        totalSupply,
        pricePerToken,
        startsAt: new Date(startsAt),
        endsAt: new Date(endsAt),
        maxPerWallet,
        description,
        creatorId: req.userId!,
        tiers: tiers
          ? {
              create: tiers.map((t: any) => ({
                minAmount: t.minAmount,
                maxAmount: t.maxAmount,
                pricePerToken: t.pricePerToken,
              })),
            }
          : undefined,
        vesting: vesting
          ? {
              create: {
                cliffDays: vesting.cliffDays,
                vestingDays: vesting.vestingDays,
                tgePercent: vesting.tgePercent,
              },
            }
          : undefined,
      },
      include: {
        tiers: true,
        vesting: true,
        purchases: true,
      },
    });

    res.status(201).json(addStatus(launch));
  } catch (error) {
    res.status(500).json({ error: "Failed to create launch" });
  }
});

// GET /api/launches - List launches (public)
router.get("/", async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const statusFilter = req.query.status as string;

    const launches = await prisma.launch.findMany({
      include: {
        purchases: true,
        tiers: true,
        vesting: true,
      },
    });

    // Add computed status to all launches
    let launchesWithStatus = launches.map(addStatus);

    // Filter by status if provided
    if (statusFilter) {
      launchesWithStatus = launchesWithStatus.filter(
        (l: any) => l.status === statusFilter,
      );
    }

    // Pagination
    const total = launchesWithStatus.length;
    const paginatedLaunches = launchesWithStatus.slice(
      (page - 1) * limit,
      page * limit,
    );

    res.json({
      launches: paginatedLaunches,
      total,
      page,
      limit,
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch launches" });
  }
});

// GET /api/launches/:id - Get launch (public) with computed status
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const launch = await prisma.launch.findUnique({
      where: { id },
      include: {
        purchases: true,
        tiers: true,
        vesting: true,
        whitelist: true,
        referrals: true,
      },
    });

    if (!launch) {
      return res.status(404).json({ error: "Launch not found" });
    }

    res.json(addStatus(launch));
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch launch" });
  }
});

// PUT /api/launches/:id - Update launch (auth, creator only)
router.put("/:id", auth, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    const launch = await prisma.launch.findUnique({
      where: { id },
    });

    if (!launch) {
      return res.status(404).json({ error: "Launch not found" });
    }

    if (launch.creatorId !== req.userId) {
      return res.status(403).json({ error: "Forbidden" });
    }

    // Only allow updating basic fields, not nested relationships
    const { tiers, vesting, ...updateData } = req.body;

    const updated = await prisma.launch.update({
      where: { id },
      data: updateData,
      include: {
        purchases: true,
        tiers: true,
        vesting: true,
      },
    });

    res.json(addStatus(updated));
  } catch (error) {
    res.status(500).json({ error: "Failed to update launch" });
  }
});

export default router;
