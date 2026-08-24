import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { getNearestHub } from "../utils/geo.js";

export const nodeRouter = Router();

// GET /api/nodes
nodeRouter.get("/", async (req, res) => {
  try {
    const { type, status } = req.query;

    const activeShipments = await prisma.shipment.findMany({
      where: { status: { not: "DELIVERED" } },
      include: { originNode: true, destNode: true }
    });
    
    const hubs = await prisma.supplyNode.findMany({
      where: { type: { in: ["PORT", "AIRPORT", "STATION"] } },
      select: { id: true, name: true, type: true, lat: true, lng: true }
    });
    
    const activeNodeIds = new Set<string>();
    for (const s of activeShipments) {
      activeNodeIds.add(s.originNodeId);
      activeNodeIds.add(s.destNodeId);
      const tType = (s as any).transportType;
      if (tType === "SHIP" || tType === "FLIGHT" || tType === "TRAIN") {
        const hubType = tType === "SHIP" ? "PORT" : tType === "TRAIN" ? "STATION" : "AIRPORT";
        const oHub = getNearestHub(s.originNode.lat, s.originNode.lng, hubType, hubs);
        const dHub = getNearestHub(s.destNode.lat, s.destNode.lng, hubType, hubs);
        if (oHub) activeNodeIds.add(oHub.id);
        if (dHub) activeNodeIds.add(dHub.id);
      }
    }

    const where: Record<string, unknown> = {
      id: { in: Array.from(activeNodeIds) }
    };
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
