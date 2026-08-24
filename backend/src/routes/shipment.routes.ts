import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { getNearestHub } from "../utils/geo.js";

export const shipmentRouter = Router();

// GET /api/shipments
shipmentRouter.get("/", async (req, res) => {
  try {
    const { status } = req.query;

    const where: Record<string, unknown> = {};
    if (status) where.status = status;

    const shipments = await prisma.shipment.findMany({
      where,
      include: {
        originNode: { select: { id: true, name: true, type: true, lat: true, lng: true } },
        destNode: { select: { id: true, name: true, type: true, lat: true, lng: true } },
        carrier: { select: { id: true, name: true, onTimeRatePct: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const hubs = await prisma.supplyNode.findMany({
      where: { type: { in: ["PORT", "AIRPORT", "STATION"] } },
      select: { id: true, name: true, type: true, lat: true, lng: true }
    });

    // Convert BigInt to string and attach computed hubs
    const serialized = shipments.map((s) => {
      let originHub = null;
      let destHub = null;
      
      const tType = (s as any).transportType;
      if (tType === "SHIP" || tType === "FLIGHT" || tType === "TRAIN") {
        const hubType = tType === "SHIP" ? "PORT" : tType === "TRAIN" ? "STATION" : "AIRPORT";
        originHub = getNearestHub(s.originNode.lat, s.originNode.lng, hubType, hubs);
        destHub = getNearestHub(s.destNode.lat, s.destNode.lng, hubType, hubs);
      }
      
      return {
        ...s,
        cargoValue: s.cargoValue.toString(),
        originHub,
        destHub
      };
    });

    res.json(serialized);
  } catch (err) {
    console.error("Shipments error:", err);
    res.status(500).json({ error: "Failed to fetch shipments" });
  }
});

// GET /api/shipments/:id
shipmentRouter.get("/:id", async (req, res) => {
  try {
    const shipment = await prisma.shipment.findUnique({
      where: { id: req.params.id },
      include: {
        originNode: true,
        destNode: true,
        carrier: true,
        incidents: { orderBy: { createdAt: "desc" } },
      },
    });

    if (!shipment) {
      res.status(404).json({ error: "Shipment not found" });
      return;
    }

    res.json({ ...shipment, cargoValue: shipment.cargoValue.toString() });
  } catch (err) {
    console.error("Shipment detail error:", err);
    res.status(500).json({ error: "Failed to fetch shipment" });
  }
});
