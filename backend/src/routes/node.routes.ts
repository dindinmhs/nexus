import { Router } from "express";
import { prisma } from "../../lib/prisma.js";

export const nodeRouter = Router();

// GET /api/nodes
nodeRouter.get("/", async (req, res) => {
  try {
    const { type, status } = req.query;

    const where: Record<string, unknown> = {};
    if (type) where.type = type;
    if (status) where.status = status;

    const nodes = await prisma.supplyNode.findMany({
      where,
      include: {
        _count: {
          select: { originShipments: true, destShipments: true, inventory: true, incidents: true },
        },
      },
      orderBy: { name: "asc" },
    });

    res.json(nodes);
  } catch (err) {
    console.error("Nodes error:", err);
    res.status(500).json({ error: "Failed to fetch nodes" });
  }
});

// GET /api/nodes/:id
nodeRouter.get("/:id", async (req, res) => {
  try {
    const node = await prisma.supplyNode.findUnique({
      where: { id: req.params.id },
      include: {
        originShipments: { include: { carrier: true, destNode: true } },
        destShipments: { include: { carrier: true, originNode: true } },
        inventory: true,
        incidents: { orderBy: { createdAt: "desc" }, take: 5 },
        suppliers: true,
      },
    });

    if (!node) {
      res.status(404).json({ error: "Node not found" });
      return;
    }

    res.json(node);
  } catch (err) {
    console.error("Node detail error:", err);
    res.status(500).json({ error: "Failed to fetch node" });
  }
});
