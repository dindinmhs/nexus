import { Router } from "express";
import { prisma } from "../../lib/prisma.js";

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

    // Convert BigInt to string for JSON serialization
    const serialized = shipments.map((s) => ({
      ...s,
      cargoValue: s.cargoValue.toString(),
    }));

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
