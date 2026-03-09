import { Router } from "express";
import { prisma } from "../prisma";

const router = Router();

// GET /api/launches/:id/vesting?walletAddress=ADDR - Calculate vesting
router.get("/:id/vesting", async (req, res) => {
  try {
    const { id } = req.params;
    const walletAddress = req.query.walletAddress as string;

    if (!walletAddress) {
      return res.status(400).json({ error: "Missing walletAddress" });
    }

    // Fetch launch with vesting config
    const launch = await prisma.launch.findUnique({
      where: { id },
      include: {
        vesting: true,
        purchases: {
          where: { walletAddress },
        },
      },
    });

    if (!launch) {
      return res.status(404).json({ error: "Launch not found" });
    }

    // Calculate total purchased by this wallet
    const totalPurchased = launch.purchases.reduce(
      (sum: number, p: any) => sum + p.amount,
      0,
    );

    // If no vesting config, all tokens are claimable immediately
    if (!launch.vesting) {
      return res.json({
        totalPurchased,
        tgeAmount: totalPurchased,
        cliffEndsAt: null,
        vestedAmount: totalPurchased,
        lockedAmount: 0,
        claimableAmount: totalPurchased,
      });
    }

    const { cliffDays, vestingDays, tgePercent } = launch.vesting;

    // TGE amount (available immediately at Token Generation Event)
    const tgeAmount = Math.floor((totalPurchased * tgePercent) / 100);

    // Calculate cliff end date (from launch end date)
    const launchEndDate = new Date(launch.endsAt);
    const cliffEndsAt = new Date(launchEndDate);
    cliffEndsAt.setDate(cliffEndsAt.getDate() + cliffDays);

    const now = new Date();

    // Before cliff ends, only TGE amount is vested
    if (now < cliffEndsAt) {
      return res.json({
        totalPurchased,
        tgeAmount,
        cliffEndsAt: cliffEndsAt.toISOString(),
        vestedAmount: tgeAmount,
        lockedAmount: totalPurchased - tgeAmount,
        claimableAmount: tgeAmount,
      });
    }

    // After cliff: calculate linear vesting
    const vestingStartDate = cliffEndsAt;
    const vestingEndDate = new Date(vestingStartDate);
    vestingEndDate.setDate(vestingEndDate.getDate() + vestingDays);

    const tokensToVest = totalPurchased - tgeAmount;

    // If we're past the vesting period, all tokens are vested
    if (now >= vestingEndDate) {
      return res.json({
        totalPurchased,
        tgeAmount,
        cliffEndsAt: cliffEndsAt.toISOString(),
        vestedAmount: totalPurchased,
        lockedAmount: 0,
        claimableAmount: totalPurchased,
      });
    }

    // Linear vesting calculation
    const elapsedDays = Math.floor(
      (now.getTime() - vestingStartDate.getTime()) / (1000 * 60 * 60 * 24),
    );
    const vestedFromLinear = Math.floor(
      (tokensToVest * elapsedDays) / vestingDays,
    );
    const totalVested = tgeAmount + vestedFromLinear;

    res.json({
      totalPurchased,
      tgeAmount,
      cliffEndsAt: cliffEndsAt.toISOString(),
      vestedAmount: totalVested,
      lockedAmount: totalPurchased - totalVested,
      claimableAmount: totalVested,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to calculate vesting" });
  }
});

export default router;
