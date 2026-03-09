import { Router } from "express";
import { prisma } from "../prisma";
import { auth, AuthRequest } from "../middleware/auth";

const router = Router();

// POST /api/launches/:id/whitelist - Add addresses (auth, creator only)
router.post("/:id/whitelist", auth, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { addresses } = req.body;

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

    // Get existing whitelist addresses
    const existing = await prisma.whitelist.findMany({
      where: { launchId: id },
    });

    const existingAddresses = new Set(existing.map((w: any) => w.address));
    const newAddresses = addresses.filter(
      (addr: string) => !existingAddresses.has(addr),
    );

    // Add new addresses
    if (newAddresses.length > 0) {
      await prisma.whitelist.createMany({
        data: newAddresses.map((address: string) => ({
          launchId: id,
          address,
        })),
      });
    }

    const total = await prisma.whitelist.count({
      where: { launchId: id },
    });

    res.json({ added: newAddresses.length, total });
  } catch (error) {
    res.status(500).json({ error: "Failed to add to whitelist" });
  }
});

// GET /api/launches/:id/whitelist - Get whitelist (auth, creator only)
router.get("/:id/whitelist", auth, async (req: AuthRequest, res) => {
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

    const whitelist = await prisma.whitelist.findMany({
      where: { launchId: id },
    });

    const addresses = whitelist.map((w: any) => w.address);

    res.json({ addresses, total: addresses.length });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch whitelist" });
  }
});

// DELETE /api/launches/:id/whitelist/:address - Remove address (auth, creator only)
router.delete(
  "/:id/whitelist/:address",
  auth,
  async (req: AuthRequest, res) => {
    try {
      const { id, address } = req.params;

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

      // Find and delete the whitelist entry
      const entry = await prisma.whitelist.findFirst({
        where: {
          launchId: id,
          address,
        },
      });

      if (!entry) {
        return res
          .status(404)
          .json({ error: "Address not found in whitelist" });
      }

      await prisma.whitelist.delete({
        where: { id: entry.id },
      });

      res.json({ removed: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to remove from whitelist" });
    }
  },
);

export default router;
