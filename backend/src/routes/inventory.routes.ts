import { Router } from "express";
import { prisma } from "../../lib/prisma.js";

export const inventoryRouter = Router();

// GET /api/inventory
inventoryRouter.get("/", async (req, res) => {
  try {
    const { nodeId, status } = req.query;

    const where: Record<string, unknown> = {};
    if (nodeId) where.nodeId = nodeId;
    if (status) where.status = status;

    const inventory = await prisma.inventory.findMany({
      where,
      include: {
        node: { select: { id: true, name: true, type: true } },
      },
      orderBy: [{ status: "asc" }, { sku: "asc" }],
    });

    res.json(inventory);
  } catch (err) {
    console.error("Inventory error:", err);
    res.status(500).json({ error: "Failed to fetch inventory" });
  }
});

// GET /api/inventory/summary
inventoryRouter.get("/summary", async (_req, res) => {
  try {
    const nodes = await prisma.supplyNode.findMany({
      where: { type: { in: ["DISTRIBUTION_CENTER", "MANUFACTURER"] } },
      include: {
        inventory: {
          select: { currentStock: true, safetyStock: true, status: true },
        },
      },
    });

    const summary = nodes.map((node) => {
      const totalStock = node.inventory.reduce((sum, i) => sum + i.currentStock, 0);
      const totalCapacity = (node.capacity || 1) * node.inventory.length;
      const criticalCount = node.inventory.filter((i) => i.status === "CRITICAL").length;
      const normalCount = node.inventory.filter((i) => i.status === "NORMAL").length;
      const overstockCount = node.inventory.filter((i) => i.status === "OVERSTOCK").length;

      return {
        nodeId: node.id,
        nodeName: node.name,
        capacity: node.capacity,
        currentLoad: node.currentLoad,
        utilizationPct: node.capacity ? Math.round(((node.currentLoad || 0) / node.capacity) * 100) : 0,
        totalItems: node.inventory.length,
        criticalCount,
        normalCount,
        overstockCount,
        totalStock,
      };
    });

    res.json(summary);
  } catch (err) {
    console.error("Inventory summary error:", err);
    res.status(500).json({ error: "Failed to fetch inventory summary" });
  }
});
